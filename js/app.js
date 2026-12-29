import { COCKTAILS, KINDS, LEVELS, LOADS, MAX_ICE, MIXERS, PRESETS, TYPES, TYPE_ORDER, describe, loadOf, recipe, setExtras, sizesFor } from './catalog.js';
import { BURN, bacAt, clearAt, curve, grams, kcal, peakBac, rise, toPct } from './alcohol.js';
import * as store from './store.js';
import { discoBall, garland, glass, icon, lemon, lights } from './art.js';
import { bars, columns, figure, timeCurve } from './charts.js';
import { shareCard, shareText } from './share.js';

const $ = (sel, root = document) => root.querySelector(sel);
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const HOUR = 3600e3;
const COLORS = { copa: '#dbfe87', birra: '#cec288', chupito: '#6f8695', level: '#ffe381' };

let state = store.load();
let demoState = null;
const S = () => demoState ?? state;
let editing = null; // { night, drink }
let othersOpen = false;
let range = '90';
let installEvent = null;

/* ---------- claro u oscuro ---------- */
function applyTheme() {
  const theme = store.themeAt(state.theme);
  if (document.documentElement.dataset.theme === theme && applyTheme.done) return;
  applyTheme.done = true;
  document.documentElement.dataset.theme = theme;
  $('meta[name=theme-color]').content = theme === 'light' ? '#e8effa' : '#1c448e';
}

/* ---------- formato ---------- */
const nf = (n, d = 0) => n.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: 'always' });
const hhmm = (t) => new Date(t).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
// Lo que pasa antes de las 7 de la mañana pertenece a la noche anterior.
const nightDay = (n) => new Date(store.nightStart(n) - 7 * HOUR);
const fmtDay = (d, o) => d.toLocaleDateString('es-ES', o);
const longDay = (n) => { const x = fmtDay(nightDay(n), { weekday: 'long', day: 'numeric', month: 'long' }); return x[0].toUpperCase() + x.slice(1); };
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const count = (n, type) => n.drinks.filter((d) => d.type === type).length;
const sum = (a, f) => a.reduce((x, y) => x + f(y), 0);
const pctText = (p) => (p > 100 ? '+100%' : `${p}%`);
const maxLevel = (n) => Math.max(0, ...n.drinks.map((d) => d.level ?? 0));
const breakdown = (n) => TYPE_ORDER.filter((t) => count(n, t)).map((t) => plural(count(n, t), TYPES[t].one, TYPES[t].many)).join(', ');

function persist() {
  if (demoState) return;
  if (!store.save(state)) toast('No se ha podido guardar. Libera espacio o sal del modo privado.');
}

/* ---------- aviso con deshacer ---------- */
let toastTimer;
function toast(text, undo) {
  const el = $('#toast');
  el.replaceChildren(Object.assign(document.createElement('span'), { textContent: text }));
  if (undo) {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Deshacer' });
    b.onclick = () => { undo(); el.classList.remove('on'); persist(); render(); };
    el.append(b);
  }
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('on'), undo ? 7000 : 4000);
}

/* ---------- confeti ---------- */
function confetti(type) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || $('#tank').classList.contains('strong')) return;
  const box = document.createElement('div');
  box.className = 'confetti';
  const palette = ['#dbfe87', '#ffe381', '#ffffff', '#cec288', '#6f8695'];
  for (let i = 0; i < 44; i++) {
    const p = document.createElement('i');
    const side = (Math.random() - 0.5) * innerWidth * 1.1;
    p.style.cssText = `left:${{ copa: 18, birra: 50, chupito: 82 }[type]}%;background:${palette[i % 5]};width:${6 + (i % 3) * 3}px;height:${i % 4 ? 11 : 7}px`;
    box.append(p);
    p.animate([
      { transform: 'translate(0,0) rotate(0)', opacity: 1 },
      { transform: `translate(${side * 0.7}px,${-innerHeight * (0.35 + Math.random() * 0.4)}px) rotate(${Math.random() * 540}deg)`, opacity: 1, offset: 0.4, easing: 'cubic-bezier(.4,0,.8,.6)' },
      { transform: `translate(${side}px,60px) rotate(${Math.random() * 1200}deg)`, opacity: 0.9 },
    ], { duration: 1300 + Math.random() * 700, easing: 'cubic-bezier(.1,.8,.3,1)', fill: 'forwards' });
  }
  // Dentro del diálogo si está abierto: solo así queda por encima.
  ($('#sheet').open ? $('#sheet') : document.body).append(box);
  setTimeout(() => box.remove(), 2100);
}

/* ---------- noche ---------- */
function currentBac(now = Date.now()) {
  return bacAt(store.carried(S(), now), now, S().profile);
}

function renderTank() {
  const now = Date.now();
  const n = store.openNight(S());
  const bac = currentBac(now);
  const pct = toPct(bac);
  const last = n?.drinks.findLast((d) => d.level)?.level ?? 0;
  const total = n?.drinks.length ?? 0;
  const tank = $('#tank');
  tank.style.setProperty('--p', Math.min(1, pct / 100));
  tank.style.setProperty('--tilt', `${last > 2 ? (last - 2) * (total % 2 ? 0.7 : -0.7) : 0}deg`);
  tank.querySelectorAll('.marks i').forEach((m) => {
    const gap = Number(m.textContent) - pct;
    m.classList.toggle('under', gap < 0);
    m.classList.toggle('near', Math.abs(gap) < 8);
  });
  const big = $('#total');
  if (big.textContent && Number(big.textContent) < total) {
    big.classList.remove('pop');
    void big.offsetWidth;
    big.classList.add('pop');
  }
  big.textContent = total;
  $('#pct').textContent = pctText(pct);
  const buddy = $('#buddy');
  if (buddy.dataset.level !== String(last)) { buddy.innerHTML = lemon(last, true); buddy.dataset.level = last; }

  $('#garland').innerHTML = garland(n?.drinks.map((d) => d.type));

  const strong = last >= 9 || pct >= 75;
  tank.classList.toggle('strong', strong);
  const facts = $('#facts');
  if (!total && pct === 0) {
    facts.innerHTML = '<p class="lead">Toca abajo lo que te acabas de pedir y ya está apuntado.</p>';
  } else {
    const cal = n ? sum(n.drinks, kcal) : 0;
    facts.innerHTML = `<p class="lead">${nf(bac, 2)} g/L en sangre${cal ? `, ${nf(cal)} kcal` : ''}</p>
      <p>${strong ? 'Vas fuerte: agua, comida y vuelve con alguien. Si alguien no responde, <a href="tel:112">llama al 112</a>. Si' : bac > 0 ? `A cero sobre las ${hhmm(clearAt(bac, now))}. Es una estimación: si` : 'Si'} has bebido, no conduzcas.</p>`;
  }
}

function renderAdders() {
  const n = store.openNight(S());
  $('#adders').innerHTML = TYPE_ORDER.map((t) => {
    const c = n ? count(n, t) : 0;
    return `<button type="button" class="adder ${t}" data-act="add" data-type="${t}" aria-label="Apuntar ${TYPES[t].one}. Llevas ${c}">
      <span class="adder-top">${glass({ type: t, ...S().last[t] })}<b>${c}</b></span>
      <span class="adder-label">${icon('plus')}${TYPES[t].label}</span></button>`;
  }).join('');
}

function drinkRow(d, night) {
  const lvl = d.level
    ? `<span class="lvl">${lemon(d.level)}<b>${d.level}</b></span>`
    : '<span class="lvl ask">¿Nivel?</span>';
  return `<li><button type="button" class="row" data-act="edit" data-night="${night.id}" data-id="${d.id}">
    ${glass(d)}<span class="row-main"><strong>${esc(describe(d))}</strong><span>${hhmm(d.t)}, ${nf(kcal(d))} kcal, +${toPct(rise(d, S().profile))}%</span></span>${lvl}</button></li>`;
}
function waterRow(t, night) {
  return `<li class="row water">${icon('drop')}<span class="row-main"><strong>Agua</strong><span>${hhmm(t)}</span></span>
    <button type="button" class="round small" data-act="del-water" data-night="${night.id}" data-t="${t}" aria-label="Quitar el agua de las ${hhmm(t)}">${icon('close')}</button></li>`;
}
function logList(n) {
  return `<ul class="rows">${[...n.drinks.map((d) => [d.t, drinkRow(d, n)]), ...n.waters.map((t) => [t, waterRow(t, n)])]
    .sort((a, b) => b[0] - a[0]).map((x) => x[1]).join('')}</ul>`;
}

const CARE = `<div class="care"><p><strong>Vas fuerte.</strong> Para un rato, bebe agua y come algo. No vuelvas a casa por tu cuenta.</p>
  <p>Si alguien no responde, respira raro o no se despierta, túmbalo de lado y llama al <a href="tel:112">112</a>.</p></div>`;

function renderLog() {
  const n = store.openNight(S());
  const p = S().profile;
  const strong = $('#tank').classList.contains('strong');
  $('#log').innerHTML = `
    <div class="log-head"><h2>Registro</h2>
      ${n?.drinks.length ? `<button type="button" class="btn ghost" data-act="share" data-night="${n.id}">${icon('share')}<span class="share-label">Compartir</span></button>` : ''}
      <button type="button" class="btn ghost" data-act="water">${icon('drop')}Un agua</button></div>
    ${strong ? CARE : ''}
    ${p.set ? '' : `<button type="button" class="hint" data-act="profile">${icon('person')}<span>El porcentaje está hecho para ${p.kg} kg. <b>Pon tu peso</b></span></button>`}
    ${n ? logList(n) + '<button type="button" class="btn wide" data-act="close-night">Terminar la noche</button>'
      : `<p class="empty">Aquí saldrá cada bebida con su hora, sus calorías y lo tinkie winkie que ibas. Puedes tocarla para corregirla.</p>`}`;
}

/* ---------- hoja de bebida ---------- */
const chips = (name, options, current, cls = '') => `<div class="chips ${cls}">${options.map(([v, label, sub]) =>
  `<label><input type="radio" name="${name}" value="${esc(v)}"${String(v) === String(current) ? ' checked' : ''}><span>${esc(label)}${sub ? `<small>${esc(sub)}</small>` : ''}</span></label>`).join('')}</div>`;
const field = (legend, body, cls = '') => `<fieldset class="${cls}"><legend>${legend}</legend>${body}</fieldset>`;
const stepper = (act, label, value, down, up) => `<div class="stepper" role="group" aria-label="${label}">
  <button type="button" data-act="${act}" data-by="-1" aria-label="${down}">${icon('minus')}</button><output id="o-${act}">${value}</output>
  <button type="button" data-act="${act}" data-by="1" aria-label="${up}">${icon('plus')}</button></div>`;

const isCocktail = (d) => d.type === 'copa' && !!KINDS.copa[d.kind].cocktail;
const presetIndex = (d) => PRESETS.findIndex((p) => p.kind === d.kind && p.mixer === d.mixer);

function whatFields(d) {
  if (d.type !== 'copa') {
    const opts = Object.entries(KINDS[d.type]).map(([id, k]) => [id, k.name]);
    return field(d.type === 'birra' ? '¿Qué es?' : '¿De qué?', chips('kind', opts, d.kind));
  }
  const pi = presetIndex(d);
  const otherName = pi < 0 ? describe(d) : '';
  const extras = S().extras.filter((x) => !x.hidden);
  return field('¿Qué te has pedido?', `${chips('preset', PRESETS.map((p, i) => [i, p.name]), pi, 'two')}
    <button type="button" class="others${otherName ? ' on' : ''}" data-act="others" aria-expanded="${othersOpen}" aria-controls="others">
      <span>${otherName ? esc(otherName) : 'Otros cócteles y extras'}</span>${icon('next')}</button>
    <div id="others" ${othersOpen ? '' : 'hidden'}>
      <h3>Cócteles</h3>${chips('cocktail', Object.entries(COCKTAILS).map(([id, k]) => [id, k.name]), d.kind)}
      <h3>Extras</h3>${extras.length ? chips('cocktail', extras.map((x) => [x.id, x.name]), d.kind) : '<p class="fine">Lo que añadas aquí se queda guardado para otras noches.</p>'}
      <button type="button" class="btn ghost" data-act="extra-form">${icon('plus')}Añadir una bebida</button>
      <div id="extra-slot"></div>
    </div>`);
}

const EXTRA_FORM = `<form id="extra-form" class="extra-form" novalidate>
  <label class="full">Nombre<input name="name" maxlength="28" autocomplete="off" placeholder="El de la barraca" required></label>
  <label>Alcohol (ml)<input name="ml" type="number" inputmode="numeric" min="5" max="1000" value="50"></label>
  <label>Graduación (%)<input name="abv" type="number" inputmode="decimal" min="0" max="96" step="any" value="40"></label>
  <label class="full">Calorías del resto (refresco, zumo, azúcar)<input name="extra" type="number" inputmode="numeric" min="0" max="1500" value="80"></label>
  <p class="error" id="extra-error" role="alert"></p>
  <button class="btn primary full">Guardar y usar</button></form>`;

const levelField = (d) => field('<span class="sr">¿Cómo de tinkie winkie vas?</span>', `
  <div class="mood"><div id="mood-face">${lemon(d.level ?? 0)}</div><p><span aria-hidden="true">¿Cómo de tinkie winkie vas?</span><strong id="mood-text">${d.level ? LEVELS[d.level] : 'Del 1 al 10, sin mentir'}</strong></p></div>
  <div class="levels">${LEVELS.slice(1).map((l, i) => `<label><input type="radio" name="level" value="${i + 1}" aria-label="${i + 1}, ${l}"${d.level === i + 1 ? ' checked' : ''}><span>${i + 1}</span></label>`).join('')}</div>`);

function sizeField(d) {
  const sizes = sizesFor(d.type, d.kind);
  if (d.type === 'copa') {
    const now = loadOf(d);
    return field('¿Cómo de cargado va?', `<div class="loads" id="loads" data-n="${now + 1}">${sizes.map(([name, ml, emoji], i) =>
      `<label><input type="radio" name="ml" value="${ml}"${i === now ? ' checked' : ''}><span><i class="gauge" aria-hidden="true"></i><em aria-hidden="true">${emoji}</em><b>${name}</b><small>${ml} ml</small></span></label>`).join('')}</div>`);
  }
  return field('¿Qué tamaño?', chips('ml', sizes.map(([n, ml]) => [ml, n, `${ml} ml`]), d.ml, 'seg'));
}

function mixField(d) {
  if (d.type !== 'copa' || isCocktail(d)) return '';
  const spirits = Object.entries(KINDS.copa).filter(([, k]) => !k.cocktail).map(([id, k]) => [id, k.name]);
  return `${field('Refresco', chips('mixer', Object.entries(MIXERS).map(([id, m]) => [id, m.name]), d.mixer))}
    ${field('Alcohol', chips('kind', spirits, d.kind))}`;
}

function sheetBody(d) {
  return `${whatFields(d)}${levelField(d)}${sizeField(d)}
    ${d.type === 'copa' ? `<div class="pair">
      <div><span class="lab">Hielos</span>${stepper('ice', 'Hielos', d.ice, 'Quitar un hielo', 'Añadir un hielo')}</div>
      <div><span class="lab">Limón</span><label class="switch"><input type="checkbox" name="lemon"${d.lemon ? ' checked' : ''} aria-label="Con limón"><span></span></label></div></div>` : ''}
    ${mixField(d)}
    <div class="pair"><div><span class="lab">Hora</span>${stepper('time', 'Hora', hhmm(d.t), '15 minutos antes', '15 minutos después')}</div></div>`;
}

function openSheet(night, drink) {
  editing = { night, drink };
  othersOpen = false;
  const el = $('#sheet');
  el.innerHTML = `<header class="sheet-head"><div id="sheet-glass"></div>
      <div><h2 id="sheet-title" tabindex="-1" autofocus></h2><p id="sheet-nums"></p></div></header>
    <div class="sheet-scroll" id="sheet-scroll">${sheetBody(drink)}</div>
    <footer class="sheet-foot"><button type="button" class="btn ghost" data-act="del-drink">${icon('trash')}Quitar</button>
      <button type="button" class="btn primary" data-act="close-sheet">Listo</button></footer>`;
  refreshSheet();
  if (!el.open) el.showModal();
  $('#sheet-scroll').scrollTop = 0;
}

function refreshSheet() {
  const { drink: d } = editing;
  $('#sheet-glass').innerHTML = glass(d);
  $('#sheet-title').textContent = describe(d);
  $('#sheet-nums').innerHTML = `<b>${nf(kcal(d))}</b> kcal, <b>${nf(grams(d), 1)}</b> g de alcohol, <b>+${toPct(rise(d, S().profile))}%</b>`;
}
function rebuildSheet(focusSel) {
  const sc = $('#sheet-scroll');
  const y = sc.scrollTop;
  sc.innerHTML = sheetBody(editing.drink);
  sc.scrollTop = y;
  refreshSheet();
  if (focusSel) $(focusSel, sc)?.focus({ preventScroll: true });
}

function remember(d) {
  const { id: _i, t: _t, level: _l, type, ...conf } = d;
  S().last[type] = conf;
}

function addDrink(type) {
  const now = Date.now();
  let n = store.openNight(S());
  if (!n) { n = { id: store.uid(), drinks: [], waters: [], end: null }; S().nights.push(n); }
  const d = { id: store.uid(), t: now, type, ...S().last[type], level: null };
  n.drinks.push(d);
  navigator.vibrate?.(18);
  navigator.storage?.persist?.();
  persist();
  render();
  openSheet(n, d);
  confetti(type);
}

function dropIfEmpty(n) {
  if (!n.drinks.length && !n.waters.length) S().nights.splice(S().nights.indexOf(n), 1);
}
function removeDrink(n, d) {
  const before = structuredClone(S().nights);
  n.drinks.splice(n.drinks.indexOf(d), 1);
  dropIfEmpty(n);
  persist();
  toast(`${describe(d)}: fuera`, () => { S().nights = before; });
  if (!S().nights.includes(n) && location.hash.startsWith('#n/')) location.hash = '#historial';
}

/* ---------- historial ---------- */
const closed = () => S().nights.filter((n) => n.end);

function emptyPage(title, text) {
  return `<h1>${title}</h1><div class="blank">${lemon(2)}<p>${text}</p>
    ${demoState ? '' : '<button type="button" class="btn" data-act="demo-on">Ver con datos de ejemplo</button>'}</div>`;
}

function renderHistory() {
  const el = $('#v-historial');
  const list = closed().reverse();
  if (!list.length) { el.innerHTML = emptyPage('Historial', 'Cuando termines una noche se guarda aquí. Si se te olvida cerrarla, se cierra sola a las 8 horas sin apuntar nada.'); return; }
  const months = Map.groupBy ? Map.groupBy(list, (n) => fmtDay(nightDay(n), { month: 'long', year: 'numeric' }))
    : list.reduce((m, n) => { const k = fmtDay(nightDay(n), { month: 'long', year: 'numeric' }); m.set(k, [...(m.get(k) ?? []), n]); return m; }, new Map());
  el.innerHTML = `<h1>Historial</h1>${[...months].map(([m, ns]) => `<h2 class="month">${m[0].toUpperCase() + m.slice(1)}</h2><ul class="rows">${ns.map((n) => {
    const l = maxLevel(n);
    const d = nightDay(n);
    return `<li><a class="row" href="#n/${n.id}"><span class="date"><b>${d.getDate()}</b>${fmtDay(d, { weekday: 'short' })}</span>
      <span class="row-main"><strong>${plural(n.drinks.length, 'bebida', 'bebidas')}</strong><span>${breakdown(n) || 'Solo agua'}</span></span>
      ${l ? `<span class="lvl" aria-label="Nivel máximo ${l}">${lemon(l)}<b>${l}</b></span>` : icon('next')}</a></li>`;
  }).join('')}</ul>`).join('')}`;
}

let painters = [];
const paintAll = () => painters.forEach((f) => f.paint());

function renderDetail(id) {
  const el = $('#v-detalle');
  const n = S().nights.find((x) => x.id === id);
  if (!n) { location.replace('#historial'); return; }
  const p = S().profile;
  const l = maxLevel(n);
  const cal = sum(n.drinks, kcal);
  // Arrastra lo que quedase de una noche anterior cercana.
  const start = store.nightStart(n);
  const pool = store.carried(S(), start).filter((d) => d.t < start || n.drinks.includes(d));
  const peak = n.drinks.reduce((m, d) => Math.max(m, bacAt(pool, d.t, p)), 0);
  el.innerHTML = `<a class="backlink" href="#historial">${icon('back')}Historial</a>
    <h1>${longDay(n)}</h1>
    <div class="recap">${lemon(l)}<p>${n.drinks.length ? `${breakdown(n)}. Fueron <b>${nf(cal)} kcal</b> y tocaste techo en el <b>${pctText(toPct(peak))}</b> de borrachera${l ? `, con un <b>${l}</b> en la escala: ${LEVELS[l].toLowerCase()}` : ''}.` : 'Noche de agua. Así también se sale.'}</p></div>
    ${n.drinks.length ? `<button type="button" class="btn" data-act="share" data-night="${n.id}">${icon('share')}Compartir la noche</button>` : ''}
    <div id="detail-charts"></div>
    <h2>Registro</h2>${logList(n)}
    <button type="button" class="btn danger wide" data-act="del-night" data-night="${n.id}">${icon('trash')}Borrar esta noche</button>`;
  painters = [];
  if (!n.drinks.length) return;
  const box = $('#detail-charts');
  const end = Math.max(n.end ?? Date.now(), store.lastEvent(n) + HOUR);
  const pts = curve(pool, end, p).filter(([t]) => t >= start);
  const marks = n.drinks.map((d) => ({ t: d.t, value: (bacAt(pool, d.t, p) / 2) * 100, color: COLORS[d.type], title: `${describe(d)}, ${hhmm(d.t)}`, rows: [[pctText(toPct(bacAt(pool, d.t, p))), 'de borrachera'], [`${nf(bacAt(pool, d.t, p), 2)}`, 'g/L en sangre']] }));
  painters.push(figure({
    title: 'Borrachera estimada durante la noche',
    legend: TYPE_ORDER.filter((t) => count(n, t)).map((t) => [TYPES[t].label, COLORS[t]]),
    head: ['Hora', 'Bebida', 'Borrachera'],
    rows: n.drinks.map((d, i) => [hhmm(d.t), describe(d), marks[i].rows[0][0]]),
    draw: (width) => timeCurve(pts, marks, { width, fmt: (t) => `${new Date(t).getHours()} h` }),
  }));
  if (n.drinks.some((d) => d.level)) {
    painters.push(figure({
      title: 'Nivel tinkie winkie con cada bebida',
      head: ['N.º', 'Bebida', 'Nivel'],
      rows: n.drinks.map((d, i) => [i + 1, describe(d), d.level ?? 'Sin apuntar']),
      draw: (width) => columns(n.drinks.map((d, i) => ({ label: `${i + 1}.ª`, title: `${i + 1}.ª: ${describe(d)}`, parts: d.level ? [{ value: d.level, color: COLORS.level, name: LEVELS[d.level] }] : [] })), { width, height: 170, yMax: 10, capLabels: true }),
    }));
  }
  box.append(...painters);
  paintAll();
}

/* ---------- estadísticas ---------- */
const RANGES = [['30', '30 días'], ['90', '3 meses'], ['365', '1 año'], ['0', 'Todo']];

function buckets(nights) {
  if (nights.length <= 14) return { unit: 'noche', list: nights.map((n) => ({ key: fmtDay(nightDay(n), { day: 'numeric', month: 'short' }), title: longDay(n), nights: [n] })) };
  const span = (nightDay(nights.at(-1)) - nightDay(nights[0])) / (24 * HOUR);
  const weekly = span <= 7 * 18;
  const list = [];
  const at = nightDay(nights[0]);
  at.setHours(0, 0, 0, 0);
  if (weekly) at.setDate(at.getDate() - ((at.getDay() + 6) % 7)); else at.setDate(1);
  while (at <= nightDay(nights.at(-1))) {
    const next = new Date(at);
    if (weekly) next.setDate(next.getDate() + 7); else next.setMonth(next.getMonth() + 1);
    const from = +at, to = +next;
    list.push({
      key: fmtDay(at, weekly ? { day: 'numeric', month: 'short' } : { month: 'short' }),
      title: weekly ? `Semana del ${fmtDay(at, { day: 'numeric', month: 'long' })}` : fmtDay(at, { month: 'long', year: 'numeric' }),
      nights: nights.filter((n) => +nightDay(n) >= from && +nightDay(n) < to),
    });
    at.setTime(to);
  }
  return { unit: weekly ? 'semana' : 'mes', list };
}

function renderStats() {
  const el = $('#v-datos');
  painters = [];
  const all = closed().filter((n) => n.drinks.length);
  if (!all.length) { el.innerHTML = emptyPage('Estadísticas', 'Con tu primera noche terminada empiezan las gráficas: cuánto bebes, qué días y a qué ritmo subes de nivel.'); return; }
  const from = range === '0' ? 0 : Date.now() - range * 24 * HOUR;
  const nights = all.filter((n) => store.nightStart(n) >= from);
  const filter = `<fieldset class="range"><legend class="sr">Periodo</legend>${chips('range', RANGES, range, 'seg')}</fieldset>`;
  if (!nights.length) { el.innerHTML = `<h1>Estadísticas</h1>${filter}<p class="empty">Ninguna noche en este periodo. Prueba con uno más largo.</p>`; return; }
  const p = S().profile;
  const drinks = nights.flatMap((n) => n.drinks);
  const levels = nights.map(maxLevel).filter(Boolean);
  const top = nights.reduce((a, b) => (b.drinks.length > a.drinks.length ? b : a));
  const avgPeak = sum(nights, (n) => peakBac(n.drinks, p)) / nights.length;
  const stat = (label, value) => `<div><dt>${label}</dt><dd>${value}</dd></div>`;
  el.innerHTML = `<h1>Estadísticas</h1>${filter}
    <dl class="stats">${stat('Noches', nights.length)}${stat('Bebidas por noche', nf(drinks.length / nights.length, 1))}
      ${stat('Calorías', nf(sum(drinks, kcal)))}${stat('Borrachera máxima media', pctText(toPct(avgPeak)))}</dl>
    <p class="summary">La más larga: <a href="#n/${top.id}">${longDay(top).toLowerCase()}</a>, con ${plural(top.drinks.length, 'bebida', 'bebidas')}.${levels.length ? ` De media acabas en un ${nf(sum(levels, (x) => x) / levels.length, 1)} tinkie winkie.` : ''}</p>
    <div class="charts" id="charts"></div>`;

  const { unit, list } = buckets(nights);
  painters.push(figure({
    title: `Bebidas por ${unit}`,
    legend: TYPE_ORDER.map((t) => [TYPES[t].label, COLORS[t]]),
    head: [unit[0].toUpperCase() + unit.slice(1), ...TYPE_ORDER.map((t) => TYPES[t].label)],
    rows: list.map((b) => [b.key, ...TYPE_ORDER.map((t) => sum(b.nights, (n) => count(n, t)))]),
    draw: (width) => columns(list.map((b) => ({ label: b.key, title: b.title, parts: TYPE_ORDER.map((t) => { const value = sum(b.nights, (n) => count(n, t)); return { value, color: COLORS[t], name: value === 1 ? TYPES[t].one : TYPES[t].many }; }) })), { width }),
  }));

  const byN = [];
  nights.forEach((n) => n.drinks.forEach((d, i) => { if (d.level && i < 12) (byN[i] ??= []).push(d.level); }));
  const ramp = Array.from(byN, (a, i) => ({ n: i + 1, avg: a?.length ? sum(a, (x) => x) / a.length : 0, c: a?.length ?? 0 }));
  const hit = ramp.find((r) => r.avg >= 7);
  if (ramp.length) painters.push(figure({
    title: 'Cómo subes con cada bebida',
    note: hit ? `Tu nivel medio llega al 7 en la ${hit.n}.ª.` : 'Nivel tinkie winkie medio según cuántas llevabas.',
    head: ['Bebida', 'Nivel medio', 'Veces apuntado'],
    rows: ramp.map((r) => [`${r.n}.ª`, r.c ? nf(r.avg, 1) : 'Sin datos', r.c]),
    draw: (width) => columns(ramp.map((r) => ({ label: `${r.n}.ª`, title: `${r.n}.ª bebida`, parts: [{ value: r.avg, show: nf(r.avg, 1), color: COLORS.level, name: `de nivel medio (${plural(r.c, 'vez', 'veces')})` }] })), { width, yMax: 10 }),
  }));

  const days = [1, 2, 3, 4, 5, 6, 0].map((w) => [w, nights.filter((n) => nightDay(n).getDay() === w)]);
  const names = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  painters.push(figure({
    title: 'Noches por día de la semana',
    head: ['Día', 'Noches', 'Bebidas por noche'],
    rows: days.map(([w, ns]) => [names[w], ns.length, ns.length ? nf(sum(ns, (n) => n.drinks.length) / ns.length, 1) : '0']),
    draw: (width) => columns(days.map(([w, ns]) => ({ label: names[w], title: names[w], parts: [{ value: ns.length, color: COLORS.level, name: `${ns.length === 1 ? 'noche' : 'noches'}${ns.length ? `, ${nf(sum(ns, (n) => n.drinks.length) / ns.length, 1)} bebidas de media` : ''}` }] })), { width, height: 170, every: 1, capLabels: true }),
  }));

  const tally = new Map();
  drinks.forEach((d) => { const k = d.type === 'birra' ? KINDS.birra[d.kind].name : describe(d); const e = tally.get(k) ?? { label: k, value: 0, color: COLORS[d.type] }; e.value++; tally.set(k, e); });
  const fav = [...tally.values()].sort((a, b) => b.value - a.value);
  painters.push(figure({
    title: 'Lo que más pides', head: ['Bebida', 'Veces'], rows: fav.map((f) => [f.label, f.value]), draw: () => bars(fav.slice(0, 6)),
  }));
  const cubatas = drinks.filter((d) => d.type === 'copa');
  if (cubatas.length) {
    const loads = LOADS.map(([name, emoji], i) => ({ label: `${emoji} ${name}`, value: cubatas.filter((d) => loadOf(d) === i).length, color: COLORS.copa }));
    const usual = loads.reduce((a, b) => (b.value > a.value ? b : a));
    painters.push(figure({
      title: 'Cómo te cargas los cubatas', note: `Lo más habitual: ${usual.label.slice(usual.label.indexOf(' ') + 1).toLowerCase()}, con ${nf(sum(cubatas, (d) => d.ml) / cubatas.length)} ml de alcohol de media.`,
      head: ['Carga', 'Copas'], rows: loads.map((l) => [l.label, l.value]), draw: () => bars(loads),
    }));
  }
  $('#charts').append(...painters);
  paintAll();
}

/* ---------- compartir ---------- */
let sharing = null; // { night, show, data, file, src }

function shareData(n) {
  const open = !n.end;
  const now = Date.now();
  const start = store.nightStart(n);
  const pool = store.carried(S(), start).filter((d) => d.t < start || n.drinks.includes(d));
  const pct = toPct(open ? currentBac(now) : Math.max(...n.drinks.map((d) => bacAt(pool, d.t, S().profile))));
  const level = (open ? n.drinks.findLast((d) => d.level)?.level : maxLevel(n)) || null;
  return {
    open, level, pctValue: pct, pct: pctText(pct), total: n.drinks.length, types: n.drinks.map((d) => d.type),
    breakdown: breakdown(n), kcal: nf(sum(n.drinks, kcal)), date: longDay(n), strong: pct >= 75 || level >= 9,
    counts: TYPE_ORDER.map((t) => ({ count: count(n, t), label: TYPES[t].label, color: COLORS[t] === COLORS.chupito ? '#cfdbea' : COLORS[t], config: n.drinks.findLast((d) => d.type === t) ?? { type: t, ...S().last[t] } })),
  };
}

const appUrl = () => location.origin + location.pathname;
const NETS = [['WhatsApp', (t) => `https://wa.me/?text=${t}`], ['Telegram', (t) => `https://t.me/share/url?url=${encodeURIComponent(appUrl())}&text=${t}`], ['X', (t) => `https://x.com/intent/post?text=${t}`]];

function openShare(night) {
  sharing = { night, data: shareData(night), show: { pct: true, level: true, kcal: true } };
  const el = $('#share');
  const native = !!navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] });
  const opts = [['pct', 'Borrachera'], ['level', 'Tinkie winkie'], ['kcal', 'Calorías']].filter(([k]) => k !== 'level' || sharing.data.level);
  el.innerHTML = `<header class="sheet-head plain"><h2 id="share-title" tabindex="-1" autofocus>Compartir</h2>
      <button type="button" class="round" data-act="close-share" aria-label="Cerrar">${icon('close')}</button></header>
    <div class="sheet-scroll share-view"><div id="share-pic"><div class="share-wait"></div></div>
      <fieldset><legend class="sr">Qué se ve</legend><div class="chips">${opts.map(([v, l]) => `<label><input type="checkbox" name="show" value="${v}" checked><span>${l}</span></label>`).join('')}</div></fieldset>
      <div class="share-links" id="share-links"></div></div>
    <footer class="sheet-foot">${native ? `<button type="button" class="btn ghost" data-act="share-save">Guardar</button>
      <button type="button" class="btn primary" data-act="share-send" disabled>${icon('share')}Compartir</button>` : '<button type="button" class="btn primary" data-act="share-save" disabled>Guardar imagen</button>'}</footer>`;
  el.showModal();
  paintShare();
}

// La imagen se prepara antes del toque: el móvil solo abre su menú justo al pulsar.
async function paintShare() {
  const job = sharing;
  const { data, show } = job;
  const turn = job.turn = (job.turn ?? 0) + 1;
  const text = encodeURIComponent(shareText(data, show, appUrl()));
  const bare = encodeURIComponent(shareText(data, show));
  $('#share-links').innerHTML = `${NETS.map(([name, to]) => `<a class="btn" target="_blank" rel="noopener" href="${esc(to(name === 'Telegram' ? bare : text))}">${name}</a>`).join('')}<button type="button" class="btn" data-act="share-copy">Copiar</button>`;
  try {
    const blob = await shareCard(data, show);
    if (sharing !== job || job.turn !== turn) return;
    URL.revokeObjectURL(job.src);
    job.src = URL.createObjectURL(blob);
    job.file = new File([blob], 'cuantas-llevo.png', { type: 'image/png' });
    $('#share-pic').replaceChildren(Object.assign(new Image(), { src: job.src, alt: shareText(data, show) }));
    $('#share .primary').disabled = false;
  } catch {
    if (sharing === job) $('#share-pic').innerHTML = '<p class="fine">No se ha podido crear la imagen. Puedes mandar el texto con los botones de abajo.</p>';
  }
}

async function sendShare() {
  const { data, show, file } = sharing;
  try {
    await navigator.share({ files: [file], text: shareText(data, show, appUrl()) });
    $('#share').close();
  } catch (e) {
    if (e.name !== 'AbortError') saveShare();
  }
}
function saveShare() {
  if (!sharing.src) return;
  Object.assign(document.createElement('a'), { href: sharing.src, download: 'cuantas-llevo.png' }).click();
}
async function copyShare(b) {
  try { await navigator.clipboard.writeText(shareText(sharing.data, sharing.show, appUrl())); b.textContent = 'Copiado'; } catch { b.textContent = 'No se pudo'; }
}

/* ---------- ajustes ---------- */
function openSettings() {
  const p = S().profile;
  const extras = S().extras.filter((x) => !x.hidden);
  const el = $('#settings');
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  el.innerHTML = `<header class="sheet-head plain"><h2 id="settings-title" tabindex="-1" autofocus>Ajustes</h2>
      <button type="button" class="round" data-act="close-settings" aria-label="Cerrar">${icon('close')}</button></header>
    <div class="sheet-scroll">
      <div class="pair"><div><label class="lab" for="kg">Peso (kg)</label><div class="stepper">
        <button type="button" data-act="kg" data-by="-1" aria-label="Un kilo menos">${icon('minus')}</button>
        <input id="kg" type="number" inputmode="numeric" min="35" max="220" value="${p.kg}">
        <button type="button" data-act="kg" data-by="1" aria-label="Un kilo más">${icon('plus')}</button></div></div></div>
      ${field('Cuerpo para el cálculo', chips('sex', [['hombre', 'Hombre'], ['mujer', 'Mujer'], ['media', 'Media']], p.sex, 'seg'))}
      <p class="fine">El alcohol se reparte distinto según el peso y el agua del cuerpo. Con «Media» usamos un valor intermedio.</p>
      ${field('Apariencia', chips('theme', [['auto', 'Automática'], ['light', 'Clara'], ['dark', 'Oscura']], state.theme, 'seg'))}
      <p class="fine">En automática es clara de 8:00 a 20:00 y oscura por la noche.</p>
      ${extras.length ? `<h3>Tus extras</h3><ul class="extras">${extras.map((x) => `<li><span>${esc(x.name)}<small>${x.ml} ml al ${nf(x.abv, x.abv % 1 ? 1 : 0)}%</small></span>
        <button type="button" class="round small" data-act="hide-extra" data-id="${x.id}" aria-label="Quitar ${esc(x.name)}">${icon('close')}</button></li>`).join('')}</ul>` : ''}
      ${standalone ? '' : `<h3>Ponla en tu pantalla de inicio</h3><p class="fine">${installEvent ? 'Se abre como una app y funciona sin cobertura.' : 'En iPhone: Compartir y «Añadir a pantalla de inicio». En Android: menú del navegador e «Instalar». Así funciona sin cobertura y el móvil no borra tu historial.'}</p>
        ${installEvent ? '<button type="button" class="btn wide" data-act="install">Instalar</button>' : ''}`}
      <h3>Tus datos</h3><p class="fine">Todo se guarda solo en este móvil. Haz una copia si vas a cambiar de teléfono.</p>
      <div class="btns"><button type="button" class="btn" data-act="export">Guardar copia</button>
        <label class="btn" tabindex="0" role="button">Recuperar copia<input type="file" id="import" accept="application/json,.json" hidden></label></div>
      <details class="how"><summary>Cómo se calcula el porcentaje</summary><p>Usamos la fórmula de Widmark: los gramos de alcohol entre tu peso y el agua de tu cuerpo, restando ${nf(BURN, 2)} g/L por hora. El 100% equivale a 2 g/L, una intoxicación seria. Comer, dormir poco o la medicación cambian mucho el resultado, así que no sirve para decidir si puedes conducir ni como dato médico.</p></details>
      <button type="button" class="btn danger wide" data-act="wipe">${icon('trash')}Borrar todo</button>
      <p class="fine">Solo para mayores de 18 años.</p>
    </div><footer class="sheet-foot"><button type="button" class="btn primary" data-act="close-settings">Guardar</button></footer>`;
  if (!el.open) el.showModal();
}

function setKg(v) {
  const kg = Math.round(Math.min(220, Math.max(35, Number(v) || S().profile.kg)));
  Object.assign(S().profile, { kg, set: true });
  $('#kg').value = kg;
  persist();
}

function exportData() {
  const url = URL.createObjectURL(new Blob([JSON.stringify(state, null, 1)], { type: 'application/json' }));
  Object.assign(document.createElement('a'), { href: url, download: `cuantas-llevo-${new Date().toISOString().slice(0, 10)}.json` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
async function importData(file) {
  try {
    const { state: next, added } = store.merge(state, JSON.parse(await file.text()));
    state = next;
    persist();
    $('#settings').close();
    render();
    toast(added ? `Recuperadas ${plural(added, 'noche', 'noches')}` : 'Esa copia ya estaba entera aquí');
  } catch {
    $('#settings').close();
    toast('Ese archivo no es una copia de esta app. Busca uno que empiece por «cuantas-llevo».');
  }
}

/* ---------- navegación ---------- */
const TABS = [['noche', 'Esta noche', 'moon'], ['historial', 'Historial', 'list'], ['datos', 'Estadísticas', 'chart']];
let shown = null;

function render() {
  if (store.autoClose(S())) persist();
  const hash = location.hash.slice(1);
  const id = hash.startsWith('n/') ? hash.slice(2) : null;
  const view = id ? 'detalle' : TABS.some(([t]) => t === hash) ? hash : 'noche';
  for (const v of ['noche', 'historial', 'datos', 'detalle']) $(`#v-${v}`).hidden = v !== view;
  document.body.dataset.view = view;
  $('#nav').innerHTML = TABS.map(([t, label, ic]) => `<a href="#${t}"${t === view || (t === 'historial' && id) ? ' aria-current="page"' : ''}>${icon(ic)}<span>${label}</span></a>`).join('');
  $('#demo-bar').hidden = !demoState;
  if (view === 'noche') { renderTank(); renderAdders(); renderLog(); }
  if (view === 'historial') renderHistory();
  if (view === 'datos') renderStats();
  if (view === 'detalle') renderDetail(id);
  if (shown !== hash) { scrollTo(0, 0); shown = hash; }
}

const actions = {
  add: (b) => addDrink(b.dataset.type),
  edit: (b) => { const n = S().nights.find((x) => x.id === b.dataset.night); openSheet(n, n.drinks.find((d) => d.id === b.dataset.id)); },
  water: () => {
    const now = Date.now();
    let n = store.openNight(S());
    if (!n) { n = { id: store.uid(), drinks: [], waters: [], end: null }; S().nights.push(n); }
    n.waters.push(now);
    persist(); render();
    toast('Agua apuntada. Bien jugado.', () => { n.waters.splice(n.waters.indexOf(now), 1); dropIfEmpty(n); });
  },
  'del-water': (b) => {
    const n = S().nights.find((x) => x.id === b.dataset.night);
    const before = structuredClone(S().nights);
    n.waters.splice(n.waters.indexOf(Number(b.dataset.t)), 1);
    dropIfEmpty(n);
    persist(); render();
    toast('Agua: fuera', () => { S().nights = before; });
  },
  'close-night': () => {
    const n = store.openNight(S());
    n.end = Date.now();
    persist();
    location.hash = `#n/${n.id}`;
    toast('Noche guardada', () => { n.end = null; location.hash = '#noche'; });
  },
  'del-night': (b) => {
    const i = S().nights.findIndex((x) => x.id === b.dataset.night);
    const [n] = S().nights.splice(i, 1);
    persist();
    location.hash = '#historial';
    toast('Noche borrada', () => { S().nights.splice(i, 0, n); });
  },
  'close-sheet': () => $('#sheet').close(),
  'del-drink': () => { const { night, drink } = editing; removeDrink(night, drink); $('#sheet').close(); },
  others: (b) => {
    othersOpen = !othersOpen;
    b.setAttribute('aria-expanded', othersOpen);
    $('#others').hidden = !othersOpen;
  },
  'extra-form': (b) => { b.hidden = true; $('#extra-slot').innerHTML = EXTRA_FORM; $('#extra-form [name=name]').focus(); },
  ice: (b) => {
    const d = editing.drink;
    d.ice = Math.min(MAX_ICE, Math.max(0, d.ice + Number(b.dataset.by)));
    $('#o-ice').textContent = d.ice;
    changed();
  },
  time: (b) => {
    const { drink: d, night } = editing;
    const min = store.lastEvent(night) - 20 * HOUR;
    d.t = Math.max(min, Math.min(Date.now(), d.t + b.dataset.by * 15 * 60e3));
    night.drinks.sort((x, y) => x.t - y.t);
    if (night.end) night.end = Math.max(night.end, store.lastEvent(night));
    $('#o-time').textContent = hhmm(d.t);
    changed();
  },
  share: (b) => openShare(S().nights.find((x) => x.id === b.dataset.night)),
  'share-send': sendShare,
  'share-save': saveShare,
  'share-copy': copyShare,
  'close-share': () => $('#share').close(),
  profile: openSettings,
  'close-settings': () => { if (!S().profile.set) setKg($('#kg').value); $('#settings').close(); },
  kg: (b) => setKg(Number($('#kg').value) + Number(b.dataset.by)),
  'hide-extra': (b) => { S().extras.find((x) => x.id === b.dataset.id).hidden = true; persist(); openSettings(); },
  export: exportData,
  install: async () => { await installEvent.prompt(); installEvent = null; openSettings(); },
  wipe: (b) => {
    if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Toca otra vez para borrar todas tus noches'; return; }
    const before = structuredClone(state);
    state = store.clean({ profile: state.profile, theme: state.theme });
    persist();
    $('#settings').close();
    render();
    toast('Todo borrado', () => { state = store.clean(before); });
  },
  'demo-on': () => { demoState = store.demo(); location.hash === '#datos' ? render() : (location.hash = '#datos'); },
  'demo-off': () => { demoState = null; setExtras(state.extras); render(); },
};

function changed() { remember(editing.drink); persist(); refreshSheet(); }

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (b) { actions[b.dataset.act]?.(b); return; }
  if (e.target.matches('dialog.sheet')) e.target.close(); // toque en el fondo
});
document.addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('label[role=button]')) { e.preventDefault(); e.target.click(); }
});
document.addEventListener('change', (e) => {
  const { name, value, checked, id } = e.target;
  if (name === 'range') { range = value; renderStats(); $(`#v-datos input[value="${range}"]`)?.focus(); return; }
  if (name === 'theme') { state.theme = value; store.save(state); applyTheme(); return; }
  if (name === 'show') { sharing.show[value] = checked; paintShare(); return; }
  if (name === 'sex') { Object.assign(S().profile, { sex: value, set: true }); persist(); return; }
  if (id === 'kg') { setKg(value); return; }
  if (id === 'import') { if (e.target.files[0]) importData(e.target.files[0]); return; }
  if (!editing || !e.target.closest('#sheet-scroll') || e.target.closest('#extra-form')) return;
  const d = editing.drink;
  if (name === 'level') {
    d.level = Number(value);
    $('#mood-face').innerHTML = lemon(d.level);
    $('#mood-text').textContent = LEVELS[d.level];
    navigator.vibrate?.(8 + d.level * 3);
  }
  if (name === 'ml') {
    d.ml = Number(value);
    if (d.type === 'copa') $('#loads').dataset.n = loadOf(d) + 1;
  }
  if (name === 'lemon') d.lemon = checked;
  if (name === 'preset') {
    const p = PRESETS[value];
    if (isCocktail(d)) Object.assign(d, { ml: 50, ice: 3, lemon: true });
    Object.assign(d, { kind: p.kind, mixer: p.mixer });
    othersOpen = false;
  }
  if (name === 'cocktail') Object.assign(d, recipe(value));
  if (name === 'mixer') d.mixer = value;
  if (name === 'kind') {
    d.kind = value;
    if (d.type === 'birra') d.ml = sizesFor('birra', value)[d.type === 'birra' && value === 'cerveza' ? 0 : 1][1];
  }
  if (['preset', 'cocktail', 'mixer', 'kind'].includes(name)) rebuildSheet(`input[name="${name}"][value="${CSS.escape(value)}"]`);
  changed();
});
document.addEventListener('submit', (e) => {
  if (e.target.id !== 'extra-form') return;
  e.preventDefault();
  const x = store.cleanExtra(Object.fromEntries(new FormData(e.target)));
  if (!x) { $('#extra-error').textContent = 'Ponle un nombre para encontrarla luego.'; $('[name=name]', e.target).focus(); return; }
  S().extras.push(x);
  setExtras(S().extras);
  Object.assign(editing.drink, recipe(x.id));
  rebuildSheet('.others');
  changed();
});
$('#sheet').addEventListener('close', () => { editing = null; render(); });
$('#settings').addEventListener('close', render);
$('#share').addEventListener('close', () => { URL.revokeObjectURL(sharing?.src); sharing = null; $('#share').replaceChildren(); });
addEventListener('hashchange', render);
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; });
document.addEventListener('visibilitychange', () => { applyTheme(); if (!document.hidden && !editing) render(); });
// Otra pestaña ha guardado cambios.
addEventListener('storage', () => { if (!editing) { state = store.load(); applyTheme(); if (!demoState) render(); } });
let resizeTimer;
addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(paintAll, 120); });
setInterval(() => { applyTheme(); if (!document.hidden && document.body.dataset.view === 'noche') renderTank(); }, 30e3);

document.querySelectorAll('.page-garland').forEach((g) => { g.innerHTML = garland(['copa', 'birra', 'chupito', 'birra', 'copa', 'chupito', 'copa', 'birra', 'chupito', 'copa', 'birra', 'chupito']); });
$('#ball').innerHTML = discoBall();
$('#lights').innerHTML = lights();
$('#btn-profile').innerHTML = icon('sliders');
applyTheme();
render();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
