// Дизайн-система плиток: токены, пиксель, элементы, раскладки и сборщик. Витрина — system.html, готовые плитки — tiles.js.
//
// Закон: в плитке один крупный объект из пикселей, всё остальное — небольшой обычный текст и цифры. Из пикселей сделан
// либо рисунок, либо число, но не оба сразу. Числа ниже сняты с готовых 104 плиток, а не придуманы.
import { INK, LOOP, cellsOf } from './widgets.js?v=38';
import { keys, wave, clamp, mix, rnd } from './cards.js?v=38';
import { theme, tint, INK_ON_RED } from './theme.js?v=38';
import { MID } from './screens.js?v=38';
import { easeEnter, easeExit } from './clock-tiles.js?v=38';
export { INK, LOOP, keys, wave, clamp, mix, rnd, theme, INK_ON_RED, easeEnter, easeExit };

/* ---------- Токены ---------- */
export const TAU = Math.PI * 2, H = 198, Q = 89, STEP = 109, R = 22, PAD = 18;   // сторона плитки, половинка, шаг половинок, скругление, поле
export const FILL = 0.9, ROUND = 0.3;                      // пиксель занимает 0.9 клетки, скругление 0.3 его стороны
export const SIZES = [11, 14, 18, 24, 34];                 // кегли подписей и малых цифр, Onest Medium
export const FACE = { k: '#000', w: INK.on, r: INK.red }, INKS = { k: INK.on, w: '#000', r: INK_ON_RED };
// роли цвета на каждом корпусе: on — рисунок, dim — погашенный пиксель, soft — вторая строка, hot — один акцент
export const ROLE = {
  k: { on: [INK.on, 1], dim: [INK.wall, 1], soft: [INK.dim, 1], hot: [INK.red, 1] },
  w: { on: ['#000', 1], dim: ['#000', 0.16], soft: ['#000', 0.55], hot: [INK.red, 1] },
  r: { on: [INK_ON_RED, 1], dim: [INK_ON_RED, 0.2], soft: [INK_ON_RED, 0.7], hot: [INK_ON_RED, 1] },
};
export const sq = (x, y, tone = 'k', w = H, h = H, r = R) => ({ x, y, w, h, r, tone }), disc = (x, y, tone = 'k', d = Q) => sq(x, y, tone, d, d, d / 2), pill = (y, tone = 'k') => sq(0, y, tone, H, Q, Q / 2);
export const enter = (t, a, d = 0.5) => easeEnter(clamp((t - a) / d)), leave = (t, a, d = 0.5) => easeExit(clamp((t - a) / d)), during = (t, a, b, d = 0.85) => enter(t, a, d) * (1 - leave(t, b, d));

/* ---------- Буквы и значки ---------- */
const MORE = { F: '#####|#....|#....|####.|#....|#....|#....', J: '..###|...#.|...#.|...#.|...#.|#..#.|.##..', K: '#...#|#..#.|#.#..|##...|#.#..|#..#.|#...#', Q: '.###.|#...#|#...#|#...#|#.#.#|#..#.|.##.#', Z: '#####|....#|...#.|..#..|.#...|#....|#####',
  '%': '##..#|##..#|...#.|..#..|.#...|#..##|#..##', ':': '.|#|.|.|.|#|.', '·': '.|.|.|#|.|.|.', '$': '..#..|.####|#.#..|.###.|..#.#|####.|..#..' };
export const LETTER = {}; for (const [k, v] of [...Object.entries(MID), ...Object.entries(MORE).map(([k, v]) => [k, v.split('|')])]) LETTER[k] = { w: v[0].length, cells: v.flatMap((r, y) => [...r].flatMap((c, x) => (c === '#' ? [[x, y]] : []))) };
for (let d = 0; d < 10; d++) LETTER[d] = { w: 5, cells: cellsOf(d) };
LETTER[' '] = { w: 2, cells: [] }; LETTER['|'] = { w: 1, cells: [] };                    // «|» — погасшее двоеточие
export const bits = (s) => s.split('|').flatMap((r, y) => [...r].flatMap((c, x) => (c === '#' ? [[x, y]] : [])));
export const ICON = Object.fromEntries(Object.entries({
  plane: '.....#.....|.....#.....|....###....|....###....|..#######..|###########|##..###..##|.....#.....|....###....|...#####...|.....#.....',
  home: '.....#.....|....#.#....|...#...#...|..#.....#..|.#.......#.|.#.......#.|.#..###..#.|.#..#.#..#.|.#..#.#..#.|.###...###.|...........',
  cam: '...........|...........|.#######...|.#.....#..#|.#.....#.##|.#.....####|.#.....#.##|.#.....#..#|.#######...|...........|...........',
  turn: '....###....|...#...#.#.|..#.....##.|.#.....###.|.#.........|.#.......#.|.........#.|.###.....#.|.##.....#..|.#.#...#...|....###....',
  pin: '...#####...|..#.....#..|.#...#...#.|.#..###..#.|.#...#...#.|..#.....#..|..#.....#..|...#...#...|....#.#....|.....#.....|...........',
  caption: '...........|###########|#.........#|#.........#|#.........#|#.........#|#.........#|#.........#|###########|...........|...........',
  qr: '####.#.####|#..#..##..#|#..#.#.#..#|####..#####|.....##....|#.##.#.#.##|.#..##..#..|####.#.##.#|#..#..#..#.|#..#.##.###|####..#.#.#',
  wallet: '...........|.#########.|###########|#.........#|###########|##.......##|###.....###|#####.#####|###########|.#########.|...........',
  mic: '....###....|...#####...|...#####...|...#####...|...#####...|.#.#####.#.|.#..###..#.|..#.....#..|...#####...|.....#.....|...#####...',
  phone: '...........|...........|..#######..|.#########.|###########|####...####|###.....###|###.....###|...........|...........|...........',
  mail: '...........|###########|##.......##|#.#.....#.#|#..#...#..#|#...#.#...#|#....#....#|#.........#|###########|...........|...........',
  lock: '...#####...|..##...##..|..#.....#..|..#.....#..|.#########.|.#########.|.####.####.|.####.####.|.#########.|.#########.|...........',
  cloud: '..........###...|.........#####..|...###..#######.|..#####.########|.###############|################|################|.##############.|..############..',
  fuel: '.#####.....|.#...#.##..|.#...#..##.|.#...#...#.|.#####...#.|.#####.###.|.#####.#.#.|.#####.#.#.|.#####.###.|.#####.....|#######....',
  drop: '.....#.....|.....#.....|....###....|....###....|...#####...|..#######..|..#######..|.#########.|..#######..|..#######..|....###....',
  heart: '...........|..##...##..|.####.####.|###########|###########|###########|.#########.|..#######..|...#####...|....###....|.....#.....',
  bolt: '......###..|.....###...|....###....|...###.....|..########.|..########.|.....###...|....###....|...###.....|..###......|..#........',
  therm: '....###....|....#.#....|....#.#....|....###....|....###....|....###....|...#####...|..#######..|..#######..|..#######..|...#####...',
  bell: '.....#.....|....###....|...#####...|..#######..|..#######..|..#######..|..#######..|.#########.|###########|...........|....###....',
  gear: '....###....|....###....|.....#.....|.....#.....|.....#.....|.....#.....|..#..#..#..|.#########.|####.#.####|####...####|.##.....##.',
  prop: '.....#.....|....##.....|....##.....|.##.##...##|.#########.|...#####...|.#########.|##...##.##.|.....##....|.....##....|.....#.....',
  leaf: '.......####|.....######|....#######|...########|..#########|..########.|.#########.|.########..|.#######...|##.###.....|#..........',
  bulb: '...#####...|..#######..|.#########.|.#########.|.#########.|..#######..|..#######..|...#####...|...........|...#####...|....###....',
  key: '..####.....|.##..##....|##....##...|##....#####|##....#####|##....##.##|.##..##..##|..####.....|...........|...........|...........',
  coin: '...#####...|..#######..|.####.####.|####...####|###.#######|####...####|#######.###|####...####|.####.####.|..#######..|...#####...',
  shoe: '...........|...........|##.........|###...#....|####.###...|########...|#########..|###########|###########|...........|###########',
  music: '....#######|....#######|....#.....#|....#.....#|....#.....#|....#.....#|.####..####|#####.#####|#####.#####|.###...###.|...........',
  rocket: '.....#.....|....###....|...#####...|...##.##...|...##.##...|...#####...|..#######..|.#########.|.##.###.##.|.#..###..#.|.....#.....',
  puff: '......##..|..##.####.|.#########|##########|.########.',
  bud: '...####..|..######.|.###..###|###.##.##|###.##.##|.###..###|..######.|....###..|....###..|....###..|....###..|....###..|....###..|....###..',
}).map(([k, v]) => [k, bits(v)]));
export const MAN = ['...##.|...##.|..###.|.####.|#.##.#|..##..|..###.|.#..#.|#...#.', '...##.|...##.|..##..|..###.|.###..|..##..|..##..|..#.#.|.##.#.', '...##.|...##.|..###.|..####|.#.##.|..##..|..##..|...##.|..#.##', '...##.|...##.|..##..|.####.|..##.#|..##..|..##..|.#..#.|.#..##'].map(bits);

/* ---------- Время ---------- */
let stamp = -1; const cache = {};
export function clock(tz = '') {                                  // [часы, минуты, до полудня?, день недели, день, месяц]
  const s = Math.floor(Date.now() / 1000); if (s !== stamp) { stamp = s; for (const k in cache) delete cache[k]; }
  if (cache[tz]) return cache[tz];
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz || undefined, hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'long', day: 'numeric', month: 'short' }).formatToParts(new Date()).map((q) => [q.type, q.value]));
  return (cache[tz] = [p.hour, p.minute, +p.hour < 12 ? 'AM' : 'PM', p.weekday, +p.day, p.month]);
}
export const LON = 'Europe/London', two = (n) => String(n).padStart(2, '0');

export const sec = () => Date.now() / 1000;
export const tick = () => { const s = sec() % 60; return (Math.floor(s) - 1 + easeEnter((s % 1) / 0.4)) / 60; };
export const turnH = (tz) => { const [h, m] = clock(tz); return ((h % 12) + m / 60) / 12; }, turnM = (tz) => (+clock(tz)[1] + (sec() % 60) / 60) / 60;

/* ---------- Растр: круг, кольцо, веер в клетках ---------- */
const memo = new Map(), once = (k, fn) => { let v = memo.get(k); if (!v) { if (memo.size > 900) memo.clear(); memo.set(k, (v = fn())); } return v; };
/** Круг из n клеток в поперечнике, середина в (0, 0). */
export const discCells = (n) => once('d' + n, () => { const o = [], h = (n - 1) / 2; for (let r = -h; r <= h; r++) for (let c = -h; c <= h; c++) if (Math.hypot(c, r) < n / 2 + 0.02 && !(n === 3 && c && r)) o.push([c, r]); return o; });
/** Кольцо радиусом R клеток; клетки идут по часовой стрелке от верха, третье число — доля круга. */
export const ringCells = (R) => once('r' + R, () => { const o = [], n = Math.ceil(R + 1); for (let r = -n; r <= n; r++) for (let c = -n; c <= n; c++) if (Math.abs(Math.hypot(c, r) - R) < 0.5) o.push([c, r, (Math.atan2(c, -r) / TAU + 1) % 1]); return o.sort((a, b) => a[2] - b[2]); });
/** Веер Wi-Fi 13 × 11: точка и три дуги; третье число — номер дуги, (0, 0) — середина точки. */
export const FAN = '...#######...|.####...####.|##.........##|....#####....|..###...###..|..#.......#..|.....###.....|....##.##....|.............|.....###.....|.....###.....'.split('|').flatMap((q, r) => [...q].flatMap((v, c) => (v === '#' ? [[c - 6, r - 9.5, r < 3 ? 3 : r < 6 ? 2 : r < 8 ? 1 : 0]] : [])));

/* ---------- Перо ---------- */
// Всё круглое, кривое и наклонное ложится в клетки. Гладкой бывает только плашка: корпус, кнопка, карточка внутри плитки.
// Смена состояния пикселя длится SOFT секунд: доли состояний за последние мгновения складываются в цвет. Доля берётся чаще кадра,
// а кривая здесь мягкая с обоих концов: это цвет, не движение, и рывок по цвету виден как мигание.
const SOFT = 0.5, LAGS = 30;
const RGB = {}, rgb = (c) => (RGB[c] ||= (c.length === 4 ? [1, 2, 3].map((i) => c[i] + c[i]) : [1, 3, 5].map((i) => c.slice(i, i + 2))).map((h) => parseInt(h, 16)));
export const glide = (p) => { p = clamp(p); return p * p * (3 - 2 * p); };                  // мягкий порог для положения, не для времени
const LAG = Array.from({ length: LAGS }, (_, i) => [(i + 0.5) / LAGS * SOFT, glide((i + 1) / LAGS) - glide(i / LAGS)]);
/** Мигание двоеточия: разгорается и гаснет, а не щёлкает. */
export const blink = () => { const s = sec() % 1; return glide(s / 0.2) * (1 - glide((s - 0.55) / 0.25)); };
/** Горит с секунды a до секунды b через край петли: плавно зажигается и гаснет, шва нет. */
export const lit = (t, a, b, dur = 0.5) => { const s = (t - a + LOOP) % LOOP, w = b - a; return easeEnter(clamp(s / dur)) * (1 - easeExit(clamp((s - w) / dur))); };
/** Клетки строки цифр и букв, левый край в нуле. */
export const say = (str) => once('s' + str, () => { const o = []; let q = 0; for (const ch of str) { for (const [c, r] of LETTER[ch].cells) o.push([c + q, r]); q += LETTER[ch].w + 1; } o.w = q - 1; return o; });
const sets = new WeakMap(), setOf = (L) => { let v = sets.get(L); if (!v) sets.set(L, (v = new Set(L.map((q) => q[0] + ',' + q[1])))); return v; };
// Цифры стоят на равном шаге, иначе строка ёрзает, когда число меняется. Ширины меряются один раз, в долях кегля.
const rows = new Map(), lineup = (ctx, s, font) => {
  const key = font + s, had = rows.get(key); if (had) return had; const old = ctx.font; ctx.font = `${font} 100px Onest, "Helvetica Neue", Arial, sans-serif`; const W = (q) => ctx.measureText(q).width / 100, zero = Math.max(...'0689'.split('').map(W)), list = []; let x = 0;
  for (const q of s.match(/\d|\D+/g)) { if (q >= '0' && q <= '9') { list.push([q, x + (zero - W(q)) / 2]); x += zero; } else { list.push([q, x]); x += W(q); } }
  ctx.font = old; const v = { list, w: x }; if (document.fonts?.check('500 10px Onest') !== false) { if (rows.size > 4000) rows.clear(); rows.set(key, v); } return v;
};
export class Draw {
  constructor(pen, plates) { this.ctx = pen.ctx; this.p = plates; this.over = theme.light ? plates.map((q) => [q.x, q.y, q.x + q.w, q.y + q.h, q.tone === 'r']) : null; }
  // инверсия: чёрное становится светлым, но над красным остаётся чёрным — смотрим, что лежит под точкой (x, y)
  see(x0, y0, x1, y1, color, a) { if (this.over && a > 0.6) this.over.push([x0, y0, x1, y1, color === INK.red]); }
  ink(x, y, color) { if (this.over && color === '#000') for (let i = this.over.length - 1; i >= 0; i--) { const q = this.over[i]; if (x >= q[0] && x <= q[2] && y >= q[1] && y <= q[3]) return q[4] ? INK_ON_RED : color; } return color; }
  /** Пиксели: клетки [колонка, ряд] от точки (x, y) — середины клетки (0, 0). S — сторона пикселя. */
  dots(list, x, y, P, S, color, a = 1) {
    const { ctx } = this; if (a < 0.02 || !list.length) return; ctx.globalAlpha = a; ctx.fillStyle = this.ink(x + list[0][0] * P, y + list[0][1] * P, color); ctx.beginPath(); const h = S / 2;
    for (const [c, r] of list) ctx.roundRect(x + c * P - h, y + r * P - h, S, S, S * ROUND);
    ctx.fill(); ctx.globalAlpha = 1;
  }
  /** Пиксели ролью цвета: role = [цвет, прозрачность]; size(cell) — доля полного пикселя. */
  put(list, x, y, P, role, size = 1, a = 1) {
    const { ctx } = this; if (!list.length || a < 0.02) return; ctx.globalAlpha = role[1] * a; ctx.fillStyle = this.ink(x, y, role[0]); ctx.beginPath();
    for (const q of list) { const S = P * FILL * (typeof size === 'function' ? size(q) : size); if (S > 0.5) ctx.roundRect(x + q[0] * P - S / 2, y + q[1] * P - S / 2, S, S, S * ROUND); }
    ctx.fill(); ctx.globalAlpha = 1;
  }
  /** Пиксели на пути между состояниями: parts = [[роль, вес]…], вес пустоты гасит и сжимает. */
  blend(list, x, y, P, S, parts, size) {
    let A = 0, z = 0, W = 0; const C = [0, 0, 0];
    for (const [role, w] of parts) { W += w; if (!role) { z += 0.35 * w; continue; } const a = role[1] * w, q = rgb(tint(this.ink(x + list[0][0] * P, y + list[0][1] * P, role[0]))); A += a; z += (role[2] ?? 1) * w; for (let i = 0; i < 3; i++) C[i] += q[i] * a; }
    if (A < 0.02 * W) return; const { ctx } = this; ctx.globalAlpha = Math.min(1, A / W); ctx.fillStyle = `rgb(${C.map((v) => Math.round(v / A)).join(',')})`; ctx.beginPath();
    for (const q of list) { const s = S * z / W * (size ? size(q) : 1); if (s > 0.4) ctx.roundRect(x + q[0] * P - s / 2, y + q[1] * P - s / 2, s, s, s * ROUND); }
    ctx.fill(); ctx.globalAlpha = 1;
  }
  /**
   * Пиксели с состояниями, которые сменяются плавно. roles — {имя: [цвет, прозрачность, размер]}; val(t) — что показано в секунду t;
   * of(клетка, значение, t) → имя роли или null. В покое рисунок точный, а при смене пиксель переходит из цвета в цвет за SOFT секунд.
   */
  soft(cells, x, y, P, S, roles, t, val, of, size) {
    const H = []; for (const [lag, w] of LAG) { const s = (t + SOFT / 4 - lag + LOOP) % LOOP, v = val(s), l = H.at(-1); if (l && of.length < 3 && l[0] === v) l[2] += w; else H.push([v, s, w]); }
    const G = new Map(); for (const q of cells) { let key = ''; for (const h of H) key += (of(q, h[0], h[1]) || '') + ' '; const g = G.get(key); if (g) g.push(q); else G.set(key, [q]); }
    for (const [key, list] of G) { const w = {}; key.split(' ').slice(0, -1).forEach((n, i) => { w[n] = (w[n] || 0) + H[i][2]; }); this.blend(list, x, y, P, S, Object.entries(w).map(([n, v]) => [n ? roles[n] : null, v]), size); }
  }
  /** Поле с непрерывной величиной: fn(клетка) → [размер, доля акцента, доля погашенного]. Порогов нет, поэтому край едет, а не шагает. */
  glow(cells, x, y, P, R, fn) {
    const G = new Map(); for (const q of cells) { const [z, h = 0, m = 0] = fn(q); if (z < 0.06) continue; const k = Math.round(clamp(h) * 16) * 17 + Math.round(clamp(m) * 16), g = G.get(k), o = [q[0], q[1], z]; if (g) g.push(o); else G.set(k, [o]); }
    for (const [k, L] of G) { const h = Math.floor(k / 17) / 16, m = Math.min(1 - h, (k % 17) / 16); this.blend(L, x, y, P, P * FILL, [[R.on, 1 - h - m], [R.hot, h], [R.dim, m]].filter((q) => q[1] > 0.001), (q) => q[2]); }
  }
  /** Заполнение до уровня v: at(клетка) — где она на той же шкале, w — ширина мягкого края. Передний край горит акцентом, full — весь. */
  level(cells, x, y, P, R, v, at, { w = 1.5, full = 0, small = 1, k = 1 } = {}) {
    this.glow(cells, x, y, P, R, (q) => { const s = (v - at(q)) / w, on = glide(s + 0.5), hot = on * Math.max(full, 1 - glide((s - 0.4) / 1.6)); return [k * mix(small, 1, on) * (1 + 0.1 * hot * (1 - full)), hot, 1 - on]; });
  }
  /** Рисунок A перетекает в B, p от 0 до 1: общие пиксели стоят, лишние тают, новые вырастают из красного. lag — волна по диагонали. */
  morph(A, B, p, x, y, P, R, { heat = 1, lag = 0.5, k: z = 0.98 } = {}) {
    if (p <= 0 || A === B) { this.put(A, x, y, P, R.on, z); return; } if (p >= 1) { this.put(B, x, y, P, R.on, z); return; }
    const inA = setOf(A), inB = setOf(B), U = A.concat(B.filter((q) => !inA.has(q[0] + ',' + q[1]))), key = (q) => q[0] + q[1] * 0.6, K = U.map(key), lo = Math.min(...K), hi = Math.max(...K);
    this.glow(U, x, y, P, R, (q) => { const k = q[0] + ',' + q[1], e = glide(p * (1 + lag) - lag * (key(q) - lo) / (hi - lo || 1)), u = inA.has(k), v = inB.has(k); return [z * (u && v ? 1 - 0.12 * Math.sin(Math.PI * e) : u ? 1 - e : e), (u && v ? 0.35 : 1) * heat * Math.sin(Math.PI * e) ** 0.7, 0]; });
  }
  /** Кадры по кругу: f — номер кадра с дробью; половину кадра рисунок стоит, половину перетекает в следующий. */
  frames(list, f, x, y, P, role, z = 1) { const n = list.length, k = Math.floor(f), R = { on: role, hot: role, dim: role }; this.morph(list[((k % n) + n) % n], list[(((k + 1) % n) + n) % n], glide((f - k - 0.4) / 0.6), x, y, P, R, { heat: 0, lag: 0, k: z }); }
  /** Крупное число из пикселей: stops = [[секунда, строка]…]. Цифры не листаются, а перетекают из одной строки в другую. */
  turnover(t, stops, x, y, P, R, { align = 'left', dur = 0.9, heat = 1 } = {}) {
    const n = stops.length; let i = n - 1; while (i >= 0 && t < stops[i][0]) i--; const now = stops[(i + n) % n], was = stops[(i + n - 1 + n) % n], put = (str) => once('p' + align + str, () => { const L = say(str), o = align === 'left' ? 0 : align === 'right' ? -L.w + 1 : -(L.w - 1) / 2; const q = L.map(([c, r]) => [c + o, r]); q.w = L.w; return q; });
    const p = i < 0 ? 1 : clamp((t - now[0]) / dur); x += align === 'left' ? P / 2 : align === 'right' ? -P / 2 : 0; this.morph(put(was[1]), put(now[1]), p, x, y, P, R, { heat }); return mix(say(was[1]).w, say(now[1]).w, easeEnter(p)) * P;
  }
  /**
   * Запись звука вокруг (x, y): лента едет ровно, s — сколько столбиков проехало. У середины столбик вырастает, краснеет и остывает
   * до цвета записанного, к краям сходит на нет. amp(i) — громкость 0…1, M — высота в клетках, half — столбиков в сторону.
   */
  voice(x, y, P, half, M, s, amp, { on, hot, dim }) {
    for (let i = Math.floor(s - half - 1); i <= s + half + 1; i++) {
      const dx = i - s, edge = glide((half + 0.6 - Math.abs(dx)) / 2.6); if (edge < 0.05) continue;
      const rise = easeEnter(clamp((1 - dx) / 2.2)), h = M * amp(i) * mix(0.45, 1, rise) * (1 - 0.14 * glide((-dx - 1.5) / 4)), red = glide((0.8 - dx) / 0.7), cool = glide((-dx - 0.2) / 1.3), n = Math.ceil(h), L = [];
      for (let r = -n; r <= n; r++) L.push([dx, r]);
      this.blend(L, x, y, P, P * FILL, [[dim, 1 - red], [hot, red - cool], [on, cool]].filter((q) => q[1] > 0.001), ([, r]) => { const f = r ? clamp(h - Math.abs(r) + 1) : 1; return f < 0.28 ? 0 : edge * f; });
    }
  }
  span(s, P) { return [...s].reduce((q, c) => q + LETTER[c].w + 1, -1) * P; }
  word(s, x, y, P, color, { align = 'left', k = 0.88, n = 1e9, a = 1 } = {}) {   // x — левый край, y — центр верхнего ряда; n — сколько букв уже набрано
    if (align !== 'left') x -= align === 'right' ? this.span(s, P) : this.span(s, P) / 2; x += P / 2; const all = []; let q = 0, i = 0;
    for (const ch of s) { if (i++ >= n) break; const L = LETTER[ch]; for (const [c, r] of L.cells) all.push([c + q, r]); q += L.w + 1; }
    this.dots(all, x, y, P, P * k, color, a); return x + (q - 1.5) * P;
  }
  icon(name, x, y, P, color, a = 1) { this.dots(typeof name === 'string' ? ICON[name] : name, x - 5 * P, y - 5 * P, P, P * FILL, color, a); }
  text(s, x, y, size, color, align = 'left', a = 1, font = '500') {
    const { ctx } = this; if (a < 0.02) return; ctx.globalAlpha = a; ctx.font = `${font} ${size}px Onest, "Helvetica Neue", Arial, sans-serif`; ctx.fillStyle = this.ink(x + (align === 'left' ? size * 0.4 : align === 'right' ? -size * 0.4 : 0), y - size * 0.35, color);
    if (!/\d/.test(s)) { ctx.textAlign = align; ctx.fillText(s, x, y); ctx.globalAlpha = 1; return; }
    const { list, w } = lineup(ctx, String(s), font), o = x - (align === 'left' ? 0 : align === 'right' ? w * size : w * size / 2); ctx.textAlign = 'left'; for (const [q, dx] of list) ctx.fillText(q, o + dx * size, y); ctx.globalAlpha = 1;
  }
  /** Счётчик крупными пикселями: между соседними значениями цифры перетекают. */
  count(v, fmt, x, y, P, R, align = 'left') { const n = Math.floor(v), at = (k) => { const s = fmt(k); return once('c' + align + s, () => { const L = say(s), o = align === 'left' ? 0 : align === 'right' ? -L.w + 1 : -(L.w - 1) / 2; return L.map(([c, r]) => [c + o, r]); }); }; this.morph(at(n), at(n + 1), glide((v - n - 0.25) / 0.5), x + (align === 'left' ? P / 2 : align === 'right' ? -P / 2 : 0), y, P, R, { heat: 0.7 }); }
  /** Число обычным текстом: на смене значения старое уходит вверх, новое поднимается снизу. fmt(целое) → строка. */
  ticker(v, fmt, x, y, size, color, align = 'left', a = 1, font = '500') {
    const n = Math.round(v), f = v - n, side = f < 0 ? -1 : 1, p = 0.5 * glide((Math.abs(f) - 0.3) / 0.2), dy = size * 0.22; if (p < 0.01) { this.text(fmt(n), x, y, size, color, align, a, font); return; }
    const up = (q) => q * dy * side; this.text(fmt(n), x, y - up(p), size, color, align, a * (1 - p), font); this.text(fmt(n + side), x, y + up(1 - p), size, color, align, a * p, font);
  }
  wide(s, size) { const { ctx } = this; ctx.font = `500 ${size}px Onest, "Helvetica Neue", Arial, sans-serif`; return /\d/.test(s) ? lineup(ctx, String(s), '500').w * size : ctx.measureText(s).width; }
  /** Линия — цепочка пикселей толщиной w; прямая растёт по пикселю, последний проявляется. */
  line(pts, w, color, a = 1) {
    const S = Math.max(w, 1.7), P = S / FILL * (w < 2.6 ? 1.5 : 1), out = []; if (a < 0.02) return;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], L = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)), n = L / P;
      for (let k = i > 1 ? 1 : 0; k <= n + 0.001; k++) out.push([x0 + (x1 - x0) * k / (n || 1), y0 + (y1 - y0) * k / (n || 1), 1]);
      const f = n - Math.floor(n + 0.001); if (i === pts.length - 1 && f > 0.25) { const k = Math.floor(n + 0.001) + 1; out.push([x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n, f]); }
    }
    const { ctx } = this; ctx.globalAlpha = a; ctx.fillStyle = this.ink((pts[0][0] + pts.at(-1)[0]) / 2, (pts[0][1] + pts.at(-1)[1]) / 2, color); ctx.beginPath();
    for (const [x, y, f] of out) { const s = S * f; ctx.roundRect(x - s / 2, y - s / 2, s, s, s * ROUND); } ctx.fill(); ctx.globalAlpha = 1;
  }
  /** Стрелка часов или деление: цепочка пикселей толщиной w от r0 до r1; turn — доля круга. */
  hand(x, y, turn, r0, r1, w, color) {
    const s = Math.sin(turn * TAU), c = -Math.cos(turn * TAU), { ctx } = this, S = Math.max(w, 1.8), far = r1 - S / 2, near = r0 ? r0 + S / 2 : 0, L = Math.max(0, far - near), n = Math.max(1, Math.round(L * Math.max(Math.abs(s), Math.abs(c)) / (S / FILL)));
    ctx.fillStyle = this.ink(x + s * r1 * 0.5, y + c * r1 * 0.5, color); ctx.beginPath(); for (let i = 0; i <= n; i++) { const r = far - i * L / n; ctx.roundRect(x + s * r - S / 2, y + c * r - S / 2, S, S, S * ROUND); if (L < 0.5) break; } ctx.fill();
  }
  /** Круг: маленький — один пиксель, крупный — круг из пикселей. */
  disc(x, y, r, color, a = 1) {
    if (r <= 0.3 || a < 0.02) return; if (r < 7) { const S = r * 1.84, { ctx } = this; ctx.globalAlpha = a; ctx.fillStyle = this.ink(x, y, color); this.see(x - r, y - r, x + r, y + r, color, a); ctx.beginPath(); ctx.roundRect(x - S / 2, y - S / 2, S, S, S * ROUND); ctx.fill(); ctx.globalAlpha = 1; return; }
    const n = Math.max(4, Math.round(2 * r / clamp(r * 0.3, 3.3, 9))), P = 2 * r / n; this.dots(discCells(n), x, y, P, P * FILL, color, a); this.see(x - r, y - r, x + r, y + r, color, a);
  }
  /** Литой круг под значок или цифру: тот же растр без просветов, углы ступеней скруглены. */
  pad(x, y, r, color, a = 1, n = 9) {
    if (r <= 0.3 || a < 0.02) return; const { ctx } = this, P = 2 * r / n;
    // силуэт собирается один раз в клетках и дальше только масштабируется
    const shape = once('pad' + n, () => { const L = discCells(n), has = new Set(L.map((q) => q[0] + ',' + q[1])), o = 0.55, e = 0.05, path = new Path2D(); for (const [c, q] of L) { const l = has.has(c - 1 + ',' + q), g = has.has(c + 1 + ',' + q), u = has.has(c + ',' + (q - 1)), d = has.has(c + ',' + (q + 1)); path.roundRect(c - 0.5 - e, q - 0.5 - e, 1 + 2 * e, 1 + 2 * e, [l || u ? 0 : o, g || u ? 0 : o, g || d ? 0 : o, l || d ? 0 : o]); } return path; });
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = this.ink(x, y, color); this.see(x - r, y - r, x + r, y + r, color, a); ctx.translate(x, y); ctx.scale(P, P); ctx.fill(shape); ctx.restore(); ctx.globalAlpha = 1;
  }
  /** Кольцо и дуга: клетки по кругу; у дуги from и to — доли круга от верха. */
  loop(r, w) { const thin = w < 2.6, R = Math.max(1, Math.round(r / (thin ? 4.4 : w / FILL))); return { P: r / R, S: thin ? Math.max(1.7, w * 1.1) : r / R * FILL, L: ringCells(R) }; }
  ring(x, y, r, w, color, a = 1) { if (r <= 1) return; const { P, S, L } = this.loop(r, w); this.dots(L, x, y, P, S, color, a); }
  turn(x, y, r, w, roles, t, val, of) { const { P, S, L } = this.loop(r, w); this.soft(L, x, y, P, S, roles, t, val, of); }
  arc(x, y, r, from, to, w, color, a = 1) { if (to - from < 0.004) return; const { P, S, L } = this.loop(r, w); this.dots(L.filter((q) => q[2] >= from - 0.001 && q[2] <= to), x, y, P, S, color, a); }
  rect(x, y, w, h, r, color, a = 1) { const { ctx } = this; if (w <= 0 || h <= 0) return; ctx.globalAlpha = a; ctx.fillStyle = this.ink(x + w / 2, y + h / 2, color); this.see(x, y, x + w, y + h, color, a); ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); ctx.globalAlpha = 1; }
  clip(i, fn, inset = 0) { const { ctx } = this, q = typeof i === 'number' ? this.p[i] : i; ctx.save(); ctx.beginPath(); ctx.roundRect(q.x + inset, q.y + inset, q.w - 2 * inset, q.h - 2 * inset, Math.max(0, q.r - inset)); ctx.clip(); fn(); ctx.restore(); }
  // плашка i меняет тон: новый заливает её от середины по клеткам; отдаёт цвет рисунка поверх
  tone(i, to, p) {
    const q = this.p[i]; if (p <= 0) return INKS[q.tone];
    this.clip(i, () => { const { ctx } = this; ctx.fillStyle = FACE[to]; if (p >= 1) { ctx.fillRect(q.x, q.y, q.w, q.h); return; } const P = 9, r = Math.hypot(q.w, q.h) / 2 * p * 1.15, X = q.x + q.w / 2, Y = q.y + q.h / 2; ctx.beginPath(); for (let b = -Math.ceil(q.h / 2 / P); b <= q.h / 2 / P + 1; b++) for (let c = -Math.ceil(q.w / 2 / P); c <= q.w / 2 / P + 1; c++) { const f = clamp((r - Math.hypot(c, b) * P) / 26); if (f > 0.1) { const S = P * f * 1.06; ctx.roundRect(X + c * P - S / 2, Y + b * P - S / 2, S, S, f > 0.95 ? 0 : S * ROUND); } } ctx.fill(); });
    if (p > 0.35) this.see(q.x, q.y, q.x + q.w, q.y + q.h, FACE[to], 1); return p > 0.35 ? INKS[to] : INKS[q.tone];
  }
  /**
   * Плашка i переворачивается в тон to, p от 0 до 1: волна пикселей расходится от середины с красной кромкой, а рисунок перекрашивается
   * ровно под волной. paint(цвет, новый ли это тон) рисует содержимое; во время волны он зовётся дважды.
   */
  flip(i, to, p, paint) {
    const q = this.p[i], { ctx } = this; if (p <= 0) { paint(INKS[q.tone], false); return; }
    const all = () => { ctx.fillStyle = FACE[to]; ctx.beginPath(); ctx.roundRect(q.x, q.y, q.w, q.h, q.r); ctx.fill(); this.see(q.x, q.y, q.x + q.w, q.y + q.h, FACE[to], 1); };
    if (p >= 1) { all(); paint(INKS[to], true); return; }
    paint(INKS[q.tone], false); const keep = this.over?.length, P = 8, X = q.x + q.w / 2, Y = q.y + q.h / 2, far = Math.hypot(q.w, q.h) / 2, r = mix(-6, far + 34, p);
    const cells = (rad, soft) => { ctx.beginPath(); const n = Math.ceil(q.w / 2 / P), m = Math.ceil(q.h / 2 / P); for (let b = -m; b <= m; b++) for (let c = -n; c <= n; c++) { const f = glide((rad - Math.hypot(c, b) * P) / soft); if (f > 0.08) { const S = P * f * 1.08; ctx.roundRect(X + c * P - S / 2, Y + b * P - S / 2, S, S, f > 0.96 ? 0 : S * ROUND); } } };
    this.clip(i, () => { ctx.fillStyle = to === 'r' ? INK.deep : INK.red; cells(r, 26); ctx.fill(); cells(r - 20, 20); ctx.clip(); all(); paint(INKS[to], true); });
    if (this.over) this.over.length = keep;
  }
  // фотография точками: lum(u, v) → яркость, u и v от 0 до 1
  photo(x, y, w, h, P, color, lum) { const { ctx } = this; ctx.fillStyle = color; ctx.beginPath(); for (let b = y + P / 2; b < y + h; b += P) for (let a = x + P / 2; a < x + w; a += P) { const l = clamp(lum((a - x) / w, (b - y) / h)), s = P * 0.94 * (theme.light ? 1 - l : l); if (s > 0.7) ctx.roundRect(a - s / 2, b - s / 2, s, s, s * ROUND); } ctx.fill(); }
  bars(x, y, t, color) { for (let i = 0; i < 5; i++) { const n = 1 + 5 * (0.5 + 0.5 * wave(t, 5 + i, i * 0.23)); for (let r = 0; r < n; r++) { const s = 4.2 * glide(n - r); if (s > 0.4) this.rect(x + i * 6 + 2.1 - s / 2, y - r * 5 + 2.1 - s / 2, s, s, s * ROUND, color); } } }
  chev(x, y, s, up, w, color) { const P = s / 2; this.dots([[-2, 1], [-1, 0], [0, -1], [1, 0], [2, 1]].map(([c, r]) => [c, up ? r : -r]), x, y, P, P * FILL, color); }
  // портрет в круге: 11 клеток, голова и плечи
  face(x, y, r, i) { const n = 11, P = 2 * r / n, L = discCells(n), k = [0, 0.6, -0.4, 0.3][i % 4]; const who = ([c, q]) => Math.hypot(c - k, (q + 1.3) * 0.86) < 2.4 || (q > 1.8 && Math.hypot((c - k) * 0.8, q - 5.6) < 3.9); this.dots(L.filter((q) => !who(q)), x, y, P, P * 1.03, INK.on); this.dots(L.filter(who), x, y, P, P * 1.03, [INK.grey, INK.wall, INK.dim, INK.grey][i % 4]); }
}


/* ---------- Превращение ---------- */
/**
 * Одни и те же пиксели складываются в разные рисунки по очереди. Рисунок — { at, px, S, role, dur }: at — секунда, когда пиксели
 * начинают в него перелетать; px — [[x, y, доля размера]…] в точках плитки или функция от времени; S — сторона пикселя; role — роль цвета.
 * Пиксели вылетают один за другим слева направо, идут дугой по кривой «вперёд», в пути мельче и — если задан hot — накаляются.
 * Рисунков поровну не нужно: лишние пиксели отделяются от соседних и сливаются с ними.
 */
export const troupe = (hot, ...shapes) => {
  const px = (s, t) => (typeof s.px === 'function' ? s.px(t) : s.px), SPREAD = 0.4;
  const order = (L) => L.map((q, i) => [q[0] + 0.35 * q[1], q[1], i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((q) => q[2]);
  const legs = shapes.map((b, k) => {
    const a = shapes[(k + shapes.length - 1) % shapes.length], A = order(px(a, b.at)), B = order(px(b, b.at)), n = Math.max(A.length, B.length);
    return Array.from({ length: n }, (_, i) => [A[Math.floor(i * A.length / n)], B[Math.floor(i * B.length / n)], n > 1 ? i / (n - 1) : 0, i % 2 ? 1 : -1]);
  });
  return (d, t, { roles, dx = 0, dy = 0 } = {}) => {
    let k = 0, best = 99; shapes.forEach((s, i) => { const age = (t - s.at + LOOP) % LOOP; if (age < best) { best = age; k = i; } });
    const b = shapes[k], j = (k + shapes.length - 1) % shapes.length, a = shapes[j], dur = b.dur ?? 1.5, rb = roles?.[k] ?? b.role, ra = roles?.[j] ?? a.role, B = px(b, t);
    if (best >= dur) { d.blend(B, dx, dy, 1, b.S, [[rb, 1]], (q) => q[2] ?? 1); return; }
    const A = px(a, t), one = dur * (1 - SPREAD);
    for (const [i, m, w, side] of legs[k]) {
      const p = clamp((best - w * dur * SPREAD) / one), e = easeEnter(p), q = A[i], z = B[m], X = z[0] - q[0], Y = z[1] - q[1], L = Math.hypot(X, Y) || 1, arc = Math.sin(Math.PI * e), bow = side * arc * Math.min(15, L * 0.28), red = hot ? glide(p / 0.14) * (1 - glide((p - 0.42) / 0.45)) : 0;
      d.blend([[0, 0]], dx + mix(q[0], z[0], e) - Y / L * bow, dy + mix(q[1], z[1], e) + X / L * bow, 1, mix(a.S * (q[2] ?? 1), b.S * (z[2] ?? 1), e) * (1 - 0.28 * arc), [[ra, (1 - e) * (1 - red)], [rb, e * (1 - red)], [hot, red]].filter((v) => v[0] && v[1] > 0.001));
    }
  };
};
/** Рисунок из клеток, поставленный серединой в (x, y): P — шаг. */
export const place = (cells, x, y, P) => { const c = cells.map((q) => q[0]), r = cells.map((q) => q[1]), X = (Math.min(...c) + Math.max(...c)) / 2, Y = (Math.min(...r) + Math.max(...r)) / 2; return cells.map(([a, b]) => [x + (a - X) * P, y + (b - Y) * P]); };
