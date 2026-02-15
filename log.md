# Change Log

## 2025-02-15

### Extracted prompts into separate editable files

**Problem:** All AI prompts were hardcoded inside `PresentationGenerator.js`. Editing a prompt meant editing the JS file, risking breaking the code.

**What changed:**

- Created `prompts/` folder with 6 plain text files:
  - `system.txt` — Main system prompt (presentation strategist role, used for phases 1-3)
  - `phase1.txt` — Phase 1 user prompt (Brief to Blueprint)
  - `phase2.txt` — Phase 2 user prompt (Data to Slide Content)
  - `phase3.txt` — Phase 3 user prompt (Visual Direction)
  - `phase4.txt` — Phase 4 user prompt (HTML/CSS Code Generation)
  - `phase4-system.txt` — Phase 4 system prompt (frontend developer role)
- Prompts use `{{placeholder}}` syntax for dynamic values (e.g. `{{formattedBrief}}`, `{{phase1Output}}`)
- `PresentationGenerator.js` now loads prompts via `fetch()` on startup and uses a `fillTemplate()` function to replace placeholders at runtime

**Files modified:**
- `PresentationGenerator.js` — Removed inline prompts, added prompt loading logic and template engine
- `server.js` — Added static file serving so the app works at `http://localhost:3002/`

**How to use:** Edit any `.txt` file in `prompts/` to change a prompt. No need to touch JS files. Open the app via `http://localhost:3002/` (not by opening `index.html` directly).

---

### Increased OpenAI max output tokens

**Problem:** When using OpenAI (GPT-4.1), the generated HTML presentation was cut off mid-output because `max_completion_tokens` was set to 4096 — too small for a full multi-slide HTML file with CSS and SVG.

**What changed:**
- `PresentationGenerator.js` — Changed `max_completion_tokens` from `4096` to `16384` in the OpenAI API call

**Files modified:**
- `PresentationGenerator.js`

---

## 2026-02-15

### Added full test suite (unit + visual regression)

**Problem:** No automated tests existed. Layout breakages and logic regressions could go unnoticed.

**What changed:**

- Set up **Vitest** (jsdom) for unit/component tests and **Playwright** for visual regression tests
- Created test infrastructure to handle the IIFE/CDN-loaded React architecture (global shims, component capture)
- **68 unit tests** across 3 files:
  - `__tests__/server.test.js` (13) — CORS, routing, header mapping, API key stripping, error handling
  - `__tests__/PresentationGenerator.test.js` (28) — form interaction, provider/model switching, phase transitions, API calls, code fence stripping, preview toggle
  - `__tests__/Settings.test.js` (27) — rendering, key masking, localStorage persistence, test connection, modal open/close
- **19 visual regression tests** in `e2e/layout.spec.js` — captures pixel-level baselines for every UI state (input form, phase outputs, settings modal, error banner, code/preview views, viewport sizes)
- Baseline screenshots stored in `e2e/layout.spec.js-snapshots/`

**Files added:**
- `package.json`, `vitest.config.js`, `playwright.config.js`, `__tests__/setup.js`
- `__tests__/server.test.js`, `__tests__/PresentationGenerator.test.js`, `__tests__/Settings.test.js`
- `e2e/layout.spec.js` + 19 baseline `.png` snapshots

**Commands:** `npm test` (unit), `npm run test:e2e` (visual), `npm run test:e2e:update` (refresh baselines), `npm run test:all` (both)
