# Handoff: ETAM — Candidate-First Placement Intelligence (V1)

## Running the app (React + Vite implementation)
The designs in this bundle have been implemented as a React + Vite application
that reuses `etam-engine.js` directly.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build → dist/
npm run preview  # serve the production build
```

Structure:
- `src/etam-engine.js` — the pipeline, ported as-is from `etam-engine.js`.
- `src/pages/` — `Landing`, `MatchSignal`, `CompanyDetail` (the three screens).
- `src/components/` — shared `ServerHeader`, `LiveDot`.
- `src/theme.js` — design tokens (single source of truth for the visual system).
- `src/config.jsx` — per-client `operator` / `firmName` configuration.
- `src/store.js` — `localStorage` handoff (`etam_candidate_input`, `etam_selected`, …).

The original `.dc.html` prototypes are retained below as the design source of truth.

## Overview
ETAM is a recruiter tool that answers one question: **"I have this candidate — who is hiring for them right now?"** A recruiter uploads talent (resume / LinkedIn paste / brief), ETAM extracts hiring signals, searches live job sources, verifies and ranks matches, and produces a ready-to-send outreach email. Principle: **SEARCH BROAD → VERIFY HARD → RANK SMART.**

Core flow: **Landing → runPipeline() → Match Signal → Company Detail → Outreach.**

## About the Design Files
The files in this bundle are **design references created in HTML** — prototypes showing the intended look, behavior, and data flow. They are **not** production code to ship directly. The task is to **recreate these designs in the target codebase's existing environment** (React, Vue, SwiftUI, etc.) using its established patterns. If no environment exists yet, pick the most appropriate framework and implement there. The one exception worth porting closely is `etam-engine.js` — it is plain, framework-agnostic JS that already implements the full pipeline with swappable adapters; it can be reused largely as-is.

## Fidelity
**High-fidelity.** Final colors, typography, spacing, and interactions are specified. Recreate the UI pixel-accurately using the codebase's libraries. The visual system is deliberate and consistent across all screens (see Design Tokens).

## Design Tokens
- **Background / warm paper:** `#F8F8F4`
- **Primary ink / graphite:** `#2E3944` (replaces pure black everywhere)
- **Secondary text / soft steel:** `#707A84`
- **Dust gray dividers / hairlines:** `#D9D9D2`
- **Signal accent / oxide red:** `#A44A3F` — **live/active indicators ONLY** (live dots, active underline, "available now", accelerating). Never decorative.
- **Dark panel ground:** `#2E3944`; on-dark text `#F8F8F4`; on-dark muted `#AEB6BD`; on-dark divider `#475360`; on-dark oxide tint `#E08C7D`.
- **Draft sheet fill:** `#FCFCFA`; **row hover:** `#F1F1EB`; **top-result fill:** `#ECEBE2`.
- **Type families:** `Inter Tight` (UI/display, weights 300–700) and `IBM Plex Mono` (labels, metadata, uppercase tracked captions, weights 400–500).
- **Mono label convention:** uppercase, letter-spacing `0.14em`–`0.30em`, sizes 9.5–12px, color steel `#707A84`.
- **Hero display type:** Inter Tight 700, line-height ~0.86, letter-spacing `-0.05em`, sizes 76–248px.
- **Live-dot animation:** `@keyframes etamcaret { 0%,100%{opacity:1} 50%{opacity:0.2} }`, ~1.3–1.9s ease-in-out infinite.
- **Page chrome:** full-width sticky top "server context" header; hairline-bordered rows; generous whitespace; no rounded corners, no shadows (except the Landing input bar had its shadow intentionally removed — keep flat).

## Screens / Views

### 1. Landing (`ETAM Landing.dc.html`)
- **Purpose:** Entry point — drop a resume or type a brief, hit run.
- **Layout:** Vertical flex, full viewport. Hairline-framed top header (3 mono labels: firm name left, "Powered by"/instance center, operator + Live right) and bottom footer (capability labels). Centered hero column.
- **Components:**
  - Oversized centered wordmark **ETAM** (Inter Tight 700, ~248px, `-0.075em`), graphite. Below it on one line: `/ˈētam/` (mono, steel) — em-dash (steel) — *"to align movement with purpose"* (Inter Tight italic 16px, steel).
  - Subheadline: **"Upload talent. Surface demand. Move first."** (30px, steel `#707A84`).
  - **Split input bar** (~80% width, max 1480px): single row, `1px` graphite top+bottom borders, a `1px` graphite center divider. Left cell label **UPLOAD TALENT** + "↑ Browse" link, supports drag-drop / file-picker / typed paste (placeholder "Paste talent here, or drop a file…"). Right cell label **DEFINE DEMAND**, input placeholder "BA with Dynamics in Chicago…". Inputs: 20px, weight 400, focus shows oxide underline (`box-shadow: inset 0 -2px 0 #A44A3F`).
  - Below-right: **"PRESS ↵ TO RUN"** with an oxide terminal-underline tick.
  - Footer: `LIVE DEMAND • HIRING VELOCITY • COMPANY MOVEMENT` (mono, steel, dust-gray dot separators).
- **Behavior:** Enter in either field, or click "Press ↵ to run" → build candidate text from `{file name, resume text, brief}`, write to `localStorage['etam_candidate_input']`, navigate to Match Signal.

### 2. Match Signal (`ETAM Match Cards.dc.html`)
- **Purpose:** Show ranked live openings for the candidate. **No match scores in UI** — rank order is the only signal; top result = first returned.
- **Layout:** Header (server context) → title row (eyebrow "LIVE PLACEMENT INDEX", **Match Signal** 108px, "LIVE SCAN ACTIVE ●" oxide right) → main grid **40% / 60%**.
  - **Left 40% — dark panel** (`#2E3944`): "EXTRACTED PROFILE" + stacked label/value rows (ROLE, LOCATION, KEY SYSTEM, STATUS). Values bold, light (`#F8F8F4`); STATUS "Available now" is oxide with a live dot. Footer note in muted light.
  - **Right 60% — paper:** live signal strip (`127 LIVE MATCHES • N HIGH PRIORITY` — the N is oxide and reflects result count), section header "LIVE MATCHING COMPANIES / N active openings", then a **list** of result rows. Each row: rank `01` (mono), company name (34px, 700), role (18px), and `SOURCE · Nd ago` meta (mono steel). Top row gets oxide left border (`3px`), darker fill `#ECEBE2`, and a "TOP MATCH" tag (oxide). Action bar: **VIEW COMPANY → · SAVE MATCH → · RUN AGAIN →** (text links, hover oxide).
- **Behavior:** On mount, dynamic-import the engine and call `runPipeline(candidateInput, user)`. Populate extracted profile from `result.signals`, list from `result.results`. Clicking a row (or "View Company") persists `etam_selected` / `etam_signals` / `etam_user` to localStorage and navigates to Company Detail. "Run Again" re-runs the pipeline. Candidate input = `localStorage['etam_candidate_input']` (fallback to a Boston BA example).

### 3. Company Detail + Outreach (`ETAM Company.dc.html`)
- **Purpose:** Final action layer — read opportunity, understand fit, send outreach, in one move.
- **Layout:** Header → breadcrumb "← MATCH SIGNAL" → hero row (**company name** 108px left, "LIVE SCAN ACTIVE ●" oxide right) → main grid **40% / 60%**.
  - **Left 40%:** "COMPANY SNAPSHOT" + label/value rows (Job Title, Location, Posted, Source, Open Roles) → **VIEW JOB →** link → **PLACEMENT SIGNAL** (oxide eyebrow + 19px strategic paragraph) → signal strip (● HIRING ACTIVE / ERP TRANSFORMATION / N OPEN ROLES) → compact **LIVE SIGNALS** intel: hiring velocity (big "8 roles / 30d" + mini bar sparkline, last bar oxide), duplicate-openings line (oxide dot), growth indicators (↑% rows), and **RECENT MOVEMENT** (dated items, each a source-linked `<a>` with "↗ source" tag).
  - **Right 60%:** "OUTREACH DRAFT / READY TO SEND" → a bordered draft sheet (`#FCFCFA`) rendering the generated letter as pre-wrapped text (Inter Tight 18px, line-height 1.7) → action bar: **COPY TO EMAIL → · REFINE → · SHORTER → · LONGER →** (active action shows oxide underline).
- **Behavior:** On mount, read `etam_selected` / `etam_signals` / `etam_user` (fallback to a Wayfair example), dynamic-import engine. Snapshot + Placement Signal come from the selected result. Outreach is `generateOutreach(job, signals, user)`; REFINE/SHORTER/LONGER call `transformOutreach(text, variant, ctx)` and re-render; COPY writes the current text to clipboard (label flips to "Copied ✓" ~1.8s).

## The Engine (`etam-engine.js`) — port this closely
Framework-agnostic ES module. Pure, composable stages so each can be tested in isolation. **Swap the mock adapter for real sources without changing the product flow.**

Pipeline: `ingestCandidate → extractCandidateSignals → buildSearchQueries → searchJobSources → verifyResults → rankResults → generatePlacementSignal → generateOutreach`, orchestrated by `runPipeline(input, user, { adapters })`.

- **Signals shape:** `{ role, location, systems[], industries[], seniority, availability, strengths[] }` (lightweight extraction; no scoring, no personality analysis).
- **Queries:** 10–20 variations across **Tier 1 Direct** (role+system+city), **Tier 2 Adjacent** (related roles/systems), **Tier 3 Strategic** (transformation/operations-adjacent). Expand, don't over-restrict.
- **JobSource adapter interface:** `{ name, async search(query) -> JobRecord[] }`. `JobRecord = { company_name, role_title, location, source, posted_date, job_url, job_description }`. Replace `createMockJobSource` with Google Jobs / LinkedIn / Indeed / Greenhouse / Lever / ZipRecruiter adapters; only active roles; drop expired/stale/duplicate. `DEFAULT_ADAPTERS` is where you register live sources.
- **Verify:** checks role / systems / location / industry relevance + live status → `{verified, confidence:'high'|'medium'}` or `{verified:false}`. Removes only stale/junk/irrelevant — keeps adjacent viable matches.
- **Rank (internal only — never expose):** weighted **Role 40% · Systems 35% · Location 15% · Industry 10%**, ordered by tier → confidence → score; returns 10–20. `runPipeline` also de-dupes to one result per company.
- **Placement Signal:** 2–3 grounded sentences, no inflation.
- **Outreach:** dynamic `user = { name, company }`; structure = client need → introduce user → candidate just became available → 3 strongest strengths → CTA. `transformOutreach` handles `refine` / `shorter` / `longer`.

## State Management
- Per-page React-style component state. Cross-page handoff via `localStorage`:
  - `etam_candidate_input` — raw candidate text (written by Landing).
  - `etam_selected` — the chosen result object (written by Match on row click).
  - `etam_signals` — extracted signals.
  - `etam_user` — `{ name, company }` for outreach.
- `user` is derived from two props/settings: **operator** (e.g. "Luke") and **firmName** (e.g. "Spyglass Partners"). These drive the header context chips and the outreach signature/intro. Make them configurable per client instance.
- Engine loaded via dynamic `import('./etam-engine.js')`; render fallbacks while it resolves.

## Interactions & Behavior
- Navigation is full-page in the prototype (relative links). In a real app use the router; replace `localStorage` handoff with route params / shared store / server fetch as appropriate.
- Live dots pulse via the `etamcaret` keyframe. Row hover `#F1F1EB`; list/card hover and selection use oxide left-border + tinted fill.
- Outreach actions mutate only the draft text. Copy uses the Clipboard API with a transient confirmation.
- No visible scores anywhere in the UI.

## Assets
No external images. Icons are Unicode glyphs (↑ ↗ ← → ● ▦ —). Fonts via Google Fonts: Inter Tight + IBM Plex Mono. No Anthropic brand assets.

## Files in this bundle
- `ETAM Landing.dc.html` — entry / intake
- `ETAM Match Cards.dc.html` — Match Signal (ranked results, engine-driven)
- `ETAM Company.dc.html` — Company Detail + Outreach (engine-driven)
- `etam-engine.js` — the placement-intelligence pipeline (port closely; swap adapters for live sources)
- `MUUL Signal Bold.dc.html` — earlier bold/dark exploration (reference only, optional)

> The `.dc.html` files are self-contained design components: markup is inline-styled; a `<script type="text/x-dc">` block holds the component logic class (`renderVals()` returns the template's data). Read them as the source of truth for exact values, copy, and behavior.
