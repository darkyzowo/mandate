export type LegalDocId = 'privacy' | 'terms' | 'compliance' | 'security';

export interface LegalSection {
  heading: string;
  paragraphs: string[];
  list?: string[];
}

export interface LegalDocument {
  id: LegalDocId;
  title: string;
  updated: string;
  summary: string;
  sections: LegalSection[];
}

/** Factual descriptions only — no certifications or claims this demo does not support. */
export const LEGAL_DOCS: Record<LegalDocId, LegalDocument> = {
  privacy: {
    id: 'privacy',
    title: 'Privacy Policy',
    updated: '20 June 2026',
    summary:
      'How this Mandate deployment handles information when you run the application locally or on a host you control.',
    sections: [
      {
        heading: 'Scope',
        paragraphs: [
          'Mandate is an open-source-style hackathon prototype for compliance-triggered outbound workflows. It does not provide hosted multi-tenant SaaS accounts. The operator of each deployment (typically you, running the app on your machine or infrastructure) controls the environment and third-party credentials.',
          'This policy describes data flows in the software as built — not a commercial privacy programme unless your organisation separately implements one.',
        ],
      },
      {
        heading: 'Information the application processes',
        paragraphs: [
          'When you use Mandate, the following categories of data may be processed:',
        ],
        list: [
          'Regulatory feed items (titles, summaries, URLs, dates) from public sources such as the Bank of England RSS feed and bundled seed data.',
          'Firm records retrieved from the FCA Financial Services Register API (firm name, FRN, firm type, and related register fields).',
          'Content you enter in the UI (for example, vendor product descriptions and persona selections).',
          'Generated outbound email sequences produced by the configured large-language-model (LLM) provider.',
          'CRM records created when you choose “Push to Zero CRM” (company, contact, tasks, notes) via the Zero API using your API key.',
        ],
      },
      {
        heading: 'Third-party services',
        paragraphs: [
          'Depending on your configuration (.env), data may be sent to:',
        ],
        list: [
          'FCA Financial Services Register API (register.fca.org.uk) — firm lookup.',
          'Anthropic API and/or Cursor SDK — classification and sequence generation when LLM_PROVIDER is set accordingly.',
          'Zero CRM (api.zero.inc) — optional CRM push.',
          'Unify Data API (api.unifygtm.com) — optional enrichment when configured.',
          'Public regulatory RSS/HTTP endpoints configured in the server code.',
        ],
      },
      {
        heading: 'Storage and retention',
        paragraphs: [
          'Mandate does not include a built-in user database. Session state lives in your browser while the UI is open. The server may write generated sequences to local files (for example data/demo-sequence.json) during development or testing.',
          'API keys and secrets are read from environment variables on the server — they are not displayed in the UI. You are responsible for securing your .env file and not committing secrets to version control.',
          'Data retained in Zero CRM, your LLM provider account, or other integrated services is governed by those providers’ policies and your workspace settings.',
        ],
      },
      {
        heading: 'Your responsibilities',
        paragraphs: [
          'If you use Mandate to contact real individuals or firms, you must comply with applicable law (including UK GDPR / Data Protection Act 2018, PECR, and sector marketing rules) and your organisation’s policies. Mandate does not verify consent or suppression lists for you.',
        ],
      },
      {
        heading: 'Contact',
        paragraphs: [
          'This prototype has no central data controller. Questions about a specific deployment should be directed to the team or organisation operating that instance.',
        ],
      },
    ],
  },

  terms: {
    id: 'terms',
    title: 'Terms of Service',
    updated: '20 June 2026',
    summary: 'Conditions for using this demonstration tool.',
    sections: [
      {
        heading: 'Acceptance',
        paragraphs: [
          'By running or using Mandate, you agree to these terms. If you do not agree, do not use the software.',
        ],
      },
      {
        heading: 'Nature of the service',
        paragraphs: [
          'Mandate is provided as a hackathon / proof-of-concept tool “as is” for evaluating compliance-triggered outbound workflows. It is not a production-grade sales engagement platform, legal research system, or regulated financial advice service.',
        ],
      },
      {
        heading: 'No warranty',
        paragraphs: [
          'The software is provided without warranties of any kind, express or implied, including accuracy of classifications, firm matching, or generated email copy. Regulatory feeds, LLM outputs, and third-party APIs may be incomplete, outdated, or incorrect.',
        ],
      },
      {
        heading: 'Limitation of liability',
        paragraphs: [
          'To the fullest extent permitted by law, the authors and operators of Mandate are not liable for any loss arising from use of the tool, including mis-sent communications, CRM errors, or reliance on generated content. You use the tool at your own risk.',
        ],
      },
      {
        heading: 'Acceptable use',
        paragraphs: ['You agree not to:'],
        list: [
          'Use Mandate to send unlawful, deceptive, or harassing communications.',
          'Misrepresent generated content as formal legal, compliance, or regulatory advice.',
          'Attempt to bypass API terms of FCA, Zero, Unify, Anthropic, Cursor, or other integrated services.',
          'Commit API keys or personal data to public repositories.',
        ],
      },
      {
        heading: 'Third-party terms',
        paragraphs: [
          'Your use of integrated APIs is subject to each provider’s terms. Mandate is not affiliated with the FCA, Bank of England, Zero CRM, Unify, Anthropic, or Cursor unless explicitly stated by those parties.',
        ],
      },
      {
        heading: 'Changes',
        paragraphs: [
          'These terms may be updated in the repository without notice. Continued use after changes constitutes acceptance of the revised terms for self-hosted deployments.',
        ],
      },
    ],
  },

  compliance: {
    id: 'compliance',
    title: 'Compliance & Regulatory Notice',
    updated: '20 June 2026',
    summary: 'Important limitations on regulatory data and generated outreach.',
    sections: [
      {
        heading: 'Not legal or compliance advice',
        paragraphs: [
          'Mandate generates draft commercial marketing emails based on public regulatory publications and register data. Output is not legal advice, compliance advice, regulatory guidance, or a substitute for professional counsel. Always have qualified reviewers approve outbound copy before sending.',
        ],
      },
      {
        heading: 'FCA Financial Services Register',
        paragraphs: [
          'Firm information is sourced from the FCA Financial Services Register via its public API. Register data is subject to the Open Government Licence v3.0 where applicable. Mandate displays attribution in the application footer.',
          'Register presence does not imply endorsement, suitability as a sales target, or that a firm has a particular compliance gap. You must independently verify firm status and appropriateness of outreach.',
        ],
      },
      {
        heading: 'Regulatory feed classification',
        paragraphs: [
          'Trigger classification uses an LLM to map publications to a demo taxonomy. Classifications include confidence scores and may be wrong. They are intended to prioritise demo workflows, not to determine regulatory obligations.',
        ],
      },
      {
        heading: 'Outbound marketing obligations',
        paragraphs: [
          'If you send emails to UK recipients, you are responsible for compliance with applicable rules, which may include (depending on context) PECR, UK GDPR, FCA financial promotions requirements where relevant, and your firm’s internal policies. Generated emails include a sample unsubscribe line — you must implement lawful opt-out handling in your sending systems.',
        ],
      },
      {
        heading: 'Demo vendor product',
        paragraphs: [
          'Default vendor descriptions (for example “FairView”) are fictional demo placeholders for hackathon presentations unless you replace them with accurate descriptions of a real product you are authorised to market.',
        ],
      },
      {
        heading: 'No regulatory approval',
        paragraphs: [
          'Mandate has not been reviewed, approved, or endorsed by the FCA, PRA, Bank of England, or any government body.',
        ],
      },
    ],
  },

  security: {
    id: 'security',
    title: 'Security Overview',
    updated: '20 June 2026',
    summary: 'How secrets and data are handled in this prototype — not a formal security certification.',
    sections: [
      {
        heading: 'Important disclaimer',
        paragraphs: [
          'This document describes security-relevant behaviour of the Mandate codebase. It is not a SOC 2 report, ISO 27001 statement, penetration test, or compliance certification. Do not rely on it for enterprise procurement decisions without independent assessment.',
        ],
      },
      {
        heading: 'Architecture (as implemented)',
        paragraphs: [
          'Mandate runs as a local Node.js/Express API (default port 3001) and a Vite React frontend (default port 5173). The browser calls the API via a development proxy; there is no built-in end-user authentication layer in the open prototype.',
        ],
      },
      {
        heading: 'Secrets management',
        paragraphs: [
          'Sensitive credentials (FCA API key, LLM/Cursor keys, Zero API key, Unify API key) are loaded from a server-side .env file via dotenv. They are sent only in server-to-server API requests and are not exposed in client-side bundle code.',
          'You should keep .env out of git (.gitignore), rotate keys if exposed, and use least-privilege API keys from each provider.',
        ],
      },
      {
        heading: 'Transport',
        paragraphs: [
          'Local development typically uses HTTP on localhost. If you deploy to a network-accessible host, you should terminate TLS (HTTPS) at your reverse proxy or hosting platform — this is not configured automatically by the repository.',
        ],
      },
      {
        heading: 'Data at rest',
        paragraphs: [
          'The prototype does not encrypt local JSON seed/demo files by default. CRM data stored in Zero is held under Zero’s security model. LLM prompts may be logged by your LLM provider per their policies.',
        ],
      },
      {
        heading: 'Reporting issues',
        paragraphs: [
          'Security concerns for this hackathon project should be reported to the repository maintainers or hackathon team operating your deployment. There is no published bug bounty programme.',
        ],
      },
    ],
  },
};
