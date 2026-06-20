import { useState } from 'react';
import type { OutboundSequence, SequenceStep } from '../types';
import { PERSONA_LABELS } from '../types';
import { copyPlainText } from '../utils/clipboard';
import { formatScaileAeoBrief, SCAILE_APP_URL } from '../utils/scaileBrief';

const DEFAULT_DEMO_CONTACT_EMAIL = 'demo@example.com';

interface Props {
  sequence: OutboundSequence | null;
  pushStatus: 'idle' | 'pushing' | 'success' | 'preview';
  pushHint?: string | null;
  demoContactEmail?: string | null;
  zeroAppUrl?: string | null;
  onPush: () => void;
  pushing: boolean;
  sequenceStale?: boolean;
  staleReasons?: string[];
}

/** Plain text only — subject line first for Gmail compose / Lightfern. */
function formatForLightfern(step: SequenceStep): string {
  return `${step.subject}\n\n${step.body}`;
}

function stepDelayInstruction(step: SequenceStep, prevDelayDays: number): string {
  if (step.step === 1) return 'Send immediately (Day 0)';
  const waitDays = step.delay_days - prevDelayDays;
  return `Wait ${waitDays} day${waitDays === 1 ? '' : 's'} after Email ${step.step - 1} (Day ${step.delay_days} from start)`;
}

function formatForZeroSequence(sequence: OutboundSequence, contactEmail: string): string {
  const header = [
    `Zero Sequence — ${sequence.firm.name}`,
    `Contact: ${contactEmail}`,
    `Persona: ${PERSONA_LABELS[sequence.persona]}`,
    '',
    'Paste each block as a separate step in Zero Sequences. Set the delay to match each line.',
    '',
  ].join('\n');

  const blocks = sequence.steps.map((step, index) => {
    const prevDelay = index > 0 ? sequence.steps[index - 1].delay_days : 0;
    const delay = stepDelayInstruction(step, prevDelay);
    return [
      `=== Email ${step.step} — ${delay} ===`,
      `Subject: ${step.subject}`,
      '',
      step.body,
    ].join('\n');
  });

  return `${header}${blocks.join('\n\n')}`;
}

export default function SequencePanel({
  sequence,
  pushStatus,
  pushHint,
  demoContactEmail,
  zeroAppUrl,
  onPush,
  pushing,
  sequenceStale = false,
  staleReasons = [],
}: Props) {
  const [copiedStep, setCopiedStep] = useState<number | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const [copiedScaile, setCopiedScaile] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);

  if (!sequence) {
    return (
      <div className="empty-state">
        <p>Generated sequence appears here after you click “Generate Play”.</p>
        <p>Switch between triggers — your generated plays are saved per trigger.</p>
      </div>
    );
  }

  const contactEmail = demoContactEmail?.trim() || DEFAULT_DEMO_CONTACT_EMAIL;

  const copyEmail = async (step: SequenceStep) => {
    try {
      setCopyError(null);
      await copyPlainText(formatForLightfern(step));
      setCopiedStep(step.step);
      setTimeout(() => setCopiedStep(null), 2000);
    } catch {
      setCopyError('Copy failed — try again or select text manually from the preview box.');
    }
  };

  const copyAllForZero = async () => {
    try {
      setCopyError(null);
      await copyPlainText(formatForZeroSequence(sequence, contactEmail));
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 2000);
    } catch {
      setCopyError('Copy failed — try again.');
    }
  };

  const copyScaileBrief = async () => {
    try {
      setCopyError(null);
      await copyPlainText(formatScaileAeoBrief(sequence));
      setCopiedScaile(true);
      setTimeout(() => setCopiedScaile(false), 2000);
    } catch {
      setCopyError('Copy failed — try again.');
    }
  };

  return (
    <div className="stack">
      <div className="seq-header">
        <h2 className="seq-heading">{sequence.trigger_name}</h2>
        {pushStatus === 'success' && (
          <span className="status-badge status-badge--success">Saved to Zero ✓</span>
        )}
        {pushStatus === 'preview' && (
          <span className="status-badge status-badge--preview">Preview mode</span>
        )}
      </div>

      <div className="seq-meta">
        <div>
          <strong>{sequence.firm.name}</strong> · FRN {sequence.firm.frn}
        </div>
        <div style={{ marginTop: 4, color: 'var(--text-subtle)' }}>
          {PERSONA_LABELS[sequence.persona]} · {sequence.steps.length} emails · Day{' '}
          {sequence.steps.map((s) => s.delay_days).join(' / ')}
        </div>
      </div>

      {sequenceStale && (
        <div className="callout callout--stale" role="status">
          Out of date — {staleReasons.join('; ')}. Regenerate in Configure Play before pushing
          to Zero.
        </div>
      )}

      {pushHint && pushStatus === 'success' && (
        <div className="callout callout--hint callout--war-room" role="status">
          <strong>Zero rep war room ready</strong>
          <p>{pushHint}</p>
          <p className="callout-body">
            Task 0 is your Unify intel brief. Tasks 1–3 are Day 0/3/7 email drafts. Copy into Gmail/Lightfern when due.
          </p>
          {zeroAppUrl && (
            <a href={zeroAppUrl} target="_blank" rel="noreferrer" className="callout-link">
              Open Zero CRM →
            </a>
          )}
        </div>
      )}

      {copyError && (
        <div className="alert-error" role="alert">
          {copyError}
        </div>
      )}

      <div className="callout callout--lightfern">
        <div className="callout-title callout-title--purple">
          <span aria-hidden>✦</span> Polish with Lightfern
        </div>
        <p className="callout-body">
          Copy any email below (plain text, no formatting). Paste into Gmail, then use Lightfern&apos;s
          Inline Composer (<kbd className="kbd">Ctrl+L</kbd>) to adapt tone before sending.
        </p>
        <a
          href="https://lightfern.com/download-extension"
          target="_blank"
          rel="noreferrer"
          className="callout-link"
        >
          Get Lightfern extension →
        </a>
      </div>

      <div className="callout callout--scaile">
        <div className="callout-title callout-title--scaile">
          <span aria-hidden>◇</span> Inbound with Scaile
        </div>
        <p className="callout-body">
          Mandate owns outbound. Scaile produces AEO content for the same regulatory trigger so your
          brand gets cited when prospects ask ChatGPT or Perplexity compliance questions.
        </p>
        <div className="callout-actions">
          <button type="button" className="btn btn-sm btn-scaile" onClick={copyScaileBrief}>
            {copiedScaile ? 'Copied brief ✓' : 'Copy AEO brief for Scaile'}
          </button>
          <a href={SCAILE_APP_URL} target="_blank" rel="noreferrer" className="callout-link">
            Open Scaile →
          </a>
        </div>
      </div>

      <div className="seq-steps">
        {sequence.steps.map((step) => (
          <article key={step.step} className="email-card" aria-label={`Email ${step.step}`}>
            <div className="email-card-header">
              <span className="email-step-label">Email {step.step}</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="email-delay">Day {step.delay_days}</span>
                <button
                  type="button"
                  className="btn btn-sm btn-purple"
                  onClick={() => copyEmail(step)}
                  aria-label={`Copy email ${step.step} as plain text for Lightfern`}
                >
                  {copiedStep === step.step ? 'Copied ✓' : 'Copy for Lightfern'}
                </button>
              </div>
            </div>
            <div className="email-subject">{step.subject}</div>
            <div className="email-body">{step.body}</div>
          </article>
        ))}
      </div>

      <button
        type="button"
        className="btn btn-blue"
        onClick={onPush}
        disabled={pushing || pushStatus === 'success'}
        aria-busy={pushing}
      >
        {pushing ? (
          <>
            <span className="spinner" aria-hidden /> Pushing…
          </>
        ) : pushStatus === 'success' ? (
          'Pushed to Zero ✓'
        ) : (
          'Push to Zero CRM'
        )}
      </button>

      <details className="callout callout--zero zero-guide">
        <summary>Optional: copy emails to Gmail / Lightfern</summary>
        <p className="callout-body">
          Zero Sequences are not required. Push creates a rep war room with intel brief + scheduled tasks.
          Use <strong>Copy for Lightfern</strong> on each email when the task is due.
        </p>
        <button type="button" className="btn btn-sm btn-secondary" onClick={copyAllForZero}>
          {copiedAll ? 'Copied all 3 ✓' : 'Copy all 3 emails'}
        </button>
      </details>
    </div>
  );
}
