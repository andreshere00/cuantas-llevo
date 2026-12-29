// Gráficas SVG sin dependencias, con tooltip al tocar o enfocar y tabla equivalente.
const NS = 'http://www.w3.org/2000/svg';
const s = (tag, attrs = {}, text) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (text !== undefined) el.textContent = text;
  return el;
};
const h = (tag, cls, text) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text !== undefined) el.textContent = text;
  return el;
};

let tip;
function hideTip() { if (tip) tip.hidden = true; document.querySelector('.hit.on')?.classList.remove('on'); }
function showTip(el, { title, rows }) {
  tip ??= document.body.appendChild(h('div', 'tip'));
  hideTip();
  tip.replaceChildren(h('p', 'tip-title', title), ...rows.map(([value, label, color]) => {
    const row = h('p', 'tip-row');
    if (color) { const key = h('i'); key.style.background = color; row.append(key); }
    row.append(h('strong', '', value), h('span', '', label));
    return row;
  }));
  tip.hidden = false;
  el.classList.add('on');
  const r = el.getBoundingClientRect();
  const w = tip.offsetWidth;
  const top = r.top - tip.offsetHeight - 8;
  tip.style.left = `${Math.min(innerWidth - w - 8, Math.max(8, r.left + r.width / 2 - w / 2))}px`;
  tip.style.top = `${top < 8 ? Math.min(r.top + 24, innerHeight - tip.offsetHeight - 8) : top}px`;
}
addEventListener('scroll', hideTip, { passive: true });
addEventListener('pointerdown', (e) => { if (!e.target.closest?.('.hit')) hideTip(); });

function bindTip(el, data) {
  el.classList.add('hit');
  el.setAttribute('tabindex', '0');
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', `${data.title}: ${data.rows.map(([v, l]) => `${v} ${l}`).join(', ')}`);
  el.addEventListener('pointerenter', () => showTip(el, data));
  el.addEventListener('pointerdown', () => showTip(el, data));
  el.addEventListener('focus', () => showTip(el, data));
  el.addEventListener('blur', hideTip);
  el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hideTip(); });
}

const niceMax = (v) => [2, 4, 6, 8, 10, 12, 16, 20, 30, 40, 60, 80, 100, 120, 160, 200, 300, 400, 600, 800, 1000, 2000].find((n) => n >= v) ?? Math.ceil(v / 1000) * 1000;

function frame(width, height, yMax, suffix = '') {
  const m = { l: 34, r: 10, t: 14, b: 26 };
  const svg = s('svg', { viewBox: `0 0 ${width} ${height}`, width, height, class: 'plot' });
  const y = (v) => height - m.b - (v / yMax) * (height - m.t - m.b);
  for (const v of [0, yMax / 2, yMax]) {
    svg.append(s('line', { x1: m.l, x2: width - m.r, y1: y(v), y2: y(v), class: v ? 'grid' : 'axis' }));
    svg.append(s('text', { x: m.l - 7, y: y(v) + 4, 'text-anchor': 'end' }, v + suffix));
  }
  return { svg, m, y };
}

const cap = (x, y, w, hgt, r) => {
  const q = Math.min(r, hgt, w / 2);
  return `M${x} ${y + hgt}V${y + q}q0-${q} ${q}-${q}h${w - 2 * q}q${q} 0 ${q} ${q}V${y + hgt}Z`;
};

/** items: [{label, title, parts:[{value,color,name}]}] apilado de abajo arriba. */
export function columns(items, { width, height = 190, yMax, every, unit = '', capLabels = false }) {
  const totals = items.map((i) => i.parts.reduce((a, p) => a + p.value, 0));
  const top = yMax ?? niceMax(Math.max(2, ...totals));
  const { svg, m, y } = frame(width, height, top);
  const band = (width - m.l - m.r) / items.length;
  const bw = Math.min(24, band * 0.66);
  const step = every ?? Math.ceil(items.length / Math.max(1, Math.floor((width - m.l) / 54)));
  items.forEach((it, i) => {
    const x = m.l + band * i;
    const g = s('g');
    g.append(s('rect', { x, y: m.t, width: band, height: height - m.t - m.b, class: 'hitbox' }));
    const parts = it.parts.filter((p) => p.value > 0);
    let acc = 0;
    parts.forEach((p, j) => {
      const y1 = y(acc);
      acc += p.value;
      const y0 = y(acc);
      const gap = j ? 2 : 0;
      const hgt = Math.max(1, y1 - y0 - gap);
      const bx = x + (band - bw) / 2;
      g.append(s('path', { d: j === parts.length - 1 ? cap(bx, y0, bw, hgt, 4) : `M${bx} ${y0}h${bw}v${hgt}h-${bw}Z`, fill: p.color }));
    });
    if (capLabels && totals[i]) g.append(s('text', { x: x + band / 2, y: y(totals[i]) - 5, 'text-anchor': 'middle', class: 'val' }, it.cap ?? totals[i]));
    bindTip(g, { title: it.title, rows: parts.length ? parts.map((p) => [`${p.show ?? p.value}${unit}`, p.name, p.color]) : [['0', '']] });
    svg.append(g);
    if (i % step === 0) svg.append(s('text', { x: x + band / 2, y: height - 8, 'text-anchor': 'middle' }, it.label));
  });
  return svg;
}

/** Curva en el tiempo. pts [[t, valor]], marks [{t, value, color, title, rows}] */
export function timeCurve(pts, marks, { width, height = 200, fmt }) {
  const top = niceMax(Math.max(20, ...pts.map((p) => p[1])));
  const { svg, m, y } = frame(width, height, top, '%');
  const t0 = pts[0][0];
  const t1 = Math.max(pts.at(-1)[0], t0 + 1800e3);
  const x = (t) => m.l + 8 + ((t - t0) / (t1 - t0)) * (width - m.l - m.r - 16);
  const hours = (t1 - t0) / 3600e3;
  const stepH = [0.5, 1, 2, 3, 4, 6, 12].find((n) => hours / n <= 5) ?? 24;
  const first = new Date(t0);
  first.setMinutes(0, 0, 0);
  for (let t = first.getTime(); t <= t1; t += stepH * 3600e3) {
    if (t >= t0 && x(t) < width - 18) svg.append(s('text', { x: x(t), y: height - 8, 'text-anchor': 'middle' }, fmt(t)));
  }
  const d = pts.map(([t, v], i) => `${i ? 'L' : 'M'}${x(t).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  svg.append(s('path', { d: `${d}L${x(pts.at(-1)[0]).toFixed(1)} ${y(0)}L${x(t0)} ${y(0)}Z`, class: 'wash' }));
  svg.append(s('path', { d, class: 'line' }));
  for (const mk of marks) {
    const g = s('g');
    g.append(s('circle', { cx: x(mk.t), cy: y(mk.value), r: 14, class: 'hitbox' }), s('circle', { cx: x(mk.t), cy: y(mk.value), r: 5.5, fill: mk.color, class: 'mark' }));
    bindTip(g, mk);
    svg.append(g);
  }
  return svg;
}

export function figure({ title, note, legend, head, rows, draw }) {
  const f = h('figure', 'chart');
  f.append(h('figcaption', '', title));
  if (note) f.append(h('p', 'note', note));
  if (legend) {
    const ul = h('ul', 'legend');
    legend.forEach(([name, color]) => { const li = h('li', '', name); const k = h('i'); k.style.background = color; li.prepend(k); ul.append(li); });
    f.append(ul);
  }
  const slot = h('div', 'slot');
  f.append(slot);
  const det = h('details');
  det.append(h('summary', '', 'Ver en tabla'));
  const table = h('table');
  const tr = h('tr');
  head.forEach((c) => { const th = h('th', '', c); th.scope = 'col'; tr.append(th); });
  const thead = h('thead'); thead.append(tr);
  const tbody = h('tbody');
  rows.forEach((r) => { const line = h('tr'); r.forEach((c) => line.append(h('td', '', c))); tbody.append(line); });
  table.append(thead, tbody);
  det.append(table);
  f.append(det);
  f.paint = () => { const w = slot.clientWidth; if (w) slot.replaceChildren(draw(w)); };
  return f;
}

export function bars(items) {
  const max = Math.max(...items.map((i) => i.value));
  const ul = h('ul', 'bars');
  items.forEach((i) => {
    const li = h('li');
    const track = h('span', 'bar');
    const b = h('i');
    b.style.width = `${(i.value / max) * 100}%`;
    b.style.background = i.color;
    track.append(b, h('b', '', i.value));
    li.append(h('span', 'bar-name', i.label), track);
    ul.append(li);
  });
  return ul;
}
