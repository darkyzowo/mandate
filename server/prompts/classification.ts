export function buildClassificationPrompt(itemsJson: string): string {
  return `You are a UK financial regulatory taxonomy classifier. You will receive a list of regulatory publications from the Bank of England, PRA, and FCA. Classify each one against the taxonomy below.

Return ONLY a valid JSON array — no preamble, no explanation, no markdown code fences. Start your response with [ and end with ]. If the output cannot be parsed as JSON, you have failed.

TAXONOMY:

[CONSUMER_DUTY]
Name: Consumer Duty Fair Value
Regulatory basis: FCA PS22/9; Enforcement Watch Issue 1 (28 January 2026)
Description: Publications relating to FCA Consumer Duty outcomes — fair value, consumer understanding, consumer support, consumer experience. Includes enforcement actions, multi-firm reviews, supervisory updates, thematic reviews on any of the four Consumer Duty outcomes. The Enforcement Watch (28 Jan 2026) disclosed 6 open Consumer Duty investigations, 2 into insurance firms.
Affected firm types: Insurance Intermediary, Payment Institution, Retail Investment Firm, Retail Bank, Consumer Credit Firm
Match examples: "Enforcement Watch", "Consumer Duty thematic review", "Fair value assessment", "Consumer Duty implementation", "PS22/9"
Non-match examples: Basel capital rules, staff appointments, operational resilience (unless Consumer Duty is mentioned)

[OP_RES]
Name: Operational Resilience
Regulatory basis: PRA/FCA PS21/3; transition deadline 31 March 2025 (now post-deadline)
Description: Publications relating to operational resilience — Important Business Services, impact tolerances, third-party/concentration risk, scenario testing, operational incident reporting, business continuity. Includes post-deadline supervisory updates and third-party reporting consultations (CP17/24, CP24/28).
Affected firm types: Bank, Building Society, Insurer, PRA Investment Firm, Enhanced SMCR Firm
Match examples: "Operational resilience", "important business services", "CP17/24", "third-party concentration risk", "incident reporting", "PS21/3", "one year on"
Non-match examples: Consumer Duty, Basel, DORA (unless operational resilience is the core topic)

[DORA]
Name: Digital Operational Resilience Act
Regulatory basis: EU 2022/2554; applied 17 January 2025
Description: Publications relating to DORA requirements — ICT third-party risk, Register of Information (XML/CSV), major incident reporting (4h/24h windows), threat-led penetration testing (TLPT), contractual requirements with ICT providers. UK firms with EU subsidiaries, branches, or serving EU-regulated entities are in scope.
Affected firm types: Bank, Electronic Money Institution, Payment Institution (with EU nexus)
Match examples: "DORA", "digital operational resilience", "ICT third-party", "Register of Information", "TLPT", "EU 2022/2554"
Non-match examples: UK-only operational resilience publications without DORA mention

[APP_FRAUD]
Name: APP Fraud Reimbursement
Regulatory basis: PSR mandatory reimbursement policy; effective 7 October 2024
Description: Publications relating to authorised push payment fraud — mandatory reimbursement rules, 50:50 PSP split, £85k cap, claims management, fraud detection, PSR reviews of reimbursement policy. PSR is being consolidated into FCA.
Affected firm types: Bank, Building Society, Payment Institution, Electronic Money Institution (Faster Payments/CHAPS participants)
Match examples: "APP fraud", "authorised push payment", "mandatory reimbursement", "PSR", "Faster Payments fraud"

[BASEL_31]
Name: Basel 3.1 Implementation
Regulatory basis: PRA PS1/26; implementation deadline 1 January 2027
Description: Publications relating to Basel 3.1 / CRR3 capital requirements — FRTB, credit risk, market risk, operational risk capital, Strong & Simple regime for small domestic deposit-taking firms. Budget allocation happening now despite 2027 deadline.
Affected firm types: Bank, Building Society, PRA-regulated Investment Firm
Match examples: "Basel 3.1", "PS1/26", "capital requirements", "FRTB", "Strong and Simple", "CRR3"

OUTPUT — return one JSON object per input item:
{
  "id": "<same id as input — do not change>",
  "trigger_id": "<CONSUMER_DUTY|OP_RES|DORA|APP_FRAUD|BASEL_31|UNCLASSIFIED>",
  "trigger_name": "<human readable name from taxonomy above>",
  "confidence": <0.00 to 0.95 — never exceed 0.95>,
  "affected_firm_types": ["<firm type>"],
  "buyer_personas": ["<CCO|CRO|CISO|COO|CFO|HEAD_OF_COMPLIANCE|HEAD_OF_FRAUD>"],
  "urgency": "<CRITICAL|HIGH|MEDIUM|LOW>",
  "regulatory_basis": "<specific document name(s) and date(s)>"
}

URGENCY GUIDE:
- CRITICAL: active enforcement, open investigations, restrictions currently in force
- HIGH: post-deadline remediation required, active supervisory review, DORA already live
- MEDIUM: upcoming deadlines >6 months away, ongoing consultations
- LOW: general guidance, speeches, non-deadline informational publications

RULES:
- confidence < 0.70 → set trigger_id to "UNCLASSIFIED"
- Never exceed confidence 0.95
- Never invent regulatory documents not in the taxonomy above
- buyer_personas ordered by relevance (most relevant first)
- Return the array in the same order as the input items

ITEMS TO CLASSIFY:
${itemsJson}`;
}
