// Виджеты вокруг часов: шаги, сон, пульс, фокус, погода, тренировки — с ролика, today — по картинке владельца,
// view — переключатель вида сцены (изометрия ↔ фронтально).
// Хореография, сетки, буквы и тайминги сняты по кадрам с ролика «Виджеты в стиле dot matrix»
// (youtube.com/shorts/qa45Hny8KxQ, петля 8 с). Наше — изометрия, плашки вместо точек, корпус и цвета часов.
//
// Всё рисуется в плоскости виджета одной матрицей. Подъём над плоскостью — сдвиг в ней: направление «вверх по
// картинке» в осях плоскости даёт камера (upU, upV), поэтому один и тот же код рисует оба вида.

import { easeEnter, easeExit } from './clock-tiles.js?v=38';
import { themed, INK_ON_RED } from './theme.js?v=38';
import { density, hair, sweep } from './camera.js?v=38';
import { line, glyph } from './strokefont.js?v=38';

export const LOOP = 8;          // длина петли ролика, с
export const BOX = { x: -5, w: 198, h: 198, r: 24 };  // корпус квадратный: на 5 шире рисунка с каждой стороны
export const CARD = { w: 188, h: 198, r: 24 };   // карточка в единицах ролика
export const INK = {
  on: '#e1e5ea', edge: '#696464', dim: '#7d7575', wall: '#373434', shade: '#201e1e', socket: '#1d1b1b', dot: '#2c2929',
  red: '#ff0602', redEdge: '#8a0a08', deep: '#730301', deepEdge: '#3d0201', grey: '#696464', greyEdge: '#373434',
};
const EDGE = { [INK.on]: INK.edge, [INK.red]: INK.redEdge, [INK.deep]: INK.deepEdge, [INK.grey]: INK.greyEdge };

/* ---------- Буквы 5 × 7 из ролика ---------- */
const FONT = {
  0: '.###.|#...#|#..##|#.#.#|##..#|#...#|.###.', 1: '..#..|.##..|..#..|..#..|..#..|..#..|.###.',
  2: '.###.|#...#|....#|...#.|..#..|.#...|#####', 3: '####.|....#|....#|.###.|....#|....#|####.',
  4: '...#.|..##.|.#.#.|#..#.|#####|...#.|...#.', 5: '#####|#....|####.|....#|....#|#...#|.###.',
  6: '..##.|.#...|#....|####.|#...#|#...#|.###.', 7: '#####|....#|...#.|..#..|.#...|.#...|.#...',
  D: '####.|#...#|#...#|#...#|#...#|#...#|####.', 8: '.###.|#...#|#...#|.###.|#...#|#...#|.###.', 9: '.###.|#...#|#...#|.####|....#|...#.|.##..',
};
const BITS = Object.fromEntries(Object.entries(FONT).map(([k, v]) => [k, v.split('|').map((r) => [...r].map((c) => c === '#'))]));
export const cellsOf = (d) => BITS[d].flatMap((row, r) => row.flatMap((on, c) => (on ? [[c, r]] : [])));
const lit = (text, c, r) => { const i = Math.floor(c / 6), k = c % 6; return k < 5 && i < text.length && BITS[text[i]][r][k]; };

const clamp = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const mix = (a, b, p) => a + (b - a) * p;
// постоянная «случайность»: петля обязана повторяться один в один
const rnd = (a, b = 0, c = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };

/* ---------- Рисование одного виджета ---------- */
const soft = (p) => { p = Math.min(1, Math.max(0, p)); return p * p * (3 - 2 * p); };
export class Pen {
  constructor(ctx, cam) { this.ctx = ctx; this.cam = cam; this.groups = new Map(); }
  // плашка: центр, размер, цвет; z — подъём, su/sv — сжатие по осям, a — прозрачность
  plate(x, y, size, color, { z = 0, su = 1, sv = 1, a = 1 } = {}) {
    if (a <= 0.02 || su <= 0.03 || sv <= 0.03) return;
    const q = Math.round(a * 12) / 12, key = color + q;
    let g = this.groups.get(key); if (!g) this.groups.set(key, (g = { color, a: q, list: [] }));
    const { cam } = this, up = z * cam.lift;
    g.list.push([x + up * cam.upU, y + up * cam.upV, size * su / 2, size * sv / 2, size * 0.1 * cam.zy + up]);
  }
  flush() {
    const { ctx } = this;
    for (const g of this.groups.values()) {
      ctx.globalAlpha = g.a;
      ctx.fillStyle = EDGE[g.color] || INK.edge;
      ctx.beginPath();
      for (const [x, y, w, h, t] of g.list) if (t > 0.01) sweep(ctx, this.cam, x - w, y - h, 2 * w, 2 * h, Math.min(w, h) * 0.6, t);
      ctx.fill();
      ctx.fillStyle = g.color; ctx.beginPath();
      for (const [x, y, w, h] of g.list) ctx.roundRect(x - w, y - h, 2 * w, 2 * h, Math.min(w, h) * 0.6);
      ctx.fill();
    }
    ctx.globalAlpha = 1; this.groups.clear();
  }
  // большая плашка: верх на высоте z над экраном, боковина depth; возвращает сдвиг верха — по нему кладётся содержимое
  block(x, y, w, h, r, color, edge, z) {
    const { ctx, cam } = this, up = z * cam.zy, dx = up * cam.upU, dy = up * cam.upV;
    if (up > 0.01) { ctx.fillStyle = edge; ctx.beginPath(); sweep(ctx, cam, x + dx, y + dy, w, h, r, up); ctx.fill(); }
    ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x + dx, y + dy, w, h, r); ctx.fill();
    return [dx, dy];
  }
  sockets(x0, y0, px, py, cols, rows, size, color = INK.socket) {
    const { ctx } = this; ctx.fillStyle = color; ctx.beginPath();
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) ctx.roundRect(x0 + c * px - size / 2, y0 + r * py - size / 2, size, size, size * 0.3);
    ctx.fill();
  }
  text(s, x, y, size, color, align = 'left') {
    const { ctx } = this; ctx.font = `500 ${size}px Onest, "Helvetica Neue", Arial, sans-serif`; ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(s, x, y);
  }
  head(title, sub) { this.text(title, 16.3, 24.8, 10, INK.on); if (sub) this.text(sub, 16.3, 37.2, 8.6, INK.dim); }
  foot(left, right) { if (left) this.text(left, 16.3, 176.8, 8.6, INK.dim); if (right) this.text(right, 170.5, 176.8, 8.6, INK.on, 'right'); }
}

// переворот диска: 0 — гнездо, 1 — плашка; посередине диск стоит ребром и приподнят
function flip(pen, x, y, size, color, p) {
  if (p <= 0) return;
  if (p >= 1) { pen.plate(x, y, size, color); return; }
  const turn = Math.cos(Math.PI * p);
  pen.plate(x, y, size, turn > 0 ? INK.shade : color, { su: Math.max(Math.abs(turn), 0.08), z: Math.sin(Math.PI * p) * 3.4 });
}

/* ---------- Виджеты ---------- */
// t — секунды внутри петли; still(pen) — то, что не меняется, live(pen, t) — остальное

const FLIP = 0.20;
const steps = (() => {
  const X = 20, Y = 57, P = 6.68, Q = 6.72, CY = 121.5, S = 5.9;
  const A = '8412', B = '8690', barsA = [1, 3, 2, 1, 2, 4, 3, 1, 1, 2, 3, 2, 1], barsB = [1, 3, 2, 1, 2, 4, 3, 1, 1, 2, 3, 2, 4, 3, 1];
  const bar = (b, c, r) => c >= 6 && c < 6 + b.length && 5 - r < b[c - 6];
  // включилась в start, поменялась в swap, погасла в end; волна идёт по столбцам слева направо
  const cell = (pen, t, x, y, color, a, b, c, lag) => {
    const on = 0.52 + lag + c * 0.023, swap = 3.62 + lag * 0.8 + c * 0.021, off = 6.62 + lag * 0.6 + c * 0.024;
    let p = 0;
    if (t >= off) p = b ? 1 - easeExit((t - off) / FLIP) : 0;
    else if (t >= swap) p = a === b ? (a ? 1 : 0) : b ? easeEnter((t - swap) / FLIP) : 1 - easeExit((t - swap) / FLIP);
    else if (a) p = easeEnter((t - on) / FLIP);
    flip(pen, x, y, S, color, p);
  };
  return {
    still(pen) { pen.sockets(X, Y, P, Q, 23, 7, S); pen.sockets(X, CY, P, 6.7, 23, 6, S); pen.head('Steps', 'Thursday'); pen.foot('of 10 000'); },
    live(pen, t) {
      for (let c = 0; c < 23; c++) {
        for (let r = 0; r < 7; r++) cell(pen, t, X + c * P, Y + r * Q, INK.on, lit(A, c, r), lit(B, c, r), c, 0);
        for (let r = 0; r < 6; r++) cell(pen, t, X + c * P, CY + r * 6.7, INK.red, bar(barsA, c, r), bar(barsB, c, r), c, 0.14);
      }
      pen.foot('', t >= 3.6 && t < 6.7 ? '87%' : '84%');
    },
  };
})();

const sleep = (() => {
  const X = [19, 60.7, 102.2, 143.8], Y = 57, P = 5.95, Q = 6, ROWS = 19, S = 5.1, FALL = 0.46;
  const bars = [['Deep', 7, INK.red, 0.27], ['Light', 17, INK.on, 0.137], ['REM', 10, INK.deep, 0.205], ['Awake', 3, INK.grey, 0.30]];
  return {
    still(pen) {
      X.forEach((x) => pen.sockets(x, Y, P, Q, 5, ROWS, 1.7, INK.dot));
      pen.head('Sleep', '7h 42m'); bars.forEach(([n], i) => pen.text(n, X[i] + 2 * P, 176.8, 8.6, INK.dim, 'center'));
    },
    live(pen, t) {
      bars.forEach(([, height, color, rate], i) => {
        for (let r = 0; r < height; r++) for (let c = 0; c < 5; c++) {
          const row = ROWS - 1 - r, drop = 0.36 + r * rate + rnd(i, r, c) * rate * 1.3, out = 6.46 + r * 0.032 + rnd(c, i, r) * 0.12;
          if (t < drop) continue;
          let y = Y + row * Q, z = 0;
          // точка падает с верхнего края, разгоняясь, и ложится на свою; в конце так же проваливается вниз
          if (t < out) { const p = clamp((t - drop) / (FALL * Math.sqrt((row + 1) / ROWS))); y = mix(Y - Q * 0.4, y, p * p); z = p < 1 ? 2.2 : 0; }
          else { const d = t - out; y += 0.5 * 900 * d * d; if (y > Y + (ROWS - 0.4) * Q) continue; }
          pen.plate(X[i] + c * P, y, S, color, { z });
        }
      });
    },
  };
})();

const heart = (() => {
  const X = 18.6, Y = 100, P = 5.34, Q = 5.36, S = 4.5, PERIOD = 4, COLS = 29;
  // столбцы кардиограммы: [верхний ряд, нижний ряд]
  const wave = [[9, 9], [8, 9], [3, 10], [7, 11], [7, 9], [9, 9], [9, 9], [8, 9], [3, 10], [7, 9], [7, 9], [9, 9], [9, 9], [8, 9], [1, 10], [7, 9], [7, 9], [8, 9], [9, 9], [8, 9], [5, 11], [7, 9], [7, 9], [8, 9], [9, 9], [8, 9], [1, 10], [7, 9], [8, 9]];
  const beats = [2, 8, 14, 20, 26], bpm = ['72', '74', '73', '71', '72', '75', '74', '72', '71', '73'];
  return {
    still(pen) {
      pen.sockets(X, Y, P, Q, COLS, 13, 1.6, INK.dot); pen.head('Heart rate', 'Resting'); pen.foot('Last 30 s', 'Normal');
      pen.text('BPM', 70.7, 80, 8.6, INK.dim); pen.text('↑ 142  ↓ 51', 170.5, 80, 8.6, INK.dim, 'right');
    },
    live(pen, t) {
      const pos = (t / PERIOD % 1) * COLS;
      const each = (put) => {
        for (let c = 0; c < COLS; c++) {
          const age = ((pos - c) % COLS + COLS) % COLS;      // сколько столбцов назад прошёл луч
          for (let r = wave[c][0]; r <= wave[c][1]; r++) put(X + c * P, Y + r * Q, age, Math.exp(-age / 3.2));
        }
      };
      // три слоя по порядку: след, свечение, голова луча — голову ничто не перекрывает
      each((x, y, age) => pen.plate(x, y, S, INK.deep, { a: 0.42 + 0.58 * Math.exp(-age / 11) })); pen.flush();
      each((x, y, age, glow) => { if (glow > 0.04 && age >= 1.6) pen.plate(x, y, S, INK.red, { a: clamp(glow * 1.7), z: glow * 3 }); }); pen.flush();
      each((x, y, age, glow) => { if (age < 1.6) pen.plate(x, y, S, INK.on, { z: glow * 3 }); });
      let k = 9;                                               // число меняется перед каждым ударом
      for (let n = 0; n < 10; n++) if (t >= Math.floor(n / 5) * PERIOD + beats[n % 5] / COLS * PERIOD - 0.28) k = n;
      const at = (n) => Math.floor(n / 5) * PERIOD + beats[n % 5] / COLS * PERIOD - 0.28, age = (t - at(k) + 2 * PERIOD) % (2 * PERIOD), p = soft(age / 0.3), A = bpm[(k + 9) % 10], B = bpm[k], beat = Math.exp(-(((age - 0.36) / 0.16) ** 2));   // удар подкрашивает число
      const cell = (color, more) => { for (let r = 0; r < 7; r++) for (let c = 0; c < 11; c++) { const a = lit(A, c, r), b = lit(B, c, r), z = a && b ? 1 : a ? 1 - p : b ? p : 0; if (z > 0.05) pen.plate(18.6 + c * 4.15, 56 + r * 4.15, 3.6 * z, color, more); } };
      cell(INK.on); if (beat > 0.04) { pen.flush(); cell(INK.red, { a: beat }); }
    },
  };
})();

const focus = (() => {
  const T0 = 0.408, RATE = 321.6, TOTAL = 1800;                 // ход таймера: столько его секунд за секунду ролика
  const X = 22.9, Y = 115.3, P = 15.67, Q = 15.9, S = 13.4;
  const at = { 0: 0, 1: 6, 3: 14, 4: 20 };
  return {
    still(pen) { pen.sockets(X, Y, P, Q, 10, 3, 4.2, INK.dot); pen.head('Focus', 'Session 2 of 4'); pen.foot('Deep work', '30 min'); },
    live(pen, t) {
      const gone = t < 6.55 ? Math.min(Math.max((t - T0) * RATE, 0), TOTAL) : 0, beat = RATE / 7, turn = gone / beat, say = (g) => { const left = Math.ceil(TOTAL - Math.min(g, TOTAL)); return String(Math.floor(left / 60)).padStart(2, '0') + ':' + String(left % 60).padStart(2, '0'); };
      const s = say(Math.floor(turn) * beat), then = say(Math.floor(turn + 1) * beat);   // семь отсчётов в секунду, цифры перетекают
      const p = t < 6.45 ? soft((turn % 1 - 0.2) / 0.8) : soft((t - 6.45) / 0.55), was = '00:00';            // время вышло — нули перетекают в новую половину часа
      for (const i in at) { const from = t < 6.45 ? s[i] : was[i], to = t < 6.45 ? then[i] : '30:00'[i]; for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) { const a = lit(from, c, r), b = lit(to, c, r), z = a && b ? 1 : a ? 1 - p : b ? p : 0; if (z > 0.05) pen.plate(19 + (c + at[i]) * 5.31, 57 + r * 5.42, 4.7 * z, INK.on); } }
      for (const r of [2, 4]) pen.plate(19 + 12.45 * 5.31, 57 + r * 5.42, 4.7, INK.on);
      for (let n = 0; n < 30; n++) {
        const row = Math.floor(n / 10), c = n % 10, x = X + c * P, y = Y + row * Q;
        if (t < 6.55) {
          const p = clamp(gone / 60 - n);                      // блок = минута: текущий краснеет и оседает вниз
          if (p >= 1) continue;
          pen.plate(x, y + S * p / 2, S, p > 0 ? INK.red : INK.on, { sv: 1 - p });
        } else {                                               // набирается обратно снизу вверх, волной справа
          const e = easeEnter((t - 6.62 - (2 - row) * 0.17 - (9 - c) * 0.022) / 0.42);
          pen.plate(x, y, S, INK.on, { a: e, z: -(1 - e) * 5 });
        }
      }
    },
  };
})();

const weather = (() => {
  const X = 20, Y = 57.5, P = 7.25, Q = 7.3, S = 6.3;
  const ring = [[6, 0], [7, 0], [8, 0], [6, 1], [8, 1], [6, 2], [7, 2], [8, 2]];
  const four = [...cellsOf(4), ...ring], seven = [...cellsOf(7), ...ring];
  // пары точек: каждая едет в своё место новой цифры; лишние точки четвёрки гаснут по пути
  const by = (k) => (a, b) => a[0] * k + a[1] - (b[0] * k + b[1]);
  const from = [...four].sort(by(1.7)), to = [...seven].sort(by(1.7)), extra = from.length - to.length;
  const pairs = []; for (let i = 0, j = 0, skip = 0; i < from.length; i++) {
    if (skip < extra && i % Math.floor(from.length / extra) === 2) { pairs.push([from[i], null]); skip++; } else pairs.push([from[i], to[j++]]);
  }
  const wind = [[2.5, 7, INK.grey], [3.75, 1, INK.red], [5, 9, INK.grey]];   // клеток в секунду, фаза, цвет
  return {
    still(pen) { pen.sockets(X, Y, P, Q, 9, 7, 1.8, INK.dot); pen.head('Weather'); pen.foot('Wind 6 m/s'); },
    live(pen, t) {
      const warm = t >= 1.5 && t < 5.3;
      pairs.forEach(([a, b], i) => {
        const lag = rnd(i, 3) * 0.16, go = easeEnter((t - 1.32 - lag) / 0.5), back = easeExit((t - 5.08 - lag) / 0.5), p = go * (1 - back);
        const q = b || [a[0] + 1, a[1] + 0.6], hop = Math.sin(Math.PI * p) * 3;
        pen.plate(X + mix(a[0], q[0], p) * P, Y + mix(a[1], q[1], p) * Q, S, INK.on, { z: hop, a: b ? 1 : 1 - p, su: b ? 1 : 1 - p * 0.7, sv: b ? 1 : 1 - p * 0.7 });
      });
      wind.forEach(([v, phase, color], row) => {
        const shift = Math.floor(t * v + 1e-6);
        for (let c = 0; c < 39; c++) {
          if ((((c - shift - phase) % 10) + 10) % 10 >= 5) continue;
          pen.plate(18 + c * 4, 128 + row * 12, 2.9, color, { a: clamp(Math.min(c + 1, 39 - c) / 6) });
        }
      });
      pen.text(warm ? '18:00 · Light rain' : 'Now · Overcast', 16.3, 37.2, 8.6, INK.dim);
      pen.text(warm ? 'H 9°  L 3°' : 'H 6°  L 1°', 170.5, 62.5, 8.6, INK.dim, 'right');
      pen.foot('', warm ? 'Rain 70%' : 'Rain 20%');
    },
  };
})();

const training = (() => {
  const X = 27.2, Y = 96.5, P = 22.1, Q = 7.3, ROWS = 10, S = 5.7, plan = [10, 6, 9];
  const one = cellsOf(1), two = cellsOf(2);
  const fromOne = two.map((_, i) => one[Math.floor(i * one.length / two.length)]);
  return {
    still(pen) {
      for (let c = 0; c < 7; c++) pen.sockets(X + c * P, Y, 1, Q, 1, ROWS, 4.2);
      pen.head('Training', 'This week'); pen.text('day streak', 68.7, 80, 8.6, INK.dim);
      [...'MTWTFSS'].forEach((d, i) => pen.text(d, X + i * P, 176.8, 8.6, i === 3 ? INK.red : INK.dim, 'center'));
    },
    live(pen, t) {
      plan.forEach((h, c) => { for (let r = 0; r < h; r++) pen.plate(X + c * P, Y + (ROWS - 1 - r) * Q, S, INK.on); });
      for (let r = 0; r < ROWS; r++) {                         // сегодня: столбец набирается по плашке, потом сходит сверху
        const up = easeEnter((t - 1.28 - r * 0.125) / 0.26), down = easeExit((t - 6.86 - (ROWS - 1 - r) * 0.045) / 0.18), e = up * (1 - down);
        pen.plate(X + 3 * P, Y + (ROWS - 1 - r) * Q, S, INK.red, { a: e, su: mix(0.3, 1, e), sv: mix(0.3, 1, e), z: (1 - up) * 5 });
      }
      const p = easeEnter((t - 2.82) / 0.4) * (1 - easeExit((t - 7.2) / 0.4));
      const G = 4.15, x0 = 18.2, y0 = 56;
      for (const [c, r] of one) pen.plate(x0 + c * G, y0 + r * G, 3.6, INK.on);
      two.forEach(([c, r], i) => {                             // вторая цифра: точки единицы разъезжаются в двойку
        const [a, b] = fromOne[i];
        pen.plate(x0 + (6 + mix(a, c, p)) * G, y0 + mix(b, r, p) * G, 3.6, p > 0.5 ? INK.red : INK.on, { z: Math.sin(Math.PI * p) * 2.5 });
      });
    },
  };
})();

/* ---------- today: дата, время, сон, температура — по картинке владельца ---------- */
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const today = (() => {
  // Пропорции картинки: карточка 502 → 188, отсюда 0.3745. Мелкие подписи крупнее, чем там: иначе они не читаются.
  // Часы и минуты — точками, сетка та же, что у таймера Focus; секунды и подписи — тонкой линией.
  const X = 20.2, BLACK = INK_ON_RED, TOP = 43, P = 5.31, Q = 5.42, S = 4.7, DX = X + S / 2, DY = TOP + S / 2;
  const slots = [[0, 0], [6, 0], [14, 0], [20, 0], [155.6, 1], [162.2, 1]].map(([x, small]) => ({ x, small, now: null, old: null, t: -1e9 }));
  const small = (color, weight = 0.95) => ({ cap: 5.4, w: 3.6, step: 4.9, weight, color });
  const PLATE = { x: 14.2, y: 110, w: 159.6, h: 34, r: 8.4 }, TRACK = 127, T0 = 18.8, T1 = 170;
  const bars = [[28.1, 21, '10:32'], [86.2, 37.8, '03:32']];   // начало, длина, подпись
  const OUT = 520, IN = 560, AFTER = 140;                       // смена цифры — как у больших часов
  return {
    still(pen) {
      const { ctx } = pen;
      line(ctx, 'Sleep', X, 101.5, small(INK.on));
      const thin = { cap: 10.6, w: 5.7, step: 7.6, weight: 0.62, color: INK.on };
      line(ctx, '25', X, 176.8, thin); line(ctx, 'C', X + 23, 176.8, thin);
      ctx.beginPath(); ctx.arc(X + 18, 166.6, 1.5, 0, 7); ctx.stroke();
      // наушники с волной и Bluetooth
      ctx.lineWidth = 0.8; ctx.lineCap = 'round'; ctx.beginPath();
      const cx = 151, cy = 173.4;
      ctx.moveTo(cx - 2.7, cy + 1.4); ctx.lineTo(cx - 2.7, cy); ctx.arc(cx, cy, 2.7, Math.PI, 0); ctx.lineTo(cx + 2.7, cy + 1.4);
      for (const q of [4.6, 6.4]) { ctx.moveTo(cx - q * 0.77, cy - 1 - q * 0.64); ctx.arc(cx, cy - 1, q, -Math.PI * 0.78, -Math.PI * 0.22); }
      for (const d of [-1, 1]) { const x = cx + d * 2.7; ctx.moveTo(x, cy + 0.6); ctx.lineTo(x, cy + 3.2); ctx.lineTo(x + d * 1, cy + 2.6); ctx.lineTo(x + d * 1, cy + 1.2); ctx.closePath(); }
      ctx.moveTo(164.3, 170.2); ctx.lineTo(169, 174.6); ctx.lineTo(166.7, 176.8); ctx.lineTo(166.7, 168); ctx.lineTo(169, 170.2); ctx.lineTo(164.3, 174.6);
      ctx.stroke(); ctx.lineCap = 'butt';
    },
    live(pen, t) {
      const { ctx, cam } = pen, d = new Date(), ms = performance.now();
      line(ctx, `${DAYS[d.getDay()]} ${d.getDate()}`, X, 31.2, { cap: 7.6, w: 4.9, step: 6.5, weight: 1.35, color: INK.on });
      // время: старая цифра уходит вверх и тает, новая поднимается снизу
      const digits = [d.getHours(), d.getMinutes(), d.getSeconds()].flatMap((n) => [Math.floor(n / 10), n % 10]);
      ctx.strokeStyle = INK.on; ctx.lineJoin = 'round';
      slots.forEach((s, i) => {
        if (digits[i] !== s.now) { s.old = s.now; s.now = digits[i]; s.t = s.old == null ? -1e9 : ms; }
        const out = clamp((ms - s.t) / OUT), into = clamp((ms - s.t - AFTER) / IN);
        if (!s.small) {                                        // точки идут волной: слева направо, сверху вниз
          const dots = (n, shift) => { for (const [c, r] of cellsOf(n)) {
            const [z, a] = shift(c * 16 + r * 12), up = z * cam.lift;
            pen.plate(DX + (s.x + c) * P + up * cam.upU, DY + r * Q + up * cam.upV, S, INK.on, { a });
          } };
          const past = ms - s.t;
          if (past < OUT + 200) dots(s.old, (lag) => { const e = easeExit(clamp((past - lag) / OUT)); return [14 * e, 1 - e]; });
          dots(s.now, (lag) => { const e = easeEnter(clamp((past - lag - AFTER) / IN)); return [-12 * (1 - e), e]; });
          return;
        }
        const put = (n, z, a) => {
          if (a <= 0.01) return;
          const up = z * 0.42 * cam.lift; ctx.globalAlpha = a; ctx.lineWidth = 0.7; ctx.beginPath();
          glyph(ctx, n, s.x + up * cam.upU, TOP + up * cam.upV, 5.4, 10.4); ctx.stroke();
        };
        if (out < 1) put(s.old, 14 * easeExit(out), 1 - easeExit(out));
        const e = easeEnter(into); put(s.now, -12 * (1 - e), e);
      });
      ctx.globalAlpha = 1;
      for (const r of [2, 4]) pen.plate(DX + 12.45 * P, DY + r * Q, S, INK.on);
      pen.flush();
      // плашка сна: в начале петли фазы REM набираются слева направо, в конце сходят; длительность считает вместе с ними
      const grow = bars.map((_, i) => easeEnter((t - 0.5 - i * 0.55) / 0.9) * (1 - easeExit((t - 6.7 - i * 0.12) / 0.7)));
      const total = Math.round(512 * (grow[0] * bars[0][1] + grow[1] * bars[1][1]) / (bars[0][1] + bars[1][1]));
      const [bx, by] = pen.block(139.2, 94, 33, 9.6, 2.6, INK.red, INK.redEdge, 1.2);
      line(ctx, `${Math.floor(total / 60)}H ${String(total % 60).padStart(2, '0')}M`, 141.7 + bx, 101.5 + by, small(BLACK));
      const [dx, dy] = pen.block(PLATE.x, PLATE.y, PLATE.w, PLATE.h, PLATE.r, INK.red, INK.redEdge, 4);
      ctx.fillStyle = BLACK;
      for (let x = T0; x <= T1; x += 1.76) {
        if (bars.some(([b, len], i) => x > b - 1 && x < b + len * grow[i] + 0.6)) continue;
        ctx.beginPath(); ctx.roundRect(x + dx, TRACK - 1.1 + dy, 0.72, 2.2, 0.36); ctx.fill();
      }
      bars.forEach(([b, len, label], i) => {
        ctx.fillStyle = BLACK; ctx.beginPath(); ctx.roundRect(b + dx, TRACK - 0.95 + dy, len * grow[i], 1.9, 0.95); ctx.fill();
        line(ctx, label, b + dx, TRACK - 4 + dy, small(BLACK)); line(ctx, 'REM', b + dx, TRACK + 9.6 + dy, small(BLACK));
      });
    },
  };
})();

/* ---------- view: переключатель вида ---------- */
export const KNOB = { x0: 20.4, x1: 93.6, y: 69, w: 74, h: 64, r: 19 };
const viewSwitch = (() => {
  const LABELS = [['3', KNOB.x0], ['2', KNOB.x1]], P = 4.7;
  const cells = LABELS.flatMap(([n, x]) => [[n, 0], ['D', 6]].flatMap(([ch, off]) => cellsOf(ch).map(([c, r]) => [x + KNOB.w / 2 + (c + off - 5) * P, KNOB.y + KNOB.h / 2 + (r - 3) * P])));
  return {
    still(pen) {
      const { ctx } = pen;
      pen.head('View');
      ctx.fillStyle = INK.socket; ctx.beginPath(); ctx.roundRect(16.3, 64.9, 155.4, 72.2, 23); ctx.fill();
      pen.text('Tilt', 16.3, 176.8, 8.6, INK.dim);
    },
    live(pen, t, ui) {
      const { ctx, cam } = pen, x = mix(KNOB.x0, KNOB.x1, cam.p);
      pen.text(cam.p < 0.5 ? 'Isometric' : 'Front', 16.3, 37.2, 8.6, INK.dim);
      pen.text(`${Math.round(cam.angle)}°`, 170.5, 176.8, 8.6, INK.on, 'right');
      for (const [a, b] of cells) pen.plate(a, b, 4, INK.grey);
      pen.flush();
      const z = 5 + ui.hover * 4;
      const [dx, dy] = pen.block(x, KNOB.y, KNOB.w, KNOB.h, KNOB.r, ui.hover > 0.01 ? blend(INK.red, '#ff3b30', ui.hover) : INK.red, INK.redEdge, z);
      ctx.save(); ctx.beginPath(); ctx.roundRect(x + dx, KNOB.y + dy, KNOB.w, KNOB.h, KNOB.r); ctx.clip();
      ctx.fillStyle = INK_ON_RED; ctx.beginPath();
      for (const [a, b] of cells) ctx.roundRect(a + dx - 2.05, b + dy - 2.05, 4.1, 4.1, 1.25);
      ctx.fill(); ctx.restore();
    },
  };
})();
const blend = (a, b, q) => `rgb(${[1, 3, 5].map((i) => Math.round(mix(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), q))).join(',')})`;

export const WIDGETS = { steps, sleep, heart, focus, weather, training, today, view: viewSwitch };

/* ---------- Корпус виджета: как у телефона, только меньше ---------- */
export const BODY = { wall: 11, shade: 4, lift: 5.5, floor: 11, grow: 9 };
export function slab(ctx, cam, { w, h, r, face = '#000' } = CARD) {
  const { zy, upU, upV } = cam;
  const box = (z, g = 0) => { ctx.beginPath(); ctx.roundRect(-g + z * zy * upU, -g + z * zy * upV, w + 2 * g, h + 2 * g, r + g); };
  const prism = (t, color) => { if (t * zy < 0.01) return; ctx.fillStyle = color; ctx.beginPath(); sweep(ctx, cam, 0, 0, w, h, r, t * zy); ctx.fill(); };
  const line = () => hair(ctx, 0.62); ctx.strokeStyle = INK.edge;
  for (const d of [0, 5]) { box(-(BODY.wall + BODY.floor + d), BODY.grow); line(); }     // контуры на полу
  prism(BODY.wall + BODY.shade, INK.shade); prism(BODY.wall, INK.wall);
  box(0); ctx.fillStyle = face; ctx.fill(); if (face !== '#000') return;                         // светлой и красной плашке край не нужен
  ctx.strokeStyle = INK.dim; line();
  box(BODY.lift); line();                                                                 // линия над экраном
}

/* ---------- Монтаж ---------- */
/**
 * state() → { cam, ox, oy, k, list, ui } — камера и раскладка; новый объект — новый кадр фона.
 * list: [имя, [u, v, s]] — левый верхний угол виджета в плоскости экрана часов и масштаб.
 * under(ctx, state, dpr) рисует то, что под виджетами: телефон и карточки.
 */
export function mountWidgets(container, { state, under, over, extra = {} }) {
  const ALL = { ...WIDGETS, ...extra };
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none';
  container.appendChild(canvas);
  const ctx = themed(canvas.getContext('2d')), back = document.createElement('canvas'), bctx = themed(back.getContext('2d'));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let dpr = 1, visible = true, frozen = null, raf = 0, drawn = null, second = -1;
  const t0 = performance.now();
  const time = () => (frozen != null ? frozen : reduced ? 5 : ((performance.now() - t0) / 1000) % LOOP);
  const seat = (c, w, [u, v, s]) => {
    const { cam } = w, k = w.k * dpr;
    c.setTransform(cam.ux * s * k, cam.uy * s * k, cam.vx * s * k, cam.vy * s * k,
      dpr * w.ox + k * (u * cam.ux + v * cam.vx), dpr * w.oy + k * (u * cam.uy + v * cam.vy));
  };
  function draw() {
    const w = state(), t = time();
    if (w !== drawn) {
      drawn = w;
      bctx.setTransform(1, 0, 0, 1, 0, 0); bctx.clearRect(0, 0, back.width, back.height);
      if (under) under(bctx, w, dpr, seat);
      for (const [n, q] of w.list) { seat(bctx, w, q); for (const p of ALL[n].plates || [BOX]) { bctx.save(); bctx.translate(p.x || 0, p.y || 0); slab(bctx, w.cam, p); bctx.restore(); } ALL[n].still(new Pen(bctx, w.cam)); }
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.drawImage(back, 0, 0);
    const pen = new Pen(ctx, w.cam);
    for (const [n, q] of w.list) { seat(ctx, w, q); ALL[n].live(pen, t, w.ui); pen.flush(); }
    if (over) over(ctx, w, dpr, seat);
  }
  function resize() {
    const r = container.getBoundingClientRect(); dpr = density(r.width, r.height); ctx.px = bctx.px = dpr;
    if (r.width < 1) return;
    canvas.width = back.width = Math.round(r.width * dpr); canvas.height = back.height = Math.round(r.height * dpr);
    drawn = null; draw();
  }
  const loop = () => {
    raf = requestAnimationFrame(loop);
    if (!visible) return;
    const s = Math.floor(Date.now() / 1000), still = reduced || frozen != null;
    if (!still || s !== second || state() !== drawn) { second = s; draw(); }
  };
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }); io.observe(container);
  document.fonts.load('500 10px Onest').then(() => { drawn = null; draw(); }, () => {});
  raf = requestAnimationFrame(loop);
  return {
    resize,
    /** Перерисовать всё: сменилась тема. */
    repaint() { drawn = null; draw(); },
    /** Отладка: остановить петлю на секунде t (null — пустить). */
    freeze(t) { frozen = t; draw(); },
    time, canvas,
    destroy() { cancelAnimationFrame(raf); io.disconnect(); canvas.remove(); },
  };
}
