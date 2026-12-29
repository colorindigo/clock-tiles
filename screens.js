// Экраны микшера: пиксели сняты с картинки владельца (screens-data.js), движение — по смыслу функции из
// руководства TX-6 (teenage.engineering/guides/tx-6). Всё живёт в одном темпе: 100 BPM, шаг 1/16 = 0.15 с.
//
// Рисунок — буфер 48 × 64, на экране он раздвинут до квадрата 64 × 64: 0 — фон, 1 — пиксель, 2 — красный. Красным идёт то, что сейчас крутят или что включено.
import { BITS } from './screens-data.js?v=38';
import { theme } from './theme.js?v=38';
import { easeEnter, easeExit } from './clock-tiles.js?v=38';

export const W = 48, H = 64, BEAT = 0.6;
const STEP = BEAT / 4;
export const NAMES = Object.keys(BITS);
const BASE = Object.fromEntries(NAMES.map((n) => {
  const b = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) { const v = BigInt('0x' + BITS[n].slice(y * 12, y * 12 + 12)); for (let x = 0; x < W; x++) b[y * W + x] = Number((v >> BigInt(47 - x)) & 1n); }
  return [n, b];
}));

const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const mix = (a, b, p) => a + (b - a) * p;
const rnd = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };

/* ---------- Буквы ---------- */
const parse = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.split('|')]));
export const MID = parse({            // семь рядов, как на экранах
  0: '.###.|#...#|#...#|#...#|#...#|#...#|.###.', 1: '#|#|#|#|#|#|#', 2: '####.|....#|....#|.###.|#....|#....|#####', 3: '####.|....#|....#|.###.|....#|....#|####.',
  4: '...#.|..##.|.#.#.|#..#.|#####|...#.|...#.', 5: '#####|#....|####.|....#|....#|....#|####.', 6: '.####|#....|#....|####.|#...#|#...#|.###.', 7: '#####|....#|...#.|..#..|.#...|#....|#....',
  8: '.###.|#...#|#...#|.###.|#...#|#...#|.###.', 9: '.###.|#...#|#...#|.####|....#|....#|####.', '+': '.....|..#..|..#..|#####|..#..|..#..|.....', '-': '....|....|....|####|....|....|....', '.': '..|..|..|..|..|##|##', ' ': '...|...|...|...|...|...|...',
  A: '..#..|.#.#.|#...#|#...#|#####|#...#|#...#', B: '####.|#...#|#...#|####.|#...#|#...#|####.', C: '.####|#....|#....|#....|#....|#....|.####', D: '####.|#...#|#...#|#...#|#...#|#...#|####.', E: '#####|#....|#....|####.|#....|#....|#####',
  G: '.####|#....|#....|#..##|#...#|#...#|.###.', H: '#...#|#...#|#...#|#####|#...#|#...#|#...#', I: '#|#|#|#|#|#|#', L: '#....|#....|#....|#....|#....|#....|#####', M: '#...#|##.##|#.#.#|#...#|#...#|#...#|#...#', N: '#...#|##..#|#.#.#|#..##|#...#|#...#|#...#',
  O: '.###.|#...#|#...#|#...#|#...#|#...#|.###.', P: '####.|#...#|#...#|####.|#....|#....|#....', R: '####.|#...#|#...#|####.|#.#..|#..#.|#...#', S: '.####|#....|#....|.###.|....#|....#|####.', T: '#####|..#..|..#..|..#..|..#..|..#..|..#..',
  U: '#...#|#...#|#...#|#...#|#...#|#...#|.###.', V: '#...#|#...#|#...#|.#.#.|.#.#.|..#..|..#..', W: '#...#|#...#|#...#|#...#|#.#.#|##.##|#...#', X: '#...#|#...#|.#.#.|..#..|.#.#.|#...#|#...#', Y: '#...#|#...#|.#.#.|..#..|..#..|..#..|..#..',
});
const LOW = parse({            // пять рядов: метка фейдера, полосы эквалайзера
  0: '.##.|#..#|#..#|#..#|.##.', 1: '#|#|#|#|#', 2: '###.|...#|.##.|#...|####', 3: '###.|...#|.##.|...#|###.', 4: '..#.|.##.|#.#.|####|..#.', 5: '####|#...|###.|...#|###.', 6: '.##.|#...|###.|#..#|.##.', 7: '####|...#|..#.|.#..|.#..', 8: '.##.|#..#|.##.|#..#|.##.', 9: '.##.|#..#|.###|...#|.##.',
  H: '#..#|#..#|####|#..#|#..#', I: '#|#|#|#|#', G: '.###|#...|#.##|#..#|.###', M: '#...#|##.##|#.#.#|#...#|#...#', D: '###.|#..#|#..#|#..#|###.', L: '#...|#...|#...|#...|####', O: '.##.|#..#|#..#|#..#|.##.', W: '#...#|#...#|#.#.#|##.##|#...#',
});
const width = (s, font, gap = 1) => [...s].reduce((a, c) => a + font[c][0].length + gap, -gap);

/* ---------- Холст экрана ---------- */
class Raster {
  constructor() { this.b = new Uint8Array(W * H); }
  base(n) { this.b.set(BASE[n]); return this; }
  px(x, y, v = 1) { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < W && y >= 0 && y < H) this.b[y * W + x] = v; }
  at(x, y) { return x >= 0 && x < W && y >= 0 && y < H ? this.b[y * W + x] : 0; }
  rect(x0, y0, x1, y1, v = 1) { for (let y = Math.max(0, y0); y <= Math.min(H - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) this.b[y * W + x] = v; }
  clear(x0, y0, x1, y1) { this.rect(x0, y0, x1, y1, 0); }
  tint(x0, y0, x1, y1) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (this.b[y * W + x]) this.b[y * W + x] = 2; }
  // плашка под надписью: пиксели меняются местами с фоном
  flip(x0, y0, x1, y1, v = 2) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.b[y * W + x] = this.b[y * W + x] ? 0 : v; }
  copy(n, x0, y0, x1, y1, dx = 0, dy = 0) { const s = BASE[n]; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.px(x + dx, y + dy, s[y * W + x]); }
  text(s, x, y, { font = MID, v = 1, align = 'left', gap = 1 } = {}) {
    if (align !== 'left') { const w = width(s, font, gap); x -= align === 'right' ? w - 1 : Math.floor(w / 2); }
    for (const c of s) { font[c].forEach((row, r) => [...row].forEach((q, i) => { if (q === '#') this.px(x + i, y + r, v); })); x += font[c][0].length + gap; }
  }
  // крупная цифра 10 × 16, как «80» на домашнем экране
  big(d, x, y, v = 1) {
    const s = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'][d], on = (k) => s.includes(k);
    if (on('a')) { this.rect(x + 3, y, x + 6, y + 1, v); this.rect(x + 1, y + 1, x + 8, y + 1, v); } if (on('d')) { this.rect(x + 3, y + 14, x + 6, y + 15, v); this.rect(x + 1, y + 14, x + 8, y + 14, v); }
    if (on('g')) this.rect(x + 2, y + 7, x + 7, y + 8, v);
    if (on('f')) this.rect(x, y + 2, x + 1, y + 6, v); if (on('b')) this.rect(x + 8, y + 2, x + 9, y + 6, v);
    if (on('e')) this.rect(x, y + 9, x + 1, y + 13, v); if (on('c')) this.rect(x + 8, y + 9, x + 9, y + 13, v);
    if (on('e') && on('f') && !on('g')) this.rect(x, y + 7, x + 1, y + 8, v); if (on('b') && on('c') && !on('g')) this.rect(x + 8, y + 7, x + 9, y + 8, v);
  }
  line(x0, y0, x1, y1, f) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) f(Math.round(mix(x0, x1, i / n)), Math.round(mix(y0, y1, i / n)), i, n); }
}

/* ---------- Звук, который всё это слышит ---------- */
const SONG = ['x...x...x...x...', '..x...x...x...x.', '....x.......x..x', 'x..x..x.x..x..x.', 'x.......x.......', 'x.x.xx.x.xx.x.xx'], FALL = [0.16, 0.07, 0.13, 0.2, 0.9, 0.09], GAIN = [1, 0.55, 0.85, 0.8, 0.6, 0.65];
export function level(i, t) {
  const s = Math.floor(t / STEP); let best = 0;
  for (let k = 0; k < 9; k++) { const n = s - k; if (SONG[i][((n % 16) + 16) % 16] === 'x') { const v = Math.exp(-(t - n * STEP) / FALL[i]) * (0.8 + 0.2 * rnd(n, i)); if (v > best) best = v; } }
  return best * GAIN[i];
}
const main = (t, side = 0) => clamp(0.52 * level(0, t) + 0.3 * level(2, t) + 0.26 * level(3, t) + (side ? 0.34 : 0.14) * level(5, t) + (side ? 0.12 : 0.3) * level(1, t) + 0.16 * level(4, t), 0, 1);
const peak = (f, t) => { let m = 0; for (let k = 0; k < 14; k++) m = Math.max(m, f(t - k * 0.05) - Math.max(0, k - 6) * 0.045); return m; };
// значение по ключам [время, значение]: вверх — кривая «вперёд», вниз — «назад»
function keys(t, period, list) {
  t = ((t % period) + period) % period;
  for (let i = list.length - 1; i >= 0; i--) if (t >= list[i][0]) {
    const [t0, v0] = list[i], [t1, v1] = list[i + 1] || [period, list[0][1]], p = clamp((t - t0) / (t1 - t0));
    return v0 === v1 ? v0 : mix(v0, v1, v1 > v0 ? easeEnter(p) : easeExit(p));
  }
  return list[0][1];
}
const beatAge = (t) => t - Math.floor(t / BEAT) * BEAT;
const pulse = (t, fall = 0.14) => Math.exp(-beatAge(t) / fall);

/* ---------- Общие детали ---------- */
function meter(r, t, x, gain = 1) {                        // столбики L и R: точки, уровень снизу, пик красным
  for (const [k, x0] of [[0, x], [1, x + 6]]) {
    const f = (q) => main(q, k) * gain, top = 58 - Math.round(f(t) * 40), pk = 58 - Math.round(peak(f, t) * 40);
    r.clear(x0, 16, x0 + 2, 58);
    for (let y = 16; y < 58; y += 2) { r.px(x0, y); r.px(x0 + 2, y); }
    r.rect(x0, Math.min(top, 57), x0 + 2, 58); r.rect(x0, Math.min(pk, 57) - 1, x0 + 2, Math.min(pk, 57), 2);
  }
}
function battery(r, t, x) {                                // зарядка: заполняется, затем снова
  const n = 2 + Math.floor((t / 0.9) % 7);
  for (let c = 0; c < 8; c++) for (let y = 8; y <= 10; y++) r.px(x + c, y, c < n ? 1 : (c + y) % 2 ? 0 : 1);
}
const dither = (r, x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if ((x + y) % 2) r.px(x, y, 0); };
const HALF = [1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 6];
function metronome(r, cx, y0, a) {                         // корпус, внутри прорезь, маятник снаружи — штрихами
  r.clear(cx - 12, y0, cx + 12, y0 + 17);
  HALF.forEach((h, i) => r.rect(cx - h, y0 + i, cx + h, y0 + i));
  r.clear(cx - 2, y0 + 15, cx + 2, y0 + 16);
  const sx = Math.sin(a), sy = -Math.cos(a);
  for (let q = 1; q <= 17; q += 0.5) {
    const x = Math.round(cx + sx * q), y = Math.round(y0 + 16 + sy * q), i = y - y0;
    if (i < 0 || i > 15) continue;
    if (Math.abs(x - cx) <= HALF[i]) { r.px(x, y, 0); if (i < 14) r.px(x + (a < 0 ? 1 : -1), y, 0); } else if (Math.floor(q) % 3) r.px(x, y, 2);
  }
}
const swing = (beats) => -0.62 * Math.cos(Math.PI * beats);
const circle = (r, cx, cy, rad, v) => { for (let y = Math.floor(cy - rad); y <= cy + rad + 1; y++) for (let x = Math.floor(cx - rad); x <= cx + rad + 1; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= rad * rad) r.px(x, y, v); };
const fxOn = (r, y0, y1) => r.tint(4, y0, 44, y1);          // эффект включён: плашка с номером красная

/* ---------- Экраны ---------- */
const MODES = [['mono', 11], ['stereo', 21], ['split', 30]];
const input = (own) => (r, t) => {
  // штекер вошёл — стрелка падает; ручка выбирает режим и возвращается к своему
  const other = own === 1 ? (Math.floor(t / 9) % 2 ? 2 : 0) : 1;
  const p = keys(t, 9, [[0, 0], [4.6, 0], [5.2, 1], [7, 1], [7.6, 0], [9, 0]]), pos = mix(own, other, p), i = Math.round(pos);
  r.base(MODES[own][0]); r.clear(6, 28, 42, 34); r.copy(MODES[i][0], 6, 28, 42, 34);
  const fall = (t % (BEAT * 2)) / 0.42; r.clear(19, 2, 28, 15);
  const dy = fall < 1 ? Math.round(-13 * (1 - easeEnter(fall))) : 0;
  for (let y = 2; y <= 15; y++) for (let x = 19; x <= 28; x++) if (BASE.mono[y * W + x] && y + dy >= 2) r.px(x, y + dy, 2);
  r.clear(10, 50, 37, 57);
  for (let y = 50; y <= 57; y++) { const e = y === 50 || y === 57 ? 2 : y === 51 || y === 56 ? 1 : 0; r.rect(10 + e, y, 37 - e, y); }
  const kx = Math.round(pos < 1 ? mix(11, 21, pos) : mix(21, 30, pos - 1));
  if (pos < 1.2) dither(r, kx + 7, 52, Math.min(kx + 10, 36), 55); if (pos > 0.8) dither(r, Math.max(kx - 4, 11), 52, kx - 1, 55);
  r.clear(kx, 51, kx + 6, 56); r.rect(kx + 1, 51, kx + 5, 56, 2); r.rect(kx, 52, kx + 6, 55, 2);
};
const TRACKS = [5, 12, 19, 26, 33, 40];
function faders(r, t, on, held) {                          // on(i) — дорожка звучит, held(i) — кнопка нажата
  r.clear(2, 14, 46, 49);
  TRACKS.forEach((x, i) => {
    const h = on(i) ? Math.round(3 + 16 * clamp(level(i, t) * 1.1)) : 0;
    for (let y = 16; y <= 34; y += 2) r.rect(x, y, x + 1, y);
    if (h) r.rect(x, 35 - h, x + 1, 34, held(i) ? 2 : 1);
  });
  r.copy('solom', 4, 40, 45, 46, -1, 0);
  TRACKS.forEach((x, i) => { if (held(i)) { r.flip(x - 2, 39, x + 3, 47); r.rect(x - 1, 38, x + 2, 38, 2); r.rect(x - 1, 48, x + 2, 48, 2); } });
}
const knobs = (name, cx, labels) => (r, t) => {            // три ручки дорожки: крутят одну, её подпись в плашке
  r.base(name); const p = t % 7.2, n = Math.floor(p / 2.4), q = p % 2.4;
  [21, 36, 51].forEach((cy, i) => {
    const a = (i === n ? keys(q, 2.4, [[0, 0], [0.3, 0], [1.1, 1], [1.4, 1], [2.1, 0], [2.4, 0]]) : 0) * 2.3 - 0.8 + i * 0.7;
    r.px(cx + 3.6 * Math.sin(a), cy - 3.6 * Math.cos(a), i === n ? 2 : i ? 1 : 0); if (i === n) r.px(cx + 2.7 * Math.sin(a), cy - 2.7 * Math.cos(a), 2);
  });
  const [x0, x1] = labels[n], y = [19, 34, 49][n]; r.flip(x0 - 1, y - 1, x1 + 1, y + 5);
  if (name === 'ktr') { r.clear(21, 9, 27, 13); r.text(String(1 + Math.floor(t / 7.2 + 2) % 6), 22, 9, { font: LOW }); }
};
const preset = (t, list, each = 4.8) => list[Math.floor(t / each) % list.length];
const name = (r, s) => { r.clear(2, 54, 46, 60); r.text(s, 24, 54, { align: 'center' }); };

const TEMPO = (() => {                                     // темп крутят 100 → 128 → 100; доли копятся заранее
  const dt = 1 / 60, bpm = (t) => keys(t, 14.4, [[0, 100], [4, 100], [6, 128], [9, 128], [11, 100], [14.4, 100]]), acc = [0];
  for (let i = 1; i <= 14.4 / dt; i++) acc.push(acc[i - 1] + bpm(i * dt) / 60 * dt);
  const scale = Math.round(acc.at(-1) / 2) * 2 / acc.at(-1);
  return { bpm, beats: (t) => acc[Math.min(acc.length - 1, Math.floor((t % 14.4) / dt))] * scale };
})();

const REV = (() => { const b = BASE.rev, h = []; for (let x = 5; x <= 43; x++) { let y = 46; while (y > 31 && b[y * W + x]) y--; h.push(46 - y); } return h; })();
const WIRES = [[[16, 32], [16, 38], [21, 43], [21, 50]], [[18, 32], [18, 37], [23, 42], [23, 50]], [[20, 32], [20, 36], [23, 39], [42, 39]], [[5, 50], [10, 45]], [[36, 44], [40, 44]], [[11, 32], [11, 37]]]
  .map((p) => { const out = []; for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [c, d] = p[i], n = Math.max(Math.abs(c - a), Math.abs(d - b)); for (let k = 0; k < n; k++) out.push([Math.round(mix(a, c, k / n)), Math.round(mix(b, d, k / n))]); } out.push(p.at(-1)); return out; });

const DRAW = {
  // домашний экран: общая громкость, метры L и R, зарядка; ручку громкости поворачивают
  home(r, t) {
    const v = Math.round(keys(t, 12, [[0, 80], [5, 80], [6.2, 96], [8, 96], [9.2, 80], [12, 80]]));
    r.base('home'); r.clear(5, 43, 26, 58); r.big(Math.floor(v / 10), 5, 43); r.big(v % 10, 17, 43); battery(r, t, 3); meter(r, t, 32, v / 88);
  },
  // эффекты I и II включают и выключают кнопками: выключенный — растром
  homefx(r, t) {
    r.base('homefx'); const n = Math.floor(t / (BEAT * 4)) % 4;
    [[16, 24, n === 1 || n === 2], [27, 35, n === 2 || n === 3]].forEach(([a, b, on]) => { if (on) r.tint(5, a, 26, b); else dither(r, 5, a, 26, b); });
    battery(r, t + 3, 3); meter(r, t, 32, 0.95);
  },
  // точная метка фейдера: дорожку 4 двигают, метка едет по шкале
  fader(r, t) {
    r.base('fader'); const v = Math.round(keys(t, 9.6, [[0, 50], [2.4, 50], [3.6, 88], [5, 88], [6.2, 24], [7.6, 24], [8.6, 50], [9.6, 50]])), y = Math.round(57 - v * 0.32);
    r.clear(12, 24, 30, 60); r.rect(15, y - 3, 27, y + 3, 2); r.rect(14, y - 2, 14, y + 2, 2); r.rect(13, y - 1, 13, y + 1, 2); r.px(12, y, 2);
    r.text(String(v), 17, y - 2, { font: LOW, v: 0 }); battery(r, t + 1.5, 4); meter(r, t, 33, 0.35 + v / 110);
  },
  tempo(r, t) { r.base('tempo'); r.clear(16, 39, 36, 45); r.text(String(Math.round(TEMPO.bpm(t))), 25, 39, { align: 'center' }); metronome(r, 25, 16, swing(TEMPO.beats(t))); },
  // часы остановлены: нажали — пошли, нажали — встали
  tpause(r, t) {
    r.base('tpause'); const T = BEAT * 16, q = t % T, a = BEAT * 6, b = BEAT * 14, run = q >= a && q < b;
    r.clear(4, 6, 13, 14); if (run) r.copy('trec', 5, 7, 11, 13); else if (beatAge(t) < BEAT * 0.6) r.copy('tpause', 5, 7, 9, 13);
    metronome(r, 24, 15, run ? swing((q - a) / BEAT + 1) : 0.62);
  },
  // счёт идёт, точка вспыхивает на каждую долю
  trec(r, t) { r.base('trec'); metronome(r, 24, 15, swing(t / BEAT)); r.clear(37, 6, 43, 12); if (beatAge(t) < 0.2) { r.copy('trec', 38, 7, 42, 11); r.tint(38, 7, 42, 11); } },
  // синхронизация наружу: стрелка толкает долю дальше
  tsync(r, t) {
    r.base('tsync'); r.clear(33, 18, 47, 30); metronome(r, 25, 15, swing(t / BEAT));
    const e = beatAge(t) / 0.34, d = e < 1 ? Math.round(3 * Math.sin(Math.PI * easeEnter(e))) : 0;
    r.copy('tsync', 33, 19, 45, 29, d, 0); if (e < 1) r.tint(33 + d, 19, 47, 29);
    r.clear(38, 6, 44, 12); if (beatAge(t) < 0.2) { r.copy('tsync', 39, 7, 43, 11); r.tint(39, 7, 43, 11); }
  },
  // системное меню: ручка листает пункты
  menu(r, t) {
    const right = [31, 24, 32, 18, 42, 31], path = [1, 2, 3, 4, 5, 4, 3, 2, 1, 0], i = path[Math.floor(t / 0.75) % path.length], y = 8 + i * 9;
    r.base('menu'); r.flip(4, 16, 25, 24, 1); r.flip(4, y - 1, right[i] + 1, y + 7);
  },
  mono: input(0), stereo: input(1), split: input(2),
  // гнездо узнало штекер: входит, подпись называет выход, выходит
  jack(r, t) {
    const q = t % 4.2, s = ['MAIN', 'CUE', 'AUX'][Math.floor(t / 4.2) % 3];
    const up = easeEnter(clamp((q - 0.3) / 0.8)) * (1 - easeExit(clamp((q - 3.3) / 0.7))), dy = Math.round(42 * (1 - up));
    r.clear(0, 0, W - 1, H - 1);
    for (let y = 22; y <= 61; y++) for (let x = 20; x <= 28; x++) if (BASE.jack[y * W + x] && y + dy < 62) r.px(x, y + dy);
    if (q > 1 && q < 3.5) r.text(s, 24, 8, { align: 'center', v: q < 1.5 ? 2 : 1 });
  },
  // фильтр: влево — срез верха, вправо — срез низа
  filter(r, t) {
    const q = keys(t, 10.8, [[0, 0.35], [2, 0.35], [3.4, 1], [4.4, 1], [5.6, 0], [6.2, 0], [7.4, -0.9], [8.6, -0.9], [10, 0.35], [10.8, 0.35]]);
    r.base('filter'); r.flip(30, 52, 42, 58, 1); r.clear(2, 27, 28, 33); r.clear(5, 37, 39, 49);
    const hz = Math.abs(q) < 0.04 ? 0 : q > 0 ? 20 * 26.8 ** q : 9000 * 0.05 ** -q;
    r.text(String(hz >= 1000 ? Math.round(hz / 100) * 100 : Math.round(hz)), 3, 27); r.rect(22, 38, 22, 48);
    for (let x = 6; x < 40; x += 2) { r.px(x, 43); }
    for (let x = 5; x < 40; x++) {
      const c = q >= 0 ? 4 + q * 28 : 40 + q * 28, d = q >= 0 ? (c - x) / 5 : (x - c) / 5, y = Math.abs(q) < 0.04 ? 38 : 38 + 10 * clamp(d * 0.5 + 0.5) ** 1.3;
      r.px(x, y, 2);
    }
    r.flip(...(q < -0.04 ? [3, 52, 14, 58] : q > 0.04 ? [30, 52, 42, 58] : [19, 52, 25, 58]));
  },
  // эквалайзер: по очереди верх, середина, низ; кривая идёт за ручкой
  eq(r, t) {
    const k = Math.floor(t / 3.6) % 3, q = t % 3.6, move = keys(q, 3.6, [[0, 0], [0.5, 0], [1.4, 1], [2, 1], [2.9, 0], [3.6, 0]]);
    const db = [6.1, -5, 6.8]; db[k] += [9, 14, -13][k] * move;
    r.base('eq'); r.clear(12, 7, 18, 11); r.clear(3, 16, 22, 22); r.clear(22, 27, 43, 33);
    const s = ['HIGH', 'MID', 'LOW'][k], w = width(s, LOW); r.text(s[0], 13, 7, { font: LOW }); r.rect(4, 16, 5 + w, 22, 2); r.text(s, 5, 17, { font: LOW, v: 0 });
    r.text((db[k] < 0 ? '-' : '+') + Math.abs(db[k]).toFixed(1), 43, 27, { align: 'right', gap: 1 });
    r.clear(5, 37, 43, 57);
    for (let x = 6; x <= 42; x += 2) for (const y of [38, 44, 50, 56]) r.px(x, y); for (let y = 38; y <= 56; y += 2) for (const x of [6, 12, 18, 24, 30, 36, 42]) r.px(x, y);
    const Y = (v) => 47 - v * 0.45, pts = [[6, Y(db[2])], [12, Y(db[2])], [18, Y(db[1])], [30, Y(db[1])], [36, Y(db[0])], [42, Y(db[0])]];
    for (let i = 1; i < pts.length; i++) r.line(...pts[i - 1], ...pts[i], (x, y) => { r.px(x, y, 2); r.px(x, y + 1, 2); });
  },
  // компрессор: чем больше сжатие, тем короче стрелка бьёт и тем длиннее полоса снижения
  comp(r, t) {
    const v = Math.round(keys(t, 12, [[0, 0], [3, 0], [4.6, 64], [8, 64], [9.6, 0], [12, 0]])), l = clamp(main(t) * 1.25), a = v / 100;
    r.base('comp'); r.clear(30, 27, 45, 33); r.text(String(v), 44, 27, { align: 'right' });
    for (let i = 0; i < 9; i++) r.px(8 + i, 52 + i, 0); r.px(12, 54); r.px(11, 55);
    const n = Math.round(l * a * 34); if (n) r.rect(43 - n, 40, 43, 41, 2);
    const g = mix(-0.785, 0.7, l * (1 - a * 0.55)); for (let q = 11; q <= 24; q += 0.7) r.px(25 + q * Math.sin(g), 69 - q * Math.cos(g), 2);
  },
  gain(r, t) {
    const v = Math.round(keys(t, 9, [[0, 4], [2, 4], [3.2, 24], [4.6, 24], [5.8, 0], [7, 0], [8, 4], [9, 4]])), a = (-115 + 7.4 * v) * Math.PI / 180;
    r.base('gain'); r.clear(2, 27, 24, 33); r.text((v ? '+' : '') + v, 3, 27); circle(r, 23, 46.5, 6.6, 1);
    for (let q = 1; q <= 5.6; q += 0.5) r.px(23 + q * Math.sin(a), 46.5 - q * Math.cos(a), 2);
  },
  pan(r, t) {
    const v = Math.round(keys(t, 9.6, [[0, 50], [2, 50], [3.2, 6], [4.4, 6], [6, 94], [7.2, 94], [8.6, 50], [9.6, 50]])), x = Math.round(7 + v * 0.31);
    r.base('pan'); r.flip(18, 51, 26, 59, 1); r.clear(26, 27, 45, 33); r.text(String(v), 42, 27, { align: 'right' }); r.clear(22, 39, 23, 47); r.rect(22, 42, 22, 44); r.rect(x, 39, x + 1, 47, 2);
    r.flip(...(v < 42 ? [3, 51, 11, 59] : v > 58 ? [33, 51, 41, 59] : [18, 51, 26, 59]));
  },
  // соло: слышно выбранную дорожку, остальные молчат
  solo(r, t) { const n = [0, 2, 5, 3][Math.floor(t / (BEAT * 4)) % 4]; r.base('solo'); faders(r, t, (i) => i === n, (i) => i === n); },
  // мьют: молчит выбранная, остальные играют
  mute(r, t) { const n = [0, 3, 1, 4][Math.floor(t / (BEAT * 4)) % 4]; r.base('mute'); faders(r, t, (i) => i !== n, (i) => i === n); },
  // соло на удержании: пока кнопка нажата
  solom(r, t) {
    const b = Math.floor(t / BEAT) % 8, h = { 2: [0, 4], 3: [0, 4], 5: [2], 6: [1, 5], 7: [1, 5] }[b] || []; r.base('solom'); faders(r, t, (i) => !h.length || h.includes(i), (i) => h.includes(i));
    if (h.length) for (let y = 51; y <= 59; y++) for (let x = 33; x <= 43; x++) if (r.at(x, y)) r.px(x, y, 2);
  },
  kcust: knobs('kcust', 10, [[23, 37], [23, 36], [23, 42]]), ktr: knobs('ktr', 11, [[24, 42], [24, 38], [24, 37]]), ksynth: knobs('ksynth', 11, [[24, 42], [24, 44], [24, 37]]),
  // посыл дорожки 5 на эффект
  fxsend(r, t) {
    const v = Math.round(keys(t, 8.4, [[0, 70], [2, 70], [3.2, 96], [4.4, 96], [5.8, 30], [6.8, 30], [7.8, 70], [8.4, 70]])), y = Math.round(54 - v * 0.15);
    r.base('fxsend'); r.clear(28, 27, 45, 33); r.text(String(v), 44, 27, { align: 'right' }); r.clear(32, 38, 34, 54); for (let q = 38; q < y; q += 2) { r.px(32, q); r.px(34, q); } r.rect(32, y, 34, 54, 2); r.tint(31, 56, 35, 60);
  },
  // возврат эффекта: крутится рифлёная ручка
  ret(r, t) {
    const v = keys(t, 8.4, [[0, 100], [1.8, 100], [3.4, 42], [4.8, 42], [6.6, 100], [8.4, 100]]), s = Math.round(v * 0.45);
    r.base('ret'); r.clear(12, 54, 36, 60); r.text(String(Math.round(v)), 24, 54, { align: 'center' });
    for (let y = 39; y <= 42; y++) for (let x = 21; x <= 27; x++) r.px(x, y, (x + y + s) % 2 ? 0 : 2);
  },
  // хорус: копия голоса плавает по высоте; сильнее пресет — шире полоса и размах
  cho(r, t) {
    const n = Math.floor(t / 4.8) % 3, depth = [2, 5, 9][n], s = Math.round(t * 5 + depth * Math.sin(t * 2.6)), k = [4, 9, 17][n];
    r.base('cho'); fxOn(r, 6, 18); r.clear(4, 32, 43, 46);
    for (let y = 32; y <= 46; y++) for (let x = 5; x <= 42; x++) { const q = 5 + ((((x - 5 + s) % 36) + 36) % 36); if (BASE.cho[y * W + q]) r.px(x, y); }
    r.clear(5, 48, 42, 49); r.rect(23 - k, 48, 22, 49, 2); r.rect(24, 48, 23 + k, 49, 2); name(r, ['SUBTLE', 'MEDIUM', 'STRONG'][n]);
  },
  // реверб: удар и хвост; хвост бежит вправо и тает
  rev(r, t) {
    const n = Math.floor(t / 4.8) % 3, len = [1, 0.35, 0.65][n], q = (t % (BEAT * 4)) / (BEAT * 4);
    r.base('rev'); fxOn(r, 6, 18); r.clear(5, 32, 43, 46); const front = 5 + 40 * easeEnter(clamp(q / 0.5)), melt = 1 - easeExit(clamp((q - 0.45) / 0.55));
    for (let x = 5; x <= 43; x++) {
      const i = (x - 5) / len, h = x <= front && i < 38 ? Math.round((REV[Math.floor(i)] || 0) * melt) : 0;
      for (let y = 32; y <= 46; y += 2) if (x % 2) r.px(x, y); if (h) r.rect(x, 47 - h, x, 46, x > front - 3 ? 2 : 1);
    }
    name(r, ['DRONE', 'SMALL', 'LARGE'][n]);
  },
  // заморозка: плоскость летит навстречу и останавливается, пока звук держат
  frz(r, t) {
    const T = BEAT * 16, q = t % T, a = BEAT * 7, held = q > a, run = Math.min(q, a), shift = held ? keys(q - a, T - a, [[0, 0], [0.8, 0], [1.8, 8], [2.8, 8], [4, -8], [4.6, -8], [T - a, 0]]) : 0;
    r.base('frz'); if (held) fxOn(r, 5, 17); r.rect(4, 32, 43, 49, held ? 2 : 1);
    const ph = (run * 0.9) % 1, cut = [0, 1, 2, 3, 4].map((i) => 32 + 18 * ((i + ph) / 4.4) ** 2);
    for (let y = 32; y <= 49; y++) {
      if (cut.some((c) => Math.round(c) === y)) { r.clear(4, y, 43, y); continue; }
      const w = 11 * (y - 28) / 21; for (let k = -10; k <= 10; k++) { const x = 23 + k * w; if (x >= 4 && x <= 43) r.px(x, y, 0); }
    }
    const x = 23 + Math.round(shift); r.clear(12, 53, 36, 59); for (let i = 13; i <= 35; i += 2) r.px(i, 56); r.rect(x, 53, x + 1, 59, 2);
  },
  // стоп ленты: катушки тормозят, встают и снова разгоняются
  tpe(r, t) {
    const T = BEAT * 12, q = t % T, a = BEAT * 6, stop = 1.5, w = 5.2, hold = BEAT * 9.6, up = T - hold; let g;
    if (q < a) g = w * q; else if (q < a + stop) { const p = q - a; g = w * (a + p - p * p / (2 * stop)); } else if (q < hold) g = w * (a + stop / 2); else { const p = q - hold; g = w * (a + stop / 2 + p * p / (2 * up)); }
    const total = w * (a + stop / 2 + up / 2); g *= Math.round(total / Math.PI) * Math.PI / total;
    r.base('tpe'); if (q > a && q < hold + 0.4) fxOn(r, 6, 18);
    for (const cx of [14, 32]) {
      for (let y = 33; y <= 47; y++) for (let x = cx - 7; x <= cx + 7; x++) { const d = Math.hypot(x - cx, y - 40); if (d > 4.3 && d < 7.6) r.px(x, y, 0); }
      for (const s of [0, Math.PI]) for (let d = 4.6; d <= 7; d += 0.6) r.px(cx + d * Math.sin(g + s + 0.8), 40 - d * Math.cos(g + s + 0.8), 2);
    }
    if (Math.floor(t / T) % 2) name(r, 'STOP 2');
  },
  // фильтр эффекта: частота и резонанс, две ручки
  flt(r, t) {
    const c = Math.round(keys(t, 9.6, [[0, 50], [1.6, 50], [3, 92], [4, 92], [5.6, 12], [7, 12], [8.6, 50], [9.6, 50]])), q = Math.round(keys(t, 9.6, [[0, 49], [3, 49], [4.4, 90], [6.6, 90], [8, 49], [9.6, 49]]));
    r.base('flt'); fxOn(r, 6, 18); r.clear(4, 54, 44, 60); r.text(String(c), 13, 54, { align: 'center' }); r.text(String(q), 35, 54, { align: 'center' });
    r.rect(11, 41, 14, 44); r.clear(33, 33, 36, 36);
    for (const [cx, cy, v] of [[13, 45, c], [35, 37, q]]) { const a = (v - 50) / 100 * 4.7, x = Math.round(cx - 0.5 + 3 * Math.sin(a)), y = Math.round(cy - 0.5 - 3 * Math.cos(a)); r.rect(x, y, x + 1, y + 1, 2); }
  },
  // дисторшн: чем сильнее пресет, тем дальше вправо забит сигнал; каждая доля поддаёт
  dst(r, t) {
    const n = Math.floor(t / 4.8) % 4, g = 1 + n * 0.55 + pulse(t) * 0.7;
    r.base('dst'); fxOn(r, 6, 18);
    for (let y = 32; y <= 50; y++) for (let x = 4; x <= 43; x++) { const m = 4 + 39 * ((x - 4) / 39) ** g, q = x - 2 * Math.round((x - m) / 2); r.px(x, y, BASE.dst[y * W + clamp(q, 4, 43)]); }
    name(r, ['PUSH', 'DRIVE', 'BLOW', 'DSTROY'][n]);
  },
  // крашер: сигнал бежит по дорожкам платы, пресеты дробят его крупнее
  cru(r, t) {
    const n = Math.floor(t / 4.8) % 4, grain = [1, 2, 3, 5][n];
    r.base('cru'); fxOn(r, 6, 18);
    WIRES.forEach((w, i) => { const T = BEAT * 2, q = ((t + i * 0.31) % T) / T, head = Math.floor(q * (w.length + 6) / grain) * grain; for (let k = 0; k < 4 + n; k++) { const c = w[head - k]; if (c) r.px(c[0], c[1], 2); } });
    name(r, ['SHAPE', 'BEND', 'CHIP', 'BIT'][n]);
  },
};

/* ---------- Квадрат ---------- */
// Рисунок остаётся 48 × 64, экран — 64 × 64. Полоса рядов либо стоит посередине, либо раздвигается: после столбца x
// вставляются n столбцов — повтор последних p. Так пустое место расходится, а плашки и растры тянутся без искажений.
export const WIDE = 64;
const HEAD = [0, 18, [10, 4], [37, 4]], TITLE = [19, 30, [30, 8]], META = [0, 24, [23, 8]], SPREAD = {
  home: [[0, 14, [24, 8]], [15, 63, [29, 8]]], homefx: [[0, 14, [24, 8]], [15, 63, [29, 8]]], fader: [[0, 14, [24, 8]], [15, 63, [31, 8]]], trec: [[0, 14, [24, 8]]], tsync: [[0, 14, [24, 8]]],
  filter: [META, [25, 35, [30, 8]]], eq: [META, [25, 35, [20, 8]]], comp: [META, [25, 35, [30, 8]]], gain: [META, [25, 35, [27, 8]]], pan: [META, [25, 35, [25, 8]]], fxsend: [META, [25, 35, [25, 8]]],
  ret: [HEAD], cho: [HEAD, TITLE, [31, 47, [30, 6, 6]], [48, 50, [5, 4], [41, 4]]], rev: [HEAD, TITLE, [31, 51, [41, 8, 2]]], frz: [HEAD, TITLE], tpe: [HEAD, TITLE, [31, 51, [23, 8]]], flt: [HEAD, TITLE, [31, 63, [24, 8]]], dst: [HEAD, TITLE, [31, 51, [5, 8]]], cru: [HEAD, TITLE],
};
const MAPS = Object.fromEntries(NAMES.map((n) => {
  const m = new Int16Array(WIDE * H).fill(-1);
  for (let y = 0; y < H; y++) {
    const cuts = (SPREAD[n] || []).find(([a, b]) => y >= a && y <= b)?.slice(2) || [], cols = [];
    for (let x = 0; x < W; x++) { cols.push(x); for (const [at, k, p = 1] of cuts) if (at === x) for (let i = 0; i < k; i++) cols.push(x - p + 1 + (i % p)); }
    const pad = (WIDE - cols.length) >> 1; cols.forEach((x, i) => { m[y * WIDE + pad + i] = y * W + x; });
  }
  return [n, m];
}));

/* ---------- Готовые картинки ---------- */
// просвет внутри красной плашки (буква на ней): красное есть с четырёх сторон — остаётся чёрным и на светлом экране
const onRed = (b, i) => {
  const x = i % WIDE, y = (i - x) / WIDE, see = (dx, dy) => { for (let k = 1; k <= 16; k++) { const u = x + dx * k, v = y + dy * k; if (u < 0 || v < 0 || u >= WIDE || v >= H) return false; if (b[v * WIDE + u] === 2) return true; } return false; };
  return see(0, -1) && see(0, 1) && see(-1, 0) && see(1, 0);
};
// 0 — пусто (виден корпус), 1 — рисунок, 2 — красный; под курсором: 3 — рисунок, 4 — фон; 5 — чёрное на красном
const DARK = [0, 0, 0], PALE = [225, 229, 234], RED = [255, 6, 2];
/** Набор экранов: draw(имена, t) обновляет картинки, image(имя) отдаёт холст. Повторы одного экрана делят картинку. */
// У сплошных плашек снимаем угловые плитки, у крупных — ступенькой: угол плашки скруглён, а не прямой. 6 — снятая плитка.
function trim(b) {
  const at = (x, y) => (x < 0 || y < 0 || x >= WIDE || y >= H ? 0 : b[y * WIDE + x]), off = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < WIDE; x++) if (b[y * WIDE + x]) for (const sx of [1, -1]) {
    if (at(x - sx, y)) continue;
    for (const sy of [1, -1]) {
      if (at(x - 2 * sx, y) || at(x, y - 2 * sy) || at(x, y - sy) || at(x - sx, y - sy) || at(x - sx, y + sy) || at(x + sx, y - sy)) continue; let n = 1; while (n < 13 && at(x + sx * n, y) && at(x, y + sy * n)) n++;
      if (n < 6 || !(at(x + sx, y + sy) || (n > 7 && at(x + 2 * sx, y + 2 * sy)))) continue; off.push([x, y]); if (n > 10) off.push([x + sx, y], [x, y + sy]);
    }
  }
  for (const [x, y] of off) b[y * WIDE + x] = 6;
}
export function makeScreens(scale = 8) {
  const make = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const small = make(WIDE, H), sc = small.getContext('2d', { willReadFrequently: true }), data = sc.createImageData(WIDE, H), r = new Raster(), wide = new Uint8Array(WIDE * H);
  // каждый пиксель экрана — плитка со скруглением: маска вырезает её из залитой клетки
  const mask = make(WIDE * scale, H * scale), mc = mask.getContext('2d'); mc.beginPath(); for (let y = 0; y < H; y++) for (let x = 0; x < WIDE; x++) mc.roundRect((x + 0.05) * scale, (y + 0.05) * scale, scale * 0.9, scale * 0.9, scale * 0.28); mc.fill();
  const noise = Float32Array.from({ length: WIDE * H }, (_, i) => rnd(i % WIDE, Math.floor(i / WIDE)));
  const set = Object.fromEntries(NAMES.map((n, i) => [n, { canvas: null, last: new Uint8Array(WIDE * H).fill(9), light: 0, seed: i, t: NaN, hot: new Float32Array(WIDE * H * 8), busy: new Uint8Array(WIDE * H) }]));
  /**
   * Пиксель не щёлкает, а разгорается и остывает: значение дважды догоняет цель (мягкий вход, мягкий выход), погасший уходит через красный.
   * hot — по восемь чисел на пиксель: цвет и прозрачность первой и второй ступени. Возвращает true, пока что-то ещё движется.
   */
  const warm = (s, C, dt) => {
    const { last, hot, busy } = s, up = 1 - Math.exp(-dt / 0.034), down = 1 - Math.exp(-dt / 0.062), jump = !(dt > 0 && dt < 0.3); let live = false;
    for (let i = 0; i < last.length; i++) {
      if (!busy[i]) continue; const v = last[i], k = i * 8, A = v ? 255 : 0;
      if (jump) { const c = C[v]; for (let j = 0; j < 3; j++) hot[k + j] = hot[k + 4 + j] = c[j]; hot[k + 3] = hot[k + 7] = A; busy[i] = 0; continue; }
      const c = v ? C[v] : RED, q = v ? up : down; let far = 0;
      if (v && hot[k + 7] < 3) for (let j = 0; j < 3; j++) hot[k + j] = hot[k + 4 + j] = c[j];   // загорается сразу своим цветом
      for (let j = 0; j < 4; j++) { const to = j < 3 ? c[j] : A, w = j < 3 && !v ? q * 0.6 : q; hot[k + j] += (to - hot[k + j]) * w; hot[k + 4 + j] += (hot[k + j] - hot[k + 4 + j]) * w; if (v || j === 3) far = Math.max(far, Math.abs(to - hot[k + 4 + j])); }
      if (far < 2) { for (let j = 0; j < 3; j++) hot[k + j] = hot[k + 4 + j] = C[v][j]; hot[k + 3] = hot[k + 7] = A; busy[i] = 0; } else live = true;
    }
    return live;
  };
  return {
    size: scale,
    /** light — доля «светлой темы» под курсором: пиксели переворачиваются россыпью. show — доля проявления при загрузке. */
    draw(names, t, show = 1) {
      for (const n of names) {
        const s = set[n]; DRAW[n](r, t + s.seed * BEAT * 8);
        const gone = clamp(show * 1.9 - (s.seed % 8) * 0.11), b = wide, m = MAPS[n]; let same = true; for (let i = 0; i < m.length; i++) wide[i] = m[i] < 0 ? 0 : r.b[m[i]]; trim(wide);
        for (let i = 0; i < b.length; i++) {
          let v = b[i]; const cut = v === 6; if (cut || (gone < 1 && noise[i] > gone)) v = 0;
          if (v !== 2 && (theme.light || s.light > 0) && !v && !cut && onRed(b, i)) v = 5; else if (s.light > 0 && noise[i] < s.light) v = v === 2 ? 2 : v ? 3 : 4;
          if (v !== s.last[i]) { same = false; s.last[i] = v; s.busy[i] = 1; }
        }
        const dt = t - s.t; s.t = t; if (same && !s.live && s.canvas) continue;
        const ink = theme.light ? DARK : PALE, bg = theme.light ? PALE : DARK, C = [bg, ink, RED, bg, ink, DARK]; s.live = warm(s, C, dt);
        for (let i = 0; i < b.length; i++) { const k = i * 4, h = i * 8 + 4; data.data[k] = s.hot[h]; data.data[k + 1] = s.hot[h + 1]; data.data[k + 2] = s.hot[h + 2]; data.data[k + 3] = s.hot[h + 3]; }
        sc.putImageData(data, 0, 0);
        if (!s.canvas) { s.canvas = make(WIDE * scale, H * scale); s.ctx = s.canvas.getContext('2d'); }
        s.ctx.imageSmoothingEnabled = false; s.ctx.clearRect(0, 0, WIDE * scale, H * scale); s.ctx.drawImage(small, 0, 0, WIDE * scale, H * scale); s.ctx.globalCompositeOperation = 'destination-in'; s.ctx.drawImage(mask, 0, 0); s.ctx.globalCompositeOperation = 'source-over';
        if (s.light > 0) {                                      // под курсором фон экрана залит сплошь, плитки лежат на нём
          for (let i = 0; i < b.length; i++) { const k = i * 4; data.data[k] = ink[0]; data.data[k + 1] = ink[1]; data.data[k + 2] = ink[2]; data.data[k + 3] = noise[i] < s.light ? 255 : 0; }
          sc.putImageData(data, 0, 0); s.ctx.globalCompositeOperation = 'destination-over'; s.ctx.drawImage(small, 0, 0, WIDE * scale, H * scale); s.ctx.globalCompositeOperation = 'source-over';
        }
      }
    },
    image: (n) => set[n].canvas,
    /** Сменилась тема: картинки собираются заново. */
    repaint() { for (const n of NAMES) { set[n].last.fill(9); set[n].t = NaN; } },
    light(n, v) { set[n].light = v; },
    /** Для проверки: буфер экрана n в момент t без сдвига фазы. */
    raw(n, t) { DRAW[n](r, t); return r.b.slice(); },
  };
}
