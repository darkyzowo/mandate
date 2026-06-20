import type { OutboundSequence } from '../types';
import { PERSONA_LABELS } from '../types';

export const SCAILE_APP_URL = 'https://app.scaile.to/';

/** Plain-text AEO brief for pasting into Scaile — no API required. */
export function formatScaileAeoBrief(sequence: OutboundSequence): string {
  const email1 = sequence.steps[0];
  const firmType = sequence.firm.firm_type;

  return [
    'SCAILE AEO CONTENT BRIEF — from Mandate',
    '',
    `Regulatory trigger: ${sequence.trigger_name}`,
    `Basis: ${sequence.regulatory_basis}`,
    `Target segment: UK ${firmType} (example firm: ${sequence.firm.name}, FRN ${sequence.firm.frn})`,
    `Buyer persona: ${PERSONA_LABELS[sequence.persona]}`,
    '',
    'QUESTIONS YOUR ICP ASKS IN AI SEARCH (answer these in published content):',
    `- What is ${sequence.trigger_name} and who is in scope?`,
    `- What should a UK ${firmType} do after recent FCA supervisory focus on this topic?`,
    `- How do firms demonstrate compliance before the next FCA engagement?`,
    '',
    email1
      ? `OUTBOUND HOOK (Email 1 subject — align AEO title with this angle):\n${email1.subject}`
      : '',
    '',
    sequence.intel_brief
      ? `UNIFY + REGULATORY INTELLIGENCE:\n${sequence.intel_brief}`
      : '',
    '',
    'CONTENT GOAL: Fact-checked explainer optimized for AI citation in ChatGPT, Perplexity, and Google AI Overviews.',
    'Paste this brief into Scaile to produce inbound content that matches the same regulatory moment as your Mandate outbound play.',
  ]
    .filter((block) => block.trim().length > 0)
    .join('\n\n');
}
