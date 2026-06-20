import { useCallback, useEffect, useRef, useState } from 'react';
import * as api from './api';
import FeedPanel from './components/FeedPanel';
import TriggerDetail from './components/TriggerDetail';
import SequencePanel from './components/SequencePanel';
import UnifyIntelPanel from './components/UnifyIntelPanel';
import Logo from './components/Logo';
import Footer from './components/Footer';
import LegalPage from './components/LegalPage';
import type { LegalDocId } from './content/legal';
import type { ClassifiedTrigger, EnrichedFirm, FCAFirm, OutboundSequence, PersonaType } from './types';
import { URGENCY_ORDER } from './types';
import { getSequenceStaleInfo } from './utils/sequenceStale';
import { openZeroInNewTab } from './utils/zeroLinks';
import {
  defaultPlayState,
  hasGeneratedPlay,
  snapshotPlayState,
  type PushStatus,
  type TriggerPlayState,
} from './utils/playCache';

type StepKey = 'feed' | 'classify' | 'firms' | 'enrich' | 'generate' | 'push';
type StepStatus = 'idle' | 'loading' | 'done' | 'error';

const DEFAULT_VENDOR =
  'FairView automates FCA Consumer Duty fair-value assessments for insurance intermediaries. We generate board-ready fair value reports in 48 hours, cutting compliance team effort by 60%.';

const CLASSIFY_LIMIT = 10;

export default function App() {
  const [triggers, setTriggers] = useState<ClassifiedTrigger[]>([]);
  const [selected, setSelected] = useState<ClassifiedTrigger | null>(null);
  const [firms, setFirms] = useState<EnrichedFirm[]>([]);
  const [selectedFirmIndex, setSelectedFirmIndex] = useState(0);
  const [enriching, setEnriching] = useState(false);
  const [persona, setPersona] = useState<PersonaType | null>(null);
  const [vendorDescription, setVendorDescription] = useState(DEFAULT_VENDOR);
  const [sequence, setSequence] = useState<OutboundSequence | null>(null);
  const [pushStatus, setPushStatus] = useState<PushStatus>('idle');
  const [pushHint, setPushHint] = useState<string | null>(null);
  const [demoContactEmail, setDemoContactEmail] = useState<string | null>(null);
  const [zeroAppUrl, setZeroAppUrl] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [legalDoc, setLegalDoc] = useState<LegalDocId | null>(null);

  const playCacheRef = useRef<Record<string, TriggerPlayState>>({});
  const firmsCacheRef = useRef<Record<string, EnrichedFirm[]>>({});

  const [steps, setSteps] = useState<Record<StepKey, StepStatus>>({
    feed: 'idle',
    classify: 'idle',
    firms: 'idle',
    enrich: 'idle',
    generate: 'idle',
    push: 'idle',
  });

  const setStep = (key: StepKey, status: StepStatus) => {
    setSteps((s) => ({ ...s, [key]: status }));
  };

  const sortTriggers = (items: ClassifiedTrigger[]) =>
    [...items]
      .filter((t) => t.trigger_id !== 'UNCLASSIFIED')
      .sort((a, b) => URGENCY_ORDER[a.urgency] - URGENCY_ORDER[b.urgency]);

  const persistCurrentPlay = useCallback(() => {
    if (!selected) return;
    playCacheRef.current[selected.id] = snapshotPlayState({
      sequence,
      pushStatus,
      pushHint,
      demoContactEmail,
      zeroAppUrl,
      persona,
      vendorDescription,
      selectedFirmIndex,
    });
  }, [
    selected,
    sequence,
    pushStatus,
    pushHint,
    demoContactEmail,
    zeroAppUrl,
    persona,
    vendorDescription,
    selectedFirmIndex,
  ]);

  useEffect(() => {
    persistCurrentPlay();
  }, [persistCurrentPlay]);

  useEffect(() => {
    if (!legalDoc) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLegalDoc(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [legalDoc]);

  const restorePlay = useCallback((trigger: ClassifiedTrigger) => {
    const cached = playCacheRef.current[trigger.id] ?? defaultPlayState(trigger, DEFAULT_VENDOR);
    setSequence(cached.sequence);
    setPushStatus(cached.pushStatus);
    setPushHint(cached.pushHint);
    setDemoContactEmail(cached.demoContactEmail);
    setZeroAppUrl(cached.zeroAppUrl ?? null);
    setPersona(cached.persona);
    setVendorDescription(cached.vendorDescription);
    setSelectedFirmIndex(cached.selectedFirmIndex);
    setStep('generate', cached.sequence ? 'done' : 'idle');
    setStep('push', cached.pushStatus === 'success' ? 'done' : 'idle');
  }, []);

  const enrichFirms = async (trigger: ClassifiedTrigger, cohort: FCAFirm[]) => {
    try {
      setEnriching(true);
      setStep('enrich', 'loading');
      const result = await api.enrichCohort({ trigger, firms: cohort });
      setFirms(result.firms);
      setSelectedFirmIndex(0);
      setStep('enrich', 'done');
      return result.firms;
    } catch {
      const fallback: EnrichedFirm[] = cohort.map((f) => ({
        ...f,
        enrichment: f.domain ? { domain: f.domain, source: 'skipped' as const } : null,
        intent_score: trigger.urgency === 'CRITICAL' ? 30 : trigger.urgency === 'HIGH' ? 20 : 10,
        score_breakdown: ['Unify unavailable — regulatory-only score'],
        intent_priority: 'MEDIUM' as const,
      }));
      setFirms(fallback);
      setSelectedFirmIndex(0);
      setStep('enrich', 'error');
      return fallback;
    } finally {
      setEnriching(false);
    }
  };

  const loadFirmsForTrigger = async (trigger: ClassifiedTrigger) => {
    const cacheKey = trigger.trigger_id;
    const cached = firmsCacheRef.current[cacheKey];
    if (cached) {
      setFirms(cached);
      setSelectedFirmIndex(0);
      setStep('firms', 'done');
      setStep('enrich', 'done');
      return;
    }

    try {
      setStep('firms', 'loading');
      const cohort = await api.fetchFirms(trigger.trigger_id);
      setStep('firms', 'done');
      const enriched = await enrichFirms(trigger, cohort);
      firmsCacheRef.current[cacheKey] = enriched;
    } catch {
      setFirms([]);
      setStep('firms', 'error');
      setStep('enrich', 'error');
    }
  };

  const selectTrigger = async (trigger: ClassifiedTrigger, list?: ClassifiedTrigger[]) => {
    persistCurrentPlay();
    setSelected(trigger);
    restorePlay(trigger);
    setError(null);
    await loadFirmsForTrigger(trigger);
    if (list) setTriggers(list);
  };

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    playCacheRef.current = {};
    firmsCacheRef.current = {};
    setSequence(null);
    setPushStatus('idle');
    setPushHint(null);
    setDemoContactEmail(null);
    setZeroAppUrl(null);
    setSteps({ feed: 'idle', classify: 'idle', firms: 'idle', enrich: 'idle', generate: 'idle', push: 'idle' });

    try {
      setStep('feed', 'loading');
      const feed = await api.fetchFeed();
      setStep('feed', 'done');

      const seeds = feed.filter((f) => f.source === 'SEED');
      const live = feed
        .filter((f) => f.source !== 'SEED')
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, Math.max(0, CLASSIFY_LIMIT - seeds.length));
      const toClassify = [...seeds, ...live];

      setStep('classify', 'loading');
      let classified;
      try {
        classified = await api.classifyItems(toClassify);
        setStep('classify', 'done');
      } catch (err) {
        setStep('classify', 'error');
        throw err;
      }

      const sorted = sortTriggers(classified);
      setTriggers(sorted);

      if (sorted.length > 0) {
        const pick = sorted.find((t) => t.trigger_id === 'CONSUMER_DUTY') ?? sorted[0];
        await selectTrigger(pick, sorted);
      } else {
        setSelected(null);
        setFirms([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setRefreshing(false);
    }
  }, []);

  const handleSelect = (trigger: ClassifiedTrigger) => {
    void selectTrigger(trigger);
  };

  const handleGenerate = async () => {
    if (!selected || !persona || firms.length === 0) return;

    setGenerating(true);
    setError(null);
    setPushStatus('idle');
    setPushHint(null);
    setDemoContactEmail(null);
    setZeroAppUrl(null);
    setStep('generate', 'loading');

    try {
      const firm = firms[selectedFirmIndex] ?? firms[0];
      const result = await api.generateSequence({
        trigger: selected,
        vendorDescription: vendorDescription.trim(),
        persona,
        firm,
      });
      setSequence(result);
      setStep('generate', 'done');
      playCacheRef.current[selected.id] = snapshotPlayState({
        sequence: result,
        pushStatus: 'idle',
        pushHint: null,
        demoContactEmail: null,
        zeroAppUrl: null,
        persona,
        vendorDescription,
        selectedFirmIndex,
      });
    } catch (err) {
      setError(String(err));
      setStep('generate', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handlePush = async () => {
    if (!sequence || !selected) return;

    setPushStatus('pushing');
    setStep('push', 'loading');
    setError(null);

    try {
      const result = await api.pushToCRM(sequence);
      if (result.success) {
        const nextPushStatus: PushStatus = 'success';
        const hint = result.message ?? `Open Companies → ${result.company_name ?? 'target firm'} → Notes`;
        const email = result.contact_email ?? null;
        const appUrl = result.zero_app_url ?? 'https://app.zero.inc/';
        setPushStatus(nextPushStatus);
        setPushHint(hint);
        setDemoContactEmail(email);
        setZeroAppUrl(appUrl);
        setStep('push', 'done');
        openZeroInNewTab(appUrl);
        playCacheRef.current[selected.id] = snapshotPlayState({
          sequence,
          pushStatus: nextPushStatus,
          pushHint: hint,
          demoContactEmail: email,
          zeroAppUrl: appUrl,
          persona,
          vendorDescription,
          selectedFirmIndex,
        });
      } else {
        setPushStatus('preview');
        setError(result.error ?? 'Zero push failed — sequence still visible here');
        setStep('push', 'done');
      }
    } catch (err) {
      setPushStatus('preview');
      setStep('push', 'error');
      setError(String(err));
    }
  };

  const generatedTriggerIds = new Set(
    Object.entries(playCacheRef.current)
      .filter(([, state]) => hasGeneratedPlay(state))
      .map(([id]) => id)
  );
  if (sequence && selected) {
    generatedTriggerIds.add(selected.id);
  }

  const { stale: sequenceStale, reasons: staleReasons } = getSequenceStaleInfo(
    sequence,
    persona,
    firms,
    selectedFirmIndex,
    vendorDescription
  );

  return (
    <>
      <div className="bg-scene" aria-hidden>
        <div className="bg-scene__grid" />
        <div className="bg-scene__orb bg-scene__orb--1" />
        <div className="bg-scene__orb bg-scene__orb--2" />
        <div className="bg-scene__orb bg-scene__orb--3" />
      </div>

      <div className="app">
      <header className="app-header">
        <div className="header-brand">
          <Logo size={40} showWordmark={false} />
          <div className="header-brand-text">
            <h1 className="app-title">Mandate</h1>
            <p className="app-subtitle">Compliance-triggered outbound — UK Financial Services</p>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={handleRefresh}
          disabled={refreshing}
          aria-busy={refreshing}
        >
          {refreshing ? (
            <>
              <span className="spinner" aria-hidden /> Refreshing…
            </>
          ) : (
            'Refresh Regulatory Feed'
          )}
        </button>
      </header>

      <Pipeline steps={steps} hasSequence={Boolean(sequence)} pushDone={pushStatus === 'success'} />

      {error && (
        <div className="alert-error" role="alert">
          {error}
        </div>
      )}

      <main className="app-main">
        <section className="panel" aria-labelledby="panel-triggers">
          <div className="panel-header">
            <h2 id="panel-triggers" className="panel-title">
              Regulatory Triggers
            </h2>
            <span className="panel-step">1 · Select</span>
          </div>
          <FeedPanel
            triggers={triggers}
            selectedId={selected?.id ?? null}
            generatedIds={generatedTriggerIds}
            onSelect={handleSelect}
          />
        </section>

        <section className="panel" aria-labelledby="panel-detail">
          <div className="panel-header">
            <h2 id="panel-detail" className="panel-title">
              Configure Play
            </h2>
            <span className="panel-step">2 · Configure</span>
          </div>
          <TriggerDetail
            trigger={selected}
            firms={firms}
            selectedFirmIndex={selectedFirmIndex}
            onFirmChange={setSelectedFirmIndex}
            persona={persona}
            onPersonaChange={setPersona}
            vendorDescription={vendorDescription}
            onVendorDescriptionChange={setVendorDescription}
            onGenerate={handleGenerate}
            generating={generating}
            enriching={enriching}
            sequenceStale={sequenceStale}
            staleReasons={staleReasons}
            hasSequence={Boolean(sequence)}
          />
          <UnifyIntelPanel
            firm={firms[selectedFirmIndex] ?? null}
            sequence={sequence}
            enriching={enriching}
          />
        </section>

        <section className="panel" aria-labelledby="panel-sequence">
          <div className="panel-header">
            <h2 id="panel-sequence" className="panel-title">
              Outbound Sequence
            </h2>
            <span className="panel-step">3 · Review & Push</span>
          </div>
          <SequencePanel
            sequence={sequence}
            pushStatus={pushStatus}
            pushHint={pushHint}
            demoContactEmail={demoContactEmail}
            zeroAppUrl={zeroAppUrl}
            onPush={handlePush}
            pushing={pushStatus === 'pushing'}
            sequenceStale={sequenceStale}
            staleReasons={staleReasons}
          />
        </section>
      </main>

      <Footer onOpenLegal={setLegalDoc} />
      </div>

      {legalDoc && <LegalPage docId={legalDoc} onClose={() => setLegalDoc(null)} />}
    </>
  );
}

function Pipeline({
  steps,
  hasSequence,
  pushDone,
}: {
  steps: Record<StepKey, StepStatus>;
  hasSequence: boolean;
  pushDone: boolean;
}) {
  const items: { key: StepKey; label: string; show: boolean }[] = [
    { key: 'feed', label: 'Feed loaded', show: steps.feed !== 'idle' },
    { key: 'classify', label: 'Classified', show: steps.classify !== 'idle' },
    { key: 'firms', label: 'Firms resolved', show: steps.firms !== 'idle' },
    { key: 'enrich', label: 'Unify enriched', show: steps.enrich !== 'idle' },
    { key: 'generate', label: 'Sequence generated', show: steps.generate !== 'idle' || hasSequence },
    { key: 'push', label: 'Pushed to Zero', show: steps.push !== 'idle' || pushDone },
  ];

  const visible = items.filter((i) => i.show);
  if (visible.length === 0) return null;

  return (
    <nav className="pipeline" aria-label="Workflow progress">
      {visible.map(({ key, label }) => {
        const status = steps[key];
        const isDone = status === 'done' || (key === 'generate' && hasSequence) || (key === 'push' && pushDone);
        const isActive = status === 'loading';
        const isError = status === 'error';
        const className = [
          'pipeline-step',
          isDone ? 'pipeline-step--done' : '',
          isActive ? 'pipeline-step--active' : '',
          isError ? 'pipeline-step--error' : '',
        ]
          .filter(Boolean)
          .join(' ');
        return (
          <span key={key} className={className}>
            {isActive ? (
              <span className="spinner" aria-hidden />
            ) : (
              <span className="pipeline-dot" aria-hidden />
            )}
            {label}
            {isDone && !isActive && ' ✓'}
          </span>
        );
      })}
    </nav>
  );
}
