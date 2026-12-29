import { createHistory } from '../src/core/history.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { bacAt, clearAt, curve, factorOf, grams, kcal, isStrong, levelFor, mixerMl, moodNow, pctAt, pctOf, pctText, toPct } from '../src/core/alcohol.js';
import { COCKTAILS, describe, loadOf, recipe, sizesFor } from '../src/core/catalog.js';
import { autoClose, clean, demo, hangoverDue, howAt, merge, lastTime, openNight, spread, themeAt } from '../src/core/store.js';
import { shareText } from '../src/core/share.js';

const H = 3600e3;
const p = { kg: 75, sex: 'hombre' };
const copa = (t = 0, o = {}) => ({ type: 'copa', kind: 'ginebra', ml: 50, mixer: 'cola', ice: 3, lemon: false, t, ...o });

test('gramos y Widmark', () => {
  assert.ok(Math.abs(grams(copa()) - 15.78) < 0.01);
  assert.ok(Math.abs(bacAt([copa()], 0, p) - 0.309) < 0.001);
  assert.equal(toPct(1), 50);
});
test('elimina con el tiempo y nunca baja de cero', () => {
  assert.ok(Math.abs(bacAt([copa()], H, p) - 0.189) < 0.001);
  assert.equal(bacAt([copa()], 10 * H, p), 0);
  assert.ok(Math.abs(bacAt([copa(0), copa(20 * H)], 20 * H, p) - 0.309) < 0.001);
  assert.equal(bacAt([], 5, p), 0);
  assert.equal(bacAt([copa(10)], 5, p), 0);
  const c = bacAt([copa()], 0, p);
  assert.ok(bacAt([copa()], clearAt(c, 0) + 1, p) < 1e-6);
});
test('calorías: el hielo quita refresco y el zero no suma', () => {
  assert.equal(mixerMl(copa()), 190);
  assert.ok(kcal(copa(0, { ice: 0 })) > kcal(copa(0, { ice: 6 })));
  assert.equal(kcal(copa(0, { mixer: 'zero' })), 112);
  assert.equal(kcal(copa(0, { mixer: 'solo' })), 112);
});
test('la curva va hacia delante en el tiempo y no baja de cero', () => {
  const pts = curve([copa(0), copa(H), copa(15 * H)], 16 * H, p);
  pts.reduce((a, b) => (assert.ok(b[0] >= a[0]), b));
  assert.ok(pts.every(([, y]) => y >= 0));
});
test('limpia datos hostiles', () => {
  const s = clean({ profile: { kg: 'x', sex: 'constructor' }, nights: [
    { id: '"><img>', drinks: [{ type: 'copa', kind: '__proto__', t: 5, ml: '<b>', level: 99, id: 'a"b' }, { type: 'zzz', t: 1 }, null] },
    null, { drinks: [] }] });
  assert.equal(s.nights.length, 1);
  assert.equal(s.nights[0].drinks.length, 1);
  assert.match(s.nights[0].id, /^[a-z0-9]+$/i);
  assert.equal(s.nights[0].drinks[0].kind, 'ron');
  assert.equal(s.nights[0].drinks[0].level, 10);
  assert.equal(s.profile.sex, 'media');
});
test('cierra sola a las 8 h y no antes', () => {
  const s = clean({ nights: [{ id: 'a', drinks: [copa(1)] }] });
  assert.equal(autoClose(s, 7 * H), false);
  assert.ok(openNight(s));
  assert.equal(autoClose(s, 9 * H), true);
  assert.equal(openNight(s), null);
});
test('importar no duplica noches', () => {
  const s = demo(Date.UTC(2026, 11, 29));
  assert.ok(s.nights.length > 8);
  assert.equal(merge(s, JSON.parse(JSON.stringify(s))).added, 0);
  assert.throws(() => merge(s, { hola: 1 }));
});
test('20 cócteles con receta coherente', () => {
  assert.equal(Object.keys(COCKTAILS).length, 20);
  for (const id of Object.keys(COCKTAILS)) {
    const d = { type: 'copa', t: 0, ...recipe(id) };
    assert.ok(grams(d) > 5 && grams(d) < 30, id);
    assert.ok(kcal(d) > 90 && kcal(d) < 420, `${id} ${kcal(d)}`);
    assert.equal(sizesFor('copa', id)[1][1], d.ml);
    assert.equal(describe(d), COCKTAILS[id].name);
  }
  assert.equal(describe(copa(0, { kind: 'whisky' })), 'Whisky cola');
});
test('los extras sobreviven a guardar, importar y ocultar', () => {
  const raw = { extras: [{ id: 'x_1', name: ' <b>Barraca</b> ', ml: 60, abv: 30, extra: 90, hidden: true }, { name: '' }],
    nights: [{ id: 'n', drinks: [{ type: 'copa', kind: 'x_1', ml: 60, t: 5 }] }] };
  const s = clean(JSON.parse(JSON.stringify(clean(raw))));
  assert.equal(s.extras.length, 1);
  assert.equal(s.nights[0].drinks[0].kind, 'x_1');
  const m = merge(clean(null), raw);
  assert.equal(m.state.nights[0].drinks[0].kind, 'x_1');
  assert.ok(kcal(m.state.nights[0].drinks[0]) > 150);
});
test('la carga se reconoce en cubatas y cócteles', () => {
  assert.deepEqual(sizesFor('copa', 'ron').map((s) => s[1]), [40, 50, 70, 100]);
  for (const kind of ['ron', 'mojito', 'spritz']) {
    sizesFor('copa', kind).forEach(([, ml], i) => assert.equal(loadOf({ kind, ml }), i));
  }
});
test('tema según la hora, salvo que se elija uno', () => {
  const at = (h) => new Date(2026, 5, 1, h);
  assert.deepEqual([7, 8, 19, 20].map((h) => themeAt('auto', at(h))), ['dark', 'light', 'light', 'dark']);
  assert.equal(themeAt('dark', at(12)), 'dark');
  assert.equal(clean({ theme: 'raro' }).theme, 'auto');
  assert.equal(clean({ theme: 'light' }).theme, 'light');
});
test('texto para compartir: solo lo elegido y tono serio si vas fuerte', () => {
  const n = { open: true, total: 3, breakdown: '2 copas, 1 chupito', pct: '60%', level: 6, kcal: '500', strong: false };
  assert.equal(shareText(n, { pct: true, level: true, kcal: true }, 'https://x.test/'), 'Llevo 3 esta noche: 2 copas, 1 chupito. Voy al 60% de borrachera y con un 6/10 de tinkie winkie. 500 kcal. ¿Y tú, cuántas llevas? https://x.test/');
  const quiet = shareText({ ...n, strong: true }, {});
  assert.ok(!/60%|kcal|tinkie/.test(quiet) && /no conduzca/.test(quiet));
});
test('la costumbre cambia el porcentaje, no el alcohol en sangre', () => {
  const pct = (habit) => toPct(bacAt([copa()], 0, { ...p, habit }), { ...p, habit });
  assert.ok(pct('nada') > pct('ocasional') && pct('ocasional') > pct('rey'));
  assert.equal(bacAt([copa()], 0, { ...p, habit: 'nada' }), bacAt([copa()], 0, { ...p, habit: 'rey' }));
  assert.equal(clean({ profile: { habit: 'raro' } }).profile.habit, 'ocasional');
  assert.equal(clean({ profile: { habit: 'rey' } }).profile.habit, 'rey');
});
test('comida, sueño y regla cambian el porcentaje, no el alcohol en sangre', () => {
  const m = { ...p, sex: 'mujer' };
  const f = (how, who = m) => factorOf({ ...who, how });
  assert.equal(f(null), 1);
  assert.ok(f({ food: 'poco' }) > 1 && f({ food: 'mucho' }) < 1 && f({ sleep: 'poco' }) > 1 && f({ sleep: 'mucho' }) > 1 && f({ period: 'si' }) > 1);
  assert.equal(f({ period: 'si' }, p), 1);
  assert.equal(f({ period: 'si' }, { ...p, sex: 'media' }), 1);
  assert.ok(toPct(1, { ...m, how: { food: 'poco' } }) > toPct(1, m));
  assert.equal(bacAt([copa()], 0, { ...m, how: { food: 'poco' } }), bacAt([copa()], 0, m));
});
test('cómo llegas: se limpia, caduca y manda la noche abierta', () => {
  const s = clean({ how: { food: 'poco', sleep: '__proto__', t: H }, nights: [] });
  assert.deepEqual(howAt(s, 2 * H), { food: 'poco', sleep: 'normal', period: 'no' });
  assert.equal(howAt(s, 20 * H), null);
  const o = clean({ how: { food: 'poco', t: H }, nights: [{ id: 'a', drinks: [copa(1)], how: { food: 'mucho' } }] });
  assert.equal(howAt(o, 2 * H).food, 'mucho');
  assert.equal(clean({ nights: [{ id: 'a', drinks: [copa(1)] }] }).nights[0].how, null);
});
test('la resaca se pregunta al día siguiente y una sola vez', () => {
  const s = clean({ nights: [{ id: 'a', drinks: [copa(1)], end: H }] });
  assert.equal(hangoverDue(s, 3 * H), null);
  assert.equal(hangoverDue(s, 12 * H)?.id, 'a');
  assert.equal(hangoverDue(s, 80 * H), null);
  s.nights[0].hangover = 0;
  assert.equal(hangoverDue(s, 12 * H), null);
  assert.equal(clean(JSON.parse(JSON.stringify(s))).nights[0].hangover, 0);
  assert.equal(clean({ nights: [{ id: 'a', drinks: [copa(1)], hangover: 99 }] }).nights[0].hangover, 4);
  assert.equal(clean({ nights: [{ id: 'a', drinks: [copa(1)], hangover: '<b>' }] }).nights[0].hangover, null);
});
test('varias de golpe: se reparten en orden, sin pasar de ahora y alternando tipos', () => {
  const b = { type: 'birra', kind: 'cerveza', ml: 200 };
  const out = spread([[copa(), copa()], [b, b], []], 0, 4 * H);
  assert.deepEqual(out.map((d) => d.t), [0, H, 2 * H, 3 * H]);
  assert.deepEqual(out.map((d) => d.type), ['copa', 'birra', 'copa', 'birra']);
  assert.equal(new Set(out.map((d) => d.id)).size, 4);
  assert.ok(spread([[copa()], [b]], 7, 7).every((d) => d.t === 7));
  assert.deepEqual(spread([[], []], 0, H), []);
});
test('historial: deshacer, rehacer, pasos unidos y rama nueva', () => {
  const h = createHistory([], 3);
  assert.equal(h.undo(), null);
  assert.equal(h.push([]), false);
  h.push([1]); h.push([1, 2]); h.push([1, 5], true);
  assert.deepEqual(h.undo(), [1]);
  assert.deepEqual(h.redo(), [1, 5]);
  h.undo(); h.sync([1, 0]);
  assert.ok(h.canRedo());
  h.push([9]);
  assert.equal(h.canRedo(), false);
  assert.deepEqual(h.undo(), [1, 0]);
  for (let i = 0; i < 9; i++) h.push([i, i]);
  let n = 0; while (h.undo()) n++;
  assert.equal(n, 3);
  h.reset([]); assert.ok(!h.canUndo() && !h.canRedo());
});
test('el medidor llega al 200%', () => {
  assert.deepEqual([0, 100, 137, 200, 201].map(pctText), ['0%', '100%', '137%', '200%', '+200%']);
});
test('«hh:mm» es siempre la última vez que fue esa hora', () => {
  const limit = new Date(2026, 5, 10, 1, 30).getTime();
  assert.equal(lastTime('01:30', limit), limit);
  assert.equal(lastTime('00:15', limit), new Date(2026, 5, 10, 0, 15).getTime());
  assert.equal(lastTime('22:00', limit), new Date(2026, 5, 9, 22, 0).getTime());
});
test('el tentempié rebaja lo que se bebe cerca, no lo anterior, y no toca los g/L ni el aviso', () => {
  const con = { ...p, snacks: [2 * H] };
  assert.equal(pctOf(copa(0), con), pctOf(copa(0), p));
  assert.ok(pctOf(copa(2 * H), con) < pctOf(copa(2 * H), p));
  assert.equal(pctOf(copa(4 * H + 1), con), pctOf(copa(0), p));
  const lote = [copa(2 * H, { ml: 300 })];
  assert.ok(Math.abs(pctAt(lote, 2 * H, con) / pctAt(lote, 2 * H, p) - 0.87) < 0.01);
  assert.equal(bacAt(lote, 2 * H, con), bacAt(lote, 2 * H, p));
  assert.ok(isStrong(70, 1.2, { ...p, habit: 'nada' }));
});
test('cada piti suma un poco, con tope, y se pasa a las 2 h', () => {
  const lote = [copa(0, { ml: 500 })];
  const at = (smokes, t = H) => pctAt(lote, t, { ...p, smokes });
  const base = at([]);
  assert.ok(at([H]) > base && at([H - 2, H - 1, H]) > at([H]));
  assert.equal(at(Array(5).fill(H)), at(Array(20).fill(H)));
  assert.equal(at([0], 2 * H), at([], 2 * H));
  assert.equal(at([2 * H]), base);
});
test('tentempiés y pitis se guardan y las noches viejas siguen valiendo', () => {
  const n = clean({ nights: [{ drinks: [copa(5)], waters: [7], end: 9 }, { drinks: [], smokes: [30, 'x', 20], snacks: '<b>' }] }).nights;
  assert.deepEqual([n[0].snacks, n[0].smokes, n[0].waters], [[], [], [7]]);
  assert.deepEqual([n[1].smokes, n[1].snacks], [[20, 30], []]);
});
test('el tinkie winkie sugerido y la cara cuentan el paso del tiempo', () => {
  assert.deepEqual([0, 3, 61, 250].map(levelFor), [0, 1, 6, 10]);
  assert.equal(moodNow(8, 60, 60), 8);
  assert.equal(moodNow(8, 60, 30), 5);
  assert.equal(moodNow(3, 60, 80), 5);
  assert.equal(moodNow(2, 60, 10), 1);
  assert.equal(moodNow(9, 60, 0), 0);
  assert.equal(moodNow(0, 0, 44), 4);
});
