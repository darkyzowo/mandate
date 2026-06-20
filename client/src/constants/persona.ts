import type { PersonaType } from '../types';
import { PERSONA_LABELS } from '../types';

/** Mirrors server/prompts/sequence.ts personaTone — used for UI hints only. */
export const PERSONA_FOCUS: Record<PersonaType, string> = {
  CCO: 'Governance, board accountability, and Consumer Duty to FCA supervisors',
  CRO: 'Enterprise risk, regulatory capital, and SMCR/SMF4 accountability',
  CISO: 'Cyber resilience, ICT third-party dependencies, and operational controls',
  COO: 'Operational continuity, third-party mapping, and Important Business Services',
  CFO: 'Capital adequacy, compliance cost, and financial impact of breaches',
  HEAD_OF_COMPLIANCE: 'Practitioner urgency, FCA deadlines, and supervisory expectations',
  HEAD_OF_FRAUD: 'Fraud detection, APP reimbursement liability, and operational controls',
};

export function personaOptionLabel(p: PersonaType, recommended: PersonaType[]): string {
  const base = PERSONA_LABELS[p];
  if (recommended.includes(p) && p === recommended[0]) return `${base} ★ recommended`;
  if (recommended.includes(p)) return `${base} ★`;
  return base;
}

export function sortPersonas(recommended: PersonaType[]): PersonaType[] {
  const all: PersonaType[] = [
    'CCO',
    'CRO',
    'CISO',
    'COO',
    'CFO',
    'HEAD_OF_COMPLIANCE',
    'HEAD_OF_FRAUD',
  ];
  const ordered = [...recommended];
  for (const p of all) {
    if (!ordered.includes(p)) ordered.push(p);
  }
  return ordered;
}
