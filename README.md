# Mandate

Compliance-triggered outbound GTM engine for UK financial services.

**FCA tells you who is in scope. Unify tells you who to call today. Zero is the rep war room. Scaile owns AI-search inbound.**

Built for the [GTM Engineer Hackathon](https://www.scaile.tech/news/gtm-hackathon-munich) — regulatory trigger → ranked outreach → CRM execution → email send → AEO content brief.

## Stack

| Integration | Role |
|-------------|------|
| **BoE / FCA** | Regulatory feed + firm cohort (FCA Register API) |
| **Unify** | Compliance Intent scoring, enrichment, person sync for sequence auto-enroll |
| **LLM** (Anthropic / Cursor SDK) | Trigger classification + 3-step email sequences |
| **Zero CRM** | Rep war room — intel brief task + Day 0/3/7 email tasks + play note |
| **Lightfern** | Copy plain-text emails into Gmail for tone polish |
| **Scaile** | Copy AEO content brief for the same trigger → [app.scaile.to](https://app.scaile.to/) |

## Quick start

```bash
git clone https://github.com/darkyzowo/mandate.git
cd mandate
cp .env.example .env
# Fill in API keys in .env (never commit this file)

npm install
npm run dev
```

- **App:** http://localhost:5173  
- **API:** http://localhost:3001  

## Environment variables

See [`.env.example`](.env.example).

| Variable | Purpose |
|----------|---------|
| `FCA_API_EMAIL` / `FCA_API_KEY` | FCA Register firm lookup |
| `LLM_PROVIDER` + keys | Classification & sequence generation |
| `UNIFY_API_KEY` | Enrichment, intent score, person sync |
| `ZERO_API_KEY` / `ZERO_WORKSPACE_ID` | CRM push |
| `ZERO_DEMO_CONTACT_EMAIL` | Contact for Zero + Unify sync (use a **fresh** inbox for auto-send demos) |

Scaile uses copy-paste only — no API key required.

## Demo flow (3–4 min)

1. **Refresh Regulatory Feed** → classify triggers  
2. Select **Consumer Duty** → firms resolve → **Unify enriches & ranks** cohort  
3. Pick top firm (e.g. **Marsh Ltd**) → **Generate Play**  
4. **Copy AEO brief for Scaile** → paste into [Scaile](https://app.scaile.to/) (inbound)  
5. **Push to Zero** → opens Zero + creates intel brief + 3 email tasks  
6. Unify sequence auto-enrolls contact → **Email 1** in Gmail (Lightfern to polish)

### Pitch line

> "Most outbound is triggered by noise. Mandate is triggered by law. FCA names who's in scope, Unify ranks who to call, Zero runs the rep workflow, and Scaile captures the same moment in AI search."

## Verify integrations

```bash
cd server && npx ts-node verify-live.ts
```

Optional: `DEMO_ALT_EMAIL=you@example.com` to check a second Unify person slot.

## Security

- API keys load from server-side `.env` only — not bundled in the client  
- `.env` is gitignored; use `.env.example` as template  
- Demo contact email is operator-configured  

## License

Hackathon prototype — check with organisers before commercial use.
