import type { ReactNode } from 'react';
import type { ClassifiedTrigger, EnrichedFirm, PersonaType } from '../types';
import { PERSONA_LABELS, URGENCY_COLORS } from '../types';
import { PERSONA_FOCUS, personaOptionLabel, sortPersonas } from '../constants/persona';

interface Props {
  trigger: ClassifiedTrigger | null;
  firms: EnrichedFirm[];
  selectedFirmIndex: number;
  onFirmChange: (index: number) => void;
  persona: PersonaType | null;
  onPersonaChange: (persona: PersonaType) => void;
  vendorDescription: string;
  onVendorDescriptionChange: (value: string) => void;
  onGenerate: () => void;
  generating: boolean;
  enriching: boolean;
  sequenceStale: boolean;
  staleReasons: string[];
  hasSequence: boolean;
}

const VENDOR_MAX = 400;

export default function TriggerDetail({
  trigger,
  firms,
  selectedFirmIndex,
  onFirmChange,
  persona,
  onPersonaChange,
  vendorDescription,
  onVendorDescriptionChange,
  onGenerate,
  generating,
  enriching,
  sequenceStale,
  staleReasons,
  hasSequence,
}: Props) {
  if (!trigger) {
    return (
      <div className="empty-state">
        <p>Select a trigger from the feed to view regulatory detail and generate a play.</p>
      </div>
    );
  }

  const canGenerate = vendorDescription.trim().length >= 20 && !generating;
  const recommended = trigger.buyer_personas;
  const primaryPersona = recommended[0];
  const activePersona = persona ?? primaryPersona ?? 'CCO';
  const personaOptions = sortPersonas(recommended);

  return (
    <div className="stack">
      <h2 className="detail-heading">{trigger.trigger_name}</h2>

      <div className="detail-row">
        <span
          className="feed-badge"
          style={{ background: URGENCY_COLORS[trigger.urgency] }}
        >
          {trigger.urgency}
        </span>
        <span className="detail-text" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          {(trigger.confidence * 100).toFixed(0)}% confidence
        </span>
      </div>

      <Section label="Regulatory basis">
        <p className="detail-text">{trigger.regulatory_basis}</p>
      </Section>

      <Section label="Affected firm types">
        <p className="detail-text">{trigger.affected_firm_types.join(', ')}</p>
      </Section>

      <Section label="Recommended persona">
        <p className="detail-text">
          {primaryPersona ? PERSONA_LABELS[primaryPersona] : '—'}
          {primaryPersona && activePersona === primaryPersona && (
            <span className="auto-tag"> (selected)</span>
          )}
        </p>
        {recommended.length > 1 && (
          <p className="detail-summary">
            Also relevant:{' '}
            {recommended
              .slice(1)
              .map((p) => PERSONA_LABELS[p])
              .join(', ')}
          </p>
        )}
      </Section>

      <Section label="Persona">
        <select
          id="persona-select"
          value={activePersona}
          onChange={(e) => onPersonaChange(e.target.value as PersonaType)}
          className="select"
          aria-label="Buyer persona"
          aria-describedby="persona-focus-hint"
        >
          {personaOptions.map((p) => (
            <option key={p} value={p}>
              {personaOptionLabel(p, recommended)}
            </option>
          ))}
        </select>
        <p id="persona-focus-hint" className="detail-summary persona-focus-hint">
          Email angle: {PERSONA_FOCUS[activePersona]}
        </p>
      </Section>

      {firms.length > 0 && (
        <Section label="Target firm (Unify ranked)">
          <select
            id="firm-select"
            value={selectedFirmIndex}
            onChange={(e) => onFirmChange(Number(e.target.value))}
            className="select"
            aria-label="Target firm"
            disabled={enriching}
          >
            {firms.map((f, i) => (
              <option key={`${f.frn}-${i}`} value={i}>
                {formatFirmOption(f, i === 0)}
              </option>
            ))}
          </select>
          {firms[selectedFirmIndex] && (
            <FirmIntelSummary firm={firms[selectedFirmIndex]} isTopPick={selectedFirmIndex === 0} />
          )}
        </Section>
      )}

      <Section label="Publication">
        <a href={trigger.url} target="_blank" rel="noreferrer" className="detail-link">
          {trigger.title}
        </a>
        <p className="detail-summary">{trigger.summary}</p>
      </Section>

      <Section label="Vendor description">
        <textarea
          id="vendor-desc"
          value={vendorDescription}
          onChange={(e) => onVendorDescriptionChange(e.target.value.slice(0, VENDOR_MAX))}
          placeholder="Describe your compliance product (min 20 characters)…"
          rows={4}
          className="textarea"
          aria-describedby="vendor-char-count"
        />
        <div id="vendor-char-count" className="char-count">
          {vendorDescription.length}/{VENDOR_MAX}
        </div>
      </Section>

      {sequenceStale && (
        <div className="callout callout--stale" role="status">
          <strong>Settings changed</strong> — emails still reflect the last generation.
          <ul className="stale-reasons">
            {staleReasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
          Regenerate to rewrite all 3 emails for the new persona/firm.
        </div>
      )}

      <button
        type="button"
        className={`btn btn-primary${sequenceStale ? ' btn-primary--pulse' : ''}`}
        onClick={onGenerate}
        disabled={!canGenerate}
        aria-busy={generating}
      >
        {generating ? (
          <>
            <span className="spinner" aria-hidden /> Generating…
          </>
        ) : sequenceStale || hasSequence ? (
          'Regenerate Play'
        ) : (
          'Generate Play'
        )}
      </button>
    </div>
  );
}

function formatFirmOption(f: EnrichedFirm, isTop: boolean): string {
  const prefix = isTop ? '★ ' : '';
  const score = `${f.intent_score}/100`;
  const enrich =
    f.enrichment?.source === 'found'
      ? ' · Unify'
      : f.domain
        ? ''
        : ' · no domain';
  return `${prefix}${f.name} (${score}${enrich}) — ${f.firm_type}`;
}

function FirmIntelSummary({ firm, isTopPick }: { firm: EnrichedFirm; isTopPick: boolean }) {
  return (
    <div className="firm-intel-summary" title={firm.score_breakdown.join('\n')}>
      {isTopPick && <span className="unify-priority-badge">Unify priority</span>}
      <span className="intent-inline">{firm.intent_score}/100 · {firm.intent_priority}</span>
      {firm.enrichment?.industry && (
        <span className="unify-chip">{firm.enrichment.industry}</span>
      )}
      {firm.enrichment?.employee_count !== undefined && (
        <span className="unify-chip">~{firm.enrichment.employee_count.toLocaleString()} emp</span>
      )}
      {firm.enrichment?.source === 'found' && (
        <span className="unify-chip unify-chip--ok">Enriched</span>
      )}
      {!firm.domain && <span className="unify-chip unify-chip--warn">No domain</span>}
    </div>
  );
}

function Section({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="detail-section">
      <div className="detail-label">{label}</div>
      {children}
    </div>
  );
}
