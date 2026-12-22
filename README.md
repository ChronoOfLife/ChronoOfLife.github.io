# Chrono of Life

A calm, museum-grade river of time — from the Big Bang, upstream through deep time,
across the present waterline, and downstream into the deep future. Built for curious
readers aged 12–15 and anyone older who still wonders.

**Live:** <https://chronooflife.github.io/> · **Release:** `v2.1.0`

Static files only. No server, no database, no API keys, no build step, no runtime
calls to Wikipedia.

## What you get

- **A vertical river, not a horizontal chart.** Scroll up to travel into the past,
  down to drift into the future. The axis uses a piecewise log/linear scale, so
  13.8 billion years and a single century can share one continuous scroll.
- **Two lanes side by side.** Lane A is India. Lane B is a swappable world region —
  Mediterranean, East Asia, West Asia or the Americas. Cosmological and planetary
  milestones span both lanes as full-width bands.
- **An optional birth anchor.** Enter `DD / MM / YYYY` (or skip) and the waterline
  gains your life band, two faint bands above it for a parent and a grandparent,
  your exact age, your share of the 500 BCE–today band, and your share of cosmic
  time in scientific notation. It is stored in `localStorage` on your device only,
  and a one-tap **Clear date** removes it for shared devices and classrooms.
- **260 illustrated plates.** Every curated milestone card carries a matching
  `4:3` editorial WebP plate (`600–800 px` wide, `25–47 KB` each, `~10.8 MB` total)
  rendered in cohesive mineral gouache and sepia ink — shifting to muted slate-blue
  for projected future horizons.
- **First-visit guided tour.** Powered by vendored [Driver.js](https://driverjs.com/)
  (`1.3.1`, stored locally in `static/vendor/` — zero CDN calls). Runs once on
  first visit via `localStorage`, adapts smoothly between mobile and desktop,
  includes an inline water soundscape toggle and Skip option, and can be replayed
  anytime from **More → Take the tour**.
- **Two kinds of card, deliberately distinguishable.** Cream cards are measured
  history. Dashed slate cards marked `model` are projections.
- **Journeys, quiz, listen, passport, postcard.** Guided walks along the river; a
  30-second quiz drawn from the bundled data; browser speech synthesis preferring
  `en-IN`; quiet era stamps kept locally; and a PNG postcard drawn on a canvas.
  There is also a muted-by-default water soundscape synthesised with the Web Audio
  API — no audio files are downloaded.
- **Accessible by default.** `prefers-reduced-motion` stops the ripple layer and
  all smooth scrolling, every control is a real button with a label, the story
  drawer and panels are focus-trapped dialogs, `/` `J` `Q` `L` `↑` `↓` `Esc` work
  as shortcuts, and the palette is paper-on-water for AA contrast.

## Run it locally

```bash
python3 -m http.server 8080     # or: npx serve .
# open http://localhost:8080
```

Any static file server works. There is nothing to install and nothing to compile.

## Repository layout

```
index.html              shell, design system, landmarks
engine.js               the whole app: scale, layout, render, modes
static/data/
  manifest.json         generated — lists curated files, index, journeys, plates
  index-full.json       generated — 2,226 milestones as [year, title, region]
  curated/*.json        hand-written stories in the plan's schema (260 entries)
static/journeys/*.json  guided walks (id, title, blurb, stops[])
static/images/          all 260 4:3 WebP editorial plates (~10.8 MB total)
static/vendor/          vendored Driver.js (1.3.1, MIT) for the first-visit tour
data/legacy-events.json source for the full index
scripts/build-data.mjs  builds manifest + index + IMAGE-PROMPTS.md
scripts/validate-data.mjs  fails on schema, id, length or asset mistakes
SOURCES.md              gratitude and content tiers
IMAGE-PROMPTS.md        generated prompt list for all 260 plates
image-prompts.json      machine-readable version of the 260 plate prompts
```

## Publishing

GitHub Pages serves this repository's **main branch root**, not the `gh-pages`
branch, so whatever is committed is what visitors get. That means the generated
data must be committed too:

```bash
npm run data      # regenerate manifest, index, prompt lists
npm run validate  # schema and asset checks
git add -A && git commit -m "..." && git push
```

The workflow runs both and then fails if the committed `static/data` differs from
what `build-data` produces — so a new plate added without regenerating the
manifest shows up as a red build, not as a silently missing image.

## Content pipeline

```bash
node scripts/build-data.mjs    # regenerate manifest, index, prompts
node scripts/validate-data.mjs # schema, unique ids, length budgets, assets
```

`validate-data.mjs` is the gate the deploy runs. It fails the build on a missing
field, a duplicate id, an out-of-range year, a URL or citation marker inside a
story, a journey stop that does not exist, or a plate listed in the manifest that
is not on disk.

## Updating an illustration plate

All **260 / 260** curated story cards currently ship with matching plates. If a
plate is ever missing, the app falls back cleanly to a deterministic mineral wash.

1. Take or edit the prompt for that entry in `IMAGE-PROMPTS.md` (and update
   `plateSubject` in `static/data/curated/*.json` so rebuilds keep the change).
2. Generate it, export at 600–800 px wide, 4:3, aiming for 25–45 KB.
3. Save as `static/images/<event-id>.webp`.
4. Run `node scripts/build-data.mjs` — the manifest picks it up, and the story
   drawer uses it automatically. No code change.

## Deployment

`.github/workflows/deploy.yml` runs on every push to `main`: it assembles the data,
validates it, copies the static site into `dist/`, and publishes that to `gh-pages`.
GitHub Pages serves the site at the URL above.

## A note on the projections

Entries with `timeHorizon: "future_model"` are scientific projections, drawn with a
dashed edge and a `model` badge. The far-future entries describe what the physics
implies, not what is scheduled.

## Licence

CC0-1.0. See [SOURCES.md](SOURCES.md) for gratitude and the content tiers.
