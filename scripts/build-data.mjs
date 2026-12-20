#!/usr/bin/env node
/* build-data.mjs — assembles the shipped static data from sources.
 *   data.json (legacy full timeline)  ->  static/data/index-full.json
 *   static/data/curated/*.json        ->  manifest.json (list + plate map)
 *   static/images/*                   ->  plate map
 *   curated entries                   ->  IMAGE-PROMPTS.md
 * Run: node scripts/build-data.mjs
 */
import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const curatedDir = join(root, 'static/data/curated');
const imagesDir = join(root, 'static/images');
const journeysDir = join(root, 'static/journeys');

const EAST = /china|chinese|japan|japanese|korea|korean|tang|song dynasty|ming|qing|sui dynasty|han dynasty|zhou|shang|vietnam|angkor|khmer|mongol|tibet|kyoto|edo|silla|goryeo|heian|nara|confuci|dao|zen|samurai|silk road|li bai|kublai|yuan dynasty/i;
const COSMIC_ROWS = new Set(['science', 'physical', 'evolution']);

/* legacy row -> plan region */
function regionOf(row, title, world) {
  const t = `${title} ${world || ''}`;
  if (COSMIC_ROWS.has(row)) return 'cosmic';
  if (row === 'india') return 'india';
  if (row === 'world_europe') return 'mediterranean';
  if (row === 'world_america') return 'americas';
  if (row === 'world_asia') return EAST.test(t) ? 'east-asia' : 'west-asia';
  return 'global';
}

const readJson = p => JSON.parse(readFileSync(p, 'utf8'));

/* ── 1. full index ───────────────────────────────────────────────── */
const legacyPath = join(root, 'data/legacy-events.json');
const legacy = readJson(legacyPath);
const seen = new Set();
const rows = [];
for (const e of legacy) {
  if (typeof e.time !== 'number' || !e.title) continue;
  const key = `${e.time}|${e.title}`;
  if (seen.has(key)) continue;
  seen.add(key);
  rows.push([e.time, String(e.title).trim(), regionOf(e.row, e.title, e.world)]);
}
rows.sort((a, b) => a[0] - b[0]);
const index = { fields: ['year', 'title', 'region'], rows };
writeFileSync(join(root, 'static/data/index-full.json'), JSON.stringify(index));

/* ── 2. curated + plates + journeys ──────────────────────────────── */
const curatedFiles = existsSync(curatedDir)
  ? readdirSync(curatedDir).filter(f => f.endsWith('.json')).sort()
  : [];
const curated = [];
for (const f of curatedFiles) {
  const arr = readJson(join(curatedDir, f));
  if (!Array.isArray(arr)) throw new Error(`${f} is not a JSON array`);
  curated.push(...arr);
}
curated.sort((a, b) => a.year - b.year);

const plateFiles = existsSync(imagesDir) ? readdirSync(imagesDir) : [];
const plates = {};
for (const f of plateFiles) {
  if (!/\.(webp|avif|png|jpg)$/i.test(f)) continue;
  plates[basename(f).replace(/\.(webp|avif|png|jpg)$/i, '')] = `static/images/${f}`;
}

const journeyFiles = existsSync(journeysDir)
  ? readdirSync(journeysDir).filter(f => f.endsWith('.json')).sort()
  : [];

const manifest = {
  version: 2,
  generated: new Date().toISOString(),
  curatedCount: curated.length,
  indexCount: rows.length,
  curated: curatedFiles.map(f => `static/data/curated/${f}`),
  index: 'static/data/index-full.json',
  journeys: journeyFiles.map(f => `static/journeys/${f}`),
  plates
};
writeFileSync(join(root, 'static/data/manifest.json'), JSON.stringify(manifest, null, 2));

/* ── 3. image prompt list for a plate generator ──────────────────── */
const PAST = `Editorial natural-history and museum plate illustration, warm mineral gouache and fine sepia ink linework on subtly textured cream paper, calm balanced composition, soft daylight, no text, no labels, no borders, 4:3 framing`;
const FUTURE = `Editorial scientific observatory plate illustration, muted slate-blue mineral wash and crisp silver-sepia ink linework on subtly textured pale paper, calm balanced composition, no text, no labels, no borders, 4:3 framing`;

const md = [];
md.push('# Plate image prompts');
md.push('');
md.push('Every story card can carry one 4:3 illustration, "a plate" in the same visual book.');
md.push('The app already draws a quiet procedural wash when no plate file exists, so nothing breaks');
md.push('while these are outstanding. To add one, generate the image, save it as');
md.push('`static/images/<id>.webp` at 600-800 px wide (25-45 KB target), then run');
md.push('`node scripts/build-data.mjs` so the manifest picks it up. No code change needed.');
md.push('');
md.push(`Generated ${new Date().toISOString().slice(0, 10)} · ${curated.length} plates.`);
md.push('');
md.push('## Style prefixes');
md.push('');
md.push('**Measured history** — paste this before the subject line:');
md.push('');
md.push('```text');
md.push(PAST);
md.push('```');
md.push('');
md.push('**Projected horizon** — use this variant for `future_model` cards:');
md.push('');
md.push('```text');
md.push(FUTURE);
md.push('```');
md.push('');
md.push('## Prompts');
md.push('');
md.push('| # | id | year | file | prompt |');
md.push('|---|---|---|---|---|');
curated.forEach((e, i) => {
  const prefix = e.timeHorizon === 'future_model' ? FUTURE : PAST;
  const subject = (e.plateSubject || e.title || '').replace(/\|/g, '/');
  md.push(`| ${i + 1} | \`${e.id}\` | ${e.year} | \`static/images/${e.id}.webp\` | ${prefix} — ${subject} |`);
});
writeFileSync(join(root, 'IMAGE-PROMPTS.md'), md.join('\n') + '\n');

/* ── 4. machine-readable prompt list, for an IDE agent ──────────── */
const promptList = curated.map((e, i) => ({
  n: i + 1,
  id: e.id,
  year: e.year,
  region: e.region,
  horizon: e.timeHorizon,
  file: `static/images/${e.id}.webp`,
  width: 800,
  height: 600,
  aspect: '4:3',
  alt: e.alt || e.title,
  prompt: `${e.timeHorizon === 'future_model' ? FUTURE : PAST} — ${e.plateSubject || e.title}`
}));
writeFileSync(join(root, 'image-prompts.json'), JSON.stringify({
  style: { measured_history: PAST, projected_horizon: FUTURE },
  count: promptList.length,
  output: 'static/images/<id>.webp, 800x600, 4:3, 25-45 KB',
  after_generating: 'node scripts/build-data.mjs && node scripts/validate-data.mjs',
  prompts: promptList
}, null, 1) + '\n');
console.log(`prompts:  ${promptList.length} written to IMAGE-PROMPTS.md and image-prompts.json`);

console.log(`index:    ${rows.length} legacy rows -> static/data/index-full.json`);
console.log(`curated:  ${curated.length} entries from ${curatedFiles.length} files`);
console.log(`plates:   ${Object.keys(plates).length} present, ${curated.length} prompts written`);
console.log(`journeys: ${journeyFiles.length}`);
