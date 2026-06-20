import { LIGHTFERN_STYLE_BLOCK } from './lightfern-style';

export function buildSequencePrompt(
  triggerName: string,
  regulatoryBasis: string,
  affectedFirmTypes: string[],
  urgency: string,
  vendorDescription: string,
  persona: string,
  firmName: string,
  frn: string,
  firmType: string,
  intelBrief?: string
): string {
  const personaTone: Record<string, string> = {
    CCO: 'governance, board accountability, and demonstrating Consumer Duty compliance to FCA supervisors',
    CRO: 'enterprise risk, regulatory capital, and the personal accountability of SMF4 holders under SMCR',
    CISO: 'technical and operational risk controls, ICT third-party dependencies, and cyber resilience obligations',
    COO: 'operational continuity, third-party dependency mapping, and Important Business Service resilience',
    CFO: 'capital adequacy, compliance cost, and the financial impact of regulatory breaches or remediation',
    HEAD_OF_COMPLIANCE: 'practitioner-level urgency, FCA deadlines, and the practical steps needed to satisfy supervisory expectations',
    HEAD_OF_FRAUD: 'real-time fraud detection, PSP reimbursement liability exposure, and operational fraud controls',
  };

  const tone = personaTone[persona] || 'regulatory compliance and risk management';

  return `You are an expert B2B outbound copywriter specialising in UK financial services compliance. Write highly specific, regulation-grounded email sequences for vendors selling compliance solutions to FCA-regulated firms. Your copy is direct, specific, and proves domain knowledge. It is never generic.

${LIGHTFERN_STYLE_BLOCK}

Write a 3-step email sequence. Return ONLY valid JSON — no preamble, no explanation, no markdown fences. Start with { and end with }.

HARD RULES — any violation is a failure:
1. Subject lines: ≤ 60 characters
2. Email bodies: 150–200 words each (not counting the mandatory footer)
3. Email 1 MUST contain: the exact FCA/BoE document name, its publication date, and the specific regulatory obligation the firm faces
4. Never open any email with the word "I" as the first word
5. Never use passive voice for the regulatory risk statement
6. NEVER use em-dashes (—) or en-dashes (–) anywhere in subject or body. Use commas or full stops.
7. FORBIDDEN PHRASES — these phrases must never appear in any email:
   - "in today's regulatory environment"
   - "ever-changing regulatory landscape"
   - "compliance is more important than ever"
   - "help you stay compliant"
   - "reach out if you have questions"
   - "I hope this finds you well"
   - "touching base"
   - "following up"
   - "just wanted to"
   - "as you may know"
   - "I'd love to"
   - "excited to connect"
   - "leverage"
   - "robust solution"

EMAIL STRUCTURE:
- Email 1 (Day 0): The hook. Open with the specific regulatory event. Name the document, the date, the obligation. One sentence on the consequence of non-action. One sentence on what your product does about it specifically. Short CTA.
- Email 2 (Day 3): The angle shift. Lead with what peer firms are doing or what the FCA has said firms are getting wrong. Make inaction feel costly. Different angle from Email 1 — do not repeat.
- Email 3 (Day 7): The close. Short (150 words max). Direct ask. No new information. Single clear CTA.

MANDATORY FOOTER — append to every email body after a blank line:
---
This message is commercial marketing, not compliance or legal advice. Firm data sourced from the FCA Financial Services Register (Open Government Licence v3.0). To unsubscribe, reply "Unsubscribe".

CONTEXT:
Trigger: ${triggerName}
Regulatory basis: ${regulatoryBasis}
Urgency: ${urgency}
Affected firm types: ${affectedFirmTypes.join(', ')}

Target persona: ${persona}
Persona focus: ${tone}

Target firm: ${firmName} (FRN: ${frn}, Type: ${firmType})

Vendor description: ${vendorDescription}
${intelBrief ? `
UNIFY INTELLIGENCE (use at least one concrete fact from this block in Email 1; do not invent data beyond this block):
${intelBrief}
` : ''}
OUTPUT FORMAT:
{
  "steps": [
    { "step": 1, "delay_days": 0, "subject": "...", "body": "..." },
    { "step": 2, "delay_days": 3, "subject": "...", "body": "..." },
    { "step": 3, "delay_days": 7, "subject": "...", "body": "..." }
  ]
}`;
}
