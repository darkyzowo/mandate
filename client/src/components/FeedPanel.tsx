import type { ClassifiedTrigger } from '../types';
import { URGENCY_COLORS } from '../types';

interface Props {
  triggers: ClassifiedTrigger[];
  selectedId: string | null;
  generatedIds: Set<string>;
  onSelect: (trigger: ClassifiedTrigger) => void;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function sourceLabel(source: string) {
  if (source === 'BOE_PRA') return 'BoE/PRA';
  if (source === 'FCA') return 'FCA';
  return 'Seed';
}

export default function FeedPanel({ triggers, selectedId, generatedIds, onSelect }: Props) {
  if (triggers.length === 0) {
    return (
      <div className="empty-state">
        <p>No classified triggers yet.</p>
        <p>Click “Refresh Regulatory Feed” to fetch and classify publications.</p>
      </div>
    );
  }

  return (
    <div className="feed-list" role="listbox" aria-label="Regulatory triggers">
      {triggers.map((t) => {
        const selected = t.id === selectedId;
        const hasPlay = generatedIds.has(t.id);
        return (
          <button
            key={t.id}
            type="button"
            role="option"
            aria-selected={selected}
            onClick={() => onSelect(t)}
            className={`feed-item${selected ? ' feed-item--selected' : ''}`}
          >
            <span
              className="feed-badge"
              style={{ background: URGENCY_COLORS[t.urgency] }}
              aria-label={`Urgency: ${t.urgency}`}
            >
              {t.urgency}
            </span>
            <div className="feed-body">
              <div className="feed-name-row">
                <span className="feed-name">{t.trigger_name}</span>
                {hasPlay && <span className="feed-play-badge">Play ready</span>}
              </div>
              <div className="feed-meta">
                {formatDate(t.date)} · {sourceLabel(t.source)}
              </div>
              <div className="feed-title" title={t.title}>
                {t.title}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
