import type { LegalDocId } from '../content/legal';

interface Props {
  onOpenLegal: (id: LegalDocId) => void;
}

const LINKS: { id: LegalDocId; label: string }[] = [
  { id: 'privacy', label: 'Privacy Policy' },
  { id: 'terms', label: 'Terms of Service' },
  { id: 'compliance', label: 'Compliance Notice' },
  { id: 'security', label: 'Security Overview' },
];

export default function Footer({ onOpenLegal }: Props) {
  return (
    <footer className="app-footer">
      <p className="footer-attribution">
        Firm data sourced from the FCA Financial Services Register (
        <a
          href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/"
          target="_blank"
          rel="noreferrer"
          className="footer-link"
        >
          Open Government Licence v3.0
        </a>
        ). Generated copy is commercial marketing, not compliance or legal advice.
      </p>
      <nav className="footer-nav" aria-label="Legal and compliance">
        {LINKS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            className="footer-nav-link"
            onClick={() => onOpenLegal(id)}
          >
            {label}
          </button>
        ))}
      </nav>
      <p className="footer-copy">© {new Date().getFullYear()} Mandate — hackathon prototype</p>
    </footer>
  );
}
