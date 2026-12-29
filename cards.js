// Карточки с двух других картинок владельца, в нашем стиле и из точек: четыре про растения (свет, влажность, полив, почва)
// и девять графиков. Координаты — единицы карточки 188 × 198, петля 8 с — как у остальных виджетов.
import { INK, LOOP, cellsOf } from './widgets.js?v=38';
import { easeEnter, easeExit } from './clock-tiles.js?v=38';

const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), mix = (a, b, p) => a + (b - a) * p;
export const rnd = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
export const wave = (t, n = 1, ph = 0) => Math.sin(TAU * (n * t / LOOP + ph));          // целое число волн в петле — стык не виден
export const keys = (t, list) => {
  for (let i = list.length - 1; i >= 0; i--) if (t >= list[i][0]) {
    const [t0, v0] = list[i], [t1, v1] = list[i + 1] || [LOOP, list[0][1]], p = clamp((t - t0) / (t1 - t0));
    return v0 === v1 ? v0 : mix(v0, v1, v1 > v0 ? easeEnter(p) : easeExit(p));
  }
  return list[0][1];
};
const glide = (p) => { p = clamp(p); return p * p * (3 - 2 * p); };
// клетки строки цифр: точка — одна клетка внизу
const strip = (str) => { const o = []; let c0 = 0; for (const ch of str) { if (ch === '.') { o.push([c0, 6]); c0 += 2; } else if (ch === ' ') c0 += 3; else { for (const [c, r] of cellsOf(ch)) o.push([c0 + c, r]); c0 += 6; } } o.w = c0 - 1; return o; };
/** Строка a перетекает в строку b: общие точки стоят, остальные тают и вырастают. Возвращает правый край. */
export function melt(pen, a, b, p, x, y, P = 5.31, S = 4.7, color = INK.on, k = 1.02) {
  const A = strip(a), B = a === b ? A : strip(b), has = new Set(A.map(String)), next = new Set(B.map(String)), q = glide(p);
  for (const c of A) pen.plate(x + c[0] * P, y + c[1] * P * k, S * (next.has(String(c)) ? 1 : 1 - q), color);
  if (q > 0) for (const c of B) if (!has.has(String(c))) pen.plate(x + c[0] * P, y + c[1] * P * k, S * q, color);
  return x + mix(A.w, B.w, q) * P;
}
// счётчик: между соседними значениями цифра перетекает, а не щёлкает
const roll = (pen, v, name, ...at) => { const n = Math.floor(v + 0.5), f = v + 0.5 - n; return f < 0.25 && v > 0 ? melt(pen, name(Math.max(0, n - 1)), name(n), 0.5 + f * 2, ...at) : f > 0.75 ? melt(pen, name(n), name(n + 1), (f - 0.75) * 2, ...at) : melt(pen, name(n), name(n), 0, ...at); };
const two = (n) => String(n).padStart(2, '0');
const ICON = {                                             // значки 7 × 7 в правом верхнем углу
  sun: '...#...|.#...#.|...#...|#.###.#|...#...|.#...#.|...#...', drop: '...#...|...#...|..#.#..|.#...#.|#.....#|#.....#|.#####.',
  can: '.......|..###.#|.#...#.|#####..|#...#..|#...#..|#####..', soil: '..#..#.|.##.##.|..###..|...#...|#######|.#.#.#.|..#.#..',
};
const icon = (pen, k) => { ICON[k].split('|').forEach((row, r) => [...row].forEach((q, c) => { if (q === '#') pen.plate(154 + c * 2.75, 17 + r * 2.75, 2.3, INK.on); })); };
const hatch = (c, r) => ((c + r) % 3 + 3) % 3 === 0;         // штриховка: каждая третья диагональ
const X0 = 18.6, P = 6.04, S = 5.1, COLS = 26;               // полоса точек во всю карточку

/* ---------- Растения ---------- */
const light = {
  still(pen) { pen.head('Light', 'Partial Sun'); pen.foot('3000', '4000'); },
  live(pen, t) {
    // солнце то выходит, то прячется за облако: число, граница полосы и метка едут вместе
    const v = 3490 + keys(t, [[0, 0], [1.2, 0], [2.6, 330], [4, 330], [5.6, -270], [6.4, -270], [7.6, 0]]), at = (v - 3000) / 1000 * (COLS - 1);
    icon(pen, 'sun'); const x = roll(pen, v / 10, (n) => String(n * 10), X0, 52); pen.flush(); pen.text('Lux', x + 6, 86.8, 8.6, INK.dim);
    const over = []; for (let c = 0; c < COLS; c++) for (let r = 0; r < 5; r++) {
      const d = c - at; const gap = glide((Math.abs(d) - 0.3) / 1); if (gap < 0.05) continue;   // просвет — граница освещённости
      const w = 0.5 + 0.5 * Math.sin(c * 0.5 - t * TAU * 6 / LOOP + r * 0.35);
      if (d < 0) { const hot = glide((c - at * 0.55 + 1.5) / 3); if (hot < 0.99) pen.plate(X0 + c * P, 112 + r * P, S * gap, INK.deep, { a: 0.72 + 0.28 * w }); if (hot > 0.01) over.push([X0 + c * P, 112 + r * P, S * gap, INK.red, { a: hot * (0.72 + 0.28 * w) }]); } else pen.plate(X0 + c * P, 112 + r * P, S * gap * (0.88 + 0.12 * w), INK.on, { a: 0.62 + 0.38 * w });
    }
    pen.flush(); for (const q of over) pen.plate(...q); pen.plate(X0 + at * P, 151, 5.6, INK.on);
  },
};
const humidity = {
  still(pen) { pen.head('Humidity', 'Moderate'); pen.foot('40', '80'); },
  live(pen, t) {
    const v = 62 + 7 * wave(t) + 2 * wave(t, 3), at = (v - 30) / 60 * (COLS - 1);
    icon(pen, 'drop'); const x = roll(pen, v, String, X0, 52); pen.flush(); pen.text('%', x + 6, 86.8, 10, INK.dim);
    const over = [], top = []; for (let c = 0; c < COLS; c += 2) {   // столбики: чем ближе к значению, тем ярче и выше
      const d = Math.abs(c - at) / 9, a = clamp(1 - d * d), h = 3 + a * 3 + 0.6 * wave(t, 4, c / 9), hot = glide((a - 0.38) / 0.34);
      for (let r = 0; r < 6; r++) { const on = glide(h - 5 + r + 0.5), x = X0 + (c + 0.5) * P, y = 110 + r * P; if (on < 1) pen.plate(x, y, S, INK.socket); if (on > 0) { over.push([x, y, S * on, INK.deep, { a: 0.45 + 0.55 * a }]); if (hot > 0) top.push([x, y, S * on, INK.red, { a: hot * (0.45 + 0.55 * a) }]); } }
    }
    for (const L of [over, top]) { pen.flush(); for (const q of L) pen.plate(...q); } pen.plate(X0 + at * P, 154, 5.6, INK.on);
  },
};
const watering = {
  still(pen) { pen.head('Watering', 'Low demand'); pen.foot('Day 7', 'Day 14'); },
  live(pen, t) {
    // дни копятся до четырнадцатого, полив смывает всё в ноль, и счёт идёт заново
    const wet = 3.3, day = t < wet ? 12 + glide((t - 1.3) / 0.5) + glide((t - 2.2) / 0.5) : 12 * glide((t - wet - 0.8) / 3), over = [];
    icon(pen, 'can'); const x = t > wet && t < wet + 0.6 ? melt(pen, '14', '0', (t - wet) / 0.55, X0, 52) : roll(pen, day, String, X0, 52); pen.flush(); pen.text('days ago', x + 6, 86.8, 8.6, INK.dim);
    for (let i = 0; i < 14; i++) {
      const c = i % 7, r = Math.floor(i / 7), px = 24.6 + c * 23.2, py = 116 + r * 19;
      pen.plate(px, py, 5, INK.dot);
      const on = glide(day - i), hot = on * (1 - glide(day - i - 1)); if (on > 0.02) { over.push([px, py, 14.5 * on * (1 + 0.12 * Math.sin(Math.PI * on)), INK.on, {}]); if (hot > 0.02) over.push([px, py, 14.5 * on * (1 + 0.12 * Math.sin(Math.PI * on)), INK.red, { a: hot }]); }
      if (t >= wet && t < wet + 0.9) { const d = t - wet - i * 0.02; if (d < 0) pen.plate(px, py, 14.5, INK.on); else if (d < 0.55) pen.plate(px, py + 210 * d * d, 14.5, INK.red, { a: 1 - easeExit(d / 0.55) }); }
    }
    pen.flush(); for (const c of [INK.on, INK.red]) { for (const q of over) if (q[3] === c) pen.plate(...q); pen.flush(); }
  },
};
const soil = {
  still(pen) { pen.head('Soil', 'Neutral to acidic'); for (let n = 3; n <= 11; n++) pen.text(String(n), 19.4 + (n - 3) * 18.65, 150, 8.6, INK.dim, 'center'); },
  live(pen, t) {
    // щуп проходит шкалу кислотности и сужает её до диапазона 6–8
    const probe = keys(t, [[0, 7], [0.6, 7], [2, 11], [3.6, 3], [5, 8], [6, 6], [7, 7]]), found = t < 0.8 || t > 5.6, lo = found ? 6 : clamp(Math.min(probe, 6), 3, 11), hi = found ? 8 : clamp(Math.max(probe, 8), 3, 11);
    icon(pen, 'soil'); const Q = 3.95, D = 3.4; const tenth = (n) => (n / 10).toFixed(1), wide = glide((hi - 9.7) / 0.5); let x = roll(pen, lo * 10, tenth, 18, 60, Q, D, INK.on, 1);
    for (const [c, r] of [[0, 3], [1, 3], [2, 3], [3, 3], [4, 3], [3, 2], [2, 1], [3, 4], [2, 5]]) pen.plate(x + 12.5 - 5.5 * wide + c * Q, 60 + r * Q, D, INK.red);
    roll(pen, hi * 10, tenth, 113 - 12 * wide, 60, Q, D, INK.on, 1);
    for (let n = 3; n <= 11; n++) { const d = Math.abs(n - probe), inside = n >= 6 && n <= 8; pen.plate(19.4 + (n - 3) * 18.65, 126, 14.5, inside ? INK.on : INK.wall, { z: 3.4 * glide(1 - d) }); }
    pen.flush(); for (let n = 3; n <= 11; n++) { const h = glide(1.15 - Math.abs(n - probe)); if (h > 0.02) pen.plate(19.4 + (n - 3) * 18.65, 126, 14.5 * (0.5 + 0.5 * h), INK.red, { z: 3.4 * glide(1 - Math.abs(n - probe)), a: h }); }
  },
};

/* ---------- Графики ---------- */
const CX = 94, CY = 99;
const ring = (pen, rad, f, size = 4.6) => { const n = Math.round(TAU * rad / 6.3); for (let i = 0; i < n; i++) { const a = i / n, q = f(a, i); if (q) pen.plate(CX + rad * Math.sin(a * TAU), CY - rad * Math.cos(a * TAU), size * (q[3] ?? 1), q[0], { a: q[1] ?? 1, z: q[2] ?? 0 }); } };
// насколько точка круга a внутри дуги от x до y: край мягкий, шириной в одну плашку
const inArc = (a, x, y, n) => { const u = ((a - x) % 1 + 1) % 1, L = y - x; return glide((u <= L ? Math.min(u, L - u) : -Math.min(u - L, 1 - u)) * n + 0.5); };
const radial = {                                            // круг из 60 засечек — секунды настоящих часов
  still(pen) { pen.text('Radial', CX, 97, 14, INK.on, 'center'); pen.text('repeat', CX, 112, 14, INK.on, 'center'); },
  live(pen, t) {
    const now = Date.now() / 1000, s = Math.floor(now) % 60, at = s - 1 + easeEnter((now % 1) / 0.45);
    for (let i = 0; i < 60; i++) {
      const a = i / 60 * TAU, d = ((at - i) % 60 + 60) % 60, near = Math.exp(-Math.min(d, 60 - d) / 2.2);
      pen.plate(CX + 60 * Math.sin(a), CY - 60 * Math.cos(a), 3.7, d < 12 ? INK.red : INK.on, { a: d < 12 ? 1 - d / 16 : 0.8 });
      if (i % 2 === 0) for (let k = 0; k < 3; k++) pen.plate(CX + (69 + k * 6.2) * Math.sin(a), CY - (69 + k * 6.2) * Math.cos(a), 4, near > k * 0.3 + 0.1 ? INK.red : INK.wall);
    }
    pen.flush(); const a = at / 60 * TAU; pen.plate(CX + 60 * Math.sin(a), CY - 60 * Math.cos(a), 14, INK.red, { z: 2.6 });
  },
};
const rowsOf = (v) => clamp(v) * 17;
const area = {                                              // два ряда областей: точки и штриховка
  still(pen) { pen.head('Area', 'Two series'); },
  live(pen, t) {
    const over = [], deep = [], line = [];
    for (let c = 0; c < COLS; c++) {
      const q = c / (COLS - 1), a = rowsOf(0.5 + 0.2 * wave(t, 1, q * 1.4) + 0.16 * wave(t, 2, -q * 2.3) + 0.24 * (q - 0.5)), b = rowsOf(0.42 + 0.2 * wave(t, 1, 0.4 - q * 1.1) + 0.1 * wave(t, 3, q * 2.6) - 0.2 * (q - 0.5));
      for (let r = 0; r < 19; r++) {
        const x = X0 + c * P, y = 176 - r * P, A = glide(a - r + 0.5), B = glide(b - r + 0.5), h = hatch(c, r); if (h && B > 0 && A < 1) pen.plate(x, y, S * B, INK.grey); if (A > 0) over.push([x, y, S * A, INK.red]); if (h && A > 0 && B > 0) deep.push([x, y, S * A, INK.deep, { a: B }]);
        const near = glide(1.25 - Math.abs(r - b)); if (near > 0.05) line.push([x, y, S * near, INK.on]);
      }
    }
    for (const L of [over, deep, line]) { pen.flush(); for (const q of L) pen.plate(...q); }
  },
};
const line = {                                              // метка едет по кривой, под ней штриховка
  still(pen) { pen.head('Chart line', 'Last 30 days'); },
  live(pen, t) {
    const f = (q) => 0.36 + 0.3 * q + 0.15 * Math.sin(q * 8.2 + 0.6) + 0.05 * wave(t, 1, q), at = 0.5 + 0.44 * wave(t), over = [], red = [];
    for (let c = 0; c < COLS; c++) { const n = rowsOf(f(c / (COLS - 1))), past = glide((at * (COLS - 1) - c) / 2 + 0.5), x = X0 + c * P; for (let r = 0; r <= n + 1; r++) { const y = 176 - r * P, top = glide(1.25 - Math.abs(r - n)), low = glide(n - r - 0.4); if (top > 0.05) { over.push([x, y, S * top, INK.deep]); if (past > 0) red.push([x, y, S * top, INK.red, { a: past }]); } if (hatch(c, r) && low > 0.05) { pen.plate(x, y, S * 0.86 * low, INK.wall); if (past > 0) over.push([x, y, S * 0.86 * low, INK.grey, { a: past }]); } } }
    for (const L of [over, red]) { pen.flush(); for (const q of L) pen.plate(...q); }
    pen.flush(); pen.plate(X0 + at * (COLS - 1) * P, 176 - clamp(f(at)) * 17 * P, 12.5, INK.on, { z: 3.4 });
  },
};
const bars = {
  still(pen) { pen.text('%', 82, 53.8, 24, INK.on); pen.foot('Filled', '100'); },
  live(pen, t) {
    const v = keys(t, [[0, 71], [2.6, 71], [3.6, 38], [4.6, 38], [6, 92], [6.8, 92], [7.7, 71]]), n = v / 100 * COLS, red = [];
    roll(pen, v, two, X0, 21);
    for (let c = 0; c < COLS; c++) { const p = glide((n - c) / 2.2), h = 2 + 12 * p; for (let r = 0; r < 14; r++) { const on = glide(h - r); if (on < 0.05) continue; if (p < 1) pen.plate(X0 + c * P, 78 + r * P, S * on, INK.on); if (p > 0) red.push([X0 + c * P, 78 + r * P, S * on, INK.red, { a: glide(p * 1.6) }]); } }
    pen.flush(); for (const q of red) pen.plate(...q);
  },
};
const rings = {                                             // две дуги навстречу, остаток — штриховка
  still() {},
  live(pen, t) {
    const a0 = 0.02 + 0.06 * wave(t), a1 = a0 + 0.5 + 0.2 * wave(t, 1, 0.2), b0 = 0.55 + 0.05 * wave(t, 2), b1 = b0 + 0.55 + 0.22 * wave(t, 1, 0.55);
    const red = (radii, x, y) => { pen.flush(); for (const rad of radii) ring(pen, rad, (a) => { const m = inArc(a, x, y, TAU * rad / 6.3); return m > 0.05 ? [INK.red, 1, 0, m] : null; }); };
    [80, 73.6, 67.2].forEach((rad, k) => ring(pen, rad, (a, i) => (hatch(i, k) ? [INK.on, 0.85] : [INK.socket]))); red([80, 73.6, 67.2], a0, a1);
    [54, 47.6, 41.2].forEach((rad, k) => ring(pen, rad, (a, i) => (hatch(i, k) ? [INK.grey] : [INK.socket]))); red([54, 47.6, 41.2], b0, b1);
    pen.flush(); pen.text(`${Math.round((a1 - a0) * 100)}%`, CX, 97, 15, INK.on, 'center'); pen.text(`${Math.round((b1 - b0) * 100)}%`, CX, 112, 11, INK.dim, 'center');
  },
};
const progress = {
  still(pen) { pen.head('Progress bar'); },
  live(pen, t) {
    const v = keys(t, [[0, 0.85], [2.4, 0.85], [3.2, 0.12], [3.6, 0.12], [6.4, 0.85]]), n = v * COLS, over = [], red = [];
    pen.text(`${Math.round(v * 100)}%`, 170.5, 24.8, 10, INK.on, 'right');
    for (let c = 0; c < COLS; c++) {
      const crest = 3.5 - 1.5 * Math.sin(c * 0.55 - t * TAU * 5 / LOOP) - 0.8 * Math.sin(c * 0.9 + t * TAU * 3 / LOOP);
      for (let r = 0; r < 7; r++) { const on = glide(n - c), x = X0 + c * P, y = 118 + r * P; if (on < 1 && hatch(c, r)) pen.plate(x, y, S * (1 - on), INK.on); if (on > 0.05) { over.push([x, y, S * on, INK.deep]); const h = glide(r - crest + 0.6); if (h > 0) red.push([x, y, S * on, INK.red, { a: h }]); } }
    }
    for (const L of [over, red]) { pen.flush(); for (const q of L) pen.plate(...q); }
    const x = X0 + Math.min(n, COLS - 1) * P, q = (t % 1) / 0.62;               // капля падает в край полосы
    if (q < 1) pen.plate(x, mix(66, 110, q * q), 6.4, INK.on, { z: 2, a: clamp(q * 5) });
  },
};
const donut = {                                             // доли выдвигаются из кольца
  still() {},
  live(pen, t) {
    const a = 0.10 + 0.03 * wave(t, 2), b = 0.30 + 0.09 * wave(t, 1), turn = 0.02 * wave(t), out = 0.5 + 0.5 * wave(t, 2, 0.1);
    const near = (q, c, w, rad) => glide((w / 2 - Math.abs(((q - c + 0.5) % 1 + 1) % 1 - 0.5)) * TAU * rad / 6.3 + 0.5);
    [38, 44.3, 50.6, 56.9, 63.2, 69.5, 75.8, 82].forEach((rad, k) => ring(pen, rad, (q, i) => {
      const m = Math.max(near(q, 0.75 + turn, a, rad), near(q, 0.25 + turn, b, rad)); return rad > 64 || rad < 40 || m > 0.95 ? null : hatch(i, k) ? [INK.on, 0.85, 0, 1 - m] : [INK.socket, 1, 0, 1 - m];
    })); pen.flush();
    [38, 44.3, 50.6, 56.9, 63.2, 69.5, 75.8, 82].forEach((rad) => ring(pen, rad, (q) => {
      const A = near(q, 0.75 + turn, a, rad), B = near(q, 0.25 + turn, b, rad), m = A > B ? A * (rad > 77 || rad < 42 ? 0 : 1) : B * (rad < 50 ? 0 : glide((71 + 13 * out - rad) / 6 + 0.5)); return m > 0.05 ? [INK.red, 1, B > A ? 1.4 : 0, m] : null;
    }));
    pen.flush(); pen.text(`${Math.round(a * 100)}%`, 78, 103, 10, INK.on, 'center'); pen.text(`${Math.round(b * 100)}%`, 111, 103, 10, INK.on, 'center');
  },
};
const dots = {
  still(pen) { pen.text('%', 82, 53.8, 24, INK.on); },
  live(pen, t) {
    const v = keys(t, [[0, 82], [3, 82], [3.9, 0], [4.2, 0], [7, 82]]), n = v / 100 * 32;
    roll(pen, v, two, X0, 21);
    for (let i = 0; i < 32; i++) {                          // набираются снизу, рядами, как в рефе
      const c = i % 8, r = 3 - Math.floor(i / 8), x = 23.6 + c * 20.1, y = 92 + r * 25, p = glide((n - i) / 1.6);
      if (p >= 1) pen.plate(x, y, 17, INK.red); else { for (let k = -1; k <= 1; k++) for (let m = -1; m <= 1; m++) if (hatch(k + 3, m + 3)) pen.plate(x + k * 5.4, y + m * 5.4, 4.4, INK.on, { a: 0.8 }); if (p > 0) pen.plate(x, y, 17 * p, INK.red, { z: 4 * (1 - p) }); }
    }
  },
};
const columns = {                                           // четыре столбца: один свисает сверху, один штрихован
  still(pen) { ['100', '50', '70', '20'].forEach((s, i) => pen.text(s, [33.7, 73.9, 114.1, 154.3][i], 176.8, 8.6, INK.dim, 'center')); },
  live(pen, t) {
    const live = (v, i) => clamp(v * keys((t + LOOP - i * 0.18) % LOOP, [[0, 1], [3.4, 1], [4.2, 0.12], [4.8, 0.12], [6.2, 1]]) + 0.025 * wave(t, 3, i / 4), 0, 1), R = 23;
    [[1, INK.red], [0.5, INK.on], [0.7, INK.on], [0.2, INK.red]].forEach(([v, color], i) => {
      const h = live(v, i) * R;
      for (let r = 0; r < R; r++) for (let c = 0; c < 6; c++) {
        const on = glide(i === 1 ? h - r : h - (R - 1 - r)), x = X0 + (i * 6.66 + c) * P, y = 24 + r * P; if (on < 0.05) continue;
        if (i === 2 && !hatch(c, r)) pen.plate(x, y, S * on, INK.socket); else pen.plate(x, y, S * on, color);
      }
    });
  },
};
export const CARDS = { light, humidity, watering, soil, radial, area, line, bars, rings, progress, donut, dots, columns };
