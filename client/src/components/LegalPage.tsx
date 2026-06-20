import { LEGAL_DOCS, type LegalDocId } from '../content/legal';

interface Props {
  docId: LegalDocId;
  onClose: () => void;
}

export default function LegalPage({ docId, onClose }: Props) {
  const doc = LEGAL_DOCS[docId];

  return (
    <div className="legal-overlay" role="dialog" aria-modal="true" aria-labelledby="legal-title">
      <div className="legal-panel">
        <header className="legal-header">
          <div>
            <h1 id="legal-title" className="legal-title">
              {doc.title}
            </h1>
            <p className="legal-meta">Last updated: {doc.updated}</p>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            Close
          </button>
        </header>

        <p className="legal-summary">{doc.summary}</p>

        <div className="legal-body">
          {doc.sections.map((section) => (
            <section key={section.heading} className="legal-section">
              <h2 className="legal-section-title">{section.heading}</h2>
              {section.paragraphs.map((p) => (
                <p key={p.slice(0, 40)} className="legal-p">
                  {p}
                </p>
              ))}
              {section.list && (
                <ul className="legal-list">
                  {section.list.map((item) => (
                    <li key={item.slice(0, 48)}>{item}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        <footer className="legal-footer-note">
          This document describes the Mandate hackathon prototype as implemented in source code.
          It does not create contractual obligations beyond the Terms of Service for your deployment.
        </footer>
      </div>
    </div>
  );
}
