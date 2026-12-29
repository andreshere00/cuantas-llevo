// Dibujos SVG propios: iconos, vasos y el limón que refleja el nivel.
import { KINDS, MIXERS } from './catalog.js';
import { mixerMl } from './alcohol.js';

let seq = 0;

const ICONS = {
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/>',
  list: '<path d="M4 6h.01M4 12h.01M4 18h.01M9 6h11M9 12h11M9 18h11"/>',
  chart: '<path d="M5 20v-7M12 20V4M19 20v-11"/>',
  person: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.8-4 3.7-6 7.5-6s6.7 2 7.5 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  back: '<path d="m14.5 5-7 7 7 7"/>',
  next: '<path d="m9.5 5 7 7-7 7"/>',
  share: '<path d="M12 15V3.500M7.500 7.500 12 3l4.500 4.500M6 11.500H5v9h14v-9h-1"/>',
  sliders: '<path d="M4 7h8M18 7h2M4 17h2M12 17h8"/><circle cx="15" cy="7" r="3"/><circle cx="9" cy="17" r="3"/>',
  drop: '<path d="M12 3.500c3.5 4 6 7 6 10.500a6 6 0 0 1-12 0c0-3.5 2.5-6.5 6-10.500Z"/>',
  trash: '<path d="M4.5 7h15M9.5 7V4.500h5V7M6.5 7l.8 12.500h9.400L17.5 7"/>',
};
export const icon = (name) =>
  `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`;

const wheel = (cx, cy, r) => {
  const spokes = Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4 + 0.2;
    return `M${cx} ${cy}L${(cx + Math.cos(a) * r * 0.76).toFixed(1)} ${(cy + Math.sin(a) * r * 0.76).toFixed(1)}`;
  }).join('');
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#f3cd55"/><circle cx="${cx}" cy="${cy}" r="${r * 0.84}" fill="#fffbe6"/><circle cx="${cx}" cy="${cy}" r="${r * 0.75}" fill="#ffe381"/><path d="${spokes}" stroke="#fffbe6" stroke-width="${r * 0.1}" stroke-linecap="round"/>`;
};

const ICE = [[44, 108, -8], [66, 104, 12], [48, 85, 14], [70, 80, -10], [50, 62, -14], [71, 57, 8]];
const OUT = 'fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';

function shape(outline, liquid, inside, extra = '') {
  const id = `g${++seq}`;
  return `<svg class="glass" viewBox="0 0 120 144" aria-hidden="true"><defs><clipPath id="${id}"><path d="${outline}"/></clipPath></defs>
  <path d="${outline}" fill="currentColor" fill-opacity=".12"/><g clip-path="url(#${id})">${liquid}${inside}</g><path d="${outline}" ${OUT}/>${extra}</svg>`;
}
const fill = (y, color) => `<rect x="0" y="${y.toFixed(1)}" width="120" height="150" fill="${color}"/><rect x="0" y="${y.toFixed(1)}" width="120" height="3" fill="#fff" fill-opacity=".35"/>`;

const TALL = 'M26 12H94L86 130Q85.5 136 80 136H40Q34.5 136 34 130Z';
const cubes = (n, dy = 0) => ICE.slice(0, n).map(([x, cy, r]) =>
  `<rect x="${x - 10}" y="${cy + dy - 9}" width="20" height="18" rx="4" transform="rotate(${r} ${x} ${cy + dy})" fill="#fff" fill-opacity=".45" stroke="#fff" stroke-opacity=".8" stroke-width="1.5"/>`).join('');

function cocktailGlass(d, k) {
  const stem = `<path d="M60 84V132M40 134H80" ${OUT}/>`;
  if (k.glass === 'coupe') return shape('M18 24H102L60 84Z', fill(36, k.color), cubes(d.ice, -44), stem + (d.lemon ? wheel(96, 24, 16) : ''));
  if (k.glass === 'vino') return shape('M34 12H86C92 44 88 82 60 84C32 82 28 44 34 12Z', fill(26, k.color), cubes(d.ice, -40), stem + (d.lemon ? wheel(90, 20, 16) : ''));
  if (k.glass === 'corto') return shape('M24 50H96L90 128Q89 136 82 136H38Q31 136 30 128Z', fill(66, k.color), cubes(d.ice), d.lemon ? wheel(94, 54, 17) : '');
  return shape(TALL, fill(28, k.color), cubes(d.ice), d.lemon ? wheel(92, 20, 18) : '');
}

export function glass(d) {
  const kind = KINDS[d.type][d.kind];
  if (d.type === 'copa') {
    if (kind.cocktail) return cocktailGlass(d, kind);
    const level = Math.min(1, (d.ml + mixerMl(d) + d.ice * 30) / 330);
    const y = 134 - level * 108;
    const color = d.mixer === 'solo' ? kind.color : MIXERS[d.mixer].color;
    return shape(TALL, fill(y, color), cubes(d.ice), d.lemon ? wheel(92, 20, 18) : '');
  }
  if (d.type === 'chupito') {
    return shape('M34 50H86L78 128Q77.5 134 72 134H48Q42.5 134 42 128Z', fill(130 - Math.min(70, 20 + d.ml * 1.1), kind.color), '');
  }
  if (kind.glass === 'vino') {
    const y = 84 - Math.min(48, d.ml * 0.24);
    return shape('M34 12H86C92 44 88 82 60 84C32 82 28 44 34 12Z', fill(y, kind.color), '', `<path d="M60 84V132M40 134H80" ${OUT}/>`);
  }
  const foam = d.kind === 'cerveza' ? '<path d="M20 34q8-12 18-6 8-12 20-3 10-9 20 2 12-5 20 7v14H20Z" fill="#fff8e3"/>' : '';
  return shape('M28 16H92L84 130Q83.5 136 78 136H42Q36.5 136 36 130Z', fill(34, kind.color), foam);
}

const TILT = [0, 0, 4, -6, 8, -10, 13, -16, 22, -28, 38];

const HAT = '<path d="M36 14 66-34 86 13Q62 0 36 14Z" fill="var(--hat, #ffffff)"/><path d="m47-3 27-4M56-18l14-4" stroke="#1c448e" stroke-width="5" stroke-linecap="round"/><circle cx="66" cy="-35" r="8" fill="#dbfe87"/>';

/** Limón con cara. level 0 = sin nivel apuntado. */
export function lemon(level = 0, hat = false) {
  const ink = 'stroke="#081530" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" fill="none"';
  const dot = (x, y, r = 5.5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#081530"/><circle cx="${x + 1.8}" cy="${y - 2}" r="${r * 0.32}" fill="#fff"/>`;
  const lid = (x, y) => `<path d="M${x - 8} ${y}H${x + 8}" ${ink}/><path d="M${x - 5} ${y + 1}a5 5 0 0 0 10 0Z" fill="#081530"/>`;
  const spiral = (x, y) => `<path d="M${x} ${y}c2-2 5 0 4 3s-7 4-9 0 1-10 6-10 10 5 9 10" ${ink.replace('4.5', '3')}/>`;
  const cross = (x, y) => `<path d="M${x - 6} ${y - 6}l12 12M${x + 6} ${y - 6}l-12 12" ${ink}/>`;
  const arc = (x, y) => `<path d="M${x - 7} ${y + 3}q7-10 14 0" ${ink}/>`;
  const L = 43, R = 77, Y = 54;
  const eyes = level <= 2 ? dot(L, Y) + dot(R, Y)
    : level <= 4 ? arc(L, Y) + arc(R, Y)
      : level <= 6 ? lid(L, Y) + lid(R, Y)
        : level === 7 ? lid(L, Y + 2) + dot(R, Y - 3, 7.5)
          : level === 8 ? dot(L, Y - 2, 8) + dot(R, Y + 3, 4)
            : level === 9 ? spiral(L, Y) + spiral(R, Y) : cross(L, Y) + cross(R, Y);
  const smile = (w, h) => `<path d="M${60 - w} 70q${w} ${h} ${w * 2} 0" ${ink}/>`;
  const grin = (w, h) => `<path d="M${60 - w} 69h${w * 2}q-2 ${h}-${w} ${h}t-${w}-${h}Z" fill="#081530"/>`;
  const mouth = level <= 1 ? smile(9, 9)
    : level === 2 ? smile(12, 13)
      : level <= 4 ? grin(11 + level, 17)
        : level === 5 ? grin(17, 21) + '<path d="M53 85q7-7 14 0-3 4-7 4t-7-4Z" fill="#e8836b"/>'
          : level === 6 ? '<path d="M44 74q8 8 16 2t17-6" ' + ink + '/>'
            : level === 7 ? '<path d="M43 74q6-8 12 0t12 0 11-1" ' + ink + '/>'
              : level === 8 ? '<path d="M44 71q16 10 32-1" ' + ink + '/><path d="M58 76q0 17 8 17t7-19Z" fill="#e8836b" stroke="#081530" stroke-width="3" stroke-linejoin="round"/>'
                : level === 9 ? '<path d="M42 77q6-9 12 0t12 0 12 0" ' + ink + '/>' : '<ellipse cx="60" cy="78" rx="8" ry="10" fill="#081530"/>';
  const cheeks = level >= 3 ? `<g fill="#e8836b" fill-opacity="${Math.min(0.85, 0.2 + level * 0.07)}"><ellipse cx="31" cy="68" rx="8" ry="5.5"/><ellipse cx="89" cy="68" rx="8" ry="5.5"/></g>` : '';
  return `<svg class="lemon" viewBox="0 0 120 120" aria-hidden="true"><g transform="rotate(${TILT[level]} 60 60)">${hat ? HAT : ''}${wheel(60, 60, 54)}<circle cx="60" cy="64" r="33" fill="#ffe381"/>${cheeks}${eyes}${mouth}</g></svg>`;
}

/** Guirnalda de verbena: una bombilla encendida por bebida, del color de su tipo. */
const BULB = { copa: '#dbfe87', birra: '#ffe381', chupito: '#a9bccb' };
const SPOTS = [[14, 22], [45, 35], [78, 40], [111, 36], [142, 24], [172, 13], [218, 13], [248, 24], [279, 36], [312, 40], [345, 35], [376, 22]];
export function garland(types = []) {
  const bulbs = SPOTS.map(([x, y], i) => {
    const c = BULB[types[i]];
    const rot = (x % 7) * 2 - 6;
    return `<g transform="translate(${x} ${y}) rotate(${rot})"${c ? ` class="lit" style="--i:${i}"` : ''}>
      ${c ? `<circle cy="13" r="17" fill="${c}" fill-opacity=".22"/>` : ''}
      <rect x="-3.5" y="-1" width="7" height="6" rx="1.5" fill="#6f8695"/>
      <path d="M-3.5 5C-8 9-8 21 0 21S8 9 3.5 5Z" fill="${c ?? 'var(--bulb, #2b59ab)'}"/>${c ? '<path d="M-3 10q-2 4 0 6" stroke="#fff" stroke-opacity=".8" stroke-width="1.8" stroke-linecap="round" fill="none"/>' : ''}</g>`;
  }).join('');
  return `<svg class="garland" viewBox="0 0 390 66" aria-hidden="true"><path d="M-6 8C30 48 120 60 195 6C270 60 360 48 396 8" fill="none" stroke="#6f8695" stroke-width="2.5"/>${bulbs}</svg>`;
}

/** Bola de discoteca: teselas sobre meridianos, con brillo hacia la luz. */
export function discoBall() {
  const R = 24, rows = 7, out = [];
  const tint = ['#dbfe87', '#ffe381', '#cec288', '#6f8695'];
  for (let r = 0; r < rows; r++) {
    const y0 = -R + (2 * R * r) / rows, y1 = y0 + (2 * R) / rows;
    const w = Math.sqrt(Math.max(0, R * R - ((y0 + y1) / 2) ** 2));
    const cols = 8;
    for (let c = 0; c < cols; c++) {
      const x0 = -w * Math.cos((Math.PI * c) / cols), x1 = -w * Math.cos((Math.PI * (c + 1)) / cols);
      const light = 1 - Math.hypot((x0 + x1) / 2 + 9, (y0 + y1) / 2 + 9) / 44;
      const k = (r * 5 + c * 3) % 11;
      const color = k < 4 ? tint[k] : '#ffffff';
      out.push(`<rect x="${x0.toFixed(1)}" y="${(y0 + 0.5).toFixed(1)}" width="${Math.max(0.6, x1 - x0 - 0.9).toFixed(1)}" height="${(y1 - y0 - 1).toFixed(1)}" rx=".7" fill="${color}" fill-opacity="${Math.max(0.22, light).toFixed(2)}"${k % 4 === 0 ? ` class="spark" style="--i:${k}"` : ''}/>`);
    }
  }
  return `<svg class="ball" viewBox="-30 -46 60 76" aria-hidden="true"><path d="M0-46V-22" stroke="#6f8695" stroke-width="2.5"/><rect x="-5" y="-29" width="10" height="6" rx="2" fill="#6f8695"/><circle r="${R + 0.8}" fill="#102a5e"/>${out.join('')}</svg>`;
}

/** Reflejos de la bola repartidos por la pared. */
export function lights() {
  const c = ['#dbfe87', '#ffe381', '#cec288', '#6f8695'];
  let s = '';
  for (let ring = 1; ring <= 6; ring++) {
    const n = 7 + ring * 3;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + ring * 0.37;
      const r = 50 + ring * 62;
      s += `<rect x="-6" y="-4" width="${8 + ring * 1.3}" height="${6 + ring * 0.7}" rx="2" transform="translate(${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}) rotate(${((a * 180) / Math.PI + 90).toFixed(0)})" fill="${c[(i + ring) % 4]}" fill-opacity="${(0.34 - ring * 0.025).toFixed(2)}"/>`;
    }
  }
  return `<svg viewBox="-460 -460 920 920" aria-hidden="true">${s}</svg>`;
}
