# CINOVA — Indian Corporate Identity & Intelligence Platform

**Tagline:** *Decode. Discover. Understand.*

CINOVA is a responsive full-stack web application built for Indian Chartered Accountants, lawyers, founders, and researchers to decode **CINs (Corporate Identification Numbers)** and **LLPINs (LLP Identification Numbers)**, export professional PDF/CSV dossiers, and research companies using source-grounded AI and **CINOVA Copilot**.

---

## Features

### 1. Deterministic CIN & LLPIN Decoder (Works Offline Without AI)
- Bulk multiline input supporting single entries or hundreds of identifiers without freezing the browser.
- Automatically normalizes lowercase values, strips leading/trailing spaces, skips blank lines, and flags duplicate entries (pointing to the first line occurrence).
- Independently validates every segment of a **21-character CIN**:
  1. **Position 1 — Listing Status:** `L` (Listed) or `U` (Unlisted)
  2. **Positions 2–6 — Industry Code:** 5-digit NIC code (with NIC 2004 / NIC 2008 division lookup and historical classification caveat)
  3. **Positions 7–8 — State / UT Code:** 2-letter jurisdiction code (current & historical aliases such as `OR`/`OD`, `TG`/`TS`, `UA`/`UK`/`UR`/`UT`, `DD`, `DN`)
  4. **Positions 9–12 — Incorporation Year:** 4-digit year (`1850` through current year)
  5. **Positions 13–15 — Ownership / Category Code:** `PTC`, `PLC`, `OPC`, `FTC`, `FLC`, `GOI`, `SGC`, `NPL`, `ULL`, `ULT`, `GAP`, `GAT`
  6. **Positions 16–21 — ROC Registration Number:** 6-digit sequential number
- Validates **LLPIN** structure (`AAA-1234`) separately without fabricating state, year, listing status, or ownership metadata.
- Filter (`All`, `Valid`, `Invalid`, `CIN`, `LLPIN`, `Duplicates`), live search, copy identifier/result, formula-safe CSV export, and **multi-page Bulk Decoder PDF** export.

### 2. Company Intelligence & Live Research
- Search by company name or jump directly from any decoded CIN/LLPIN.
- Uses server-side Google Gemini (`gemini-helium` via `@google/genai` Interactions API) with **Google Search grounding** (`url_citation` extraction) when `GEMINI_API_KEY` is configured.
- Includes a transparent **Analyze Supplied Evidence** fallback (with explicit user consent before sending pasted filings) and an **Offline Identity Only** preview so nothing blocks the core decoder.
- Clearly separates verified facts from AI interpretation. Never fabricates financial figures, charts, or directors.
- Renders **Recharts** revenue & profit visualizations **only** when verified numeric points are present.

### 3. CINOVA Copilot (Source-Grounded Corporate Chatbot)
- Company-specific Q&A powered by client-side document chunking and relevance retrieval (`src/lib/research/retrieval.ts`).
- Separate conversation threads per company with a confirmation dialog before switching context.
- Includes suggested prompts, citations beneath answers, copy button, **Add answer to report**, **Clear conversation**, and **Export conversation as PDF**.

### 4. One-Click Client-Side PDF Generation
Powered by `jspdf` and `jspdf-autotable` (runs entirely in the browser for privacy):
- **Bulk Decoder Report:** `CINOVA_Bulk_Decoder_Report_YYYY-MM-DD.pdf`
- **Company Intelligence Dossier:** `CINOVA_<Company>_Company_Report.pdf` (includes optional embedded bar chart and saved Copilot insights)
- **Copilot Transcript:** `CINOVA_<Company>_Copilot_Transcript_YYYY-MM-DD.pdf`

---

## Technology Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4
- **Design System:** [`@devbrock/comic-ui`](https://github.com/devbrock/comic-ui) ([Documentation](https://comic-ui.brockbalducci.com/)) + `lucide-react` + `Bangers` / `Outfit` / `JetBrains Mono`
- **Charts & PDF:** `recharts`, `jspdf`, `jspdf-autotable`
- **AI & Validation:** `@google/genai` (server-side only), `zod`
- **Backend / Deployment:** Express dev/prod server (`server.ts`) + Vercel Serverless API routes (`api/company.ts`, `api/research.ts`, `api/chat.ts`)
- **Testing:** `vitest` and `node:test`

---

## Installation & Local Setup

```bash
npm install
cp .env.example .env
# Optional: Add GEMINI_API_KEY in .env for Company Intelligence & Copilot
npm run dev
```

### Environment Variables

| Variable | Required? | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | Optional (AI features only) | Server-side key for `/api/research` and `/api/chat`. Never exposed to the browser. |
| `APP_URL` | Optional | Public URL of the deployed app. |

---

## Running Tests

```bash
# Vitest suite
npm test

# TypeScript type-check
npm run lint

# Fast node:test runner
npx --yes tsx --test src/tests/validation.node.test.ts
```

---

## Deploying to Vercel

1. Push the repository to GitHub and import it into Vercel.
2. Add `GEMINI_API_KEY` under **Project Settings → Environment Variables**.
3. `vercel.json` routes `/api/*` to the serverless functions in `api/` and all SPA paths to `index.html`.
4. Build command: `npm run build` · Output directory: `dist`.

---

## Known Limitations & Research Notes

- **Format Check ≠ MCA Verification:** Structural validation checks documented CIN/LLPIN syntax and lookup tables. It does not confirm active registration status on the official MCA portal.
- **NIC Classification Shifts:** MCA stores the NIC code assigned at incorporation (frequently NIC 2004 or NIC 2008, or legacy tables). Divisions shifted across revisions (e.g., `70` meant Real Estate in NIC 2004 vs. Management Consultancy in NIC 2008; `72` shifted from Computer activities to Scientific R&D).
- **Historical State Aliases:** Legacy filings retain earlier codes (`OR`, `TG`, `UA`, `DD`, `DN`). CINOVA recognizes them with an informational note.
- **Prompt Injection Defense:** Retrieved documents and user-supplied evidence are wrapped inside `<untrusted_source_data>` tags and treated strictly as passive evidence, never system instructions.

## Design System Attribution

CINOVA uses the official [`@devbrock/comic-ui`](https://github.com/devbrock/comic-ui) React component library (by Brock Balducci) with `@source` scanning in Tailwind CSS v4 and its stylesheet imported via `@import "@devbrock/comic-ui/styles.css";`.
