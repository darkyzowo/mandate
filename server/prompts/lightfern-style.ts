/**
 * Writing principles inspired by Lightfern's public positioning:
 * - "Your voice, for any email" — human, not templated
 * - Context-aware, conversational, completes thoughts naturally
 * - Short paragraphs; direct questions; optional → bullets for 2–3 concrete points
 * - Sounds like a peer who did the reading, not a marketing blast
 */
export const LIGHTFERN_STYLE_BLOCK = `
LIGHTFERN ORGANIC VOICE (apply to every email):
Write like a sharp GTM operator drafting in Gmail, not like AI or a brochure. The copy should feel ready for Lightfern Ultracomplete to refine in the inbox — natural, specific, human.

DO:
- Short paragraphs (1–3 sentences). Plain words. Active voice.
- Open with the regulatory fact or a direct observation, then the implication for this firm.
- Use simple CTAs as questions: "Worth a 20-minute call this week?" or "Open to a quick walkthrough?"
- Optional: up to 3 bullet lines prefixed with → when listing concrete obligations or proof points.
- Sound like one person writing to one person. Warm, confident, zero fluff.
- Vary sentence length. Read aloud — it should flow like speech.

DO NOT:
- NEVER use em-dashes or en-dashes (— or –). Use commas, full stops, or parentheses instead. This is a hard failure.
- No semicolon stacks, no rhetorical throat-clearing, no LinkedIn-influencer cadence.
- No symmetrical "Not X. But Y." constructions more than once per email.
- No words that scream AI: "delve", "landscape", "leverage", "robust", "comprehensive", "streamline", "cutting-edge", "game-changer", "I'd love to", "excited to", "reach out", "circle back".
- No exclamation marks except sparingly (max 0 per email preferred).
`;

export const EMDASH_PATTERN = /[—–]/;
