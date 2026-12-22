# Chrono of Life — Agentic IDE Development, Verification & Deployment Prompt (v2)

## Role & Objective

You are a senior product engineer, information designer, and historical storyteller upgrading the public static repository `ChronoOfLife/ChronoOfLife.github.io` (Svelte + Vite + TypeScript, `data.json`, `engine.js`, `src/`, `static/`, `scripts/`, `.github/workflows`, CC0-1.0 license, hosted at zero cost on GitHub Pages).

Build, verify, commit, and push the next major version of **Chrono of Life** — a calm, museum-grade browser experience exploring **Kāla** (infinite, nested, and cyclical time) for young adults (ages 12–15+) and curious older readers across mobile, tablet/iPad, laptop, and desktop browsers.

## Core Constraints

- **Zero hosting & runtime AI cost:** Deploy strictly as static files on GitHub Pages with no paid backend servers, no external database, and no exposed API keys.
- **Zero live runtime dependency on Wikipedia:** Do not make live API fetches to Wikipedia or redirect learners away to Wikipedia as the primary reading flow. Rewrite milestone content in plain, vivid, original prose bundled statically inside the repository, while maintaining respectful attribution and gratitude to Wikipedia and relevant scholarly, archaeological, and scientific reference sources.
- **Privacy by design:** Personal inputs (such as Date of Birth) remain 100% client-side in memory or optional `localStorage`, never transmitted or logged externally. Provide a one-tap `Clear date` action for shared devices and classrooms.
- **Accessibility & motion safety:** Respect `prefers-reduced-motion`, full keyboard navigation, screen-reader labels (`aria-*` and descriptive `alt` text), and WCAG AA contrast. When `prefers-reduced-motion` is enabled, disable buoyant drift physics and use crisp, instant transitions.
- **Fast mobile performance:** Export pre-generated editorial plates as AVIF/WebP (`600–800px` wide, explicit `width` and `height` attributes, `25–45 KB` target per plate) with `loading="lazy"`, and split deep-time datasets by era inside `static/`.

## 1. Optional Human Anchor & Water-Floating Vertical Time Axis

- On entry, present an unobtrusive, **optional and immediately skippable** Date of Birth input (`DD / MM / YYYY`, paired with a clear `Skip` action). Never block browsing behind a modal gate.
- **When skipped (default fallback):** Anchor immediately on the browser's live current date/year (`new Date()`, e.g., `2026`) as a glowing floating waterline (`You Are Here · Today`), letting the visitor start floating right away without entering personal data.
- **When entered:** Compute exact age (years, months, days) from `new Date()` and map the visitor's birth-to-today band along the waterline, accompanied by two faint translucent memory bands right above it (`-30 yr` parent span and `-60 yr` grandparent span — "3 handshakes back") plus exact cosmic ratios (percentage of 500 BCE–present and exact share of cosmic time in scientific notation).
- **Water-floating scroll physics (vertical river of time):**
  - Model vertical scrolling with gentle buoyant inertia (subtle damped bobbing, soft waterline ripples, and parallax depth layers that settle smoothly when scrolling stops).
  - **Scroll UP (`↑` upstream toward the source):** Travel backward into the past — rising through modern decades, 500 BCE parallel civilizations, geological epochs, Earth's formation (`4.6B` years ago), and the Big Bang (`13.8B` years ago).
  - **Scroll DOWN (`↓` downstream past the waterline):** Drift forward past today's live date into grounded future horizon bands (near-century climate/tech milestones, orbital/glacial cycles, solar evolution, and deep cosmological time). Visually distinguish `future_model` cards with dashed ink borders and a muted slate-water tint so readers immediately separate scientific projections from measured history.
  - Keep a subtle directional compass watermark along the center gutter (`↑ Past` above the active card, `↓ Future` below) so first-time visitors grasp the orientation within one second.
- Provide an offline Canvas postcard export allowing visitors to save a clean visual card showing either the current live year anchor or their optional cosmic ratio with zero server upload.

## 2. Worldview & Parallel Regional Tracks

- Offer instant switching between the live current-year waterline (default on skip), the `500 BCE` comparative human-history anchor, the visitor's personal birth band (when provided), and the `13.8B` cosmic origin.
- Lock side-by-side comparison to 2 primary lanes:
  - **Lane A:** `India` (default anchor — e.g., Mahajanapadas & Takshashila, Mauryan roads & Sangam Tamil coast ports, Ashoka's rock and pillar edicts, Indo-Roman monsoon voyages).
  - **Lane B:** Swappable world region (`Mediterranean`, `East Asia`, `West Asia`, `Americas`).
- Responsive viewport rules:
  - **Mobile (`< 640px`):** Dual compact columns separated by a hairline center stream gutter displaying the active Kāla scale unit (`year`, `decade`, `century`, `millennium`, `Myr`, `Gyr`); bottom sheet for expanded card reading.
  - **Tablet / iPad (`640px–1023px`):** Balanced 2-lane split canvas with persistent inline evidence drawer and touch scrub ruler.
  - **Laptop / Desktop (`>= 1024px`):** Full-bleed dual lanes flanked by the proportional cosmic overview ribbon, horizontal ripple connectors aligning contemporaneous events, and keyboard shortcuts (`ArrowUp` past, `ArrowDown` future, `/` jump sheet, `L` listen, `J` journey, `Q` quiz).

## 3. Top & Bottom Jump Navigation (Skip Long Scrolling)

- **Top bar (`44–48px` height):** Era jump pills (`13.8B`, `4.6B`, `500 BCE`, `1 CE`, `1500`, `My Birth` when set, `Now`, `Future`), a quiet `Clear date` button when a birth date is active, and the Lane B region switcher.
- **Bottom dock (`44–48px` height):** Previous/Next milestone buttons (`↑ Past` / `↓ Future`), fuzzy `Jump to Event` modal/sheet over `data.json`, and quiet mode toggles for `Journey`, `Quiz`, and `Listen`.
- When jumping across large orders of magnitude (such as `Now` or `500 BCE` to `13.8B` years ago), fade briefly through a Kāla scale transition indicator (`1 step = 100 yr -> 100 Myr`) and snap straight to the target index in `engine.js` instead of animating past off-screen DOM nodes.

## 4. Original Self-Contained Story Cards & Source Gratitude

Rewrite milestone entries in clear, original language tailored for ages 12–15 and curious adults so learners never have to leave the app to understand a milestone. Include a compact `"If you stood there"` sensory line (`light, sound, air`) on cards to spark curiosity without bloating word count. Keep respectful citations and gratitude inside a collapsed `Sources & Gratitude` footer on each card and in a dedicated site-wide `Sources & Gratitude` drawer acknowledging Wikipedia contributors, open archaeological archives, museum catalogs, and scientific institutions.

Use this schema for entries in `data.json` (and era-split JSON bundles inside `static/data/`):

```json
{
  "id": "sangam-ports-300bce",
  "year": -300,
  "timeHorizon": "past",
  "region": "india",
  "title": "Busy Harbors of the Tamil Coast",
  "hook": "Monsoon winds linked South Indian ports directly to distant sea trade.",
  "story": "Merchant vessels sailed seasonal winds into harbors such as Korkai and Puhar, exchanging pepper, pearls, and woven cotton for foreign silver and gold. Coastal poems from the Sangam period preserve vivid scenes of harbor lamps, warehouses, and busy docks.",
  "sensoryNote": "Salt wind, oil-lamp flicker along wooden piers, and sacks of black pepper stacked before sunset.",
  "evidence": "Excavated amphora shards, inscribed potsherds, and coin hoards along coastal Tamil Nadu and Kerala.",
  "comparePrompt": "Around the same century on the Mediterranean shore, engineers raised Alexandria's harbor lighthouse and library.",
  "narration": "Around 300 BCE, seasonal monsoon winds carried trading ships into busy Tamil harbors for pepper, pearls, and fine cotton.",
  "image": "images/sangam-ports-300bce.webp",
  "alt": "Illustrated wooden sailing ships docked at an ancient South Indian harbor with spice sacks in soft daylight",
  "references": [
    {
      "label": "Wikipedia contributors — Sangam period & Indo-Roman trade",
      "note": "Background reference consulted and rewritten in original prose"
    }
  ]
}
```

Allowed values:
- `timeHorizon`: `"past" | "present" | "future_model"`
- `region`: `"india" | "mediterranean" | "east-asia" | "west-asia" | "americas" | "cosmic"`

## 5. Optional Zero-Cost Experience Modes & Reader Delight

- **Interactive Story Journeys:** Curated JSON playlists in `static/journeys/` guiding the viewport smoothly across themed milestones (for example, *Monsoon Trade Across Two Seas* and *How Oxygen Reshaped Earth*).
- **Mini-Games (`Quiz`):** Quick 30-second streak cards generated directly from `data.json` (*Upstream or Downstream? — which came first*, *Same century?*, and — when a birth date is set — *Closer to your birth year or to 500 BCE?*).
- **Audio Narration (`Listen`):** One-tap play/pause using the browser's built-in `speechSynthesis` API, preferring `en-IN` (with clean fallback to the device's default English voice) and highlighting the active sentence.
- **Optional subtle water-depth soundscape:** Muted by default behind a single toggle, synthesized locally via the Web Audio API (soft filtered water ambience that shifts gently in pitch from deep cosmic epochs to modern centuries — zero audio files to download).
- **Kāla Passport (local-only discovery stamps):** Store visited eras in `localStorage` as minimal ink stamps (`Cosmic Dawn`, `Ocean Life`, `500 BCE Crossroads`, `Present Waterline`, `Deep Future`) so young learners feel a quiet sense of exploration without logins or noisy popups.

## 6. Visual Art Direction & Static Asset Pipeline

Generate milestone illustrations offline / at build time (never live in the visitor's browser) using one cohesive style prompt prefix so every plate belongs to the same visual book:

```text
Editorial natural-history and museum plate illustration, warm mineral gouache and fine sepia ink linework on subtly textured cream paper, calm balanced composition, soft daylight, no text, no labels, no borders, 4:3 framing — [ERA, PLACE, AND ONE CONCRETE SUBJECT]
```

For `future_model` plates, use this variant:

```text
Editorial scientific observatory plate illustration, muted slate-blue mineral wash and crisp silver-sepia ink linework on subtly textured pale paper, calm balanced composition, no text, no labels, no borders, 4:3 framing — [PROJECTED HORIZON SUBJECT]
```

Asset rules:
- Export plates into `static/images/<id>.webp` (and optional `.avif`) at `600–800px` wide (`4:3` aspect ratio), keeping file size within `25–45 KB`.
- Audit historical clothing, scripts, architecture, and astronomy details before committing generated assets.
- Keep `CC0-1.0` compatibility for all original prose and generated artwork, and include a clear gratitude note honoring Wikipedia, Wikimedia, archaeological surveys, and open scientific datasets in `README.md`, `SOURCES.md`, and the app footer.

## 7. Agentic IDE Execution, Verification & Git Deployment Workflow

Execute these phases in order inside the repository workspace:

1. **Inspect existing repo state:** Read `package.json`, `svelte.config.js`, `vite.config.ts`, `tsconfig.json`, `data.json`, `engine.js`, `src/`, `static/`, `scripts/`, and `.github/workflows/` to preserve working conventions and existing base-path configuration for GitHub Pages.
2. **Implement core logic & data:**
   - Create `src/lib/types.ts` and `src/lib/kalaScale.ts` (live current-year fallback when Date of Birth is skipped, optional birth-date calculation, parent/grandparent memory bands, cosmic percentage & scientific-notation ratio helpers, symlog mapping across deep past upstream, present waterline, and future horizons downstream).
   - Rewrite starter milestone content into original, self-contained entries in `data.json` (including `500 BCE`–`100 CE` parallel pairs for India and Mediterranean plus additional regions, cosmic anchors back to `13.8B` years ago, present waterline marker, and `future_model` horizons) with `sensoryNote` and `references` credits and zero live Wikipedia fetch calls.
   - Generate or wire matching editorial plate images under `static/images/` with verified `4:3` dimensions and descriptive `alt` text.
   - Add `SOURCES.md` and an in-app `Sources & Gratitude` modal/footer thanking Wikipedia and relevant reference sources.
3. **Build responsive UI components:** Implement the optional skippable Birth Anchor control, Water-Floating Vertical Timeline (`↑ Past` / `↓ Future`), Cosmic Overview Ribbon, Top Era Bar, Bottom Jump Dock, Dual-Lane Parallel View, Story Card Drawer, offline Canvas Postcard export, local-only Kāla Passport stamps, muted-by-default Web Audio ambience, and optional `Journey`, `Quiz`, and `Listen` overlays across mobile, tablet/iPad, laptop, and desktop breakpoints.
4. **Automate validation in `scripts/` and `.github/workflows/`:** Add a validation script checking JSON schema integrity, required fields, unique IDs, absence of live external Wikipedia API calls, and image existence/dimensions/file sizes.
5. **Run local quality checks before pushing:**
   - Run schema & asset validation (`node scripts/validate-data.mjs` or project script equivalent).
   - Run TypeScript / Svelte diagnostics (`npm run check` if configured).
   - Run production build (`npm run build`) and verify zero build errors, clean relative asset paths under the GitHub Pages base path, and responsive layout across mobile (`390x844`), tablet (`768x1024`), and desktop (`1440x900`) viewports.
6. **Commit, push & verify live GitHub Pages deployment:**
   - Check `git status` and `git diff` to ensure no secrets, API keys, or temporary files are staged.
   - Commit changes cleanly on the deployment branch (`main` or feature branch per repo workflow) with a clear descriptive commit message.
   - Push to `origin` (`git push origin main`), wait for the GitHub Actions Pages workflow to pass, and verify the live site loads cleanly at the repository's GitHub Pages URL with zero console errors.
