#!/usr/bin/env node
/* validate-data.mjs — fails the build on structural or editorial mistakes.
 * Checks: JSON parses · required fields · unique ids · allowed enum values ·
 *         field length budgets · no live Wikipedia links · no stray citation
 *         markers · journeys reference real ids · plates exist.
 * Run: node scripts/validate-data.mjs
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const errors = [], warnings = [];
const fail = m => errors.push(m);
const warn = m => warnings.push(m);

const REQUIRED = ['id', 'year', 'timeHorizon', 'region', 'title', 'hook', 'story',
  'sensoryNote', 'evidence', 'comparePrompt', 'narration', 'plateSubject', 'alt', 'references'];
const HORIZONS = new Set(['past', 'present', 'future_model']);
const REGIONS = new Set(['india', 'mediterranean', 'east-asia', 'west-asia', 'americas', 'cosmic', 'global']);
const LIMITS = { title: 60, hook: 130, story: 620, sensoryNote: 170, evidence: 190,
  comparePrompt: 170, narration: 190, plateSubject: 150, alt: 170 };

const readJson = p => JSON.parse(readFileSync(p, 'utf8'));

/* ── curated ─────────────────────────────────────────────────────── */
const dir = join(root, 'static/data/curated');
if (!existsSync(dir)) fail('static/data/curated is missing');
const files = existsSync(dir) ? readdirSync(dir).filter(f => f.endsWith('.json')) : [];
const ids = new Map();
const entries = [];

for (const f of files) {
  let arr;
  try { arr = readJson(join(dir, f)); }
  catch (e) { fail(`${f}: not valid JSON — ${e.message}`); continue; }
  if (!Array.isArray(arr)) { fail(`${f}: must be a JSON array`); continue; }
  arr.forEach((e, i) => {
    const at = `${f}[${i}] ${e && e.id ? e.id : ''}`;
    for (const k of REQUIRED) if (!(k in e)) fail(`${at}: missing "${k}"`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(e.id || '')) fail(`${at}: id must be kebab-case`);
    if (ids.has(e.id)) fail(`${at}: duplicate id, also in ${ids.get(e.id)}`);
    ids.set(e.id, f);
    if (typeof e.year !== 'number' || !isFinite(e.year)) fail(`${at}: year must be a finite number`);
    if (!HORIZONS.has(e.timeHorizon)) fail(`${at}: bad timeHorizon "${e.timeHorizon}"`);
    if (!REGIONS.has(e.region)) fail(`${at}: bad region "${e.region}"`);
    if (e.timeHorizon === 'future_model' && e.year <= 2026) fail(`${at}: future_model year must be after 2026`);
    if (e.timeHorizon === 'past' && e.year > 2026) fail(`${at}: past year must not be after 2026`);
    for (const [k, max] of Object.entries(LIMITS)) {
      if (typeof e[k] !== 'string' || !e[k].trim()) fail(`${at}: "${k}" must be a non-empty string`);
      else if (e[k].length > max) warn(`${at}: "${k}" is ${e[k].length} chars, budget ${max}`);
      else if (/https?:\/\/|www\./i.test(e[k])) fail(`${at}: "${k}" contains a live URL`);
      else if (/\[cite:/i.test(e[k])) fail(`${at}: "${k}" contains a citation marker`);
    }
    if (!Array.isArray(e.references) || e.references.length === 0) fail(`${at}: needs 1-2 references`);
    else {
      e.references.forEach((r, j) => {
        if (!r || typeof r.label !== 'string' || !r.label.trim()) fail(`${at}: reference ${j} needs a label`);
        else if (/https?:\/\//i.test(r.label)) fail(`${at}: reference ${j} must not be a URL`);
      });
    }
    entries.push(e);
  });
}

/* ── index ───────────────────────────────────────────────────────── */
const idxPath = join(root, 'static/data/index-full.json');
if (!existsSync(idxPath)) fail('static/data/index-full.json missing — run scripts/build-data.mjs');
else {
  const idx = readJson(idxPath);
  if (!Array.isArray(idx.fields) || !Array.isArray(idx.rows)) fail('index-full.json has the wrong shape');
  else {
    const yi = idx.fields.indexOf('year');
    const bad = idx.rows.filter(r => typeof r[yi] !== 'number').length;
    if (bad) fail(`index-full.json: ${bad} rows have a non-numeric year`);
    console.log(`index-full: ${idx.rows.length} rows`);
  }
}

/* ── manifest, plates, journeys ──────────────────────────────────── */
const manPath = join(root, 'static/data/manifest.json');
if (!existsSync(manPath)) fail('static/data/manifest.json missing — run scripts/build-data.mjs');
else {
  const m = readJson(manPath);
  if (!Array.isArray(m.curated) || !m.curated.length) fail('manifest: no curated files listed');
  for (const p of m.curated || []) if (!existsSync(join(root, p))) fail(`manifest: curated path missing — ${p}`);
  for (const [id, p] of Object.entries(m.plates || {})) {
    if (!existsSync(join(root, p))) fail(`manifest: plate for "${id}" missing — ${p}`);
    if (id !== 'favicon' && !ids.has(id)) warn(`manifest: plate "${id}" has no matching story`);
  }
  for (const p of m.journeys || []) {
    if (!existsSync(join(root, p))) { fail(`manifest: journey missing — ${p}`); continue; }
    const j = readJson(join(root, p));
    if (!j.id || !j.title || !Array.isArray(j.stops) || j.stops.length < 2) fail(`journey ${p}: needs id, title and 2+ stops`);
    for (const s of j.stops || []) if (!ids.has(s)) fail(`journey ${p}: unknown stop "${s}"`);
  }
}

/* ── shipped files must not depend on Wikipedia at runtime ───────── */
for (const f of ['index.html', 'engine.js']) {
  const p = join(root, f);
  if (!existsSync(p)) { fail(`${f} missing`); continue; }
  const src = readFileSync(p, 'utf8');
  if (/wikipedia\.org|api\.wikipedia/i.test(src)) fail(`${f}: contains a live Wikipedia reference`);
  if (/\[cite:/i.test(src)) fail(`${f}: contains a citation marker`);
}
const legacyPath = join(root, 'data/legacy-events.json');
if (!existsSync(legacyPath)) fail('data/legacy-events.json missing (source for the full index)');
else if (/wikipedia\.org/i.test(readFileSync(legacyPath, 'utf8'))) fail('data/legacy-events.json: contains Wikipedia links');

/* ── report ──────────────────────────────────────────────────────── */
const byRegion = {};
const byHorizon = {};
for (const e of entries) {
  byRegion[e.region] = (byRegion[e.region] || 0) + 1;
  byHorizon[e.timeHorizon] = (byHorizon[e.timeHorizon] || 0) + 1;
}
console.log(`curated: ${entries.length} entries in ${files.length} files`);
console.log('  by region :', JSON.stringify(byRegion));
console.log('  by horizon:', JSON.stringify(byHorizon));
const years = entries.map(e => e.year).sort((a, b) => a - b);
if (years.length) console.log(`  year range: ${years[0]} … ${years[years.length - 1]}`);

if (warnings.length) {
  console.log(`\n${warnings.length} warning(s):`);
  for (const w of warnings.slice(0, 40)) console.log('  · ' + w);
}
if (errors.length) {
  console.error(`\n${errors.length} error(s):`);
  for (const e of errors.slice(0, 60)) console.error('  ✗ ' + e);
  process.exit(1);
}
console.log('\n✓ all checks passed');
