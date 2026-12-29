// Витрина дизайн-системы: элементы, раскладки, сборщик и бесконечная стена. Плитки рисует тот же холст, что и на сцене часов.
import { mountWidgets } from './widgets.js?v=42';
import { camera, unproject } from './camera.js?v=42';
import { INK, TAU, FAN, theme, wave, clamp, mix, easeEnter, easeExit, sq, FACE, dress, clock, tick, turnH, turnM, Draw } from './kit.js?v=42';
import { ELEMENTS, KINDS, SETS, LAYOUTS, TONES, GRAIN, PANEL, CLOCKS, recipe, build, count, elementsFor, fits, parse, print } from './builder.js?v=42';

const $ = (id) => document.getElementById(id), reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, live = new Set();
const flags = () => location.hash.slice(1).split('-');
let p = flags().includes('front') ? 1 : 0, goal = p, turn = null; dress(flags().includes('light'), flags().includes('warm'));

// предлог держится за следующее слово, тире — за предыдущее
const NB = String.fromCharCode(160), glue = (s) => s.replace(/(^|[ \u00a0])([а-яё]{1,2}) /gi, `$1$2${NB}`).replace(/ —/g, `${NB}—`);

/* ---------- Сетка плиток ---------- */
// items: { tile, name?, note?, open? }. Каждая плитка поворачивается на своём месте; холст живёт, только пока сетка рядом с окном.
function grid(el, items, { min = 190, cols = 0, at = null } = {}) {
  el.innerHTML = ''; if (!el.classList.contains('duo')) el.style.gridTemplateColumns = at != null ? '1fr' : cols ? `repeat(${cols}, minmax(0, 1fr))` : `repeat(auto-fill, minmax(min(${min}px, calc(50% - 8px)), 1fr))`;
  const cells = items.map((q) => { const c = document.createElement(q.open ? 'button' : 'div'); c.className = 'cell'; c.innerHTML = '<i></i><b></b><span></span>'; c.children[1].textContent = q.name || ''; c.children[2].textContent = glue(q.note || ''); if (!q.name) c.children[1].remove(); if (!q.note) c.querySelector('span').remove(); if (q.open) { c.type = 'button'; if (!q.name) c.setAttribute('aria-label', 'Открыть в сборщике'); c.addEventListener('click', q.open); } el.appendChild(c); return c; });
  const extra = Object.fromEntries(items.map((q, i) => ['t' + i, { get plates() { return q.tile.plates; }, still() {}, live(pen, t) { q.tile.live(pen, t); } }]));
  let w = null, state = null, spots = [], last = -1;
  const place = () => { const R = el.getBoundingClientRect(); spots = cells.map((c) => { const r = c.firstChild.getBoundingClientRect(); return [r.left - R.left + r.width / 2, r.top - R.top + r.height / 2, r.width]; }); last = -1; look(); };
  function look() {
    const list = spots.map(([x, y, W], i) => { const a = at ?? p, cam = camera(a), s = W / mix(388, 220, a), [u, v] = unproject(cam, x, y); return ['t' + i, [u - 99 * s, v - 99 * s, s]]; });
    state = { cam: camera(at ?? p), ox: 0, oy: 0, k: 1, ui: {}, list };
  }
  const self = { place, tick() { if (w && at == null && last !== p) { last = p; look(); } }, repaint() { if (w) w.repaint(); }, freeze(t) { if (w) w.freeze(t); }, refresh() { if (w) { look(); w.repaint(); } }, set(i, tile) { items[i].tile = tile; }, off() { io.disconnect(); ro.disconnect(); if (w) w.destroy(); live.delete(self); } };
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && !w) { place(); w = mountWidgets(el, { state: () => state, extra }); w.resize(); if (frozen != null) w.freeze(frozen); } else if (!e.isIntersecting && w) { w.destroy(); w = null; } }, { rootMargin: '50% 0px' });
  const ro = new ResizeObserver(() => { if (w) { place(); w.resize(); } }); io.observe(el); ro.observe(el); live.add(self); return self;
}
let frozen = null;

/* ---------- Поворот и тема ---------- */
const switches = [['Вид', ['3D', '2D'], () => goal, (i) => { goal = i; if (reduced) p = i; else turn = { from: p, to: i, t: performance.now() }; save(); }], ['Тема', ['Ночь', 'День'], () => +theme.light, (i) => { dress(i, theme.warm); live.forEach((g) => g.repaint()); save(); }], ['Режим', ['Холод', 'Тепло'], () => +theme.warm, (i) => { dress(theme.light, i); live.forEach((g) => g.repaint()); save(); }]].map(([name, L, get, set]) => {
  const box = document.createElement('div'); box.setAttribute('role', 'group'); box.setAttribute('aria-label', name); $('switches').appendChild(box);
  const list = L.map((s, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = s; b.addEventListener('click', () => { set(i); mark(); }); box.appendChild(b); return b; }), mark = () => list.forEach((b, i) => b.setAttribute('aria-pressed', String(i === get()))); mark(); return mark;
});
function step(now) { requestAnimationFrame(step); if (turn) { const q = clamp((now - turn.t) / 900); p = mix(turn.from, turn.to, turn.to ? easeEnter(q) : easeExit(q)); if (q >= 1) { p = turn.to; turn = null; } } live.forEach((g) => g.tick()); }
requestAnimationFrame(step);

/* ---------- Закон и пиксель ---------- */
const own = (tone, draw) => { const plates = [{ ...sq(0, 0, tone), face: FACE[tone] }]; return { plates, still() {}, live(pen, t) { draw(new Draw(pen, plates), t); } }; };
const dense = own('k', (d, t) => { d.word('CHARGE', 18, 26, 3.1, INK.on); d.word('64%', 18, 58, 5.2, INK.on); d.icon('bolt', 154, 72, 4, INK.red); for (let i = 0; i < 9; i++) d.dots(Array.from({ length: 1 + Math.round(3 + 2 * wave(t, 1, i * 0.21)) }, (_, k) => [i, -k]), 24, 148, 6.6, 5.9, i === 8 ? INK.red : INK.grey); d.word('3H LEFT', 18, 164, 2.4, INK.on); });
grid($('law'), [{ tile: build(parse('car.charge.glyph.foot.k.0.5')), name: 'Так', note: 'Объект крупный, текст спокойный' }, { tile: dense, name: 'Не так', note: 'Из точек и рисунок, и число, и подпись' }]);
const A = 9;
grid($('atoms'), [
  ['Пиксель', 'Сторона 0,9 клетки, скругление 0,3', (d, t) => d.dots([[0, 0]], 99, 99, 1, 92 + 4 * wave(t, 2), INK.on)],
  ['Круг', 'Из клеток, середина в центре', (d) => d.disc(99, 99, 63, INK.on)],
  ['Литой круг', 'Под значок или цифру', (d) => { d.pad(99, 99, 63, INK.red); d.icon('mic', 99, 99, 7, '#000'); }],
  ['Кольцо', 'Гаснет и горит по клеткам', (d, t) => { const v = 0.5 + 0.4 * wave(t, 1); d.ring(99, 99, 68, 10, INK.wall); d.arc(99, 99, 68, 0, v, 10, INK.on); }],
  ['Линия', 'Растёт по пикселю', (d, t) => { const v = 0.5 + 0.5 * wave(t, 1, -0.25); d.line([[30, 99], [168, 99]], 10, INK.wall); d.line([[30, 99], [30 + 138 * v, 99]], 10, INK.on); }],
  ['Стрелки', 'Цепочка пикселей от центра', (d) => { d.hand(99, 99, turnM(), 0, 78, 9, INK.on); d.hand(99, 99, turnH(), 0, 52, 14, INK.on); d.hand(99, 99, tick(), 68, 78, 9, INK.red); }],
  ['Цифры', '5 × 7 клеток', (d) => { d.word(clock()[1], 99, 60, 13, INK.on, { align: 'center' }); }],
  ['Значок', '11 × 11 клеток', (d) => d.icon('plane', 99, 99, 12, INK.on)],
  ['Поле', 'Величина меняет размер пикселя', (d, t) => { for (let r = 0; r < 14; r++) for (let c = 0; c < 14; c++) { const k = 0.5 + 0.5 * Math.sin(Math.hypot(c - 6.5, r - 6.5) * 0.9 - t / 8 * TAU * 2); d.dots([[c, r]], 40.5, 40.5, A, A * 0.9 * mix(0.25, 1, k), INK.on); } }],
  ['Погашенный', 'Показывает, сколько осталось', (d, t) => { const n = Math.floor(t * 2) % 5; for (let k = 0; k < 4; k++) d.dots(FAN.filter((q) => q[2] === k), 99, 134, 10, 9, k < n ? INK.on : INK.wall); }],
].map(([name, note, draw]) => ({ name, note, tile: own('k', draw) })));

/* ---------- Элементы и раскладки ---------- */
const best = { glyph: 'body.heart', number: 'time.here', fill: 'car.charge', tank: 'cockpit.fuel', segments: 'cockpit.flaps', ring: 'home.light', gauge: 'car.speed', dial: 'time.here', columns: 'body.pulse', line: 'money.rate', wave: 'sound.play', bars: 'money.spent', matrix: 'home.power', compass: 'cockpit.hdg', arrow: 'weather.wind', horizon: 'cockpit.att', radar: 'cockpit.traffic', tape: 'cockpit.alt', globe: 'cockpit.route', sphere: 'time.moon', sun: 'time.sunset', route: 'body.run', orbit: 'time.tyo', signal: 'home.wifi', lamps: 'cockpit.gear' };
grid($('elements'), Object.keys(ELEMENTS).map((el, i) => { const [set, m] = best[el].split('.'), r = recipe(7, { set, m, el, lay: 'foot', tone: 'kkwkkkwkkr'[i % 10], q: 0 }); return { tile: build(r), name: ELEMENTS[el].t, note: ELEMENTS[el].about, open: () => load(r, true) }; }), { min: 230 });
const demo = { foot: 'body.water.tank', head: 'body.water.tank', inside: 'body.water.ring', side: 'body.water.tank', crop: 'body.water.glyph', round: 'body.water.glyph', strip: 'body.water.fill', pills: 'body.water.glyph', towers: 'body.water.tank', trio: 'body.water.glyph', quad: 'body.water.glyph' };
grid($('layouts'), Object.keys(LAYOUTS).map((lay, i) => { const r = parse(`${demo[lay]}.${lay}.${i % 4 === 2 ? 'w' : 'k'}.0.${i + 3}`); return { tile: build(r), name: LAYOUTS[lay].t, note: LAYOUTS[lay].n > 1 ? `Данных: ${LAYOUTS[lay].n}` : LAYOUTS[lay].hollow ? 'Для кольца и орбит' : LAYOUTS[lay].only ? 'Не для всех элементов' : 'Для большинства элементов', open: () => load(r, true) }; }));
$('kinds').innerHTML = Object.entries(KINDS).map(([, k]) => `<tr><td>${k.t}</td><td>${k.el.map((e) => ELEMENTS[e].t.toLowerCase()).join(', ')}</td></tr>`).join('');

/* ---------- Сборщик ---------- */
const start = flags().find((s) => s.startsWith('w=')); let cur = (start && parse(start.slice(2))) || parse('cockpit.att.horizon.foot.k.0.1');
const stage = ['Изометрия', 'Фронтально'].map((name, i) => { const el = document.createElement('div'); el.className = 'grid'; $('stage').appendChild(el); return grid(el, [{ tile: build(cur), name }], { at: i }); });
const opt = () => ({ set: cur.set, m: cur.items[0].m, el: cur.items[0].el, lay: cur.lay, tone: cur.tones[0], q: cur.q });
const rows = [
  ['Тема данных', () => Object.keys(SETS), (k) => SETS[k].t, () => cur.set, (k) => recipe(cur.seed, { set: k, lay: cur.lay, tone: cur.tones[0], q: cur.q })],
  ['Данные', () => Object.keys(SETS[cur.set].m), (k) => SETS[cur.set].m[k].title, () => cur.items[0].m, (k) => fix({ m: k })],
  ['Элемент', () => elementsFor(cur.set, cur.items[0].m), (k) => ELEMENTS[k].t, () => cur.items[0].el, (k) => fix({ el: k })],
  ['Раскладка', () => Object.keys(LAYOUTS), (k) => LAYOUTS[k].t, () => cur.lay, (k) => fix({ lay: k }), (k) => fits(cur.items[0].el, k)],
  ['Корпус', () => Object.keys(TONES), (k) => TONES[k], () => cur.tones[0], (k) => fix({ tone: k })],
  ['Пиксель', () => [0, 1, 2], (k) => GRAIN[k], () => cur.q, (k) => fix({ q: k })],
];
// меняем одно; если остальное с ним не сочетается — уступает остальное, а не выбор
function fix(o) { const a = { ...opt(), ...o }, els = elementsFor(a.set, a.m); if (!els.includes(a.el)) a.el = els.find((e) => fits(e, a.lay)) || els[0]; if (!fits(a.el, a.lay)) a.lay = 'foot'; return recipe(cur.seed, a); }
function load(r, jump) {
  cur = r; const box = $('controls'), at = document.activeElement?.dataset?.key; box.innerHTML = '';
  for (const [name, list, label, now, make, can] of rows) { const row = document.createElement('div'); row.className = 'row'; row.innerHTML = '<h3></h3><div class="chips"></div>'; row.firstChild.textContent = name; for (const k of list()) { const b = document.createElement('button'); b.type = 'button'; b.dataset.key = name + k; b.textContent = label(k); b.disabled = !!can && !can(k); b.setAttribute('aria-pressed', String(k === now())); b.addEventListener('click', () => load(make(k))); row.lastChild.appendChild(b); } box.appendChild(row); }
  if (at) box.querySelector(`[data-key="${at}"]`)?.focus({ preventScroll: true });
  for (const g of stage) { g.set(0, build(r)); g.refresh(); } $('code').textContent = print(r); save(); if (jump) $('lab').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
}
const save = () => { try { history.replaceState(null, '', '#' + [goal ? 'front' : '', theme.light ? 'light' : '', theme.warm ? 'warm' : '', 'w=' + print(cur)].filter(Boolean).join('-')); } catch { /* браузер ограничивает частоту — адрес обновится при следующем выборе */ } };
$('mix').addEventListener('click', () => load(recipe(Math.floor(Math.random() * 1e6))));
$('copy').addEventListener('click', async (e) => { const b = e.currentTarget; try { await navigator.clipboard.writeText(`build(parse('${print(cur)}'))`); b.textContent = 'Скопировано'; } catch { b.textContent = 'Не вышло, рецепт ниже'; } setTimeout(() => { b.textContent = 'Скопировать рецепт'; }, 1600); });
const total = count(), nice = (n) => n.toLocaleString('ru-RU').replace(/\s/g, '\u00a0');
$('sum').textContent = `Выберите данные, элемент и раскладку. Несочетаемое погашено. Плиток с\u00a0одним объектом получается ${nice(total.one)}, а наборов из двух, трёх и четырёх корпусов\u00a0— около ${nice(Math.round(total.many / 1e6))}\u00a0млн.`;
load(cur);

/* ---------- Наборы и бесконечная стена ---------- */
for (const [id, list] of [['panel', PANEL], ['clocks', CLOCKS]]) grid($(id), list.map((c) => { const r = parse(c); return { tile: build(r), open: () => load(r, true) }; }), { min: 270 });
let seed = 1000; const tail = document.createElement('div'); tail.style.height = '1px'; $('endless').after(tail);
function more() {                                          // ряд всегда полный: плиток кратно числу колонок
  const el = document.createElement('div'), n = Math.max(2, Math.floor($('endless').clientWidth / 186)); el.className = 'grid bare'; $('endless').appendChild(el);
  grid(el, Array.from({ length: n * 3 }, () => { const r = recipe(seed++); return { tile: build(r), open: () => load(r, true) }; }), { cols: n });
}
const feed = () => { for (let i = 0; i < 4 && tail.getBoundingClientRect().top < innerHeight * 2; i++) more(); }; addEventListener('scroll', feed, { passive: true }); addEventListener('resize', feed); more(); feed();
window.addEventListener('hashchange', () => { const w = flags().find((s) => s.startsWith('w=')), r = w && parse(w.slice(2)); if (r && print(r) !== print(cur)) load(r); });
document.fonts.load('500 10px Onest').then(() => live.forEach((g) => g.repaint()));
window.__system = { freeze(t) { frozen = t; live.forEach((g) => g.freeze(t)); }, grids: live, pose(v) { p = goal = v; switches.forEach((m) => m()); }, count: total };
