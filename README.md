# Mandate

Compliance-triggered outbound GTM engine for UK financial services.

**FCA tells you who is in scope. Unify tells you who to call today. Zero is the rep war room.**

## Stack

- **Regulatory feed** — Bank of England RSS + seed triggers, LLM classification
- **Firm cohort** — FCA Financial Services Register API
- **Unify** — Compliance Intent scoring, company enrichment, person sync for sequence auto-enroll
- **LLM** — Anthropic or Cursor SDK for 3-step email sequences
- **Zero CRM** — Intel brief task + Day 0/3/7 email tasks + play note
- **Lightfern** — Copy plain-text emails into Gmail for tone polish

## Quick start

```bash
cp .env.example .env
# Fill in API keys in .env (never commit this file)

npm install
npm run dev
```

- App: http://localhost:5173  
- API: http://localhost:3001  

## Environment variables

See [`.env.example`](.env.example). Required for full demo:

| Variable | Purpose |
|----------|---------|
| `FCA_API_EMAIL` / `FCA_API_KEY` | FCA Register firm lookup |
| `LLM_PROVIDER` + keys | Classification & sequence generation |
| `UNIFY_API_KEY` | Enrichment, intent score, person sync |
| `ZERO_API_KEY` / `ZERO_WORKSPACE_ID` | CRM push |
| `ZERO_DEMO_CONTACT_EMAIL` | Contact for Zero + Unify sync (use a fresh inbox for auto-send demos) |

## Demo flow

1. **Refresh Regulatory Feed** → classify triggers  
2. Select **Consumer Duty** → firms resolve → **Unify enriches & ranks** cohort  
3. Pick top firm (e.g. Marsh Ltd) → **Generate Play**  
4. **Push to Zero** → intel brief + 3 scheduled email tasks  
5. Unify sequence (configured in Unify UI) auto-enrolls synced person → Email 1 via Gmail  

## Verify integrations (local)

```bash
cd server && npx ts-node verify-live.ts
```

Optional: `DEMO_ALT_EMAIL=you@example.com` to check a second Unify person slot.

## Security

- All API keys load from server-side `.env` only — not bundled in the client  
- `.env` is gitignored; use `.env.example` as template  
- Demo contact email is operator-configured; no PII is stored by Mandate beyond what you push to Zero/Unify  

## License

Hackathon prototype — check with organisers before commercial use.
