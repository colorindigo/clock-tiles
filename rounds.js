// Круглые часы: плитка целиком — диск 198. Набор — по функциям и циферблатам Galaxy Watch, Pixel Watch и Wear OS (Energy Score,
// животные сна, индекс антиоксидантов, фазы луны, высота, падение, двойной щипок, кольцо-безель, ЭКГ, вода из динамика, живые
// циферблаты); рисунок и движение свои. Закон тот же: один объект из пикселей и не больше двух строк обычного текста.
import { INK, LOOP, TAU, H, FILL, FACE, keys, wave, clamp, mix, easeEnter, easeExit, disc, enter, bits, LETTER, clock, discCells, glide, troupe, place, Draw } from './kit.js?v=42';

const M = H / 2;
const K = { on: [INK.on, 1], dim: [INK.wall, 1], hot: [INK.red, 1], text: INK.on, soft: INK.dim };
const L = { on: ['#000', 1], dim: ['#000', 0.14], hot: [INK.red, 1], text: '#000', soft: '#000' };
const E = { on: ['#000', 1], dim: ['#000', 0.2], hot: ['#000', 1], text: '#000', soft: '#000' };
const C = { k: K, w: L, r: E };
const label = (d, c, big, small, a = 1) => { d.text(big, M, 158, 18, c.text, 'center', a); if (small) d.text(small, M, 175, 12, c.soft, 'center', c === K ? 1 : 0.6); };
/** Поле пикселей: fn(клетка) → [размер, доля красного, доля погашенного]. Клетки одного тона рисуются одним контуром. */
const field = (d, cells, x, y, P, c, fn) => {
  const G = new Map(); for (const q of cells) { const [s, h = 0, m = 0] = fn(q); if (s < 0.06) continue; const a = Math.round(clamp(h) * 10), b = Math.round(clamp(m) * 10), k = a * 11 + b, g = G.get(k); if (g) g.push([q[0], q[1], s]); else G.set(k, [[q[0], q[1], s]]); }
  for (const [k, list] of G) { const h = Math.floor(k / 11) / 10, m = (k % 11) / 10 * (1 - h); d.blend(list, x, y, P, P * FILL, [[c.on, 1 - h - m], [c.hot, h], [c.dim, m]].filter((q) => q[1] > 0.001), (q) => q[2]); }
};
const digits = (s, dx = 0, dy = 0) => [...s].flatMap((ch, i) => LETTER[ch].cells.map(([a, b]) => [a + i * 6 + dx, b + dy]));
const seg = (x, y, ax, ay, bx, by) => { const u = bx - ax, v = by - ay, k = clamp(((x - ax) * u + (y - ay) * v) / (u * u + v * v)); return Math.hypot(x - ax - k * u, y - ay - k * v); };
const D17 = discCells(17), D19 = discCells(19), D21 = discCells(21), D25 = discCells(25);

const LION = bits('..##.###.##..|.###########.|####.....####|###.......###|###.#...#.###|###.......###|###..###..###|####..#..####|.###.###.###.|..#########..|...#######...'), PENGUIN = bits('...#####...|..#######..|..#.###.#..|..#######..|..##.#.##..|.###...###.|###.....###|###.....###|###.....###|.##.....##.|..#######..|..##...##..'), SHARK = bits('........##.....|.......###.....|......####.....|.....#####.....|....######.....|...#######.....|..########.....|...............|##..###..###..#|.####.####.####');
const ANIMALS = ['Lion', 'Penguin', 'Shark'], herd = troupe([INK.red, 1], ...[LION, PENGUIN, SHARK].map((b, i) => ({ at: i * LOOP / 3, dur: 1.25, px: place(b, M, 80, 7), S: 6.3, role: L.on })));
const MANN = bits('..###..|..###..|.......|.#####.|#.###.#|#.###.#|#.###.#|..###..|..#.#..|..#.#..|..#.#..|.##.##.').map(([a, b]) => [a - 3, b - 11]);
const CRATER = [[-3, -3, 1.9], [3.4, 1.5, 2.3], [-2.4, 4.4, 1.5], [2.6, -5, 1.3], [-6, 1, 1.2]];
const PQRST = (f) => 0.9 * Math.exp(-(((f - 0.2) / 0.035) ** 2)) - 1 * Math.exp(-(((f - 0.345) / 0.014) ** 2)) + 5.4 * Math.exp(-(((f - 0.4) / 0.02) ** 2)) - 1.7 * Math.exp(-(((f - 0.455) / 0.016) ** 2)) + 1.5 * Math.exp(-(((f - 0.68) / 0.05) ** 2));
const KOI = Array.from({ length: 15 }, (_, i) => [1, 1.6, 2, 2.2, 2.2, 2.1, 1.9, 1.6, 1.3, 1, 0.7, 0.6, 1.3, 2, 2.5][i]);

const DIALS = {
  // Energy Score: счёт дня распускается лучами из красной середины и медленно вращается
  energy: ['k', (d, t, c) => {
    const v = keys(t, [[0, 0.1], [0.4, 0.1], [3, 1], [6.4, 1], [8, 0.1]]), a = t / LOOP * TAU / 8 * 2;
    field(d, D19, M, 75, 6.3, c, ([x, y]) => { const r = Math.hypot(x, y), f = Math.atan2(y, x), ray = 0.5 + 0.5 * Math.cos(8 * (f - a)), lim = mix(2, 5.4 + 4.4 * ray, v), on = glide((lim - r) / 1.5 + 0.4); return [mix(0.2, 1, on), on * glide((3.6 * v + 1.4 - r) / 2), 1 - on]; });
    label(d, c, String(Math.round(mix(34, 86, clamp((v - 0.1) / 0.9)))), 'Energy score');
  }],
  // животное сна: одни и те же пиксели складываются во льва, пингвина и плавник акулы
  sleeper: ['w', (d, t, c) => { herd(d, t); const s = LOOP / 3, k = Math.floor(t / s), q = t - k * s; d.text(ANIMALS[(k + 2) % 3], M, 158, 18, c.text, 'center', 1 - glide((q - 0.1) / 0.35)); d.text(ANIMALS[k], M, 158, 18, c.text, 'center', glide((q - 0.6) / 0.4)); d.text('Sleep type', M, 175, 12, c.soft, 'center', 0.6); }],
  // индекс антиоксидантов: долька за долькой апельсин наливается красным
  citrus: ['w', (d, t, c) => {
    const v = keys(t, [[0, 0], [0.4, 0], [4.6, 7], [6.6, 7], [8, 0]]);
    field(d, D17, M, 75, 6.9, c, ([x, y]) => { const r = Math.hypot(x, y); if (r > 7.5) return [1]; if (r > 6.7 || !x || !y || Math.abs(x) === Math.abs(y)) return [0]; const u = (Math.atan2(x, -y) / TAU + 1) % 1 * 8, q = v - Math.floor(u), on = glide((q * 8.6 - r) / 1.6); return [0.92 + 0.12 * on * glide(1 - Math.abs(q - 1) / 0.6), on, 1]; });
    label(d, c, String(Math.round(v / 7 * 84)), 'Antioxidants');
  }],
  // фазы луны: тень проходит по диску за петлю, на границе света тлеет красный
  luna: ['k', (d, t, c) => {
    const p = t / LOOP, k = Math.cos(TAU * p) * 1.14; 
    field(d, D21, M, 80, 6, c, ([x, y]) => { const w = Math.sqrt(Math.max(0, 110 - y * y)), e = p < 0.5 ? x - k * w : -k * w - x, on = glide(e / 2.4 + 0.5), z = Math.max(0, ...CRATER.map(([a, b, r]) => glide((r - Math.hypot(x - a, y - b)) / 1.2 + 0.4))); return [mix(0.3, 1 - 0.42 * z, on), on * glide(1 - e / 2.2) * 0.9, 1 - on]; });
    const f = p * 4, n = Math.round(f); d.text(['New moon', 'First quarter', 'Full moon', 'Last quarter'][n % 4], M, 166, 14, c.text, 'center', glide(1.5 - 3 * Math.abs(f - n)));
  }],
  // высота: карта с горизонталями ползёт, красная горизонталь — та, на которой стоишь
  relief: ['k', (d, t, c) => {
    const a = t / LOOP * TAU, lvl = 0.5 + 0.3 * Math.sin(a - 0.6), N = 5, h = (x, y) => 0.5 + 0.22 * Math.sin(x * 0.27 + y * 0.1 + a) + 0.19 * Math.sin(y * 0.31 - x * 0.09 - a) + 0.1 * Math.sin((x + y) * 0.2 + 1.7 + a);
    field(d, D25, M, M, 7.7, c, ([x, y]) => {   // расстояние до горизонтали в клетках: разница высот, делённая на уклон
      const v = h(x, y), g = Math.max(0.018, Math.hypot(h(x + 0.5, y) - h(x - 0.5, y), h(x, y + 0.5) - h(x, y - 0.5))), hole = glide((Math.hypot(x / 6.6, (y - 0.2) / 3.1) - 1) * 2.6), line = glide(1.3 - Math.abs(v * N - Math.round(v * N)) / N / g), me = glide(1.5 - Math.abs(v - lvl) / g);
      return [hole * Math.max(mix(0.18, 0.7, line), me), me, 1 - Math.max(line * 0.75, me)];
    });
    d.text(`${(1840 + Math.round(lvl * 60) * 10).toLocaleString('en-US')} m`, M, 103, 24, c.text, 'center'); d.text('Altitude', M, 119, 12, c.soft, 'center');
  }],
  // падение: человек падает, по краю уходит отсчёт до вызова помощи; встал — отсчёт отменён
  fall: ['r', (d, t, c) => {
    const down = easeExit(clamp((t - 1) / 0.7)), hop = t > 1.7 ? Math.exp(-(t - 1.7) * 6) * Math.abs(Math.sin((t - 1.7) * 13)) * 0.22 : 0, up = enter(t, 6.3, 1), a = TAU / 4 * (down - hop) * (1 - up), s = Math.sin(a), k = Math.cos(a), P = 6.8, act = glide((t - 1.8) / 0.4) * (1 - glide((t - 6.3) / 0.6)), v = 1 - clamp((t - 2.2) / 5);
    d.put(MANN.map(([x, y]) => [x * k - y * s, x * s + y * k]), M - 38 * (a / (TAU / 4)), 118 - 17 * (a / (TAU / 4)), P, c.on);
    for (let i = -9; i <= 9; i++) d.put([[i, 0]], M, 127, P, c.on, 0.42 * glide((10 - Math.abs(i)) / 4) + 0.5 * (t > 1.7 ? Math.exp(-(t - 1.7) * 3) * glide(1.4 - Math.abs(Math.abs(i) - (t - 1.7) * 16) / 2) : 0));
    for (let i = 0; i < 56; i++) { const u = i / 56, on = glide((v - u) * 56 + 0.5); d.put([[88 * Math.sin(u * TAU), -88 * Math.cos(u * TAU)]], M, M, 1, c.on, 6.4 * act * mix(0.34, 1, on)); }
    d.text('Walking', M, 156, 18, c.text, 'center', 1 - glide((t - 1.1) / 0.4) + glide((t - 7.2) / 0.5)); d.text(`SOS in ${Math.max(1, 5 - Math.floor(clamp((t - 2.2) / 5) * 5))}`, M, 156, 18, c.text, 'center', glide((t - 1.7) / 0.4) * (1 - glide((t - 6.6) / 0.4)));
  }],
  // двойной щипок: два пальца сливаются и расходятся, от касания идёт волна
  pinch: ['w', (d, t, c) => {
    const s = t % 4, hit = (q) => Math.exp(-(((s - q) / 0.17) ** 2)), near = Math.max(hit(1), hit(1.65)), g = mix(5.4, 2.5, near);
    d.clip(0, () => field(d, D25, M, 80, 8.4, c, ([x, y]) => {   // пальцы входят с краёв и сливаются, как капли
      const A = seg(x, y, -g, 0, -14, 1.5) - 2.7, B = seg(x, y, g, 0, 14, -1.5) - 2.7, h = Math.max(0, 2.6 - Math.abs(A - B)) / 2.6, on = glide(0.5 - (Math.min(A, B) - h * h * 0.65) / 1.4), r = Math.hypot(x, y); let w = 0;
      for (const z of [1, 1.65]) if (s > z) w = Math.max(w, glide(1 - Math.abs(r - 1 - (s - z) * 8) / 1.5) * (1 - glide((s - z - 0.25) / 0.65)));
      return [Math.max(on, w * 0.92), w, 0];
    }));
    d.text('Double pinch', M, 160, 14, c.text, 'center');
  }],
  // циферблат-перевёртыш: граница обходит круг, время то светлое на тёмном, то вырезано в светлом — время настоящее
  reveal: ['k', (d, t, c) => {
    const [h, m] = clock(), S = new Set([...digits(h, -5, -8), ...digits(m, -5, 1)].map(String)), a = t / LOOP * TAU, ca = Math.cos(a), sa = Math.sin(a);
    field(d, D21, M, M, 9, c, ([x, y]) => { const e = x * ca + y * sa, s = glide(e / 1.8 + 0.5), dig = S.has(`${x},${y}`), on = dig ? 1 - s : s; return [mix(dig ? 0 : 0.16, 1, on), glide(1.3 - Math.abs(e) / 0.9) * on, 1 - on]; });
  }],
  // пруд: два карпа кружат вокруг времени
  koi: ['w', (d, t, c) => {
    [[c.on, 0], [c.hot, 0.5]].forEach(([role, f]) => { const P = 6.6, px = []; KOI.forEach((w, i) => { const a = (t / LOOP + f) * TAU - i * P / 66, sway = 5.2 * (i / 14) ** 1.6 * Math.sin(t / LOOP * TAU * 8 - i * 0.42), n = Math.ceil(w); for (let j = -n; j <= n; j++) { const z = clamp(w - Math.abs(j) + 0.55), fork = i > 12 ? clamp(Math.abs(j) - 0.2 * (15 - i) + 0.2) : 1, r = 66 + sway + j * P; px.push([r * Math.sin(a), -r * Math.cos(a), z * fork]); } if (i === 4 || i === 5) for (const s of [-1, 1]) { const r = 66 + sway + s * (3.1 + (i - 4) * 0.8 + 0.25 * Math.sin(t / LOOP * TAU * 8)) * P; px.push([r * Math.sin(a - 0.04), -r * Math.cos(a - 0.04), 0.7]); } }); d.put(px, M, M, 1, role, (q) => q[2] * 6.3 / FILL); });
    const [h, m] = clock(); d.text(`${h}:${m}`, M, 107, 24, c.text, 'center');
  }],
  // поворотный безель: кольцо щёлкает по пять минут, число в середине пересобирается
  bezel: ['k', (d, t, c) => {
    const S = [[0.9, 1], [2, 2], [3.1, 3], [6, 0]], N = ['05', '10', '15', '20']; let n = 0, from = 3, p = 1, turn = 0;
    for (const [at, to] of S) if (t >= at) { from = n; n = to; p = easeEnter(clamp((t - at) / (to ? 0.75 : 1.5))); turn = mix(from, to, p); }
    for (let i = 0; i < 60; i++) { const u = (i / 60 - turn / 12) * TAU, big = i % 5 === 0, L0 = big ? [88, 80, 72] : [88]; d.put(L0.map((r) => [r * Math.sin(u), -r * Math.cos(u)]), M, M, 1, big ? c.on : c.dim, 7.2 / FILL * (big ? 0.92 : 0.8)); }
    d.put([[0, -61], [-3.6, -55], [3.6, -55]].slice(0, 1).concat([[-6.6, -54.4], [0, -54.4], [6.6, -54.4]]).map(([x, y]) => [x, y]), M, M, 1, c.hot, 6 / FILL);
    const A = new Set(digits(N[from]).map(String)), B = new Set(digits(N[n]).map(String)), all = [...new Set([...A, ...B])].map((s) => s.split(',').map(Number));
    field(d, all, M - 5 * 7.4, M - 3 * 7.4 + 3, 7.4, c, (q) => { const a = A.has(String(q)), b = B.has(String(q)); return [mix(a ? 1 : 0, b ? 1 : 0, p), a !== b ? Math.sin(Math.PI * p) : 0]; });
    d.text('min', M, 146, 14, c.soft, 'center');
  }],
  // ЭКГ по кругу: запись обходит циферблат, старое гаснет
  ecg: ['k', (d, t, c) => {
    const n = 88, u0 = t / LOOP, R0 = 60, S = 4.9, cells = [];
    for (let i = 0; i < n; i++) { const u = i / n, age = ((u0 - u) % 1 + 1) % 1, v = PQRST((u * 4) % 1), on = glide((1 - age) / 0.12) * mix(1, 0.3, glide(age * 1.25)), hot = glide(1 - age / 0.1), k = Math.max(0, Math.ceil(Math.abs(v) - 0.3)); for (let j = 0; j <= k; j++) { const r = R0 + Math.sign(v) * Math.min(j, Math.abs(v)) * 5.2; cells.push([r * Math.sin(u * TAU), -r * Math.cos(u * TAU), on, hot]); } }
    const G = new Map(); for (const q of cells) { const k = `${Math.round(q[2] * 10)} ${Math.round(q[3] * 10)}`; (G.get(k) || G.set(k, []).get(k)).push(q); }
    for (const [k, list] of G) { const [on, hot] = k.split(' ').map((z) => z / 10); d.blend(list, M, M, 1, S * mix(0.62, 1, on), [[c.dim, (1 - on) * (1 - hot)], [c.on, on * (1 - hot)], [c.hot, hot]].filter((z) => z[1] > 0.001)); }
    d.text('ECG', M, 100, 24, c.text, 'center'); d.text('Normal rhythm', M, 118, 12, c.soft, 'center');
  }],
  // вода из динамика: вода плещется, волна от середины выталкивает её к краю
  eject: ['w', (d, t, c) => {
    const lvl = t < 4.9 ? -1 : mix(13, -1, enter(t, 5, 2.9)), r0 = t > 2.4 ? mix(-3, 18, glide((t - 2.4) / 1.9)) : -3, gone = t > 4.9, shake = glide((t - 1.6) / 0.6) * (1 - glide((t - 3) / 0.5));
    field(d, D21, M, M, 9, c, ([x, y]) => { const top = lvl + 0.9 * Math.sin(x * 0.45 + t / LOOP * TAU * 3) + 0.5 * Math.sin(x * 0.9 - t / LOOP * TAU * 4) + 0.7 * shake * Math.sin(x * 2.6 + t * 40), wet = glide((y - top) / 1.2 + 0.5), r = Math.hypot(x, y - 5), push = gone ? 1 : glide((r - r0) / 1.6 + 0.5), edge = gone ? 0 : glide(1 - Math.abs(r - r0 - 1) / 1.8); return [wet * push, edge * wet * glide((t - 2.4) / 0.3), 0]; });
    const a = glide((t - 3.4) / 0.4) * (1 - glide((t - 6.3) / 0.4)); d.text('Water lock', M, 58, 18, c.text, 'center', 1 - glide(a * 2)); d.text('Dry', M, 58, 18, c.text, 'center', glide(a * 2 - 1));
  }],
};
export const DIAL_NAMES = Object.keys(DIALS);
export const ROUNDS = Object.fromEntries(Object.entries(DIALS).map(([n, [tone, draw]]) => { const plates = [disc(0, 0, tone, H)]; return [n, { w: H, plates: plates.map((p) => ({ ...p, face: FACE[p.tone] })), still() {}, live(pen, t) { draw(new Draw(pen, plates), t, C[tone]); } }]; }));
