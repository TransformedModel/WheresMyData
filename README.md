# Where's My Data? — India Cybersecurity Breach Tracker (2026+)

An open-source, automated, JSON-schema-validated public tracker documenting confirmed cybersecurity breaches across India and actively monitoring unconfirmed threat-actor claims since **January 2026** (inspired by `leaklah.sg`).

## Key Capabilities

- **Automated Multi-Source Ingestion (`pipeline/`)**: Scheduled every 4 hours via GitHub Actions (`.github/workflows/auto-ingest.yml`) collecting:
  - **BSE/NSE SEBI LODR Reg 30** corporate cybersecurity disclosures (`pipeline/collectors/nseBse.ts`)
  - **Indian & Global Infosec RSS** newsrooms + targeted Google News India queries (`pipeline/collectors/newsRss.ts`)
  - **`ransomware.live` India (`IN`)** extortion claims (`pipeline/collectors/ransomwareLive.ts`)
- **Active Unconfirmed-Claim Monitoring & Auto-Removal (`pipeline/monitorClaims.ts`)**:
  - Uncorroborated ransomware claims are clearly labeled **⚠ Not Yet Confirmed** with an inline disclaimer and excluded from confirmed KPI totals.
  - Every scheduled run re-checks unconfirmed entries against exchange filings and newsrooms—automatically promoting corroborated incidents to **Confirmed** and **removing false/refuted claims** into `data/dismissed.json` (which also prevents re-ingestion).
- **Strict Data Hygiene (`data/schema.json` + `pipeline/validate.ts`)**: Every dataset write and PR is validated against JSON Schema Draft 2020-12 via `ajv`, enforcing mandatory disclaimers on unconfirmed claims, unique IDs, coverage dates, and blocking dark-web/leak-dump URLs.
- **Zero-Backend Static Website (`src/`)**: Pre-rendered Astro site featuring a Breach Explorer with interactive clickable 2026 trend chart, High-Level Analytics (`/analytics/`), per-breach report pages (`/breaches/<id>/`), an India Public Defense Playbook (`/tips/`), and open feeds (`/api/breaches.json`, `/api/stats.json`, `/api/breaches.csv`, `/rss.xml`).

## Local Development

```bash
npm install
npm run validate          # Validate data/breaches.json & data/dismissed.json
npm run ingest:dry        # Dry-run live collectors + active claim monitor
npm run dev               # Start local Astro dev server
npm run build             # Validate & build static site to dist/
```

## Optional GitHub Repository Secrets

The automated pipeline works out-of-the-box with deterministic extraction and free feeds. For richer LLM-grounded summaries and higher threat-feed rate limits, add these optional Secrets in **Settings → Secrets and variables → Actions**:

- `GEMINI_API_KEY` — Enables grounded Gemini 2.5 Flash structured extraction.
- `RANSOMWARE_LIVE_API_KEY` — Uses the free `ransomware.live` PRO API endpoint.
