// Tarjeta vertical (formato story) y texto para compartir la noche.
import { MAX_PCT } from './alcohol.js';
import { discoBall, garland, glass, lemon } from './art.js';

const W = 1080, H = 1920;
const LIME = '#dbfe87', JASMINE = '#ffe381', SLATE = '#6f8695', BLUE = '#1c448e', DEEP = '#102a5e', INK = '#081530', SOFT = '#cfdbea';

/** n: { open, total, breakdown, pct, pctValue, level, levelName, kcal, strong }; show: qué se enseña. */
export function shareText(n, show, url = '') {
  const what = [show.pct && `al ${n.pct} de borrachera`, show.level && n.level && `con un ${n.level}/10 de tinkie winkie`].filter(Boolean).join(' y ');
  const s = [`${n.open ? 'Llevo' : n.total === 1 ? 'Cayó' : 'Cayeron'} ${n.total} esta noche: ${n.breakdown}.`];
  if (what) s.push(`${n.open ? 'Voy' : 'Llegué'} ${what}.`);
  if (show.kcal) s.push(`${n.kcal} kcal.`);
  s.push(n.open && n.strong ? 'Voy fuerte: échame un ojo y que no conduzca.' : '¿Y tú, cuántas llevas?');
  if (url) s.push(url);
  return s.join(' ');
}

function svgImage(markup, w, h, { color = '#fff', viewBox } = {}) {
  let svg = markup.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" style="color:${color}" `);
  if (viewBox) svg = svg.replace(/viewBox="[^"]*"/, `viewBox="${viewBox}"`);
  const img = new Image(w, h);
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  return img.decode().then(() => img);
}

export async function shareCard(n, show) {
  const [bulbs, ball, face, ...glasses] = await Promise.all([
    svgImage(garland(n.types), 1080, 205),
    svgImage(discoBall(), 190, 241),
    svgImage(lemon(n.level || Math.min(10, Math.round((n.pctValue ?? 0) / 10)), true), 560, 560, { viewBox: '-40 -60 200 200' }),
    ...n.counts.map((c) => svgImage(glass(c.config), 125, 150)),
    document.fonts.load('900 100px "Elsie Swash"'), document.fonts.load('800 100px Montserrat'), document.fonts.load('600 40px Montserrat'),
  ]);
  const cv = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const c = cv.getContext('2d');
  const text = (s, x, y, font, color, align = 'left') => { c.font = font; c.fillStyle = color; c.textAlign = align; c.fillText(s, x, y); return c.measureText(s).width; };
  const body = (px, w = 600) => `${w} ${px}px Montserrat, sans-serif`;
  const title = (px) => `900 ${px}px "Elsie Swash", Georgia, serif`;
  const shadow = (blur, y, a) => { c.shadowColor = `rgb(8 21 48 / ${a})`; c.shadowBlur = blur; c.shadowOffsetY = y; };

  c.fillStyle = BLUE;
  c.fillRect(0, 0, W, H);
  // Reflejos de la bola
  const tints = [LIME, JASMINE, '#ffffff', SLATE];
  for (let i = 0; i < 70; i++) {
    const a = i * 2.399, r = 170 + i * 15;
    c.save();
    c.translate(W / 2 + Math.cos(a) * r, 150 + Math.sin(a) * r);
    c.rotate(a);
    c.globalAlpha = 0.26 - i * 0.002;
    c.fillStyle = tints[i % 4];
    c.beginPath(); c.roundRect(-9, -13, 18, 26, 5); c.fill();
    c.restore();
  }

  // Líquido, a la altura del porcentaje si se enseña
  const line = 1290 - Math.min(1, (show.pct ? n.pctValue : 90) / MAX_PCT) * 420;
  const wave = (dy, amp, shift, color) => {
    c.fillStyle = color;
    c.beginPath(); c.moveTo(0, H);
    for (let x = 0; x <= W; x += 12) c.lineTo(x, line + dy + Math.sin(x / 150 + shift) * amp);
    c.lineTo(W, H); c.fill();
  };
  wave(-22, 26, 2, SLATE);
  wave(0, 20, 0, LIME);

  c.drawImage(ball, W / 2 - 95, 0);
  c.drawImage(bulbs, 0, 0);

  shadow(30, 10, 0.35);
  const w = text(n.open ? 'Llevo' : n.total === 1 ? 'Cayó' : 'Cayeron', 80, 540, title(118), '#fff');
  text(String(n.total), 80 + w + 36, 540, body(280, 800), '#fff');
  shadow(0, 0, 0);
  text(n.date, 84, 618, body(38), SOFT);

  if (show.pct) {
    text(n.pct, 80, line - 118, body(136, 800), '#fff');
    text(n.open ? 'de borrachera' : 'de borrachera máxima', 86, line - 62, body(38), '#fff');
  }
  shadow(36, 16, 0.35);
  c.drawImage(face, 575, line - 400);

  c.fillStyle = DEEP;
  c.beginPath(); c.roundRect(60, 1330, 960, 380, 56);
  shadow(60, 24, 0.4); c.fill(); shadow(0, 0, 0);
  n.counts.forEach((k, i) => {
    const x = 60 + 320 * i + 160;
    c.drawImage(glasses[i], x - 122, 1368, 125, 150);
    text(String(k.count), x + 52, 1484, body(108, 800), k.color, 'center');
    text(k.label, x, 1566, body(33, 700), '#fff', 'center');
  });
  const extra = [show.level && n.level && `Tinkie winkie ${n.level}/10`, show.kcal && `${n.kcal} kcal`].filter(Boolean).join('   ');
  const last = n.open && n.strong ? 'Voy fuerte: échame un ojo' : extra;
  if (last) text(last, W / 2, 1656, body(42, 700), JASMINE, 'center');
  text('¿Cuántas llevo?', W / 2, 1812, title(64), INK, 'center');
  return new Promise((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error('imagen'))), 'image/png'));
}
