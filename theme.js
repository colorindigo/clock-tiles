// Две темы сцены. Рисование везде говорит цветами тёмной темы; холст подменяет их по таблице, поэтому тумблер перекрашивает всё разом.
// Светлый тон один — #e1e5ea: в тёмной теме он рисунок, в инверсии фон. Красный общий, и на красном всегда чёрный.
import { squircle } from './camera.js?v=38';
export const LIGHT = '#e1e5ea', INK_ON_RED = '#000001';
const INVERT = {
  [LIGHT]: '#000', '#000': LIGHT, [INK_ON_RED]: '#000', '#fff': '#000', '#fff6f4': '#000',
  '#696464': '#8b9098', '#716c6c': '#8b9098', '#7d7575': '#666b73', '#373434': '#b4bac3', '#3a3737': '#b0b6bf', '#201e1e': '#c6cbd3', '#262626': '#c2c8d0', '#1d1b1b': '#ced3da', '#2c2929': '#c2c8d0',
  '#730301': '#ef8182', '#3d0201': '#d06a6b',
};
for (const k of Object.keys(INVERT)) INVERT[k.toUpperCase()] = INVERT[k];
export const theme = { light: false };
/**
 * Холст, который понимает тему: fillStyle и strokeStyle проходят через таблицу. Все скругления на нём — сквирклы;
 * у пикселя мельче 5 точек разницы не видно, там остаётся быстрый способ браузера.
 */
export function themed(ctx) {
  for (const key of ['fillStyle', 'strokeStyle']) {
    const own = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, key);
    Object.defineProperty(ctx, key, { get() { return own.get.call(ctx); }, set(v) { own.set.call(ctx, theme.light ? INVERT[v] ?? v : v); } });
  }
  const round = ctx.roundRect;
  ctx.roundRect = (x, y, w, h, r) => { if (typeof r !== 'number' || r < 1.5) round.call(ctx, x, y, w, h, r); else squircle(ctx, x, y, w, h, r); };
  return ctx;
}
/** Цвет, каким он ляжет на холст в текущей теме. */
export const tint = (c) => (theme.light ? INVERT[c] ?? c : c);
