// Экраны фитнес-браслетов: в плитке 198 × 198 стоят две вертикальные капсулы 89 × 198. Набор экранов — по функциям
// Mi Band, Huawei Band и Galaxy Fit (шаги, пульс, сон, кислород, дыхание, стресс, погода, музыка, таймер, будильник, поиск
// телефона, цели дня); рисунок и движение свои. Закон тот же: один объект из пикселей и не больше двух строк текста.
import { INK, LOOP, TAU, H, Q, STEP, FILL, FACE, keys, wave, clamp, mix, rnd, easeEnter, sq, enter, leave, during, bits, ICON, MAN, LETTER, clock, sec, tick, discCells, ringCells, glide, troupe, place, Draw } from './kit.js?v=42';

const K = { on: [INK.on, 1], dim: [INK.wall, 1], hot: [INK.red, 1], text: INK.on, soft: INK.dim };          // роли на чёрной капсуле
const L = { on: ['#000', 1], dim: ['#000', 0.14], hot: [INK.red, 1], text: '#000', soft: '#000' };          // на светлой
const E = { on: ['#000', 1], dim: ['#000', 0.2], hot: ['#000', 1], text: '#000', soft: '#000' };            // на красной
const C = { k: K, w: L, r: E };
const some = (parts) => parts.filter((q) => q[1] > 0.001);
/** Подпись капсулы: крупная строка и мелкая под ней. */
const label = (d, x, c, big, small, a = 1) => { d.text(big, x, 152, 18, c.text, 'center', a); if (small) d.text(small, x, 170, 12, c.soft, 'center', a * (c === K ? 1 : 0.6)); };
/** Дорожка вдоль края капсулы: [x, y, доля пути] от верха по часовой стрелке; inset — отступ от края. */
const track = (inset, n) => { const r = Q / 2 - inset, s = H - Q, P = TAU * r + 2 * s; return Array.from({ length: n }, (_, i) => {
  let u = i / n * P; const q = r * TAU / 4, top = Q / 2 - H / 2, at = (a, y) => [r * Math.sin(a), y - r * Math.cos(a), i / n];
  if (u < q) return at(u / r, top); u -= q; if (u < s) return [r, top + u, i / n]; u -= s; if (u < 2 * q) return at(TAU / 4 + u / r, -top); u -= 2 * q; if (u < s) return [-r, -top - u, i / n]; u -= s; return at(TAU * 0.75 + u / r, top);
}); };
// дорожка, пройденная на долю v: край красный, дальше погашено
const run = (d, T, x, S, c, v, fill = c.on, a = 1) => { for (const [px, py, u] of T) { const on = glide((v - u) * T.length + 0.5), head = on * glide(1 - (v - u) * T.length / 3); d.blend([[0, 0]], x + px, H / 2 + py, 1, S, some([[c.dim, 1 - on], [fill, on - head], [c.hot, head]])); } };
const EDGE = track(9.5, 50), IN = track(21, 38), RIM = track(9.5, 60);
const spin = (cells, a) => { const s = Math.sin(a), k = Math.cos(a); return cells.map(([x, y]) => [x * k - y * s, x * s + y * k]); };

/* ---------- Капсулы: тон и рисунок (перо, секунда петли, середина по x, роли) ---------- */
const FOOT = bits('.###|####|####|####|.###|.##.|....|.##.|.##.'), HEART = ICON.heart.map(([a, b]) => [a - 5, b - 5.5]), DROP = bits('.....#.....|.....#.....|....###....|....###....|...#####...|..#######..|.#########.|.#########.|###########|###########|###########|.#########.|.#########.|...#####...').map(([a, b]) => [a - 5, b - 6.5]), DISK = discCells(11);
const UMBRELLA = bits('....###....|..#######..|.#########.|###########|###########|##.##.##.##|.....#.....|.....#.....|.....#.....|...#.#.....|...###.....').map(([a, b]) => [a - 5, b]), DOME = [3, 2, 1, 1, 0, 0, 0, 1, 1, 2, 3];
// песочные часы: стенки и места для песка
const WIDE = [1, 1, 2, 3, 4, 4], GLASS = [], TOP = [], LOW = []; for (let r = -6; r <= 6; r++) for (let c = -5; c <= 5; c++) { const n = Math.abs(r), w = WIDE[n]; if (n === 6 || Math.abs(c) === w) GLASS.push([c, r]); else if (Math.abs(c) < w && r) (r < 0 ? TOP : LOW).push([c, r]); }
TOP.sort((a, b) => a[1] - b[1] || Math.abs(a[0]) - Math.abs(b[0])); LOW.sort((a, b) => b[1] - a[1] || Math.abs(a[0]) - Math.abs(b[0]));
const BELL = [...ringCells(4).map(([a, b]) => [a, b]), [-4, -5], [-5, -4], [-5, -5], [4, -5], [5, -4], [5, -5], [-4, 5], [4, 5]], HANDS = [[0, 0], [0, -1], [0, -2], [1, 0], [2, 0]];
const CAT = bits('.#.......#.|.##.....##.|.#########.|###########|###########|###########|###########|.#########.|..#######..').map(([a, b]) => [a - 5, b - 4]);
const FISH = bits('#...###..|##.#####.|#######.#|##.#####.|#...###..').map(([a, b]) => [a - 4, b - 2]);
const PHONE = bits('#######|#.....#|#.....#|#.....#|#.....#|#.....#|#.....#|#.....#|#.....#|#..#..#|#######').map(([a, b]) => [a - 3, b - 5]);
const MANS = MAN.map((m) => new Set(m.map(String))), BODY = [...new Set(MAN.flat().map(String))].map((s) => s.split(',').map(Number));
const LOVE = troupe(null, { at: 6.4, dur: 1.4, px: place(ICON.mail, 0, 0, 6.3), S: 5.7, role: E.on }, { at: 2.2, dur: 1.4, px: place(ICON.heart, 0, 0, 6.3), S: 5.7, role: E.on });

const CAPS = {
  // время крупно; раз в петлю по цифрам пробегает красный блик
  face: ['k', (d, t, x, c) => { const [h, m, , day, n] = clock(), P = 6.5, at = mix(-6, 32, clamp((t - 1.5) / 2.6)); [h, m].forEach((s, k) => { let q = 0; for (const ch of s) { for (const [a, r] of LETTER[ch].cells) { const hot = glide(1.6 - Math.abs(a + q + r + k * 6 - at) / 1.6); d.blend([[0, 0]], x + (a + q - 5) * P, 44 + k * 58 + r * P, 1, P * FILL, some([[c.on, 1 - hot], [c.hot, hot]])); } q += 6; } }); d.text(`${day.slice(0, 3)} ${n}`, x, 170, 14, c.soft, 'center'); }],
  // шаги: дорожка по краю капсулы заполняется, кроссовок шагает
  steps: ['w', (d, t, x, c) => { const v = keys(t, [[0, 0.08], [0.5, 0.08], [5.6, 0.84], [7, 0.84], [8, 0.08]]), go = glide((t - 0.5) / 0.4) * (1 - glide((t - 5.1) / 0.5)), step = mix(0.62, Math.sin(t * TAU * 1.25), go); run(d, EDGE, x, 6.2, c, v); for (const s of [-1, 1]) d.put(FOOT.map(([a, b]) => [s * (a + 1.1), b - 4]), x, 72 - 9 * s * step, 4.6, c.on, 1 - 0.34 * Math.max(0, s * step)); d.text(Math.round(v * 10000).toLocaleString('en-US'), x, 124, 18, c.text, 'center'); d.text('steps', x, 141, 12, c.soft, 'center', 0.6); }],
  // пульс: сердце бьётся, удар расходится волной от середины
  pulse: ['r', (d, t, x, c) => { const b = (t / LOOP * 9) % 1, beat = Math.exp(-b * 6) + 0.6 * Math.exp(-Math.abs(b - 0.28) * 14), P = 6.2 + 0.55 * beat; d.put(HEART, x, 78, P, c.on, ([a, r]) => 0.72 + 0.32 * glide(1 - Math.abs(Math.hypot(a, r + 1) - b * 11) / 2.4)); label(d, x, c, String(72 + Math.round(3 * wave(t))), 'bpm'); }],
  // сон: тень проходит по луне, звёзды загораются
  sleep: ['k', (d, t, x, c) => { const s = 4.2 + 2.6 * wave(t); d.put(DISK, x, 78, 6.2, c.on, ([a, b]) => mix(0.2, 1, glide((Math.hypot(a - s, b + s * 0.55) - 4.6) / 1.4))); [[20, -26, 0], [30, -4, 0.4], [10, -8, 0.7]].forEach(([a, b, f], i) => { const z = 0.5 + 0.5 * wave(t, 2, f); d.dots([[0, 0]], x + a, 78 + b, 1, 5.4 * z, i ? INK.on : INK.red); }); label(d, x, c, '7h 42m', 'Sleep'); }],
  // кислород: капля наполняется, на поверхности волна
  oxygen: ['w', (d, t, x, c) => { const v = keys(t, [[0, 0.3], [3.4, 0.98], [6.4, 0.98], [8, 0.3]]), y = 7 - 14 * v; d.put(DROP, x, 78, 5.9, c.dim); d.put(DROP, x, 78, 5.9, c.hot, ([a, b]) => glide((b - y - 0.7 * Math.sin(a * 0.8 + t / LOOP * TAU * 4)) + 0.6)); label(d, x, c, `${Math.round(90 + 8 * clamp((v - 0.3) / 0.68))}%`, 'SpO2'); }],
  // дыхание: круг вырастает на вдохе и сходится на выдохе
  breath: ['k', (d, t, x, c) => { const v = keys(t, [[0, 0], [3.6, 1], [4.2, 1], [7.8, 0], [8, 0]]), r = 1.2 + 5.2 * v, a = glide((t - 0.25) / 0.3) * (1 - glide((t - 3.7) / 0.3)), z = glide((t - 4.05) / 0.3) * (1 - glide((t - 7.7) / 0.28)) ; for (const [p, q] of DISK) { const h = Math.hypot(p, q), on = glide((r - h) / 1.3), edge = on * glide(1 - Math.abs(r - 1 - h) / 1.3); d.blend([[p, q]], x, 78, 6.4, 5.8, some([[[INK.wall, 1, 0.42], 1 - on], [c.on, on - edge], [c.hot, edge]])); } d.text('Inhale', x, 152, 18, c.text, 'center', a); d.text('Exhale', x, 152, 18, c.text, 'center', z); d.text('Breathe', x, 170, 12, c.soft, 'center'); }],
  // таймер: песок пересыпается, часы переворачиваются
  timer: ['k', (d, t, x, c) => { const n = TOP.length, q = clamp(t / 6.2) * (n + 1), a = Math.PI * enter(t, 6.5, 1.3), P = 6.2 * (1 - 0.14 * Math.sin(a)), put = (cells, role, size) => d.put(spin(cells, a), x, 78, P, role, size), fall = t < 6.1; put(GLASS, c.on); TOP.forEach((p, i) => put([p], c.hot, 1 - glide(q - i))); LOW.forEach((p, i) => put([p], c.hot, glide(q - i))); if (fall) for (let i = 0; i < 3; i++) { const z = (t * 1.5 + i / 3) % 1; put([[0, mix(-0.4, 4.6 - 3.4 * q / n, z)]], c.hot, 0.62); } const s = Math.round(300 * (1 - clamp(t / 6.2))), k = t > 7 ? 300 : s; label(d, x, c, `${Math.floor(k / 60)}:${String(k % 60).padStart(2, '0')}`, 'Timer'); }],
  // музыка: звуковая дорожка едет вверх, середина — сейчас
  music: ['r', (d, t, x, c) => { const s = t / LOOP * 24, P = 5; for (let i = Math.floor(s - 14); i <= s + 14; i++) { const y = i - s, e = glide((13.6 - Math.abs(y)) / 4), k = ((i % 24) + 24) % 24, w = 0.8 + 6.2 * rnd(k, 5) ** 0.9 * (0.55 + 0.45 * Math.sin(k * 0.8)), now = glide(1.2 - Math.abs(y)), past = glide(0.7 - y); if (e < 0.05) continue; d.blend(Array.from({ length: 15 }, (_, j) => [j - 7, 0]), x, 84 + y * P, P, P * FILL, some([[c.dim, 1 - past], [c.on, past]]), ([j]) => e * clamp(w * (1 + 0.25 * now) - Math.abs(j) + 0.7) * (1 + 0.06 * now)); } d.text(`2:${String(14 + Math.floor(t)).padStart(2, '0')}`, x, 172, 14, c.text, 'center'); }],
  // дождь: капли бьются о зонт и разлетаются
  rain: ['w', (d, t, x, c) => { const P = 6.4, y0 = 58, bob = 1.2 * wave(t, 2); for (let i = 0; i < 11; i++) for (let k = 0; k < 2; k++) { const z = (t / LOOP * 6 + rnd(i, 3) + k / 2) % 1, y = y0 + DOME[i] * P - 8, q = z / 0.78; if (z < 0.78) d.put([[i - 5, 0]], x, mix(10, y, q * q), P, c.on, 0.62 * glide(q * 5)); else { const f = (z - 0.78) / 0.22; for (const s of [-1, 1]) d.put([[i - 5 + s * 0.9 * f, -1.5 * f + 2 * f * f]], x, y, P, c.on, 0.42 * (1 - f)); } } d.put(UMBRELLA, x, y0 + bob, P, c.hot); label(d, x, c, '12°', 'Rain'); }],
  // бег: человек перебирает ногами, за ним летят красные штрихи
  jog: ['k', (d, t, x, c) => { const f = t * 5, k = Math.floor(f), p = glide((f - k - 0.5) / 0.5), A = MANS[k % 4], B = MANS[(k + 1) % 4], P = 8.2, y = 42 - 2.4 * Math.abs(Math.sin(f * Math.PI / 2)); d.clip(+(x > 99), () => { for (let i = 0; i < 6; i++) { const z = (t / LOOP * (4 + i % 3) + rnd(i, 9)) % 1; d.put([[0, 0], [1, 0], [2, 0]], x + mix(56, -74, z), 48 + i * 11, 6, c.hot, 0.55 * glide(z * 4) * glide((1 - z) * 4)); } for (let i = 0; i < 9; i++) { const q = ((i - t * 3.5) % 9 + 9) % 9; d.put([[q - 4, 0]], x, 126, 11, c.dim, 0.62); } }); d.put(BODY, x - 2.5 * P, y, P, c.on, (q) => mix(A.has(String(q)) ? 1 : 0, B.has(String(q)) ? 1 : 0, p)); label(d, x, c, `${(5.2 + t / LOOP * 0.8 * (t < 7.4 ? 1 : 0)).toFixed(1)} km`, 'Run'); }],
  // цели дня: две дорожки одна в другой
  goals: ['k', (d, t, x, c) => { const v = keys(t, [[0, 0], [3.2, 0.82], [6.8, 0.82], [8, 0]]), w = keys(t, [[0, 0], [0.5, 0], [3.8, 0.64], [6.6, 0.64], [7.8, 0], [8, 0]]); run(d, EDGE, x, 6.6, c, v, c.hot); run(d, IN, x, 6.6, { ...c, hot: c.on }, w); d.text(String(Math.round(v * 100)), x, 104, 18, c.text, 'center'); }],
  // батарея: ряды поднимаются, верхний дышит
  charge: ['w', (d, t, x, c) => { const n = 12, v = keys(t, [[0, 0.16], [5, 0.92], [7, 0.92], [8, 0.16]]) * n, P = 7.6; d.put([[-1, 0], [0, 0], [1, 0]], x, 21, P, c.on); for (let r = 0; r < n; r++) { const on = glide(v - r + 0.5), head = on * glide(1.6 - (v - r)); d.blend(Array.from({ length: 7 }, (_, i) => [i - 3, 0]), x, 124 - r * P, P, P * FILL, some([[c.dim, 1 - on], [c.on, on - head], [c.hot, head]])); } label(d, x, c, `${Math.round(v / n * 100)}%`, `${Math.max(1, Math.round(21 * v / n))} days`); }],
  // будильник: звонит и качается
  alarm: ['r', (d, t, x, c) => { const k = glide((t - 1.6) / 0.3) * (1 - glide((t - 4.6) / 0.9)), a = 0.2 * k * Math.sin(t * TAU * 6), P = 6.2, y = 80 - 3 * k * Math.abs(Math.sin(t * TAU * 3)); d.put(spin(BELL, a), x, y, P, c.on); d.put(spin(HANDS, a), x, y, P, c.on); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const z = (t * 1.5 + i / 3) % 1; d.put([[s * (3 + i), -6.6 - 2.4 * z]], x, y, P, c.on, 0.55 * k * (1 - z)); } label(d, x, c, '07:00', 'Wake up'); }],
  // секунды бегут по краю капсулы — по настоящему времени
  lap: ['k', (d, t, x, c) => { const [h, m] = clock(), s = (tick() + 1) % 1; run(d, RIM, x, 5.4, c, s); d.text(h, x, 94, 34, c.text, 'center'); d.text(m, x, 128, 34, c.text, 'center'); }],
  // стресс: рваная красная линия успокаивается
  stress: ['k', (d, t, x, c) => { const a = keys(t, [[0, 1], [1.4, 1], [4.4, 0.16], [6.6, 0.16], [8, 1]]), n = 19, P = 6; for (let i = 0; i < n; i++) { const f = i / (n - 1), z = (Math.sin(f * TAU * 1.5 + t / LOOP * TAU * 3) * 0.6 + a * 0.75 * Math.sin(i * 2.4 + t / LOOP * TAU * 5)) * 24 * mix(0.55, 1, a) * Math.sin(Math.PI * f) ** 0.5; d.blend([[-1, 0], [0, 0], [1, 0]], x + z, 24 + i * P, P, P * FILL, some([[c.on, 1 - glide(a * 1.2)], [c.hot, glide(a * 1.2)]]), ([j]) => (j ? 0.55 : 1) * glide((Math.min(i, n - 1 - i) + 1) / 2.4)); } label(d, x, c, String(Math.round(18 + 60 * a)), a > 0.55 ? 'High' : 'Calm'); }],
  // энергия дня: число растёт, стрелки поднимаются
  vital: ['w', (d, t, x, c) => { const n = 78 + 8 * keys(t, [[0, 0], [1, 0], [5, 1], [6.4, 1], [8, 0]]), P = 6.4; for (let i = 0; i < 4; i++) { const z = (t / LOOP * 4 + i) % 4 / 4; d.put([[-2, 2], [-1, 1], [0, 0], [1, 1], [2, 2]], x, mix(68, 14, z), 6.4, c.hot, glide(z * 5) * glide((1 - z) * 4)); } d.count(n, String, x, 88, P, { on: ['#000', 1], dim: ['#000', 0.14], hot: c.hot }, 'center'); d.text('Vitality', x, 158, 14, c.text, 'center'); }],
  // поиск телефона: аппарат дрожит, от него идут волны
  find: ['w', (d, t, x, c) => { const k = during(t, 0.8, 5.8, 0.6), a = 0.13 * k * Math.sin(t * TAU * 7), P = 5.6, y = 80; for (const s of [-1, 1]) for (let i = 0; i < 2; i++) for (let j = -3 - i; j <= 3 + i; j++) { const u = j * 0.24, z = ((t * 1.25 - i / 2) % 1 + 1) % 1; d.put([[s * (5 + 1.5 * i) * Math.cos(u) * 1.02, (5 + 1.5 * i) * Math.sin(u) * 1.35]], x, y, P, c.hot, k * glide(1.2 - z * 1.1) * 0.9); } d.put(spin(PHONE, a), x, y, P, c.on); d.text(k > 0.5 ? 'Ringing' : 'Find', x, 156, 14, c.text, 'center'); }],
  // бассейн: рыба выпрыгивает из воды, вода качается
  swim: ['k', (d, t, x, c) => { d.clip(+(x > 99), () => { const P = 8, top = (u) => 104 + 5 * Math.sin(u * 0.75 + t / LOOP * TAU * 2) + 2 * Math.sin(u * 1.6 - t / LOOP * TAU * 3); for (let a = -5; a <= 5; a++) for (let r = 0; r < 14; r++) { const y = top(a) + r * P; if (y < H + P) d.put([[0, 0]], x + a * P, y, P, c.on, r ? 1 : 0.72); }
    const z = (t % 4) / 2.1; if (z < 1) { const px = x + mix(-44, 44, z), py = 126 - 48 * 4 * z * (1 - z), a = Math.atan2(-48 * 4 * (1 - 2 * z), 88); d.put(spin(FISH, a), px, py, 5, c.hot, ([p, q], ) => (py + q * 5 > top((px + p * 5 - x) / P) + 2 ? 0 : 1)); }
    for (const [at, sx] of [[0.16, -32], [1.86, 32]]) { const q = (t % 4 - at) / 0.8; if (q > 0 && q < 1) for (let i = -2; i <= 2; i++) d.put([[0, 0]], x + sx + i * 9 * q, 100 - (34 - 6 * Math.abs(i)) * 4 * q * (1 - q), 6, c.on, 0.8 * (1 - q)); } });
    d.text(`${20 + Math.floor(t / 4 + 0.6)}`, x, 34, 18, c.text, 'center'); d.text('laps', x, 50, 12, c.soft, 'center'); }],
  // питомец на циферблате: смотрит по сторонам и моргает
  pet: ['k', (d, t, x, c) => { const [h, m] = clock(), g = keys(t, [[0, 0], [1.2, 0], [1.6, 1.3], [3.2, 1.3], [3.7, -1.3], [5.6, -1.3], [6.1, 0], [8, 0]]), shut = Math.max(...[0.8, 4.5, 6.9].map((s) => glide(1 - Math.abs(t - s) / 0.13))), ear = 0.7 * Math.max(0, Math.sin((t - 2.2) * 18)) * glide(1 - Math.abs(t - 2.4) / 0.4), y = 80 + 1.4 * wave(t, 2);
    d.put(CAT.filter(([a, b]) => !(b === 2 && a === 0)).map(([a, b]) => [a + g * 0.18, b < -2 && a > 0 ? b + ear : b]), x, y, 6.6, c.on, ([a, b]) => { let z = 1; for (const s of [-2.6, 2.6]) z = Math.min(z, 1 - glide(1.45 - Math.hypot(a - s - g, (b - 0.2) * mix(0.72, 2.6, shut)))); return z; }); d.put([[g * 0.6, 2]], x, y, 6.6, c.hot); d.text(`${h}:${m}`, x, 152, 18, c.text, 'center'); }],
  // сообщение: конверт складывается в сердце и обратно
  love: ['r', (d, t, x, c) => { const b = glide((t - 3.9) / 0.2) * (1 - glide((t - 4.5) / 0.6)), a = glide((t - 3) / 0.4) * (1 - glide((t - 7) / 0.4)); LOVE(d, t, { dx: x, dy: 78 - 2 * b }); d.text('1 new', x, 152, 18, c.text, 'center', 1 - a); d.text('Anna', x, 152, 18, c.text, 'center', a); d.text('Message', x, 170, 12, c.soft, 'center', 0.6); }],
};
export const CAP_NAMES = Object.keys(CAPS);
// пары подобраны по тону: рядом никогда не стоят две одинаковые капсулы
const PAIRS = [['face', 'steps'], ['pulse', 'sleep'], ['oxygen', 'breath'], ['timer', 'music'], ['rain', 'jog'], ['goals', 'charge'], ['alarm', 'lap'], ['stress', 'vital'], ['find', 'swim'], ['pet', 'love']];
export const BANDS = Object.fromEntries(PAIRS.map((names, i) => {
  const plates = names.map((n, k) => sq(k * STEP, 0, CAPS[n][0], Q, H, Q / 2));
  return ['band' + (i + 1), { w: H, plates: plates.map((p) => ({ ...p, face: FACE[p.tone] })), still() {}, live(pen, t) { const d = new Draw(pen, plates); names.forEach((n, k) => CAPS[n][1](d, t, k * STEP + Q / 2, C[CAPS[n][0]])); } }];
}));
