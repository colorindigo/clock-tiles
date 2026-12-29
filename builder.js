// Сборщик виджетов: данные → элемент → раскладка → тон → размер пикселя. Всё рисуется пером из kit.js.
//
// Вид данных решает, каким элементом их показать; место в раскладке решает размер пикселя; акцент один — там, где «сейчас».
// На корпус приходится один объект из пикселей и не больше двух строк обычного текста.
import { INK, LOOP, TAU, H, Q, STEP, PAD, FILL, ROLE, FACE, keys, wave, clamp, mix, rnd, sq, disc, pill, LETTER, ICON, FAN, clock, two, sec, tick, turnH, turnM, discCells, ringCells, glide, blink, Draw } from './kit.js?v=42';

const range = (n) => Array.from({ length: n }, (_, i) => i);
const DENSITY = [0.088, 0.064, 0.046];                    // сторона пикселя в долях короткой стороны места: крупно, средне, мелко
// сетка внутри места: сколько клеток влезло и где середина первой
const grid = (b, q, side = Math.min(b.w, b.h)) => { const P = side < 70 ? [6.2, 5.4, 4.5][q] : side * DENSITY[q], n = Math.floor((b.w + 1) / P), m = Math.floor((b.h + 1) / P); return { P, n, m, x: b.x + (b.w - (n - 1) * P) / 2, y: b.y + (b.h - (m - 1) * P) / 2, cx: b.x + b.w / 2, cy: b.y + b.h / 2, r: Math.min(b.w, b.h) / 2 }; };
const area = (n, m) => range(n * m).map((i) => [i % n, Math.floor(i / n)]);
// клетки места, которые меняют роль плавно
const cells = (d, L, g, c, t, at, of) => d.soft(L, g.x, g.y, g.P, g.P * FILL, c, t, at, of);
const split = (list, fn) => { const o = {}; for (const c of list) { const k = fn(c); if (k) (o[k] ||= []).push(c); } return o; };
const paint = (d, o, x, y, P, c) => { for (const k of ['dim', 'soft', 'on', 'hot']) if (o[k]) d.put(o[k], x, y, P, c[k]); };
const series = (s, i, t) => clamp(0.52 + 0.3 * Math.sin(i * 0.62 + s * 5) + 0.16 * Math.sin(i * 1.7 + s * 11) + 0.1 * wave(t, 2, i * 0.13));
const disk = (g) => { const n = Math.max(7, Math.floor(2 * g.r / g.P)); return { n, P: 2 * g.r / n, L: discCells(n) }; };

/* ---------- Элементы ---------- */
// (перо, место, доля 0…1, секунда петли, роли цвета, плотность, данные)
export const ELEMENTS = {
  glyph: { t: 'Значок', about: 'заполняется снизу вверх', mini: 1, draw(d, b, v, t, c, q, m, at) { const L = ICON[m.icon], P = Math.min(b.w, b.h) / 11, g = { x: b.x + b.w / 2 - 5 * P, y: b.y + b.h / 2 - 5 * P, P }; if (m.kind !== 'part') { d.put(L, g.x, g.y, P, c.on); return; } cells(d, L, g, c, t, (s) => Math.round(11 * (1 - at(s))), ([, r], top) => (r < top ? 'dim' : r === top && top > 0 ? 'hot' : 'on')); } },
  number: { t: 'Число', about: 'цифры 5 × 7 пикселей', draw(d, b, v, t, c, q, m) { const s = m.short(v), P = Math.min(b.w / (d.span(s, 1) + 0), b.h / 7), x = b.x + (b.w - d.span(s, P)) / 2 + P / 2, y = b.y + (b.h - 6 * P) / 2; let k = 0; const all = []; for (const ch of s) { for (const [a, r] of LETTER[ch].cells) all.push([a + k, r, ch === ':']); k += LETTER[ch].w + 1; } const at = mix(-5, k + 10, clamp((t - 4.6) / 1.7)), on = blink(); d.glow(all, x, y, P, c, ([a, r, colon]) => { const h = Math.exp(-(((a + r * 0.6 - at) / 1.9) ** 2)); return [(colon ? 0.4 + 0.6 * on : 1) * (1 + 0.1 * h), h]; }); } },
  fill: { t: 'Полоса', about: 'доля слева направо, край — сейчас', mini: 1, draw(d, b, v, t, c, q, m, at) { const g = grid(b, q); cells(d, area(g.n, g.m), g, c, t, (s) => Math.round(at(s) * g.n), ([a], k) => (a < k - 1 ? 'on' : a < k ? 'hot' : 'dim')); } },
  tank: { t: 'Бак', about: 'уровень с волной на поверхности', mini: 1, draw(d, b, v, t, c, q, m, at) { const g = grid(b, q); cells(d, area(g.n, g.m), g, c, t, (s) => range(g.n).map((a) => Math.round(g.m * (1 - at(s)) + 0.9 * Math.sin(a * 0.55 + s / LOOP * TAU * 3))), ([a, r], h) => (r < h[a] ? 'dim' : r === h[a] ? 'hot' : 'on')); } },
  segments: { t: 'Секции', about: 'крупные доли, погашенные видны', mini: 1, draw(d, b, v, t, c, q, m, at) { const n = m.n || 5, k0 = b.w / (n * 3.7) < 4 ? 1 : 3, P = b.w / (n * k0 + (n - 1) * 0.7), rows = Math.max(1, Math.floor(b.h / P)), y = b.y + (b.h - (rows - 1) * P) / 2; cells(d, range(n).flatMap((i) => area(k0, rows).map(([a, r]) => [a + i * (k0 + 0.7), r, i])), { x: b.x + P / 2, y, P }, c, t, (s) => Math.round(at(s) * n), (z, k) => (z[2] < k - 1 ? 'on' : z[2] < k ? 'hot' : 'dim')); } },
  ring: { t: 'Кольцо', about: 'доля круга, внутри место под текст', mini: 1, hollow: 1, draw(d, b, v, t, c, q, m, at) { const g = grid(b, q), R = Math.max(3, Math.floor(g.r / g.P - 0.5)), P = g.r / (R + 0.5); cells(d, ringCells(R), { x: g.cx, y: g.cy, P }, c, t, at, (a, k) => (a[2] > k ? 'dim' : a[2] > k - 0.05 ? 'hot' : 'on')); } },
  gauge: { t: 'Шкала', about: 'три ряда делений и стрелка', draw(d, b, v, t, c, q, m, at) { const n = [19, 27, 35][q], rows = q ? [0, 1, 2] : [0, 1], cy = b.y + b.h * 0.56, r = Math.min(b.w / 2, b.h * 0.56), S = r * TAU * 0.7 / n * 0.8, a = (i) => -0.35 + 0.7 * i / (n - 1); cells(d, range(n).flatMap((i) => rows.map((w) => { const R = r - S / 2 - w * S * 1.12; return [R * Math.sin(a(i) * TAU) / S * FILL, -R * Math.cos(a(i) * TAU) / S * FILL, i / (n - 1)]; })), { x: b.x + b.w / 2, y: cy, P: S / FILL }, c, t, at, (z, k) => (z[2] > k ? 'dim' : z[2] > k - 1.5 / n ? 'hot' : 'on')); d.hand(b.x + b.w / 2, cy, -0.35 + 0.7 * v, 0, r - S * (rows.length + 1.4), S, c.on[0]); } },
  dial: { t: 'Циферблат', about: 'деления и две стрелки', mini: 1, draw(d, b, v, t, c, q, m) { const g = grid(b, q), x = g.cx, y = g.cy, S = Math.max(4, g.r * [0.105, 0.09, 0.075][q]), big = g.r > 40, mi = m.turn ? m.turn(v)[1] : turnM(m.tz), ho = m.turn ? m.turn(v)[0] : turnH(m.tz), s = tick(); if (big) { d.put(range(60).filter((i) => i % 5).map((i) => [(g.r - S / 2) * Math.sin(i / 60 * TAU) / S, -(g.r - S / 2) * Math.cos(i / 60 * TAU) / S]), x, y, S, c.dim, 0.55); d.put(range(12).flatMap((i) => [0.5, 1.65].map((k) => [(g.r / S - k) * Math.sin(i / 12 * TAU), -(g.r / S - k) * Math.cos(i / 12 * TAU)])), x, y, S, c.on); } d.hand(x, y, mi, 0, g.r * (big ? 0.76 : 1), S, c.on[0]); d.hand(x, y, ho, 0, g.r * (big ? 0.5 : 0.62), S * (big ? 1.6 : 1.35), c.on[0]); d.put([[(g.r - S * 0.6) * Math.sin(s * TAU) / S, -(g.r - S * 0.6) * Math.cos(s * TAU) / S]], x, y, S, c.hot, 1.35); } },
  columns: { t: 'Столбики', about: 'ряд значений, последнее — акцент', mini: 1, draw(d, b, v, t, c, q, m, at) { const g = grid(b, q), w = g.n > 14 ? 2 : 1, k = Math.floor((g.n + 1) / (w + 1)), x = b.x + (b.w - (k * (w + 1) - 2) * g.P) / 2; cells(d, area(k * (w + 1) - 1, g.m).filter(([a]) => a % (w + 1) !== w), { x, y: g.y, P: g.P }, c, t, (s) => range(k).map((i) => Math.max(1, Math.round(g.m * (i === k - 1 ? at(s) : series(m.id, i, s))))), ([a, r], h) => { const i = Math.floor(a / (w + 1)); return g.m - r <= h[i] ? (i === k - 1 ? 'hot' : 'on') : null; }); } },
  line: { t: 'График', about: 'линия и точки под ней', draw(d, b, v, t, c, q, m, at) { const g = grid(b, q), R = { on: c.on, dim: [c.dim[0], c.dim[1], 0.5], hot: [c.hot[0], c.hot[1], 1.3] }; cells(d, area(g.n, g.m), g, R, t, (s) => range(g.n).map((i) => Math.round((g.m - 1) * (1 - mix(series(m.id, i * 0.6, s), at(s), i / g.n)))), ([i, r], y) => { const p = i ? y[i - 1] : y[i], a = Math.min(y[i], p + (y[i] > p ? 1 : 0)), z = Math.max(y[i], p - (y[i] < p ? 1 : 0)); return r < a ? null : r > z ? 'dim' : i === g.n - 1 ? 'hot' : 'on'; }); } },
  wave: { t: 'Волна', about: 'запись едет, середина — сейчас', mini: 1, draw(d, b, v, t, c, q, m, at) { const g = grid(b, q), N = 24; d.voice(g.cx, g.cy, g.P, (g.n - 1) / 2, Math.floor((g.m - 1) / 2), t / LOOP * N, (i) => 0.15 + 0.85 * rnd(((i % N) + N) % N, m.id + 3) ** 1.3, c); } },
  bars: { t: 'Ряды', about: 'сравнение по горизонтали', draw(d, b, v, t, c, q, m, at) { const g = grid(b, q), k = Math.floor((g.m + 1) / 3), y = b.y + (b.h - (k * 3 - 2) * g.P) / 2; cells(d, area(g.n, k * 3 - 1).filter(([, r]) => r % 3 !== 2), { x: g.x, y, P: g.P }, c, t, (s) => range(k).map((i) => Math.round(g.n * (i ? series(m.id + 4, i * 2.3, s) * 0.8 : at(s)))), ([a, r], h) => { const i = Math.floor(r / 3); return a < h[i] ? (i ? 'on' : 'hot') : 'dim'; }); } },
  matrix: { t: 'Поле', about: 'размер пикселя — величина', draw(d, b, v, t, c, q, m, at) { const g = grid(b, Math.min(q, 1)), f = ([a, r]) => 0.25 + 0.75 * clamp(series(m.id + r * 0.7, a, t) * 1.3 - 0.25), x = t / LOOP * g.n; for (const a of range(g.n)) { const z = Math.abs(((a - x + g.n * 1.5) % g.n) - g.n / 2), h = glide(1.35 - z); d.blend(range(g.m).map((r) => [a, r]), g.x, g.y, g.P, g.P * FILL, [[c.on, 1 - h], [c.hot, h]], f); } } },
  compass: { t: 'Компас', about: 'круг поворачивается, стрелка стоит', hollow: 0, draw(d, b, v, t, c, q) { const g = grid(b, q), S = g.r * 0.062, r = g.r - S, n = 48; d.put(range(n).map((i) => { const a = (i / n - v) * TAU, k = r / S; return [k * Math.sin(a), -k * Math.cos(a), i % 12 ? (i % 4 ? 0.45 : 0.8) : 0]; }).filter((a) => a[2]), g.cx, g.cy, S, c.on, (a) => a[2]); [...'NESW'].forEach((s, i) => { const a = (i / 4 - v) * TAU, z = Math.max(9, g.r * 0.2); d.text(s, g.cx + (g.r - z * 0.55) * Math.sin(a), g.cy - (g.r - z * 0.55) * Math.cos(a) + z * 0.35, z, i ? c.on[0] : c.hot[0], 'center'); }); const P = g.r * 0.115; d.put([[0, -3], [-1, -2], [0, -2], [1, -2], [-2, -1], [0, -1], [2, -1], [0, 0], [0, 1], [0, 2], [0, 3]], g.cx, g.cy, P, c.on); } },
  arrow: { t: 'Стрелка', about: 'направление одним знаком', mini: 1, draw(d, b, v, t, c, q, m, at) { const k = disk(grid(b, q)), R = k.n / 2, w = Math.max(1.1, R * 0.2); const fast = glide(Math.abs(at((t + 0.03) % LOOP) - at((t - 0.03 + LOOP) % LOOP)) * 40), a = mix(Math.round(v * 8) / 8, v, clamp(fast * 6)) * TAU, S = Math.sin(a), o = Math.cos(a); d.glow(k.L, b.x + b.w / 2, b.y + b.h / 2, k.P, c, ([x, y]) => { const u = Math.abs(x * o + y * S), z = -x * S + y * o, shaft = Math.min(w - u, z + R * 0.6, R * 0.92 - z), head = Math.min(z + R * 0.98, -R * 0.1 - z, (z + R) * 0.86 - u, u - (z + R * 0.55) * 0.86), n = glide(Math.max(shaft, head) / 1.1 + 0.55); return [n, fast * glide((R * 0.5 - z) / R)]; }); } },
  horizon: { t: 'Горизонт', about: 'крен и тангаж, самолёт стоит', mini: 1, draw(d, b, v, t, c, q, m, at) { const k = disk(grid(b, q)), R = k.n / 2, x = b.x + b.w / 2, y = b.y + b.h / 2, W = Math.round(R * 0.62), me = (p, r) => r === 0 && (p === 0 || (Math.abs(p) >= Math.ceil(R * 0.3) && Math.abs(p) <= W)); const L = k.L.filter(([p, r]) => !me(Math.round(p), Math.round(r + (k.n % 2 ? 0 : 0.5)))); cells(d, L, { x, y, P: k.P }, { on: c.on, dim: [c.dim[0], c.dim[1], 0.55] }, t, (s) => { const a = (at(s) - 0.5) * 1.3; return [Math.sin(a), Math.cos(a), R * 0.22 * wave(s, 1)]; }, ([p, r], [s, o, h]) => { const f = -p * s + r * o - h; return f < -0.5 ? 'dim' : f >= 0.5 ? 'on' : null; }); d.put(k.L.filter((z) => !L.includes(z)), x, y, k.P, c.hot, 1.1); } },
  radar: { t: 'Радар', about: 'луч обходит поле, цели вспыхивают', mini: 1, draw(d, b, v, t, c, q, m) { const k = disk(grid(b, q)), x = b.x + b.w / 2, y = b.y + b.h / 2, at = t / LOOP * 2 % 1, age = ([p, r]) => (at - (Math.atan2(p, -r) / TAU + 1) % 1 + 1) % 1, T = range(m.n || 4).map((i) => { const a = rnd(i, m.id) * TAU, z = k.n / 2 * (0.3 + 0.55 * rnd(i, m.id + 5)), h = (k.n - 1) / 2; return [Math.round(z * Math.sin(a) + h) - h, Math.round(-z * Math.cos(a) + h) - h]; }), hit = ([p, r]) => T.some((z) => z[0] === p && z[1] === r); d.put(k.L.filter((z) => !hit(z)), x, y, k.P, c.on, (z) => 0.18 + 0.8 * clamp(1 - age(z) * 3.4) ** 1.6); d.put(T, x, y, k.P, c.hot, (z) => 0.9 + 0.8 * clamp(1 - age(z) * 2)); } },
  tape: { t: 'Лента', about: 'шкала едет мимо метки', draw(d, b, v, t, c, q, m) { const P = Math.max(4.6, b.h * [0.062, 0.05, 0.04][q]), rows = Math.floor(b.h / P / 2), at = v * 30, long = Math.floor((b.w - (b.w > 60 ? 40 : 0)) / P), cy = b.y + b.h / 2, x = b.x + b.w - P / 2, o = []; for (let i = Math.ceil(at - rows / 2 * 1.0); i <= at + rows / 2; i++) { const five = ((i % 5) + 5) % 5 === 0, y = (at - i) * 2; if (Math.abs(y) < 0.9) continue; const z = glide((Math.abs(y) - 0.9) / 1) * glide((rows + 0.4 - Math.abs(y)) / 1.8); for (let k = 0; k < (five ? long : Math.round(long * 0.45)); k++) o.push([-k, y, z]); if (five && b.w > 60) d.text(m.dp ? mix(m.lo, m.hi, i / 30).toFixed(m.dp) : num(mix(m.lo, m.hi, i / 30)), x - long * P - 6, cy + y * P + 4, 11, c.soft[0], 'right', c.soft[1] * z); } d.put(o, x, cy, P, c.on, (e) => e[2]); d.put(range(long + 1).map((k) => [-k, 0]), x, cy, P, c.hot, 1.1); } },
  globe: { t: 'Глобус', about: 'вращается за петлю', mini: 1, draw(d, b, v, t, c, q) { const k = disk(grid(b, q)), R = k.n / 2, x = b.x + b.w / 2, y = b.y + b.h / 2, z = (p) => Math.sqrt(Math.max(0, 1 - (p[0] / R) ** 2 - (p[1] / R) ** 2)); d.put(k.L, x, y, k.P, c.on, (p) => { const lo = Math.atan2(p[0] / R, z(p)) + t / LOOP * TAU, la = Math.asin(clamp(p[1] / R, -1, 1)); const land = glide((Math.sin(lo * 2 + 1.3 * Math.sin(la * 3)) + 0.7 * Math.sin(lo * 3 - la * 4 + 1)) / 0.5 + 0.2); return mix(0.26, 0.72 + 0.28 * z(p), land); }); const a = v * 0.5 - 0.25; d.put([[Math.round(R * 0.45 * Math.sin(a * TAU)) + (k.n % 2 ? 0 : 0.5), -Math.round(R * 0.4) + (k.n % 2 ? 0 : 0.5)]], x, y, k.P, c.hot, 1.5); } },
  sphere: { t: 'Луна', about: 'освещённая часть — доля', mini: 1, draw(d, b, v, t, c, q) { const k = disk(grid(b, q)), R = k.n / 2; d.put(k.L, b.x + b.w / 2, b.y + b.h / 2, k.P, c.on, ([x, y]) => { const w = Math.sqrt(Math.max(0, R * R - y * y)); return mix(0.24, 1, clamp((x - w * (1 - 2 * v)) / 1.6 + 0.5)); }); } },
  sun: { t: 'Солнце', about: 'диск встаёт из-за линии', mini: 1, draw(d, b, v, t, c, q, m, at) { const g = grid(b, q), base = g.m - 2, n = Math.max(5, Math.min(Math.floor(g.m * 0.86), Math.floor(g.n * 0.8))) | 1, h = (n - 1) / 2, y0 = mix(base + n * 0.1, base - n / 2 - 0.6, v); d.glow(area(n, base).map(([p, r]) => [p - h, r]), g.x + (g.n - 1) / 2 * g.P, g.y, g.P, c, ([p, r]) => [glide(n / 2 + 0.5 - Math.hypot(p, r - y0)) * (1 - 0.35 * glide(1 - (base - 1 - r) / 3) * (0.5 + 0.5 * wave(t, 3, r / 5))), 1]); d.put(range(g.n).map((i) => [i, base + 0.4]), g.x, g.y, g.P, c.on, 0.8); } },
  route: { t: 'Маршрут', about: 'путь по клеткам, голова — сейчас', draw(d, b, v, t, c, q, m, at) { const g = grid(b, q), L = [], K = [[0, 0.86], [0.3, 0.86], [0.3, 0.46], [0.66, 0.46], [0.66, 0.12], [1, 0.12]].map(([x, y]) => [Math.round(x * (g.n - 1)), Math.round(y * (g.m - 1))]); for (let i = 1; i < K.length; i++) { const [x0, y0] = K[i - 1], [x1, y1] = K[i], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let k = i > 1 ? 1 : 0; k <= n; k++) L.push([x0 + Math.round((x1 - x0) * k / n), y0 + Math.round((y1 - y0) * k / n)]); } const on = new Set(L.map(String)); d.put(area(g.n, g.m).filter((z) => !on.has(String(z))), g.x, g.y, g.P, c.dim, 0.35); L.forEach((z, i) => { z[2] = i; }); cells(d, L, g, { on: c.on, dim: c.dim, hot: [c.hot[0], c.hot[1], 1.7] }, t, (s) => Math.round(at(s) * (L.length - 1)), (z, k) => (z[2] < k ? 'on' : z[2] > k ? 'dim' : 'hot')); } },
  orbit: { t: 'Орбиты', about: 'час, минута и секунда по кругам', hollow: 1, draw(d, b, v, t, c, q, m) { const g = grid(b, q), S = g.r * [0.14, 0.12, 0.1][q], D = [[1, tick(), 'hot'], [0.78, turnM(m.tz), 'on'], [0.56, turnH(m.tz), 'on']]; for (const [k, a, z] of D) { const r = (g.r - S * 0.7) * k, n = Math.round(r * TAU / S / 1.3); d.put(range(n).map((i) => [r * Math.sin(i / n * TAU) / S, -r * Math.cos(i / n * TAU) / S]), g.cx, g.cy, S, c.dim, 0.45); d.put([[r * Math.sin(a * TAU) / S, -r * Math.cos(a * TAU) / S]], g.cx, g.cy, S, c[z], 1.5); } } },
  signal: { t: 'Сигнал', about: 'точка и три дуги', mini: 1, draw(d, b, v, t, c, q, m, at) { const P = Math.min(b.w / 13, b.h / 11), y = b.y + b.h / 2 + 4.5 * P; cells(d, FAN, { x: b.x + b.w / 2, y, P }, c, t, (s) => 1 + Math.round(3 * at(s)), (z, k) => (z[2] >= k ? 'dim' : k === 1 ? 'hot' : 'on')); } },
  lamps: { t: 'Лампы', about: 'по одной на предмет', mini: 1, draw(d, b, v, t, c, q, m, at) { const n = m.n || 3, cols = b.h > b.w * 1.4 ? 1 : n > 4 ? Math.ceil(n / 2) : n, rows = Math.ceil(n / cols), D = Math.min(b.w / (cols * 1.18), b.h / (rows * 1.18)), e = D < 16 ? 1 : D < 30 ? 5 : 7, P = D / e, X = b.x + (b.w - (cols - 1) * D * 1.18) / 2, Y = b.y + (b.h - (rows - 1) * D * 1.18) / 2; const e1 = D * 1.18 / P; cells(d, range(n).flatMap((i) => discCells(e).map(([a, r]) => [a + (i % cols) * e1, r + Math.floor(i / cols) * e1, i])), { x: X, y: Y, P }, { on: c.on, hot: c.hot, dim: [c.dim[0], c.dim[1], 0.7] }, t, (s) => Math.round(at(s) * n), (z, k) => (z[2] < k - 1 ? 'on' : z[2] < k ? 'hot' : 'dim')); } },
};
export const KINDS = {
  part: { t: 'Доля', el: ['fill', 'tank', 'segments', 'ring', 'gauge', 'glyph', 'number'] },
  scale: { t: 'Величина', el: ['number', 'tape', 'gauge', 'line', 'columns'] },
  angle: { t: 'Направление', el: ['compass', 'arrow'] },
  tilt: { t: 'Наклон', el: ['horizon'] },
  series: { t: 'Ряд', el: ['columns', 'line', 'wave', 'bars', 'matrix'] },
  time: { t: 'Время', el: ['dial', 'number', 'orbit'] },
  sky: { t: 'Небо', el: ['sun', 'sphere'] },
  place: { t: 'Место', el: ['radar', 'route', 'globe'] },
  count: { t: 'Счёт', el: ['lamps', 'segments', 'number'] },
  link: { t: 'Связь', el: ['signal', 'wave', 'columns'] },
};

/* ---------- Данные ---------- */
const num = (v) => Math.round(v).toLocaleString('en-US');
let uid = 0;
const M = (kind, title, lo, hi, unit = '', o = {}) => ({ id: ++uid, kind, title, lo, hi, unit: o.div ? '× ' + o.div + (unit ? ' ' + unit : '') : unit, icon: 'bolt', value(v) { const x = mix(lo, hi, v); return `${o.dp ? x.toFixed(o.dp) : num(x)}${unit && !'%°'.includes(unit[0]) ? ' ' : ''}${unit}`; }, short(v) { const x = mix(lo, hi, v) / (o.div || 1); return (o.dp ? x.toFixed(o.dp) : String(Math.round(x))).replace(/,/g, ''); }, ...o });
const C = (title, tz, o = {}) => M('time', title, 0, 1, '', { tz, value: () => { const [h, m] = clock(tz); return `${h}:${m}`; }, short: () => { const [h, m] = clock(tz); return `${h}:${m}`; }, icon: 'bell', ...o });
const N = (title, n, word, o = {}) => M('count', title, 0, n, '', { n, value: (v) => word(Math.round(v * n)), short: (v) => String(Math.round(v * n)), ...o });
const SIDES = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'], side = (v) => SIDES[Math.round(((v % 1) + 1) % 1 * 8) % 8];
export const SETS = {
  cockpit: { t: 'Самолёт', m: {
    att: M('tilt', 'Attitude', -30, 30, '°'), hdg: M('angle', 'Heading', 0, 360, '°'), alt: M('scale', 'Altitude', 31000, 37000, 'ft', { div: 100 }), spd: M('scale', 'Airspeed', 240, 300, 'kt'),
    vs: M('scale', 'Climb', 0, 2400, 'fpm'), fuel: M('part', 'Fuel', 0, 100, '%', { icon: 'fuel' }), eng1: M('part', 'Engine 1', 0, 100, '%', { icon: 'prop' }), eng2: M('part', 'Engine 2', 0, 100, '%', { icon: 'prop' }),
    flaps: N('Flaps', 5, (n) => `${n * 8}°`), gear: N('Gear', 3, (n) => (n > 2 ? 'Down' : 'Moving')), wind: M('angle', 'Wind', 0, 360, '°', { value: (v) => `${side(v + 0.5)} 24 kt` }), traffic: M('place', 'Traffic', 0, 9, '', { value: () => '4 near', n: 4, el: ['radar'] }),
    route: M('place', 'To Lisbon', 160, 12, 'min', { el: ['route', 'globe'] }), oil: M('scale', 'Oil temp', 70, 110, '°'), link: M('link', 'Data link', 12, 96, 'Mb/s'), eta: C('Local', 'Europe/Lisbon'),
  } },
  time: { t: 'Часы', m: {
    here: C('Now'), lon: C('London', 'Europe/London'), nyc: C('New York', 'America/New_York'), tyo: C('Tokyo', 'Asia/Tokyo'), sf: C('San Francisco', 'America/Los_Angeles'), dxb: C('Dubai', 'Asia/Dubai'),
    day: M('part', 'Day', 0, 100, '%', { icon: 'bulb' }), week: N('Week', 7, (n) => `${n} of 7`), sunset: M('sky', 'Sunset', 58, 4, 'min', { el: ['sun'] }), moon: M('sky', 'Moon', 0, 100, '%', { el: ['sphere'] }), timer: M('part', 'Timer', 25, 0, 'min', { icon: 'bell' }), sleep: M('series', 'Sleep', 6, 9, 'h', { dp: 1 }),
  } },
  weather: { t: 'Погода', m: {
    temp: M('scale', 'Outside', -4, 28, '°'), rain: M('part', 'Rain', 0, 100, '%', { icon: 'drop' }), hum: M('part', 'Humidity', 20, 95, '%', { icon: 'drop' }), wind: M('angle', 'Wind', 0, 360, '°', { value: (v) => `${side(v)} 6 m/s` }),
    sun: M('sky', 'Sunrise', 0, 42, 'min', { el: ['sun'] }), moon: M('sky', 'Moon', 0, 100, '%', { el: ['sphere'] }), press: M('series', 'Pressure', 990, 1030, 'hPa'), front: M('place', 'Storm', 80, 12, 'km', { n: 6, el: ['radar'] }), uv: N('UV index', 10, (n) => `${n} of 10`), week: M('series', 'Forecast', 12, 24, '°'),
  } },
  body: { t: 'Здоровье', m: {
    pulse: M('series', 'Pulse', 58, 142, 'bpm'), steps: M('part', 'Steps', 0, 10000, '', { icon: 'shoe', div: 100 }), water: M('part', 'Water', 0, 2.4, 'l', { icon: 'drop', dp: 1 }), heart: M('part', 'Cardio', 0, 100, '%', { icon: 'heart' }),
    sleep: M('series', 'Sleep', 5, 9, 'h', { dp: 1 }), run: M('place', 'Run', 0, 7.4, 'km', { dp: 1, el: ['route'] }), sets: N('Sets', 6, (n) => `${n} of 6`), temp: M('scale', 'Body temp', 36, 38, '°', { dp: 1 }), breath: M('link', 'Breathing', 9, 18, '/min'),
  } },
  home: { t: 'Дом', m: {
    heat: M('scale', 'Heating', 18, 25, '°'), light: M('part', 'Lights', 0, 100, '%', { icon: 'bulb' }), power: M('series', 'Power', 0.4, 3.2, 'kW', { dp: 1 }), wifi: M('link', 'Wi-Fi', 12, 120, 'Mb/s'), locks: N('Locks', 4, (n) => (n > 3 ? 'All locked' : `${n} of 4`)), water: M('part', 'Boiler', 0, 100, '%', { icon: 'therm' }), plants: M('part', 'Plants', 0, 100, '%', { icon: 'leaf' }), wash: M('part', 'Laundry', 48, 0, 'min', { icon: 'turn' }),
  } },
  car: { t: 'Машина', m: {
    speed: M('scale', 'Speed', 0, 130, 'km/h'), charge: M('part', 'Charge', 0, 100, '%', { icon: 'bolt' }), range: M('part', 'Range', 0, 420, 'km', { icon: 'rocket' }), nav: M('place', 'Home', 24, 0, 'min', { el: ['route'] }), dir: M('angle', 'Heading', 0, 360, '°'), tyres: N('Tyres', 4, (n) => (n > 3 ? 'All fine' : 'Check one')), park: M('place', 'Parking', 2, 0.3, 'm', { dp: 1, n: 3, el: ['radar'] }), roll: M('tilt', 'Slope', -15, 15, '°'),
  } },
  money: { t: 'Деньги', m: {
    bal: M('series', 'Balance', 1200, 4800, '', { value: (v) => `$${num(mix(1200, 4800, v))}` }), goal: M('part', 'Savings', 0, 100, '%', { icon: 'coin' }), rate: M('scale', 'EUR/USD', 1.02, 1.18, '', { dp: 2 }), spent: M('series', 'Spent today', 0, 240, '', { value: (v) => `$${num(240 * v)}` }), cards: N('Cards', 3, (n) => `${n} active`), send: M('place', 'Transfer', 0, 100, '%', { el: ['route', 'globe'] }),
  } },
  sound: { t: 'Звук', m: {
    play: M('series', 'Playing', 0, 100, '', { value: (v) => `${Math.floor(3 * v)}:${two(Math.floor(180 * v % 60))}` }), vol: M('part', 'Volume', 0, 100, '%', { icon: 'music' }), mic: M('link', 'Microphone', -48, -6, 'dB'), bpm: M('scale', 'Tempo', 84, 140, 'bpm'), beat: N('Beat', 8, (n) => `${n} of 8`), pan: M('angle', 'Pan', 0, 360, '°'), rec: M('part', 'Record', 0, 90, 's', { icon: 'mic' }),
  } },
};

/* ---------- Раскладки ---------- */
const ttl = (d, m, v, x0, x1, y, c, quiet) => { const a = m.title, b = quiet ? m.unit : m.value(v), w = quiet ? d.wide(b, 18) : Math.max(...[0, 0.5, 1, v].map((q) => d.wide(m.value(q), 18))), S = d.wide(a, 18) + w + 14 > x1 - x0 ? 14 : 18; d.text(a, x0, y, S, c.on[0], 'left', c.on[1]); if (b) d.text(b, x1, y, S, c.soft[0], 'right', c.soft[1]); };
const cap = (d, m, v, x, y, c, w = 104) => { const s = m.value(v), S = d.wide(m.title, 14) > w ? 11 : 14; d.text(m.title, x, y, S, c.on[0], 'left', c.on[1]); d.text(s, x, y + 18, 14, c.soft[0], 'left', c.soft[1]); };
const mid = (d, m, v, x, y, c, big = 18, small = 11) => { d.text(m.value(v), x, y, big, c.on[0], 'center', c.on[1]); d.text(m.title, x, y + small + 5, small, c.soft[0], 'center', c.soft[1]); };
const box = (x, y, w, h) => ({ x, y, w, h });
// n — сколько данных нужно; mini — объект в малом корпусе; art(рисуй элемент i в месте) и текст
export const LAYOUTS = {
  foot: { t: 'Подпись снизу', n: 1, plates: ([a]) => [sq(0, 0, a)], draw(d, I, art) { art(0, box(PAD, 22, 162, 120)); ttl(d, I[0].m, I[0].v, PAD, H - PAD, 178, I[0].c, I[0].quiet); } },
  head: { t: 'Подпись сверху', n: 1, plates: ([a]) => [sq(0, 0, a)], draw(d, I, art) { ttl(d, I[0].m, I[0].v, PAD, H - PAD, 36, I[0].c, I[0].quiet); art(0, box(PAD, 56, 162, 122)); } },
  inside: { t: 'Текст внутри', n: 1, hollow: 1, plates: ([a]) => [sq(0, 0, a)], draw(d, I, art) { art(0, box(15, 15, 168, 168)); mid(d, I[0].m, I[0].v, 99, 104, I[0].c, 24, 14); } },
  side: { t: 'Подпись сбоку', n: 1, not: ['number', 'gauge', 'route', 'bars', 'segments', 'line'], plates: ([a]) => [sq(0, 0, a)], draw(d, I, art) { art(0, box(94, 18, 86, 162)); d.text(I[0].m.title, PAD, 36, d.wide(I[0].m.title, 18) > 72 ? 11 : 18, I[0].c.on[0], 'left', I[0].c.on[1]); const s = I[0].m.value(I[0].v); d.text(s, PAD, 178, d.wide(s, 18) > 72 ? 14 : 18, I[0].c.soft[0], 'left', I[0].c.soft[1]); } },
  crop: { t: 'Объект за краем', n: 1, only: ['glyph', 'globe', 'sphere', 'radar', 'horizon'], plates: ([a]) => [sq(0, 0, a)], draw(d, I, art) { d.clip(0, () => art(0, box(54, -42, 176, 176))); d.text(I[0].m.title, PAD, 156, 18, I[0].c.on[0], 'left', I[0].c.on[1]); d.text(I[0].m.value(I[0].v), PAD, 178, 18, I[0].c.soft[0], 'left', I[0].c.soft[1]); } },
  round: { t: 'Круг', n: 1, not: ['bars', 'route'], plates: ([a]) => [disc(0, 0, a, H)], draw(d, I, art) { art(0, box(44, 34, 110, 92)); I[0].quiet ? mid(d, { title: I[0].m.unit, value: () => I[0].m.title }, 0, 99, 154, I[0].c, 18, 11) : mid(d, I[0].m, I[0].v, 99, 154, I[0].c, 18, 11); } },
  pills: { t: 'Две полосы', n: 2, mini: 1, plates: ([a, b]) => [pill(0, a), pill(STEP, b)], draw(d, I, art) { for (const i of [0, 1]) { art(i, box(24, i * STEP + 23, 43, 43)); cap(d, I[i].m, I[i].v, 80, i * STEP + 41, I[i].c, 96); } } },
  towers: { t: 'Две колонны', n: 2, mini: 1, plates: ([a, b]) => [sq(0, 0, a, Q, H, Q / 2), sq(STEP, 0, b, Q, H, Q / 2)], draw(d, I, art) { for (const i of [0, 1]) { art(i, box(i * STEP + 20, 38, 49, 86)); mid(d, I[i].m, I[i].v, i * STEP + 44.5, 150, I[i].c, 14, 11); } } },
  trio: { t: 'Полоса и два круга', n: 3, mini: 1, plates: ([a, b, c]) => [pill(0, a), disc(0, STEP, b), disc(STEP, STEP, c)], draw(d, I, art) { art(0, box(24, 23, 43, 43)); cap(d, I[0].m, I[0].v, 80, 41, I[0].c, 96); art(1, box(20, STEP + 20, 49, 49)); mid(d, I[2].m, I[2].v, STEP + 44.5, STEP + 46, I[2].c, 14, 11); } },
  quad: { t: 'Четыре круга', n: 4, mini: 1, plates: (T) => [disc(0, 0, T[0]), disc(STEP, 0, T[1]), disc(0, STEP, T[2]), disc(STEP, STEP, T[3])], draw(d, I, art) { [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([x, y], i) => { if (i === 0 || i === 3) art(i, box(x * STEP + 20, y * STEP + 20, 49, 49)); else mid(d, I[i].m, I[i].v, x * STEP + 44.5, y * STEP + 46, I[i].c, 14, 11); }); } },
  strip: { t: 'Лента и подпись', n: 1, only: ['wave', 'columns', 'fill', 'segments', 'lamps', 'tank'], plates: ([a, b]) => [sq(0, 0, a, H, Q, R2), pill(STEP, b)], tones: 2, draw(d, I, art) { art(0, box(PAD, 16, 162, 57)); ttl(d, I[0].m, I[0].v, 30, 168, STEP + 51, ROLE[I.tones[1]], I[0].quiet); } },
};
const R2 = 22;
export const TONES = { k: 'Чёрный', w: 'Светлый', r: 'Красный' }, GRAIN = ['Крупно', 'Средне', 'Мелко'];

/** Подходит ли элемент раскладке. */
export function fits(el, lay) { const E = ELEMENTS[el], L = LAYOUTS[lay]; return !((L.mini && !E.mini) || (L.hollow && !E.hollow) || (L.only && !L.only.includes(el)) || (L.not && L.not.includes(el))); }
const elsOf = (set, m) => SETS[set].m[m].el || KINDS[SETS[set].m[m].kind].el;
/** Элементы, которыми можно показать данные в этой раскладке. */
export const elementsFor = (set, m, lay) => elsOf(set, m).filter((e) => !lay || fits(e, lay));

const pick = (list, x) => list[Math.floor(x * list.length) % list.length];
/** Рецепт: чего не задали — выбирает зерно. Все правила системы проверяются здесь. */
export function recipe(seed, o = {}) {
  const f = (k) => rnd(seed * 1.37 + 0.7, k * 3.1 + 2), set = o.set || pick(Object.keys(SETS), f(1)), names = Object.keys(SETS[set].m);
  const sure = (m, lay) => (!o.el || LAYOUTS[lay].n > 1 || elsOf(set, m).includes(o.el)) && elementsFor(set, m, lay).some((e) => !o.el || LAYOUTS[lay].n > 1 || e === o.el);
  const lays = (o.lay ? [o.lay] : Object.keys(LAYOUTS)).filter((l) => (o.m ? [o.m] : names).some((m) => sure(m, l))), lay = pick(lays.length ? lays : ['foot'], f(2)), L = LAYOUTS[lay];
  let free = names.filter((m) => sure(m, lay)); const items = []; if (!free.length) free = names.filter((m) => elementsFor(set, m, lay).length);
  for (let i = 0; i < L.n; i++) {
    const m = i === 0 && o.m && free.includes(o.m) ? o.m : pick(free, f(5 + i)), used = items.map((q) => q.el), all = elementsFor(set, m, lay), els = all.filter((e) => !used.includes(e));
    items.push({ m, el: i === 0 && o.el && all.includes(o.el) ? o.el : pick(els.length ? els : all, f(11 + i)) }); if (free.length > 1) free = free.filter((q) => q !== m);
  }
  // тона как в готовых плитках: три чёрных на один светлый, красный — редко и не больше одного
  const T = Array.from({ length: Math.max(L.n, L.tones || 1) }, (_, i) => (f(20 + i) < 0.7 ? 'k' : f(20 + i) < 0.94 ? 'w' : 'r')); if (T.length > 1 && !T.includes('r') && f(30) < 0.5) T[Math.floor(f(31) * T.length)] = 'r';
  if (o.tone) T[0] = o.tone; let red = 0; for (let i = 0; i < T.length; i++) if (T[i] === 'r' && red++) T[i] = 'k';
  return { set, lay, items, tones: T, q: o.q ?? pick([0, 0, 1, 1, 2], f(40)), seed };
}
/** Рецепт → плитка для сцены. */
export function build(r) {
  const L = LAYOUTS[r.lay], plates = L.plates(r.tones).map((p) => ({ ...p, face: FACE[p.tone] })), I0 = r.items.map((q, i) => ({ el: ELEMENTS[q.el], name: q.el, m: SETS[r.set].m[q.m], c: ROLE[r.tones[i]], quiet: q.el === 'number', p: [0.62, 0.86, 0.34].map((b, k) => clamp(b + 0.26 * (rnd(r.seed + i, k + 9) - 0.5), 0.08, 0.97)) }));
  return { w: H, plates, still() {}, recipe: r, live(pen, t) {
    const d = new Draw(pen, plates), I = I0.map((q, i) => { const [a, b, e] = q.p, K = [[0, a], [0.8, a], [2.2, b], [3.4, b], [5, e], [6, e], [7.4, a]], at = (s) => keys(((s + i * 1.7) % LOOP + LOOP) % LOOP, K); return { ...q, at, v: at(t) }; }); I.tones = r.tones;
    L.draw(d, I, (i, b) => I[i].el.draw(d, b, I[i].v, t, I[i].c, r.q, I[i].m, I[i].at));
  } };
}
/** Сколько разных плиток описывает система, без учёта движения и значений. */
export function count() {
  let one = 0, many = 0; const T = 3, G = 3;
  for (const s in SETS) for (const l in LAYOUTS) {
    const L = LAYOUTS[l], n = Object.keys(SETS[s].m).map((m) => elementsFor(s, m, l).length), all = n.reduce((a, b) => a + b, 0);
    if (L.n === 1) { one += all * T * G * (L.tones || 1); continue; }
    let e = [1]; for (const k of n) { const z = [...e, 0]; for (let i = 0; i < e.length; i++) z[i + 1] += e[i] * k; e = z; }              // наборы из разных данных
    let fact = 1; for (let i = 2; i <= L.n; i++) fact *= i; many += (e[L.n] || 0) * fact * (2 ** L.n + L.n * 2 ** (L.n - 1)) * G;
  }
  return { one, many };
}

/* ---------- Рецепт строкой ---------- */
export const print = (r) => [r.set, r.items[0].m, r.items[0].el, r.lay, r.tones[0], r.q, r.seed].join('.');
export const parse = (code) => { const [set, m, el, lay, tone, q, seed] = String(code).split('.'); return SETS[set] && SETS[set].m[m] && LAYOUTS[lay] && ELEMENTS[el] && FACE[tone] ? recipe(+seed || 1, { set, m, el, lay, tone, q: clamp(+q || 0, 0, 2) }) : null; };
// два готовых набора: приборы самолёта и часы
export const PANEL = ['cockpit.att.horizon.foot.k.0.1', 'cockpit.hdg.compass.round.k.0.2', 'cockpit.alt.tape.side.k.0.3', 'cockpit.spd.gauge.foot.w.1.4', 'cockpit.eng1.glyph.pills.k.0.16', 'cockpit.fuel.tank.foot.r.0.6', 'cockpit.traffic.radar.round.k.0.7', 'cockpit.wind.arrow.foot.w.0.8', 'cockpit.gear.lamps.strip.k.0.9', 'cockpit.route.route.head.k.0.10', 'cockpit.flaps.segments.foot.k.0.11', 'cockpit.link.signal.quad.k.0.32'];
export const CLOCKS = ['time.here.dial.round.w.0.1', 'time.lon.number.foot.k.0.2', 'time.tyo.dial.foot.r.0.3', 'time.here.orbit.inside.k.0.4', 'time.nyc.dial.pills.k.0.25', 'time.sunset.sun.foot.w.0.6', 'time.moon.sphere.crop.k.0.7', 'time.timer.ring.inside.k.0.8', 'time.day.fill.strip.k.0.9', 'time.sf.dial.quad.w.0.40', 'time.week.lamps.head.k.0.11', 'time.sleep.columns.towers.k.0.12'];
