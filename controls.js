// Виджеты-настройки вокруг часов: Theme, Tone, Digits, Wall, Background. Устроены как View: рисунки стоят в дорожке, красная плашка накрывает выбранный.
// Рисунок — функция (t, a), отдаёт пиксели [колонка, ряд, размер, ширина, высота] в клетках от левого верха сетки; a — насколько он выбран: живёт только выбранный.
// ui.v — положение плашки (0 … число вариантов − 1), ui.h — подъём под курсором.
import { INK, KNOB, cellsOf } from './widgets.js?v=42';
import { INK_ON_RED } from './theme.js?v=42';
import { GLYPHS } from './clock-tiles.js?v=42';

const TAU = Math.PI * 2, map = (s) => s.split('|').flatMap((r, y) => [...r].flatMap((c, x) => (c === '#' ? [[x, y, 1]] : [])));
const glide = (p) => { p = Math.min(1, Math.max(0, p)); return p * p * (3 - 2 * p); }, wave = (t, n, ph = 0) => Math.sin(TAU * (n * t / 8 + ph));
const steam = (t, a, xs, top) => xs.flatMap((x, k) => [0, 1, 2].map((i) => { const q = (t / 8 * 4 + i / 3 + k * 0.17) % 1; return [x + 0.5 * a * Math.sin(q * 5 + k * 2), a ? top - q * 3.7 : top - 0.2 - i * 1.15, a ? 0.95 * glide(q * 4) * glide((1 - q) * 2) : 0.7 - i * 0.12]; }));
const disk = (r, X = 5, Y = 5) => { const o = []; for (let y = 0; y < 11; y++) for (let x = 0; x < 11; x++) if (Math.hypot(x - X, y - Y) <= r) o.push([x, y]); return o; };

const FLAKE = (() => { const o = [[0, 0]]; for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { for (let i = 1; i < 6; i++) o.push([a * i, b * i]); o.push([a * 4 + b, b * 4 + a], [a * 4 - b, b * 4 - a]); } for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) for (let i = 1; i < 4; i++) o.push([a * i, b * i]); return o; })();
const CUP = map('...........|...........|...........|...........|#########..|###########|#########.#|#########.#|##########.|.#######...|###########').map(([x, y]) => [x, y, 1]);
const MOON = disk(4.8, 4.7, 5.3).filter(([x, y]) => Math.hypot(x - 7.2, y - 3.3) > 3.9).map(([x, y]) => [x, y, 1]);

const rnd = (n) => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); }, part = (x) => x - Math.floor(x);
const BAR = map('...........|...........|...........|...........|###########|###########|###########');
const field = (f) => (t, a) => { const o = []; for (let c = 0; c < 5; c++) for (let r = 0; r < 9; r++) o.push([c, r, 0.24 + 0.76 * (f(c, r, 2.6) * (1 - a) + f(c, r, t) * a)]); return o; };
const second = (cells) => {
  const s = Date.now() / 1000, d = Math.floor(s) % 10, e = glide((s % 1) / 0.42), now = cells(d), was = cells((d + 9) % 10), key = (q) => q.join(), N = new Set(now.map(key)), W = new Set(was.map(key));
  return [...was.filter((q) => !N.has(key(q))).map(([c, r, w, h]) => [c, r, 1 - glide(e * 1.7), w, h]), ...now.map((q) => [q[0], q[1], W.has(key(q)) ? 1 : glide(e * 1.7 - 0.7), q[2], q[3]])];
};
const DRAWN = {
  snow: (t, a) => FLAKE.map(([x, y]) => { const h = Math.hypot(x, y); return [5 + x, 5 + y, 1 - 0.3 * a * (0.5 + 0.5 * Math.sin(h * 1.05 - t / 8 * TAU * 4))]; }),
  tea: (t, a) => [...CUP, ...steam(t, a, [2, 4, 6], 3.1)],
  moon: (t, a) => [...MOON, [8, 1, 0.75 + 0.45 * a * wave(t, 3)], [6, 4, 0.6 + 0.4 * a * wave(t, 4, 0.3)], [10, 5, 0.65 + 0.4 * a * wave(t, 2, 0.6)]],
  sun: (t, a) => { const w = a * TAU / 8 * t / 8, o = disk(2.3).map(([x, y]) => [x, y, 1]); for (let i = 0; i < 8; i++) { const q = i * TAU / 8 + w, z = 1 + 0.25 * a * wave(t, 4, i / 2); o.push([5 + 3.95 * Math.sin(q), 5 - 3.95 * Math.cos(q), 0.8], [5 + 5 * Math.sin(q), 5 - 5 * Math.cos(q), 0.62 * z]); } return o; },
  // цифра секунд обоими начертаниями: общие пиксели стоят, остальные вырастают и тают
  dots: () => second((d) => cellsOf(d).map(([c, r]) => [c, r, 1, 1])),
  slim: () => second((d) => GLYPHS[d].map(([c, r, , k]) => [c, r, k === 'h' ? 2 : 1, k === 'v' ? 2 : 1])),
  // стена: плашки над часами и под ними; только часы — одна полоса
  all: (t, a) => [...BAR, ...[0, 1, 2, 3, 4, 5].flatMap((i) => { const z = 1 - 0.34 * a * Math.max(0, wave(t, 2, -i / 6)) ** 2, x = (i % 3) * 4, y = i < 3 ? 0 : 8; return [0, 1, 2].flatMap((c) => [0, 1, 2].map((r) => [x + 1 + (c - 1) * z, y + 1 + (r - 1) * z, z])); })],
  only: (t, a) => BAR.map(([x, y]) => [x, y, x === 3 || x === 7 ? 1 - 0.5 * a * (0.5 + 0.5 * wave(t, 8)) : 1]),
  // четыре фона: те же движения, что запускает нажатие, крупно и по одному признаку на каждый
  wave: field((c, r, t) => { const d = Math.hypot(c - 2, r - 4), R = (t / 4) % 1 * 7.5 - 0.8; return Math.max(...[R, R + 3.75, R - 3.75].map((q) => Math.exp(-(((d - q) / 0.75) ** 2)))); }),
  scatter: field((c, r, t) => (r % 2 ? 0 : glide(((r % 4 ? 4 - c : c) * -1 + 2.6 + 2.4 * wave(t, 2, r * 0.17)) / 1.4 + 0.5))),
  columns: field((c, r, t) => (c % 2 ? 0 : (1 - part((t / 8 * (2 + c / 2) + c * 0.29) - r / 11)) ** 1.5)),
  clouds: field((c, r, t) => glide(1.9 * [[1, 2, 0, 1], [3, 6.2, 0.4, -1]].reduce((q, [x, y, ph, k]) => q + Math.exp(-(((c - x - 1.1 * k * wave(t, 1, ph)) / 2) ** 2) - ((r - y) / 1.6) ** 2), 0) - 0.42)),
};
// n — размер сетки рисунка, P — шаг клетки; sub — подпись варианта, foot — [слева, справа от положения v]
const BIG = { P: 4.55, w: 11, h: 11 };
const CONTROL = {
  theme: { title: 'Theme', sub: ['Night', 'Day'], art: ['moon', 'sun'], size: [BIG, BIG], foot: ['Sun', (v) => `${Math.round(-18 + 70 * v)}°`.replace('-', String.fromCharCode(8722))] },
  tone: { title: 'Tone', sub: ['Cold', 'Warm'], art: ['snow', 'tea'], size: [BIG, BIG], foot: ['Light', (v) => `${Math.round((6500 - 3800 * v) / 100) * 100} K`] },
  digits: { title: 'Digits', sub: ['Pixel', 'Slim'], art: ['dots', 'slim'], size: [{ P: 7, w: 5, h: 7 }, { P: 9.6, w: 4, h: 5 }], foot: ['Grid', (v) => (v < 0.5 ? '5 × 7' : '4 × 5')] },
  show: { title: 'Wall', sub: ['Everything', 'Clock only'], art: ['all', 'only'], size: [BIG, BIG], foot: ['Widgets', (v, ui) => String(Math.round((ui.count || 0) * (1 - v)))] },
  ground: { title: 'Background', sub: ['Wave', 'Scatter', 'Columns', 'Clouds'], art: ['wave', 'scatter', 'columns', 'clouds'], size: Array(4).fill({ P: 6, w: 5, h: 9 }), foot: ['Tap to play', (v) => `${Math.round(v) + 1} of 4`] },
};
export const CONTROLS = ['view', ...Object.keys(CONTROL)];
export const STEPS = Object.fromEntries(CONTROLS.map((n) => [n, n === 'view' ? 1 : CONTROL[n].sub.length - 1]));   // наибольшее положение плашки
const LEFT = KNOB.x0, WIDE = KNOB.x1 + KNOB.w - KNOB.x0;
/** Какой вариант стоит под точкой x карточки. */
export const optionAt = (n, x) => Math.max(0, Math.min(STEPS[n], Math.floor((x - LEFT) / (WIDE / (STEPS[n] + 1)))));

export const CONTROL_WIDGETS = Object.fromEntries(Object.entries(CONTROL).map(([name, C]) => {
  const n = C.sub.length, W = n === 2 ? KNOB.w : WIDE / n, step = (WIDE - W) / (n - 1), R = n === 2 ? KNOB.r : 15;
  return [name, {
    still(pen) {
      const { ctx } = pen; pen.head(C.title); ctx.fillStyle = INK.socket; ctx.beginPath(); ctx.roundRect(16.3, 64.9, 155.4, 72.2, 23); ctx.fill();
      pen.text(C.foot[0], 16.3, 176.8, 8.6, INK.dim);
    },
    live(pen, t, ui) {
      const { ctx } = pen, v = (ui.v && ui.v[name]) || 0, up = (ui.h && ui.h[name]) || 0, x = LEFT + step * v, { art } = C, my = KNOB.y + KNOB.h / 2;
      pen.text(C.sub[Math.round(v)], 16.3, 37.2, 8.6, INK.dim); pen.text(C.foot[1](v, ui), 170.5, 176.8, 8.6, INK.on, 'right');
      const cells = art.flatMap((key, i) => {
        const { P, w, h } = C.size[i], X = LEFT + step * i + W / 2;
        return DRAWN[key](t, glide(1 - Math.abs(v - i) * 1.6)).filter((q) => q[2] > 0.05).map(([c, r, s, a = 1, b = 1]) => [X + (c + (a - 1) / 2 - (w - 1) / 2) * P, my + (r + (b - 1) / 2 - (h - 1) / 2) * P, (a - 0.11) * P * s, (b - 0.11) * P * s]);
      });
      ctx.fillStyle = INK.grey; ctx.beginPath(); for (const [a, b, w, h] of cells) if (a < x - 2 || a > x + W + 2) ctx.roundRect(a - w / 2, b - h / 2, w, h, Math.min(w, h) * 0.3); ctx.fill();
      const [dx, dy] = pen.block(x, KNOB.y, W, KNOB.h, R, INK.red, INK.redEdge, 5 + up * 4);
      ctx.save(); ctx.beginPath(); ctx.roundRect(x + dx, KNOB.y + dy, W, KNOB.h, R); ctx.clip(); ctx.fillStyle = INK_ON_RED; ctx.beginPath();
      for (const [a, b, w, h] of cells) ctx.roundRect(a + dx - w / 2, b + dy - h / 2, w, h, Math.min(w, h) * 0.3);
      ctx.fill(); ctx.restore();
    },
  }];
}));
