/* Chrono of Life — engine v2
 * A static, dependency-free river of time.
 * Sections: helpers · state · data · scale · layout · render · scroll ·
 *           drawer · panels (search, journeys, quiz, passport, postcard,
 *           sources) · listen · ambience · birth anchor · keyboard · boot
 */

/* ── 1. helpers ──────────────────────────────────────────────────── */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const now = new Date();
const NOW_YEAR = now.getFullYear() + (now.getMonth() + now.getDate() / 30.4) / 12;
const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)');
const reduce = () => REDUCED.matches;

const LS = {
  get(k, d) { try { const v = localStorage.getItem('chrono.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('chrono.' + k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem('chrono.' + k); } catch {} }
};

const REGIONS = {
  india: { name: 'India', accent: 'var(--r-india)' },
  mediterranean: { name: 'Mediterranean', accent: 'var(--r-mediterranean)' },
  'east-asia': { name: 'East Asia', accent: 'var(--r-east-asia)' },
  'west-asia': { name: 'West Asia', accent: 'var(--r-west-asia)' },
  americas: { name: 'Americas', accent: 'var(--r-americas)' },
  cosmic: { name: 'Cosmos', accent: 'var(--r-cosmic)' },
  global: { name: 'Planet Earth', accent: 'var(--r-global)' }
};

const ERAS = [
  { from: -13.8e9, to: -4.54e9, name: 'Cosmic Dawn', stamp: 'Cosmic Dawn' },
  { from: -4.54e9, to: -541e6, name: 'Early Earth', stamp: 'Early Earth' },
  { from: -541e6, to: -66e6, name: 'Ocean Life', stamp: 'Ocean Life' },
  { from: -66e6, to: -2.6e6, name: 'Age of Giants', stamp: 'Age of Giants' },
  { from: -2.6e6, to: -10000, name: 'Ice and Humans', stamp: 'Ice and Humans' },
  { from: -10000, to: -500, name: 'First Cities', stamp: 'First Cities' },
  { from: -500, to: 500, name: '500 BCE Crossroads', stamp: '500 BCE Crossroads' },
  { from: 500, to: 1500, name: 'Medieval World', stamp: 'Medieval World' },
  { from: 1500, to: NOW_YEAR, name: 'Modern World', stamp: 'Modern World' },
  { from: NOW_YEAR, to: NOW_YEAR + 0.999, name: 'Present Waterline', stamp: 'Present Waterline' },
  { from: NOW_YEAR + 0.999, to: Infinity, name: 'Deep Future', stamp: 'Deep Future' }
];
const eraOf = y => ERAS.find(e => y >= e.from && y < e.to) || ERAS[ERAS.length - 1];

/* Year formatting ------------------------------------------------- */
function fmtYear(y) {
  const a = Math.abs(y);
  if (y > NOW_YEAR + 0.999) {
    if (a >= 1e9) return { big: (a / 1e9).toFixed(a / 1e9 < 10 ? 1 : 0) + ' B yr', sub: 'in the future' };
    if (a >= 1e6) return { big: (a / 1e6).toFixed(a / 1e6 < 10 ? 1 : 0) + ' M yr', sub: 'in the future' };
    if (a >= 1e4) return { big: Math.round(a).toLocaleString('en-IN') + ' yr', sub: 'in the future' };
    return { big: Math.round(y).toString(), sub: 'projected' };
  }
  if (y < 0) {
    if (a >= 1e9) return { big: (a / 1e9).toFixed(a / 1e9 < 10 ? 2 : 1) + ' billion', sub: 'years ago' };
    if (a >= 1e6) return { big: (a / 1e6).toFixed(a / 1e6 < 10 ? 1 : 0) + ' million', sub: 'years ago' };
    if (a >= 1e4) return { big: Math.round(a).toLocaleString('en-IN'), sub: 'years ago' };
    return { big: Math.round(a).toLocaleString('en-IN') + ' BCE', sub: '' };
  }
  if (y >= NOW_YEAR && y < NOW_YEAR + 0.999) return { big: 'Today', sub: 'you are here' };
  return { big: Math.round(y).toString(), sub: 'CE' };
}
const shortYear = y => {
  const a = Math.abs(y);
  if (y > NOW_YEAR + 0.999) {
    if (a >= 1e9) return (a / 1e9).toFixed(1).replace(/\.0$/, '') + 'B yr';
    if (a >= 1e6) return (a / 1e6).toFixed(1).replace(/\.0$/, '') + 'M yr';
    return Math.round(y) + ' CE';
  }
  if (y < 0) {
    if (a >= 1e9) return (a / 1e9).toFixed(2).replace(/0$/, '') + 'B yr ago';
    if (a >= 1e6) return (a / 1e6).toFixed(1).replace(/\.0$/, '') + 'M yr ago';
    if (a >= 1e4) return Math.round(a).toLocaleString('en-IN') + ' yr ago';
    return Math.round(a) + ' BCE';
  }
  return Math.round(y) + ' CE';
};

const announce = t => { const l = $('#live'); if (l) l.textContent = t; };

/* ── 2. state ────────────────────────────────────────────────────── */
const S = {
  events: [], byId: new Map(), index: { fields: [], rows: [] },
  journeys: [], plates: {},
  birth: LS.get('birth', null), laneB: LS.get('laneB', 'mediterranean'),
  activeId: null, journey: null, jIdx: 0,
  sound: false, listening: false, quiz: null, lastFocus: null,
  visited: new Set(LS.get('passport', []))
};

/* ── 3. data ─────────────────────────────────────────────────────── */
const DATA = 'static/data/';
// Bump DATA_V when the data files change: GitHub Pages caches a URL, including a
// stale 404, so a versioned manifest URL guarantees a fresh read on first boot.
const DATA_V = '2';
async function boot() {
  const bar = $('#boot-bar'), msg = $('#boot-msg');
  const step = p => { bar.style.width = p + '%'; };
  try {
    step(10);
    const manifest = await fetch(`${DATA}manifest.json?v=${DATA_V}`, { cache: 'no-cache' })
      .then(r => { if (!r.ok) throw new Error(`manifest ${r.status}`); return r.json(); });
    S.plates = manifest.plates || {};
    step(30);
    const curated = await Promise.all(
      (manifest.curated || []).map(p => fetch(p).then(r => r.json()))
    );
    S.events = curated.flat().filter(e => e && e.id && typeof e.year === 'number');
    S.byId = new Map(S.events.map(e => [e.id, e]));
    step(65);
    try {
      S.index = await fetch(DATA + 'index-full.json').then(r => r.json());
    } catch { S.index = { fields: [], rows: [] }; }
    step(80);
    S.journeys = await Promise.all(
      (manifest.journeys || []).map(p => fetch(p).then(r => r.json()).catch(() => null))
    ).then(a => a.filter(Boolean));
    step(95);
    build();
    step(100);
    setTimeout(() => $('#boot').classList.add('gone'), 260);
    setTimeout(() => { $('#boot').style.display = 'none'; maybeStartTour(); }, 900);
  } catch (err) {
    msg.textContent = 'The river could not be loaded.';
    const p = document.createElement('p');
    p.className = 'err';
    p.textContent = 'Check your connection and reload. ' + (err && err.message ? err.message : '');
    $('#boot').appendChild(p);
    console.error(err);
  }
}

/* ── 4. time scale ───────────────────────────────────────────────── */
/* Each zone maps a year range onto a pixel span. Log zones spread deep
 * time; linear zones give human history room. Pixel spans grow with the
 * number of curated events inside them so cards stay legible. */
const ZONES = [
  { lo: -13.8e9, hi: -4.54e9, base: 1500, mode: 'log' },
  { lo: -4.54e9, hi: -541e6, base: 1600, mode: 'log' },
  { lo: -541e6, hi: -66e6, base: 1300, mode: 'log' },
  { lo: -66e6, hi: -2.6e6, base: 1250, mode: 'log' },
  { lo: -2.6e6, hi: -12000, base: 1350, mode: 'log' },
  { lo: -12000, hi: -500, base: 1200, mode: 'linear' },
  { lo: -500, hi: NOW_YEAR, base: 2800, mode: 'linear' },
  { lo: NOW_YEAR, hi: 2100, base: 800, mode: 'linear' },
  { lo: 2100, hi: 1e6, base: 700, mode: 'log' },
  { lo: 1e6, hi: 1e12, base: 800, mode: 'log' },
  { lo: 1e12, hi: 1e110, base: 800, mode: 'log' }
];
let L = { H: 92, gap: 12, laneW: 0, laneAx: 0, laneBx: 0, fullW: 0, inner: 0, total: 0 };

function layoutGeometry() {
  const vw = window.innerWidth;
  const inner = Math.min(vw, 1440) - 16;
  const gutter = vw < 640 ? 22 : vw < 1024 ? 64 : 104;
  const laneW = Math.max(90, Math.floor((inner - gutter) / 2));
  L.inner = inner;
  L.laneW = laneW;
  L.laneAx = 0;
  L.laneBx = laneW + gutter;
  L.fullW = inner;
  L.H = vw < 640 ? 48 : 106;
  L.gap = vw < 640 ? 6 : 14;
  return { inner, gutter };
}

function zoneParam(y, z) {
  if (z.mode === 'log') {
    if (z.lo < 0) {
      const A = Math.log10(Math.abs(z.lo)), B = Math.log10(Math.abs(z.hi));
      const C = Math.log10(Math.max(Math.abs(y), 1));
      return clamp((A - C) / (A - B), 0, 1);
    }
    const A = Math.log10(z.lo), B = Math.log10(z.hi), C = Math.log10(Math.max(y, 1));
    return clamp((C - A) / (B - A), 0, 1);
  }
  return clamp((y - z.lo) / (z.hi - z.lo), 0, 1);
}
function zoneInverse(s, z) {
  if (z.mode === 'log') {
    if (z.lo < 0) {
      const A = Math.log10(Math.abs(z.lo)), B = Math.log10(Math.abs(z.hi));
      return -Math.pow(10, A - s * (A - B));
    }
    const A = Math.log10(z.lo), B = Math.log10(z.hi);
    return Math.pow(10, A + s * (B - A));
  }
  return z.lo + s * (z.hi - z.lo);
}

function buildScale() {
  const geo = layoutGeometry();
  let y0 = 0;
  for (const z of ZONES) {
    const n = S.events.filter(e => e.year >= z.lo && e.year < z.hi).length;
    const need = n * (L.H + L.gap) / 2 * 1.12 + 160;
    z.px = Math.max(z.base, need);
    z.startY = y0;
    y0 += z.px;
  }
  L.total = Math.ceil(y0 + 240);
  return geo;
}
function timeToY(y) {
  if (y <= ZONES[0].lo) return ZONES[0].startY;
  for (const z of ZONES) {
    if (y < z.hi) return z.startY + zoneParam(y, z) * z.px;
  }
  const last = ZONES[ZONES.length - 1];
  return last.startY + last.px;
}
function yToTime(y) {
  if (y <= 0) return ZONES[0].lo;
  for (const z of ZONES) {
    if (y < z.startY + z.px) return zoneInverse((y - z.startY) / z.px, z);
  }
  return ZONES[ZONES.length - 1].hi;
}

/* ── 5. layout of cards ──────────────────────────────────────────── */
let placed = [];
function eraLabelYears() {
  return ERAS.filter(z => isFinite(z.from) && isFinite(z.to) && z.stamp !== 'Present Waterline')
    .filter(z => (timeToY(z.to) - timeToY(z.from)) >= 170)
    .map(z => timeToY(z.from))
    .sort((a, b) => a - b);
}

function layoutCards() {
  const labelYs = eraLabelYears();
  const avoid = (y, h) => {
    for (const ly of labelYs) {
      if (y < ly + 14 && y + h > ly - 18) y = ly + 20;
    }
    return y;
  };
  const items = S.events.map(e => ({
    e, raw: timeToY(e.year),
    span: (e.region === 'cosmic' || e.region === 'global') ? 'full'
      : e.region === 'india' ? 'a'
        : e.region === S.laneB ? 'b' : null
  })).filter(o => o.span);
  items.sort((p, q) => p.raw - q.raw || p.e.year - q.e.year);

  let lastA = -Infinity, lastB = -Infinity;
  placed = [];
  for (const it of items) {
    let y, x, w, h = L.H;
    if (it.span === 'full') {
      y = avoid(Math.max(it.raw, lastA, lastB), h);
      x = 0; w = L.fullW;
      lastA = y + h + L.gap;
      lastB = y + h + L.gap;
    } else if (it.span === 'a') {
      y = avoid(Math.max(it.raw, lastA), h);
      x = L.laneAx; w = L.laneW;
      lastA = y + h + L.gap;
    } else {
      y = avoid(Math.max(it.raw, lastB), h);
      x = L.laneBx; w = L.laneW;
      lastB = y + h + L.gap;
    }
    placed.push({ ...it, y, x, w, h });
  }
  const bottom = Math.max(lastA, lastB, 0) + 200;
  L.total = Math.ceil(Math.max(bottom, timeToY(NOW_YEAR + 300)));
}

/* ── 6. render ───────────────────────────────────────────────────── */
function render() {
  const scroller = $('#scroller'), cards = $('#cards');
  scroller.style.height = L.total + 'px';
  cards.style.height = L.total + 'px';

  const frag = document.createDocumentFragment();
  for (const p of placed) {
    const e = p.e;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'card' + (e.timeHorizon === 'future_model' ? ' future' : '')
      + (window.innerWidth < 640 ? ' tiny' : '');
    b.style.cssText = `left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px;--accent:${(REGIONS[e.region] || REGIONS.global).accent}`;
    b.dataset.id = e.id;
    b.setAttribute('aria-label', `${shortYear(e.year)}. ${e.title}. Open the story.`);
    const badge = e.timeHorizon === 'future_model' ? '<span class="badge">model</span>' : '';
    b.innerHTML =
      `<span class="yr"><span class="dot"></span>${shortYear(e.year)}${badge}</span>` +
      `<span class="ttl">${esc(e.title)}</span>` +
      (e.hook ? `<span class="hook">${esc(e.hook)}</span>` : '') +
      (e.sensoryNote ? `<span class="sense">${esc(e.sensoryNote)}</span>` : '');
    frag.appendChild(b);
  }
  cards.replaceChildren(frag);

  // era labels
  const labels = document.createDocumentFragment();
  for (const z of ERAS) {
    if (!isFinite(z.from) || !isFinite(z.to) || z.stamp === 'Present Waterline') continue;
    const span = timeToY(z.to) - timeToY(z.from);
    if (span < 170) continue;
    const y = timeToY(z.from);
    if (y < 40 || y > L.total) continue;
    const d = document.createElement('div');
    d.className = 'eralabel';
    d.style.top = y + 'px';
    d.innerHTML = `<span>${z.name}</span>`;
    labels.appendChild(d);
  }
  for (const l of $$('.eralabel', cards)) l.remove();
  cards.prepend(labels);

  placeLaneHeaders();
  drawSpine();
}

function placeLaneHeaders() {
  const host = $('#laneheads');
  if (!host) return;
  const scroller = $('#scroller');
  const box = scroller.getBoundingClientRect();
  const left = box.left + 8;
  const a = $('#lanehead-a'), b = $('#lanehead-b');
  if (!a || !b) return;
  a.style.left = (left + L.laneAx + L.laneW / 2) + 'px';
  b.style.left = (left + L.laneBx + L.laneW / 2) + 'px';
  a.textContent = 'India';
  b.textContent = (REGIONS[S.laneB] || REGIONS.mediterranean).name + ' ⌄';
  b.setAttribute('aria-label', 'Second lane shows ' + (REGIONS[S.laneB] || {}).name
    + '. Switch world region.');
}

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* Spine: central river line, full-index ticks, waterline, birth band */
function drawSpine() {
  const c = $('#spine');
  const geo = layoutGeometry();
  // a very tall canvas: keep it at 1x so it stays inside browser canvas limits
  const dpr = 1;
  const w = geo.gutter, h = L.total;
  c.width = w * dpr; c.height = h * dpr;
  c.style.width = w + 'px'; c.style.height = h + 'px';
  const g = c.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);
  const cx = w / 2;

  // river line
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, 'rgba(95,167,156,0)');
  grad.addColorStop(0.08, 'rgba(95,167,156,.35)');
  grad.addColorStop(0.55, 'rgba(143,166,189,.5)');
  grad.addColorStop(0.92, 'rgba(199,154,75,.4)');
  grad.addColorStop(1, 'rgba(199,154,75,0)');
  g.strokeStyle = grad; g.lineWidth = 1;
  g.beginPath(); g.moveTo(cx, 0); g.lineTo(cx, h); g.stroke();

  // full index ticks
  const { fields, rows } = S.index;
  if (rows && rows.length) {
    const yi = fields.indexOf('year');
    g.lineWidth = 1;
    for (const r of rows) {
      const y = timeToY(r[yi]);
      if (!isFinite(y)) continue;
      const len = 5;
      g.strokeStyle = 'rgba(190,210,228,.30)';
      g.beginPath(); g.moveTo(cx - len, y + 0.5); g.lineTo(cx + len, y + 0.5); g.stroke();
    }
  }

  // birth band + memory bands
  if (S.birth) {
    const by = timeToY(S.birth.year + (S.birth.month - 1) / 12);
    const ny = timeToY(NOW_YEAR);
    g.fillStyle = 'rgba(199,154,75,.22)';
    g.fillRect(cx - 9, by, 18, Math.max(2, ny - by));
    g.strokeStyle = 'rgba(199,154,75,.75)'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(cx - 9, by); g.lineTo(cx + 9, by); g.stroke();
    for (const off of [30, 60]) {
      const y0 = timeToY(S.birth.year - off), y1 = timeToY(S.birth.year - off + 30);
      g.fillStyle = off === 30 ? 'rgba(143,166,189,.16)' : 'rgba(143,166,189,.10)';
      g.fillRect(cx - 7, y0, 14, Math.max(2, y1 - y0));
    }
  }

  // present waterline
  const ny = timeToY(NOW_YEAR);
  const wg = g.createLinearGradient(cx - 22, 0, cx + 22, 0);
  wg.addColorStop(0, 'rgba(95,167,156,0)');
  wg.addColorStop(0.5, 'rgba(140,225,210,.95)');
  wg.addColorStop(1, 'rgba(95,167,156,0)');
  g.fillStyle = wg; g.fillRect(cx - 22, ny - 1, 44, 2);
  g.beginPath(); g.arc(cx, ny, 4, 0, 7); g.fillStyle = 'rgba(180,245,232,.95)'; g.fill();
  g.beginPath(); g.arc(cx, ny, 8, 0, 7); g.strokeStyle = 'rgba(140,225,210,.4)'; g.lineWidth = 1; g.stroke();
}

/* ── 7. scroll ───────────────────────────────────────────────────── */
let ticking = false, lastScrollY = window.scrollY, vel = 0;
function onScroll() {
  vel = window.scrollY - lastScrollY;
  lastScrollY = window.scrollY;
  if (!ticking) { ticking = true; requestAnimationFrame(frame); }
}
function frame() {
  ticking = false;
  const yTop = window.scrollY + window.innerHeight * 0.35;
  const yBot = window.scrollY + window.innerHeight * 0.85;
  const y = yToTime(clamp(yTop, 0, L.total));
  const y2 = yToTime(clamp(yBot, 0, L.total));
  const f = fmtYear(y);
  const ry = $('#readout-year'), re = $('#readout-era');
  if (ry) ry.textContent = f.big;
  if (re) re.textContent = window.innerWidth < 640
    ? eraOf(y).name
    : eraOf(y).name + (f.sub ? ' · ' + f.sub : '');

  // scale unit in the gutter
  const span = Math.abs(y2 - y);
  const u = span > 2e9 ? 'Gyr' : span > 2e6 ? 'Myr' : span > 2000 ? 'millennium'
    : span > 200 ? 'century' : span > 20 ? 'decade' : 'year';
  const su = $('#scale-unit');
  if (su && su.textContent !== u) su.textContent = u;

  stampPassport(y);
  updateRail();
  if (S.sound) setDepth(y);
  if (S.journey) highlightJourney();
}

function scrollToYear(year, opts = {}) {
  const y = timeToY(year);
  const top = clamp(y - window.innerHeight * (opts.bias || 0.35), 0, L.total - window.innerHeight);
  window.scrollTo({ top, behavior: reduce() ? 'auto' : 'smooth' });
}
function scrollToId(id, opts = {}) {
  const p = placed.find(o => o.e.id === id);
  if (!p) {
    // the story lives in a region that is not currently on a lane: go to its year
    const e = S.byId.get(id);
    if (!e) return;
    scrollToYear(e.year, { bias: 0.32 });
    if (opts.open) setTimeout(() => openDrawer(id), reduce() ? 0 : 520);
    return;
  }
  const top = clamp(p.y - window.innerHeight * 0.32, 0, L.total - window.innerHeight);
  window.scrollTo({ top, behavior: reduce() ? 'auto' : 'smooth' });
  if (opts.open) setTimeout(() => openDrawer(id), reduce() ? 0 : 420);
  flash(p.e.id);
}
function flash(id) {
  const el = document.querySelector(`.card[data-id="${CSS.escape(id)}"]`);
  if (!el) return;
  el.classList.add('active');
  setTimeout(() => el.classList.remove('active'), 1600);
}

/* passport stamps */
function stampPassport(y) {
  const era = eraOf(y);
  if (!era || S.visited.has(era.stamp)) return;
  S.visited.add(era.stamp);
  LS.set('passport', [...S.visited]);
  announce(`Passport stamp earned: ${era.stamp}`);
}

/* ── 8. drawer ───────────────────────────────────────────────────── */
function openDrawer(id) {
  const e = S.byId.get(id);
  if (!e) return;
  S.activeId = id;
  S.lastFocus = document.activeElement;
  const d = $('#drawer');
  $('#drawer-year').textContent = shortYear(e.year) + (e.timeHorizon === 'future_model' ? ' · projection' : '');
  $('#drawer-title').textContent = e.title;
  $('#drawer-region').textContent = (REGIONS[e.region] || REGIONS.global).name + ' · ' + eraOf(e.year).name;

  const body = $('#drawer-body');
  const plate = S.plates[e.id];
  const fig = plate
    ? `<figure class="plate"><img src="${esc(plate)}" width="640" height="480" loading="lazy" alt="${esc(e.alt || e.title)}"></figure>`
    : `<figure class="plate" role="img" aria-label="${esc(e.alt || e.title)}">${plateSVG(e)}</figure>`;

  body.innerHTML = `
    ${fig}
    <p class="story">${esc(e.story || e.hook || '')}</p>
    ${e.sensoryNote ? `<div class="sense"><b>If you stood there</b>${esc(e.sensoryNote)}</div>` : ''}
    ${e.evidence ? `<p class="kv"><b>What survives</b>${esc(e.evidence)}</p>` : ''}
    ${e.comparePrompt ? `<p class="cmp">${esc(e.comparePrompt)}</p>` : ''}
    <div class="dactions">
      <button class="btn primary" id="d-listen" type="button">Listen</button>
      <button class="btn" id="d-journey" type="button">Find in a journey</button>
      <button class="btn" id="d-close2" type="button">Back to the river</button>
    </div>
    <details>
      <summary>Sources &amp; gratitude</summary>
      <ul>${(e.references || []).map(r =>
        `<li><b>${esc(r.label)}</b>${r.note ? ' — ' + esc(r.note) : ''}</li>`).join('')
        || '<li>Original prose written for Chrono of Life.</li>'}
      </ul>
      <p class="fine">Written in original words for this project. With gratitude to the Wikipedia contributors,
      museum catalogues, archaeological surveys and scientific institutions whose public work makes
      a timeline like this possible.</p>
    </details>`;

  d.classList.add('open');
  d.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  $('#drawer-close').focus();
  $('#d-listen').addEventListener('click', () => speak(e));
  $('#d-close2').addEventListener('click', closeDrawer);
  $('#d-journey').addEventListener('click', () => { closeDrawer(); openJourneys(e.id); });
  $$('.card.active').forEach(c => c.classList.remove('active'));
  const card = document.querySelector(`.card[data-id="${CSS.escape(id)}"]`);
  if (card) card.classList.add('active');
}
function closeDrawer() {
  const d = $('#drawer');
  d.classList.remove('open');
  d.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  stopSpeak();
  if (S.lastFocus && S.lastFocus.focus) S.lastFocus.focus();
}

/* procedural plate — a quiet mineral wash, deterministic per entry */
function plateSVG(e) {
  let h = 0;
  for (const ch of e.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const rnd = n => ((h = (h * 1664525 + 1013904223) >>> 0) % n);
  const future = e.timeHorizon === 'future_model';
  const warm = ['#d9c9a8', '#cbb894', '#e3d6ba', '#bfae8b'];
  const cool = ['#b9c7d3', '#a8bacb', '#c9d5df', '#93a7ba'];
  const pal = future ? cool : warm;
  const ink = future ? '#4a6176' : '#6b5334';
  const a = pal[rnd(4)], b = pal[rnd(4)], c = pal[rnd(4)];
  const discX = 90 + rnd(340), discY = 60 + rnd(90), discR = 26 + rnd(30);
  let hills = '';
  for (let i = 0; i < 3; i++) {
    const base = 230 + i * 45;
    let dpath = `M0 ${base}`;
    for (let x = 0; x <= 480; x += 40) {
      dpath += ` Q ${x + 20} ${base - (10 + rnd(40))} ${x + 40} ${base}`;
    }
    dpath += ` L480 480 L0 480 Z`;
    hills += `<path d="${dpath}" fill="${[a, b, c][i]}" opacity="${0.55 + i * 0.12}"/>`;
  }
  let lines = '';
  for (let i = 0; i < 7; i++) {
    const y = 120 + rnd(300);
    lines += `<path d="M${rnd(120)} ${y} Q 240 ${y - 6 + rnd(14)} ${360 + rnd(120)} ${y + rnd(10)}"
      fill="none" stroke="${ink}" stroke-width="0.7" opacity="0.28"/>`;
  }
  return `<svg viewBox="0 0 480 480" preserveAspectRatio="xMidYMid slice" width="480" height="480"
    role="presentation" focusable="false">
    <defs><linearGradient id="g${h}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#f7f2e6"/><stop offset="1" stop-color="${a}"/></linearGradient>
      <filter id="n${h}"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2"/>
      <feColorMatrix type="saturate" values="0"/></filter></defs>
    <rect width="480" height="480" fill="url(#g${h})"/>
    <circle cx="${discX}" cy="${discY}" r="${discR}" fill="${ink}" opacity="0.14"/>
    ${hills}${lines}
    <rect width="480" height="480" filter="url(#n${h})" opacity="0.05"/>
  </svg>`;
}

/* ── 9. panels ───────────────────────────────────────────────────── */
function openSheet(title, html, after) {
  S.lastFocus = S.lastFocus || document.activeElement;
  $('#sheet-title').textContent = title;
  $('#sheet-body').innerHTML = html;
  const sh = $('#sheet');
  sh.classList.add('open');
  sh.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  $('#sheet-close').focus();
  if (after) after($('#sheet-body'));
}
function closeSheet() {
  const sh = $('#sheet');
  sh.classList.remove('open');
  sh.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  stopSpeak();
  if (S.lastFocus && S.lastFocus.focus) S.lastFocus.focus();
}

/* --- fuzzy search ------------------------------------------------- */
const allRows = () => {
  const { fields, rows } = S.index;
  const yi = fields.indexOf('year'), ti = fields.indexOf('title'), ri = fields.indexOf('region');
  const out = (rows || []).map(r => ({ year: r[yi], title: r[ti], region: r[ri], index: true }));
  for (const e of S.events) out.push({ year: e.year, title: e.title, region: e.region, id: e.id });
  return out;
};
function fuzzy(q, list, n = 40) {
  const s = q.trim().toLowerCase();
  if (!s) return list.slice(0, n);
  const scored = [];
  for (const it of list) {
    const t = it.title.toLowerCase();
    let sc = -1;
    if (t.includes(s)) sc = 100 - t.indexOf(s);
    else {
      // subsequence
      let i = 0, gaps = 0, last = -1;
      for (const ch of s) {
        const k = t.indexOf(ch, i);
        if (k < 0) { sc = -1; break; }
        if (last >= 0) gaps += k - last - 1;
        last = k; i = k + 1; sc = 40 - gaps;
      }
      if (i < s.length) sc = -1;
    }
    if (sc > 0) scored.push([sc, it]);
  }
  scored.sort((a, b) => b[0] - a[0] || a[1].year - b[1].year);
  return scored.slice(0, n).map(x => x[1]);
}
function openSearch() {
  openSheet('Jump to an event', `
    <div class="searchbox">
      <input id="q" type="search" placeholder="Try “monsoon”, “printing”, “Ashoka”…"
        aria-label="Search every milestone" autocomplete="off">
    </div>
    <p class="hint" id="qhint">Searching all ${(S.index.rows || []).length + S.events.length} milestones.</p>
    <div id="results" role="listbox" aria-label="Search results"></div>`, body => {
    const q = $('#q', body), res = $('#results', body);
    const list = allRows();
    let t = null;
    const paint = () => {
      const hits = fuzzy(q.value, list, 40);
      res.innerHTML = hits.map((h, i) => `
        <button class="res" type="button" role="option" data-id="${h.id || ''}" data-year="${h.year}" data-i="${i}">
          <span class="y">${shortYear(h.year)}</span>
          <span class="t">${esc(h.title)}</span>
          <span class="r">${(REGIONS[h.region] || {}).name || ''}</span>
        </button>`).join('') || '<p class="hint">Nothing matched. Try a shorter word.</p>';
      $$('.res', res).forEach(b => b.addEventListener('click', () => {
        const id = b.dataset.id;
        closeSheet();
        if (id && S.byId.has(id)) setTimeout(() => scrollToId(id, { open: true }), 60);
        else scrollToYear(Number(b.dataset.year));
      }));
    };
    q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(paint, 90); });
    q.addEventListener('keydown', e => {
      if (e.key === 'Enter') { const first = $('.res', res); if (first) first.click(); }
    });
    paint();
    setTimeout(() => q.focus(), 30);
  });
}

/* --- journeys ----------------------------------------------------- */
function openJourneys(focusId) {
  const list = S.journeys.map(j => `
    <button class="jitem" type="button" data-j="${j.id}">
      <span><b>${esc(j.title)}</b><span>${esc(j.blurb || '')} · ${j.stops.length} stops</span></span>
    </button>`).join('') || '<p class="hint">No journeys bundled yet.</p>';
  openSheet('Story journeys', `
    <p class="hint">Short guided walks along the river. Each stop is a real milestone.</p>
    ${list}
    ${focusId ? `<p class="fine">Looking for a journey that includes the story you were reading.</p>` : ''}`,
    body => {
      $$('.jitem', body).forEach(b => b.addEventListener('click', () => {
        const j = S.journeys.find(x => x.id === b.dataset.j);
        if (!j) return;
        closeSheet();
        startJourney(j, focusId);
      }));
    });
}
function startJourney(j, focusId) {
  S.journey = j;
  const i = focusId ? Math.max(0, j.stops.indexOf(focusId)) : 0;
  S.jIdx = i;
  $('#jrail').classList.add('on');
  $('#b-journey').setAttribute('aria-pressed', 'true');
  updateRail();
  scrollToId(j.stops[S.jIdx]);
  announce(`Journey started: ${j.title}, ${j.stops.length} stops.`);
}
function updateRail() {
  if (!S.journey) return;
  $('#jrail-title').textContent = S.journey.title;
  $('#jrail-count').textContent = `${S.jIdx + 1} / ${S.journey.stops.length}`;
}
function highlightJourney() {
  const j = S.journey;
  if (!j) return;
  const id = j.stops[S.jIdx];
  $$('.card.active').forEach(c => c.classList.remove('active'));
  const el = document.querySelector(`.card[data-id="${CSS.escape(id)}"]`);
  if (el) el.classList.add('active');
}
function endJourney() {
  S.journey = null;
  $('#jrail').classList.remove('on');
  $('#b-journey').setAttribute('aria-pressed', 'false');
  $$('.card.active').forEach(c => c.classList.remove('active'));
}

/* --- quiz --------------------------------------------------------- */
function startQuiz() {
  const pool = S.events.filter(e => e.timeHorizon !== 'future_model');
  S.quiz = { streak: 0, best: LS.get('quizBest', 0), asked: 0, end: Date.now() + 30000, timer: null };
  $('#b-quiz').setAttribute('aria-pressed', 'true');
  quizRound(pool);
  S.quiz.timer = setInterval(() => {
    const left = Math.max(0, Math.ceil((S.quiz.end - Date.now()) / 1000));
    const el = $('#qtime'); if (el) el.textContent = left + 's';
    if (left <= 0) { clearInterval(S.quiz.timer); quizEnd(); }
  }, 250);
}
function quizRound(pool) {
  const q = S.quiz;
  if (!pool.length) return;
  const pick = () => pool[Math.floor(Math.random() * pool.length)];
  const kind = ['earlier', 'century', S.birth ? 'closer' : 'earlier'][Math.floor(Math.random() * 3)];
  let html = '', answer, options = [];

  if (kind === 'century') {
    const a = pick(); let b = pick();
    let guard = 0;
    while (Math.abs(a.year - b.year) < 30 && guard++ < 40) b = pick();
    const same = Math.floor(a.year / 100) === Math.floor(b.year / 100);
    answer = same ? 0 : 1;
    options = ['Same century', 'Different centuries'];
    html = `<p class="hint">Were these two within the same century?</p>
      <p><b>${esc(a.title)}</b> — ${shortYear(a.year)}<br>
      <b>${esc(b.title)}</b> — ${shortYear(b.year)}</p>`;
  } else if (kind === 'closer') {
    const a = pick();
    const d1 = Math.abs(a.year - S.birth.year), d2 = Math.abs(a.year + 500);
    answer = d1 <= d2 ? 0 : 1;
    options = [`Closer to my birth year (${S.birth.year})`, 'Closer to 500 BCE'];
    html = `<p class="hint">Which is this milestone closer to?</p>
      <p><b>${esc(a.title)}</b> — ${shortYear(a.year)}</p>`;
  } else {
    let a = pick(), b = pick(), guard = 0;
    while (a.id === b.id && guard++ < 40) b = pick();
    const aFirst = a.year < b.year;
    answer = aFirst ? 0 : 1;
    options = [a.title, b.title];
    html = `<p class="hint">Which came first?</p>
      <p><b>${esc(a.title)}</b><br><b>${esc(b.title)}</b></p>`;
  }

  openSheet('Upstream or downstream?', `
    <div class="qmeta"><span>Streak ${q.streak} · Best ${q.best}</span><span id="qtime">30s</span></div>
    ${html}
    <div id="qopts">${options.map((o, i) => `<button class="qopt" type="button" data-i="${i}">${esc(o)}</button>`).join('')}</div>`,
    body => {
      $$('.qopt', body).forEach(b => b.addEventListener('click', () => {
        const i = Number(b.dataset.i);
        $$('.qopt', body).forEach(x => x.disabled = true);
        b.classList.add(i === answer ? 'right' : 'wrong');
        if (i !== answer) {
          const right = $$('.qopt', body)[answer];
          if (right) right.classList.add('right');
        }
        q.streak = i === answer ? q.streak + 1 : 0;
        q.asked++;
        if (q.streak > q.best) { q.best = q.streak; LS.set('quizBest', q.best); }
        setTimeout(() => { if (S.quiz) quizRound(pool); }, 850);
      }));
    });
}
function quizEnd() {
  const q = S.quiz || { streak: 0, best: 0, asked: 0 };
  openSheet('Thirty seconds upstream', `
    <p><b>${q.asked}</b> questions answered. Longest streak: <b>${q.best}</b>.</p>
    <p class="fine">The quiz draws only on the milestones bundled with this site, so it works offline.</p>
    <button class="btn primary" id="qagain" type="button">Play again</button>`,
    body => { $('#qagain', body).addEventListener('click', () => { S.quiz = null; startQuiz(); }); });
  S.quiz = null;
  $('#b-quiz').setAttribute('aria-pressed', 'false');
}

/* --- passport ----------------------------------------------------- */
function openPassport() {
  const got = ERAS.filter(e => isFinite(e.from) && e.stamp !== 'Present Waterline' || e.stamp === 'Present Waterline');
  openSheet('Kāla passport', `
    <p class="hint">Quiet stamps for the eras you have floated through. Kept in this browser only.</p>
    <div class="stamps">
      ${got.map(e => `<div class="stamp ${S.visited.has(e.stamp) ? 'got' : ''}">${e.stamp}</div>`).join('')}
    </div>
    <p class="fine">${S.visited.size} of ${got.length} collected. Nothing is uploaded; clearing your browser data clears this.</p>
    <button class="btn" id="pclear" type="button">Reset stamps</button>`,
    body => {
      $('#pclear', body).addEventListener('click', () => {
        S.visited.clear(); LS.del('passport'); openPassport();
      });
    });
}

/* --- postcard ----------------------------------------------------- */
function openPostcard() {
  openSheet('Save a postcard', `
    <p class="hint">Drawn on your device with the Canvas API. Nothing is uploaded.</p>
    <canvas id="pcv" width="1200" height="630" style="width:100%;height:auto;border-radius:8px"></canvas>
    <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
      <button class="btn primary" id="pcsave" type="button">Download PNG</button>
      <button class="btn" id="pcswitch" type="button">Switch to cosmic ratio</button>
    </div>`, body => {
    let mode = 'year';
    const draw = () => {
      const c = $('#pcv', body), g = c.getContext('2d');
      const W = 1200, H = 630;
      const yTop = yToTime(clamp(window.scrollY + innerHeight * 0.35, 0, L.total));
      const grd = g.createLinearGradient(0, 0, 0, H);
      grd.addColorStop(0, '#0d2233'); grd.addColorStop(0.55, '#0a1622'); grd.addColorStop(1, '#050b12');
      g.fillStyle = grd; g.fillRect(0, 0, W, H);
      // water lines
      for (let i = 0; i < 26; i++) {
        const y = 90 + i * 21;
        g.strokeStyle = `rgba(120,180,200,${0.05 + (i % 4) * 0.012})`;
        g.lineWidth = 1;
        g.beginPath();
        for (let x = 0; x <= W; x += 24) {
          const yy = y + Math.sin((x + i * 40) / 90) * (3 + i * 0.2);
          x === 0 ? g.moveTo(x, yy) : g.lineTo(x, yy);
        }
        g.stroke();
      }
      g.fillStyle = '#f4eee2';
      g.font = '600 30px "Iowan Old Style", Georgia, serif';
      g.fillText('Chrono of Life', 72, 100);
      g.fillStyle = 'rgba(199,154,75,.95)';
      g.font = '500 16px ui-monospace, monospace';
      g.fillText(mode === 'year' ? 'YOU ARE FLOATING AT' : 'YOUR SHARE OF COSMIC TIME', 72, 190);

      g.fillStyle = '#ffffff';
      g.font = '500 104px "Iowan Old Style", Georgia, serif';
      if (mode === 'year') {
        const f = fmtYear(yTop);
        g.fillText(f.big, 72, 296);
        g.fillStyle = 'rgba(200,220,235,.8)';
        g.font = '400 26px system-ui, sans-serif';
        g.fillText(f.sub + ' · ' + eraOf(yTop).name, 72, 340);
      } else {
        const r = cosmicRatio();
        g.font = '500 74px "Iowan Old Style", Georgia, serif';
        g.fillText(r.pct, 72, 286);
        g.fillStyle = 'rgba(200,220,235,.8)';
        g.font = '400 22px system-ui, sans-serif';
        g.fillText('of the 500 BCE to today band', 72, 322);
        g.font = '400 30px ui-monospace, monospace';
        g.fillStyle = '#c79a4b';
        g.fillText(r.cosmic, 72, 380);
        g.font = '400 20px system-ui, sans-serif';
        g.fillStyle = 'rgba(200,220,235,.7)';
        g.fillText('of the 13.8 billion years since the Big Bang', 72, 412);
      }
      g.fillStyle = 'rgba(160,185,205,.55)';
      g.font = '400 18px system-ui, sans-serif';
      g.fillText(siteLine(), 72, H - 56);
      if (S.birth) {
        g.fillStyle = 'rgba(160,185,205,.55)';
        g.fillText('anchored to a birth year kept only on this device', 72, H - 30);
      }
    };
    $('#pcsave', body).addEventListener('click', () => {
      const a = document.createElement('a');
      a.download = 'chrono-of-life-postcard.png';
      a.href = $('#pcv', body).toDataURL('image/png');
      a.click();
      announce('Postcard saved.');
    });
    $('#pcswitch', body).addEventListener('click', () => { mode = mode === 'year' ? 'cosmic' : 'year'; draw(); });
    draw();
  });
}

function siteLine() {
  const host = location.hostname.replace(/^www\./, '');
  const path = location.pathname.replace(/index\.html$/, '');
  return host + path;
}

function cosmicRatio() {
  const b = S.birth;
  if (!b) return { pct: '—', cosmic: '—' };
  const yrs = NOW_YEAR - (b.year + (b.month - 1) / 12);
  const band = NOW_YEAR + 500;
  const pct = (yrs / band) * 100;
  const share = yrs / 13.8e9;
  const exp = share > 0 ? Math.floor(Math.log10(share)) : 0;
  const mant = share / Math.pow(10, exp);
  return {
    pct: pct < 0.01 ? pct.toExponential(2).replace('e-', ' × 10⁻') + '%' : pct.toFixed(2) + '%',
    cosmic: `${mant.toFixed(2)} × 10^${exp}`
  };
}

/* --- sources ------------------------------------------------------ */
function openSources() {
  openSheet('Sources & gratitude', `
    <p>Every story on this site was written in original words for this project. Nothing is fetched live
    from Wikipedia, and no reader is sent away from the river to understand a milestone.</p>
    <h3>With gratitude to</h3>
    <ul>
      <li>The <b>Wikipedia</b> contributors, whose openly licensed summaries of tens of thousands of
      topics made a first draft of this timeline possible.</li>
      <li><b>Wikimedia Commons</b> and museum open-access collections — the British Museum, the
      Smithsonian, the Met and the National Museum, New Delhi.</li>
      <li><b>Archaeological Survey of India</b> excavation reports and site notices.</li>
      <li><b>UNESCO World Heritage</b> nomination dossiers, a quiet goldmine of measured detail.</li>
      <li><b>NASA, ESA and the James Webb Space Telescope</b> public science pages, and the
      <b>IPCC</b> assessment reports for the projected horizons.</li>
    </ul>
    <h3>How to read the two kinds of card</h3>
    <p>Solid cream cards are measured history. Cards with a dashed edge and a slate tint are
    <b>projections</b> — models, not memories. They are marked “model” on purpose.</p>
    <h3>Licence</h3>
    <p class="fine">This project is released under CC0-1.0. The prose and the generated plates are original
    work dedicated to the public domain. See <code>SOURCES.md</code> in the repository for the full note.</p>`);
}

/* --- more menu ---------------------------------------------------- */
function openMore() {
  openSheet('More', `
    <button class="jitem" type="button" data-act="passport"><span><b>Kāla passport</b>
      <span>${S.visited.size} era stamps collected on this device.</span></span></button>
    <button class="jitem" type="button" data-act="postcard"><span><b>Save a postcard</b>
      <span>Export a clean PNG of where you are floating.</span></span></button>
    <button class="jitem" type="button" data-act="sources"><span><b>Sources &amp; gratitude</b>
      <span>Who made this possible, and how to read a projected card.</span></span></button>
    <button class="jitem" type="button" data-act="tour"><span><b>Take the tour</b>
      <span>Replay the quick guide to navigating the river of time.</span></span></button>
    <button class="jitem" type="button" data-act="clear"><span><b>Clear my birth date</b>
      <span>${S.birth ? 'Currently anchored to ' + S.birth.year + '.' : 'No birth date is stored.'}</span></span></button>`,
    body => {
      $$('[data-act]', body).forEach(b => b.addEventListener('click', () => {
        const a = b.dataset.act;
        if (a === 'passport') openPassport();
        if (a === 'postcard') openPostcard();
        if (a === 'sources') openSources();
        if (a === 'tour') { closeSheet(); setTimeout(() => startTour(true), 120); }
        if (a === 'clear') { clearBirth(); closeSheet(); }
      }));
    });
}

/* ── 10. listen ──────────────────────────────────────────────────── */
let utt = null;
function speak(e) {
  if (!('speechSynthesis' in window)) { announce('This browser cannot speak.'); return; }
  stopSpeak();
  const text = e.narration || e.hook || e.story || e.title;
  utt = new SpeechSynthesisUtterance(text);
  const voices = speechSynthesis.getVoices();
  const pref = voices.find(v => /en[-_]IN/i.test(v.lang)) || voices.find(v => /^en/i.test(v.lang));
  if (pref) utt.voice = pref;
  utt.lang = pref ? pref.lang : 'en-IN';
  utt.rate = 0.94; utt.pitch = 1;
  utt.onend = () => { S.listening = false; $('#b-listen').setAttribute('aria-pressed', 'false'); };
  speechSynthesis.speak(utt);
  S.listening = true;
  $('#b-listen').setAttribute('aria-pressed', 'true');
  announce('Reading aloud.');
}
function stopSpeak() {
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  S.listening = false;
  const b = $('#b-listen'); if (b) b.setAttribute('aria-pressed', 'false');
}
function listenCurrent() {
  if (S.listening) { stopSpeak(); return; }
  const id = S.activeId || nearestPlaced()?.e.id;
  const e = S.byId.get(id);
  if (e) { speak(e); if (!$('#drawer').classList.contains('open')) openDrawer(e.id); }
}

/* ── 11. ambience ────────────────────────────────────────────────── */
let actx = null, noiseGain = null, noiseFilter = null;
function toggleSound() {
  S.sound = !S.sound;
  $('#b-sound').setAttribute('aria-pressed', String(S.sound));
  LS.set('sound', S.sound);
  syncTourSoundButtons();
  if (S.sound) startNoise(); else stopNoise();
}
function syncTourSoundButtons() {
  $$('[data-tour-sound]').forEach(btn => {
    btn.setAttribute('aria-pressed', String(S.sound));
    btn.textContent = S.sound ? '🔊 Water sound: On' : '🔇 Water sound: Off';
  });
}
function startNoise() {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    if (!noiseGain) {
      const len = actx.sampleRate * 4;
      const buf = actx.createBuffer(1, len, actx.sampleRate);
      const d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        last = (last + 0.02 * w) / 1.02;
        d[i] = last * 3.5;
      }
      const src = actx.createBufferSource();
      src.buffer = buf; src.loop = true;
      noiseFilter = actx.createBiquadFilter();
      noiseFilter.type = 'lowpass';
      noiseFilter.frequency.value = 620;
      noiseGain = actx.createGain();
      noiseGain.gain.value = 0;
      src.connect(noiseFilter).connect(noiseGain).connect(actx.destination);
      src.start();
    }
    noiseGain.gain.cancelScheduledValues(actx.currentTime);
    noiseGain.gain.linearRampToValueAtTime(0.055, actx.currentTime + 1.4);
  } catch { /* audio unavailable */ }
}
function stopNoise() {
  if (noiseGain && actx) {
    noiseGain.gain.cancelScheduledValues(actx.currentTime);
    noiseGain.gain.linearRampToValueAtTime(0, actx.currentTime + 0.6);
  }
}
function setDepth(y) {
  if (!noiseFilter || !actx) return;
  const depth = clamp((timeToY(NOW_YEAR) - timeToY(y)) / 4000, -1, 1);
  noiseFilter.frequency.setTargetAtTime(420 + (1 - depth) * 520, actx.currentTime, 0.4);
}

/* ── 12. birth anchor ────────────────────────────────────────────── */
function setBirth(d, m, y) {
  if (!(y > 1900 && y <= now.getFullYear())) return false;
  if (!(m >= 1 && m <= 12)) return false;
  const dim = new Date(y, m, 0).getDate();
  if (!(d >= 1 && d <= dim)) return false;
  S.birth = { day: d, month: m, year: y };
  LS.set('birth', S.birth);
  renderAnchorStrip();
  drawSpine();
  buildPills();
  announce(`Anchored to ${y}. Your age band is drawn on the waterline.`);
  return true;
}
function clearBirth() {
  S.birth = null; LS.del('birth');
  renderAnchorStrip(); drawSpine(); buildPills();
  announce('Birth date cleared from this device.');
}
const ANCHOR_FORM = `
  <p id="anchor-h"><b>Anchor the river to your own life?</b> Optional. Your birth date stays in this browser only — never sent anywhere.</p>
  <div class="fields">
    <label class="sr-only" for="bd-d">Day</label>
    <input id="bd-d" inputmode="numeric" maxlength="2" placeholder="DD" autocomplete="bday-day">
    <span class="sep" aria-hidden="true">/</span>
    <label class="sr-only" for="bd-m">Month</label>
    <input id="bd-m" inputmode="numeric" maxlength="2" placeholder="MM" autocomplete="bday-month">
    <span class="sep" aria-hidden="true">/</span>
    <label class="sr-only" for="bd-y">Year</label>
    <input id="bd-y" inputmode="numeric" maxlength="4" placeholder="YYYY" autocomplete="bday-year">
    <button class="btn primary" id="bd-set" type="button">Anchor</button>
    <button class="btn ghost" id="bd-skip" type="button">Skip</button>
  </div>`;

function renderAnchorStrip() {
  const a = $('#anchor');
  if (S.birth) {
    const b = S.birth;
    const r = cosmicRatio();
    a.classList.remove('hide');
    a.innerHTML = `<p><b>Anchored to ${b.day}/${b.month}/${b.year}.</b>
      You are ${ageOf(b)} — ${r.pct} of the 500 BCE to today band, and ${r.cosmic} of the whole
      13.8 billion years. The gold band at the waterline is your life; the two faint bands above it
      are a parent and a grandparent.</p>
      <div class="fields"><button class="btn" id="bd-clear" type="button">Clear date</button>
      <button class="btn ghost" id="bd-hide" type="button">Hide</button></div>`;
    $('#bd-clear').addEventListener('click', clearBirth);
    $('#bd-hide').addEventListener('click', () => a.classList.add('hide'));
  } else {
    a.innerHTML = ANCHOR_FORM;
    wireAnchorForm();
  }
}

function wireAnchorForm() {
  const d = $('#bd-d'), m = $('#bd-m'), y = $('#bd-y');
  if (!d) return;
  const attempt = () => {
    if (setBirth(+d.value, +m.value, +y.value)) {
      $('#anchor').classList.remove('hide');
      scrollToYear(NOW_YEAR);
    } else if (d.value && m.value && y.value) {
      announce('That date did not look right. Use DD / MM / YYYY.');
      d.focus();
    }
  };
  $('#bd-set').addEventListener('click', attempt);
  [d, m, y].forEach(inp => inp.addEventListener('keydown', e => { if (e.key === 'Enter') attempt(); }));
  $('#bd-skip').addEventListener('click', () => {
    $('#anchor').classList.add('hide');
    LS.set('anchorskipped', true);
    scrollToYear(NOW_YEAR);
  });
}
function ageOf(b) {
  const birth = new Date(b.year, b.month - 1, b.day);
  let y = now.getFullYear() - birth.getFullYear();
  let m = now.getMonth() - birth.getMonth();
  let d = now.getDate() - birth.getDate();
  if (d < 0) { m--; d += new Date(now.getFullYear(), now.getMonth(), 0).getDate(); }
  if (m < 0) { y--; m += 12; }
  return `${y} years, ${m} months, ${d} days`;
}

/* ── 13. top bar pills & dock wiring ─────────────────────────────── */
function buildPills() {
  const anchors = [
    { label: '13.8B', year: -13.8e9 },
    { label: '4.6B', year: -4.54e9 },
    { label: '500 BCE', year: -500 },
    { label: '1 CE', year: 1 },
    { label: '1500', year: 1500 },
    S.birth ? { label: 'My Birth', year: S.birth.year + (S.birth.month - 1) / 12 } : null,
    { label: 'Now', year: NOW_YEAR },
    { label: 'Future', year: 2100 }
  ].filter(Boolean);
  const p = $('#pills');
  p.innerHTML = anchors.map(a =>
    `<button class="pill" type="button" data-year="${a.year}">${a.label}</button>`).join('')
    + (S.birth ? `<button class="pill warn" type="button" id="clear-pill">Clear date</button>` : '');
  $$('.pill', p).forEach(b => {
    if (b.id === 'clear-pill') { b.addEventListener('click', clearBirth); return; }
    b.addEventListener('click', () => scrollToYear(Number(b.dataset.year)));
  });
}

function nearestPlaced(dir) {
  const yMid = window.scrollY + window.innerHeight * 0.35;
  const sorted = placed.slice().sort((a, b) => a.y - b.y);
  if (dir > 0) return sorted.find(p => p.y > yMid + 8);
  for (let i = sorted.length - 1; i >= 0; i--) if (sorted[i].y < yMid - 8) return sorted[i];
  return null;
}
function step(dir) {
  const n = nearestPlaced(dir);
  if (!n) { announce(dir > 0 ? 'Nothing further downstream.' : 'Nothing further upstream.'); return; }
  scrollToId(n.e.id);
}

/* ── 14. ripples ─────────────────────────────────────────────────── */
function initRipples() {
  if (reduce()) return;
  const c = $('#ripples');
  const g = c.getContext('2d');
  let w = 0, h = 0, t = 0, v = 0;
  const fit = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = c.width = Math.floor(innerWidth * dpr);
    h = c.height = Math.floor(innerHeight * dpr);
    c.style.width = innerWidth + 'px'; c.style.height = innerHeight + 'px';
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  fit();
  addEventListener('resize', fit, { passive: true });
  const bands = Array.from({ length: 7 }, (_, i) => ({
    y: 0.08 + i * 0.13, amp: 6 + i * 2.4, sp: 0.00016 + i * 0.00004, ph: i * 1.7
  }));
  const loop = () => {
    t += 16;
    v += (vel - v) * 0.06; vel *= 0.9;
    g.clearRect(0, 0, innerWidth, innerHeight);
    for (const b of bands) {
      g.beginPath();
      const yy = innerHeight * b.y + v * (0.4 + b.y);
      for (let x = 0; x <= innerWidth; x += 12) {
        const y = yy + Math.sin(x * 0.006 + t * b.sp * 100 + b.ph) * b.amp
          + Math.sin(x * 0.017 + t * 0.0009) * (b.amp * 0.35);
        x === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
      }
      g.strokeStyle = `rgba(120,170,190,${0.035 + b.y * 0.05})`;
      g.lineWidth = 1;
      g.stroke();
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

/* ── 15. keyboard & focus trap ───────────────────────────────────── */
function trapFocus(container, e) {
  if (e.key !== 'Tab') return;
  const f = $$('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])', container)
    .filter(x => !x.disabled && x.offsetParent !== null);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { last.focus(); e.preventDefault(); }
  else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
}
function wireKeys() {
  document.addEventListener('keydown', e => {
    if (document.body.classList.contains('driver-active')) return;
    const inField = /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName);
    const sheetOpen = $('#sheet').classList.contains('open');
    const drawerOpen = $('#drawer').classList.contains('open');
    if (e.key === 'Escape') {
      if (sheetOpen) { closeSheet(); return; }
      if (drawerOpen) { closeDrawer(); return; }
      if (S.journey) { endJourney(); return; }
    }
    if (e.key === 'Tab') {
      if (sheetOpen) return trapFocus($('#sheet'), e);
      if (drawerOpen) return trapFocus($('#drawer'), e);
    }
    if (inField) return;
    if (e.key === '/') { e.preventDefault(); openSearch(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); step(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); step(-1); }
    else if (e.key === 'l' || e.key === 'L') { listenCurrent(); }
    else if (e.key === 'j' || e.key === 'J') { openJourneys(); }
    else if (e.key === 'q' || e.key === 'Q') { startQuiz(); }
    else if (e.key === 'Home') { e.preventDefault(); scrollToYear(-13.8e9); }
    else if (e.key === 'End') { e.preventDefault(); scrollToYear(2100); }
  });
}

/* ── 16. boot / build ────────────────────────────────────────────── */
function build() {
  S.laneB = LS.get('laneB', 'mediterranean');
  if (!REGIONS[S.laneB] || S.laneB === 'india') S.laneB = 'mediterranean';
  $('#laneB').value = S.laneB;

  buildScale();
  layoutCards();
  render();
  buildPills();
  renderAnchorStrip();

  // event wiring
  $('#cards').addEventListener('click', e => {
    const c = e.target.closest('.card');
    if (c) openDrawer(c.dataset.id);
  });
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', debounce(() => {
    buildScale(); layoutCards(); render();
  }, 180));

  $('#b-past').addEventListener('click', () => step(-1));
  $('#b-future').addEventListener('click', () => step(1));
  $('#b-jump').addEventListener('click', openSearch);
  $('#b-journey').addEventListener('click', () => openJourneys());
  $('#b-quiz').addEventListener('click', () => { S.quiz ? quizEnd() : startQuiz(); });
  $('#b-listen').addEventListener('click', listenCurrent);
  $('#b-sound').addEventListener('click', toggleSound);
  $('#b-more').addEventListener('click', openMore);
  $('#drawer-close').addEventListener('click', closeDrawer);
  $('#sheet-close').addEventListener('click', closeSheet);
  $('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') closeSheet(); });
  $('#jprev').addEventListener('click', () => jstep(-1));
  $('#jnext').addEventListener('click', () => jstep(1));
  $('#jexit').addEventListener('click', endJourney);
  $('#lanehead-b').addEventListener('click', () => {
    const order = ['mediterranean', 'east-asia', 'west-asia', 'americas'];
    const next = order[(order.indexOf(S.laneB) + 1) % order.length];
    S.laneB = next; LS.set('laneB', next); $('#laneB').value = next;
    buildScale(); layoutCards(); render();
    announce('Second lane now shows ' + REGIONS[next].name);
  });
  $('#laneB').addEventListener('change', e => {
    S.laneB = e.target.value; LS.set('laneB', S.laneB);
    buildScale(); layoutCards(); render();
    announce('Second lane now shows ' + REGIONS[S.laneB].name);
  });

  if (LS.get('anchorskipped', false)) $('#anchor').classList.add('hide');

  wireKeys();
  initRipples();
  if (LS.get('sound', false)) { /* start only after a gesture */ $('#b-sound').setAttribute('aria-pressed', 'false'); }

  // start at today's waterline
  requestAnimationFrame(() => {
    window.scrollTo(0, clamp(timeToY(NOW_YEAR) - innerHeight * 0.35, 0, L.total));
    frame();
  });
}

function jstep(d) {
  if (!S.journey) return;
  S.jIdx = clamp(S.jIdx + d, 0, S.journey.stops.length - 1);
  updateRail();
  scrollToId(S.journey.stops[S.jIdx]);
  announce(`Stop ${S.jIdx + 1} of ${S.journey.stops.length}.`);
}
function debounce(fn, ms) {
  let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
}

/* ── 17. first-visit coach marks (Driver.js) ─────────────────────── */
let tourInstance = null;
let tourShownSession = false;

function isElVisible(sel) {
  const el = $(sel);
  if (!el) return false;
  const st = getComputedStyle(el);
  if (st.display === 'none' || st.visibility === 'hidden' || st.opacity === '0') return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && r.right > 0 && r.left < window.innerWidth;
}

function tourSoundMarkup() {
  const label = S.sound ? '🔊 Water sound: On' : '🔇 Water sound: Off';
  return `<button type="button" class="tour-sound" data-tour-sound aria-pressed="${S.sound}">${label}</button>`;
}

function buildTourSteps() {
  const isMobile = window.innerWidth <= 640;
  const regionSel = isElVisible('#laneB-wrap') ? '#laneB-wrap' : '#lanehead-b';
  const steps = [
    {
      popover: {
        title: 'Welcome to the river of time',
        description:
          'A calm journey through 13.8 billion years — celebrating the festival called life. ' +
          'Take a quick 15-second look around, or skip anytime.' +
          `<div>${tourSoundMarkup()}</div>`,
        side: 'over',
        align: 'center'
      }
    }
  ];

  if (isElVisible('#pills')) {
    steps.push({
      element: '#pills',
      popover: {
        title: 'Jump across deep time',
        description: isMobile
          ? 'Swipe and tap any era pill — 13.8B years ago, 500 BCE, Today, or Future — to leap across billions of years.'
          : 'Click any era pill — from 13.8B years ago and 500 BCE to Today or Future — to leap instantly without long scrolling.',
        side: 'bottom',
        align: 'center'
      }
    });
  }

  if (isElVisible(regionSel)) {
    steps.push({
      element: regionSel,
      popover: {
        title: 'Two worlds, side by side',
        description: isMobile
          ? 'Tap this lane chip to switch the second region and compare India with Mediterranean, East Asia, West Asia, or the Americas.'
          : 'Switch the second lane to compare India alongside Mediterranean, East Asia, West Asia, or the Americas at the same moment in history.',
        side: 'bottom',
        align: isMobile ? 'center' : 'end'
      }
    });
  }

  if (isElVisible('#dock')) {
    steps.push({
      element: '#dock',
      popover: {
        title: 'Swim upstream & downstream',
        description: isMobile
          ? 'Use ↑ Past and ↓ Future to step between stories, Jump to search all 2,226 events, or open Journey and Quiz.'
          : 'Scroll or tap ↑ Past / ↓ Future to move through time. Press / to search all 2,226 events, J for Journeys, or Q for a quick Quiz.',
        side: 'top',
        align: 'center'
      }
    });
  }

  const soundEl = $('#b-sound');
  const soundFullyVisible = soundEl && isElVisible('#b-sound') && (() => {
    const r = soundEl.getBoundingClientRect();
    return r.left >= 0 && r.right <= window.innerWidth;
  })();
  if (soundFullyVisible) {
    steps.push({
      element: '#b-sound',
      popover: {
        title: 'Background sound & narration',
        description:
          'Toggle the gentle water soundscape anytime from here, or tap Listen to have the current story read aloud.' +
          `<div>${tourSoundMarkup()}</div>`,
        side: 'top',
        align: 'end'
      }
    });
  } else {
    steps.push({
      element: '#dock',
      popover: {
        title: 'Background sound & narration',
        description:
          'Swipe the bottom dock for Listen (read aloud) and Sound (gentle water soundscape), or toggle it right here.' +
          `<div>${tourSoundMarkup()}</div>`,
        side: 'top',
        align: 'center'
      }
    });
  }

  return steps;
}

function finishTour() {
  LS.set('tourDone', true);
  tourShownSession = true;
  tourInstance = null;
  announce('Tour dismissed. You can replay it anytime from More.');
}

function startTour(force = false) {
  const driverFactory = window.driver && window.driver.js && window.driver.js.driver;
  if (!driverFactory) return;
  if (!force && (LS.get('tourDone', false) || tourShownSession)) return;
  if ($('#drawer').classList.contains('open') || $('#sheet').classList.contains('open')) return;

  if (tourInstance) {
    try { tourInstance.destroy(); } catch {}
    tourInstance = null;
  }

  const steps = buildTourSteps();
  if (!steps.length) return;

  tourShownSession = true;
  tourInstance = driverFactory({
    animate: !reduce(),
    allowClose: true,
    overlayColor: '#040a10',
    overlayOpacity: 0.72,
    stagePadding: 6,
    stageRadius: 10,
    popoverClass: 'chrono-tour',
    popoverOffset: 12,
    smoothScroll: false,
    disableActiveInteraction: false,
    showProgress: true,
    progressText: '{{current}} of {{total}}',
    nextBtnText: 'Next →',
    prevBtnText: '← Back',
    doneBtnText: 'Start exploring',
    steps,
    onPopoverRender(popover) {
      // Wire any inline sound toggle button inside this step
      $$('[data-tour-sound]', popover.description).forEach(btn => {
        btn.addEventListener('click', e => {
          e.stopPropagation();
          toggleSound();
        });
      });
      syncTourSoundButtons();

      // Add explicit "Skip" button in the footer (not on the final step)
      const isLast = tourInstance && tourInstance.isLastStep();
      if (!isLast && popover.footerButtons && !$('.tour-skip', popover.footerButtons)) {
        const skipBtn = document.createElement('button');
        skipBtn.type = 'button';
        skipBtn.className = 'tour-skip';
        skipBtn.textContent = 'Skip';
        skipBtn.setAttribute('aria-label', 'Skip the welcome tour');
        skipBtn.addEventListener('click', () => {
          if (tourInstance) tourInstance.destroy();
        });
        popover.footerButtons.insertBefore(skipBtn, popover.footerButtons.firstChild);
      }
    },
    onDestroyed() {
      finishTour();
    }
  });

  tourInstance.drive();
}

function maybeStartTour() {
  if (LS.get('tourDone', false) || tourShownSession) return;
  if (window.driver && window.driver.js && window.driver.js.driver) {
    startTour(false);
  } else {
    // Wait briefly in case deferred script finishes a tick after boot fade
    setTimeout(() => startTour(false), 300);
  }
}

boot();
