import type { EnrichedFirm, OutboundSequence } from '../types';

interface Props {
  firm: EnrichedFirm | null;
  sequence: OutboundSequence | null;
  enriching?: boolean;
}

const PRIORITY_COLORS: Record<string, string> = {
  HIGH: '#DC2626',
  MEDIUM: '#D97706',
  LOW: '#6B7280',
};

export default function UnifyIntelPanel({ firm, sequence, enriching = false }: Props) {
  const enrichment = sequence?.enrichment ?? firm?.enrichment ?? null;
  const score = sequence?.intent_score ?? firm?.intent_score;
  const priority = sequence?.intent_priority ?? firm?.intent_priority;
  const breakdown = firm?.score_breakdown ?? [];
  const intelBrief = sequence?.intel_brief;
  const sync = sequence?.unify_sync;

  if (!firm && !sequence) {
    return (
      <div className="unify-panel unify-panel--empty">
        <p className="detail-summary">Select a trigger to rank firms via Unify Compliance Intent.</p>
      </div>
    );
  }

  if (enriching) {
    return (
      <div className="unify-panel" role="status">
        <div className="unify-panel__header">
          <span className="unify-badge">Unify</span>
          <strong>Compliance Intent</strong>
        </div>
        <p className="detail-summary">
          <span className="spinner" aria-hidden /> Enriching cohort via Unify…
        </p>
      </div>
    );
  }

  return (
    <div className="unify-panel">
      <div className="unify-panel__header">
        <span className="unify-badge">Unify</span>
        <strong>Compliance Intent Brief</strong>
        {priority && score !== undefined && (
          <span
            className="intent-score-badge"
            style={{ background: PRIORITY_COLORS[priority] ?? PRIORITY_COLORS.LOW }}
            title={breakdown.join('\n')}
          >
            {score}/100 · {priority}
          </span>
        )}
      </div>

      {firm && (
        <div className="unify-panel__firm">
          <span className="unify-panel__firm-name">{firm.name}</span>
          {firm.domain && <span className="unify-chip">{firm.domain}</span>}
          {enrichment?.source === 'found' && (
            <span className="unify-chip unify-chip--ok">Unify enriched</span>
          )}
          {enrichment?.source === 'upserted' && (
            <span className="unify-chip unify-chip--ok">Synced to Unify</span>
          )}
          {enrichment?.source === 'skipped' && firm.domain && (
            <span className="unify-chip">Limited data</span>
          )}
          {!firm.domain && <span className="unify-chip unify-chip--warn">No domain</span>}
        </div>
      )}

      {enrichment && enrichment.source !== 'skipped' && (
        <dl className="unify-facts">
          {enrichment.industry && (
            <>
              <dt>Industry</dt>
              <dd>{enrichment.industry}</dd>
            </>
          )}
          {enrichment.employee_count !== undefined && (
            <>
              <dt>Employees</dt>
              <dd>~{enrichment.employee_count.toLocaleString()}</dd>
            </>
          )}
          {enrichment.last_website_activity_at && (
            <>
              <dt>Web activity</dt>
              <dd>{formatActivity(enrichment.last_website_activity_at)}</dd>
            </>
          )}
        </dl>
      )}

      {breakdown.length > 0 && (
        <details className="unify-breakdown">
          <summary>Score breakdown</summary>
          <ul>
            {breakdown.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </details>
      )}

      {intelBrief && (
        <details className="unify-brief" open={!sequence?.steps?.length}>
          <summary>Full intel brief (pushed to Zero Task 0)</summary>
          <pre className="unify-brief__text">{intelBrief}</pre>
        </details>
      )}

      {sync?.synced && (
        <p className="unify-sync-status" role="status">
          Synced to Unify
          {sync.company_id && ` · company ${sync.company_id.slice(0, 8)}…`}
        </p>
      )}
    </div>
  );
}

function formatActivity(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const days = Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24));
  return days <= 0 ? 'Today' : `${days} day${days === 1 ? '' : 's'} ago`;
}
