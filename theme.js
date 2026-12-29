// Две темы сцены, у каждой два режима: холодный и тёплый. Рисование везде говорит цветами тёмной темы; холст подменяет их по таблице, поэтому тумблер перекрашивает всё разом.
// Светлый тон один — #e1e5ea: в тёмной теме он рисунок, в инверсии фон. Красный общий, и на красном всегда чёрный.
import { squircle } from './camera.js?v=42';
export const LIGHT = '#e1e5ea', INK_ON_RED = '#000001';
const INVERT = {
  [LIGHT]: '#000', '#000': LIGHT, [INK_ON_RED]: '#000', '#fff': '#000', '#fff6f4': '#000',
  '#696464': '#8b9098', '#716c6c': '#8b9098', '#7d7575': '#666b73', '#8c8686': '#5d626a', '#373434': '#b4bac3', '#3a3737': '#b0b6bf', '#201e1e': '#c6cbd3', '#262626': '#c2c8d0', '#1d1b1b': '#ced3da', '#2c2929': '#c2c8d0',
  '#730301': '#ef8182', '#3d0201': '#d06a6b',
};
for (const k of Object.keys(INVERT)) INVERT[k.toUpperCase()] = INVERT[k];
export const theme = { light: false, warm: false };

/* ---------- Тёплый режим ---------- */
// Тон снят с картинки владельца 30.12: холодная палитра, умноженная на розовый, — #e1e5ea становится #dab9be, #b4bac3 — #ae969e.
// Днём чёрный чистый, ночью фон чуть приподнят в тот же тон. Красный общий, светлые красные — с той же картинки.
const DAY = [0xda, 0xb9, 0xbe], PINK = parts(LIGHT).map((v, i) => DAY[i] / v), NIGHT = [11, 8, 9], ROSY = { '#ef8182': '#ec5e66', '#d06a6b': '#c94d54' };
/** Во сколько раз тёплый тон меняет каналы — для фона из точек. */
export const TINGE = PINK;
function parts(c) { return (c.length === 4 ? [1, 2, 3].map((i) => c[i] + c[i]) : [1, 3, 5].map((i) => c.slice(i, i + 2))).map((h) => parseInt(h, 16)); }
function heat(c, light) {
  if (ROSY[c]) return ROSY[c]; const v = parts(c); if (Math.max(...v) - Math.min(...v) > 16) return c;                  // красный и его оттенки
  return '#' + v.map((q, i) => Math.round(q * PINK[i] + (light ? 0 : NIGHT[i] * (1 - q / 255))).toString(16).padStart(2, '0')).join('');
}
const WARM = [new Map(), new Map()], warmth = (c) => { if (typeof c !== 'string' || c[0] !== '#') return c; const m = WARM[+theme.light]; let q = m.get(c); if (!q) m.set(c, q = heat(c, theme.light)); return q; };
/** Цвет, каким он ляжет на холст в текущей теме. */
export const tint = (c) => { if (c === INK_ON_RED) return '#000'; const q = theme.light ? INVERT[c] ?? c : c; return theme.warm ? warmth(q) : q; };
/** То же числами 0…255 — для картинок по пикселям и плавных смесей. */
export const tone = (c) => parts(tint(c));
/** Выбрать тему и отдать её цвета странице: фон, текст, подложки. */
export function dress(light, warm) {
  theme.light = !!light; theme.warm = !!warm; const { classList, style } = document.documentElement; classList.toggle('light', theme.light); classList.toggle('warm', theme.warm);
  for (const [name, c] of [['bg', '#000'], ['fg', LIGHT], ['hot', '#fff6f4'], ['low', '#1d1b1b'], ['mid', '#373434'], ['soft', '#8c8686']]) style.setProperty('--' + name, tint(c));
}
/**
 * Холст, который понимает тему: fillStyle и strokeStyle проходят через таблицу. Все скругления на нём — сквирклы;
 * у пикселя мельче 5 точек разницы не видно, там остаётся быстрый способ браузера.
 */
export function themed(ctx) {
  for (const key of ['fillStyle', 'strokeStyle']) {
    const own = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, key);
    Object.defineProperty(ctx, key, { get() { return own.get.call(ctx); }, set(v) { own.set.call(ctx, tint(v)); } });
  }
  const round = ctx.roundRect;
  ctx.roundRect = (x, y, w, h, r) => { if (typeof r !== 'number' || r < 1.5) round.call(ctx, x, y, w, h, r); else squircle(ctx, x, y, w, h, r); };
  return ctx;
}
