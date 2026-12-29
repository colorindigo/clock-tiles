// Камера сцены. p = 0 — изометрия 30° (как в макете), p = 1 — фронтально, между ними настоящий поворот:
// азимут 45° → 0°, наклон 35.26° → 90°. Точка (u, v, z) → картинка: x = u·ux + v·vx, y = u·uy + v·vy − z·zy.
const TILT = Math.asin(Math.tan(Math.PI / 6));      // наклон изометрии
const mix = (a, b, p) => a + (b - a) * p;

export function camera(p) {
  const az = Math.PI / 4 * (1 - p), el = mix(TILT, Math.PI / 2, p), s = mix(Math.sqrt(1.5), 1, p);
  const ux = s * Math.cos(az), vx = s * Math.sin(az), uy = -s * Math.sin(az) * Math.sin(el), vy = s * Math.cos(az) * Math.sin(el);
  const det = ux * vy - vx * uy;
  return {
    p, ux, uy, vx, vy, det,
    zy: p >= 1 ? 0 : s * Math.cos(el),              // видимая высота стенок: фронтально её нет
    lift: mix(1, 0.6, p),                           // ход плашек вверх остаётся и фронтально, иначе движения не видно
    upU: vx / det, upV: -ux / det,                  // единица вверх по картинке, выраженная в осях плоскости
    angle: 45 * (1 - p),
  };
}
export const ISO = camera(0);

/** Картинка → плоскость экрана (z = 0). */
export const unproject = (c, x, y) => [(x * c.vy - y * c.vx) / c.det, (c.ux * y - c.uy * x) / c.det];

/* ---------- Сквиркл ---------- */
// Скругление как в Figma при сглаживании 100 %: дуга начинается за два радиуса до угла, а середина угла стоит там же, где у круга.
// Места на два радиуса нет — сглаживания меньше; у круга и пилюли его нет вовсе. Угол — одна кривая: отступы от угла p и q.
function corner(w, h, r) {
  const p = Math.min(2 * r, w / 2, h / 2), k = (4 - 2.3431458 * r / p) / 3;
  return [p, p * (1 - k)];
}
/** Добавляет сквиркл в путь (холст или Path2D). */
export function squircle(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2); if (!(r > 0)) { ctx.rect(x, y, w, h); return; }
  const [p, q] = corner(w, h, r), X = x + w, Y = y + h;
  ctx.moveTo(x + p, y); ctx.lineTo(X - p, y); ctx.bezierCurveTo(X - q, y, X, y + q, X, y + p);
  ctx.lineTo(X, Y - p); ctx.bezierCurveTo(X, Y - q, X - q, Y, X - p, Y);
  ctx.lineTo(x + p, Y); ctx.bezierCurveTo(x + q, Y, x, Y - q, x, Y - p);
  ctx.lineTo(x, y + p); ctx.bezierCurveTo(x, y + q, x + q, y, x + p, y); ctx.closePath();
}
// точка угла, крайняя по направлению (nx, ny): отсчёт от вершины внутрь
function brink(w, h, r, nx, ny) {
  r = Math.min(r, w / 2, h / 2); if (!(r > 0)) return [0, 0];
  const [p, q] = corner(w, h, r), a = (q - p) * nx, b = q * (ny - nx), c = (p - q) * ny, A = a - 2 * b + c, B = 2 * (b - a);
  const D = Math.sqrt(Math.max(0, B * B - 4 * A * a)), ok = (t) => t >= -1e-6 && t <= 1 + 1e-6;
  let t = Math.abs(A) < 1e-9 ? (B ? -a / B : 0) : (-B + D) / (2 * A); if (!ok(t)) t = (-B - D) / (2 * A); t = Math.max(0, Math.min(1, t || 0));
  const u = 1 - t; return [p * u * u * u + 3 * q * u * u * t, 3 * q * u * t * t + p * t * t * t];
}

/**
 * Тело под сквирклом: тот же контур на len ниже по картинке и полоса между крайними точками.
 * Добавляет в текущий путь; координаты — в осях плоскости.
 */
export function sweep(ctx, cam, x, y, w, h, r, len) {
  const a = cam.upU, b = -cam.upV, n = Math.hypot(a, b), dx = -a * len, dy = b * len, [ex, ey] = brink(w, h, r, b / n, a / n);
  ctx.roundRect(x + dx, y + dy, w, h, r);
  const lx = x + ex, ly = y + ey, rx = x + w - ex, ry = y + h - ey;
  ctx.moveTo(lx, ly); ctx.lineTo(rx, ry); ctx.lineTo(rx + dx, ry + dy); ctx.lineTo(lx + dx, ly + dy); ctx.closePath();
}

/**
 * Плотность холста: сколько его точек на одну точку страницы. На обычном экране рисуем вдвое крупнее, и браузер сжимает,
 * иначе линия тоньше точки рвётся в пунктир. На Retina плотность своя. Потолок площади — чтобы большой монитор не тормозил.
 */
export function density(w, h) {
  const own = Math.min(window.devicePixelRatio || 1, 3), want = own < 2 ? own * 2 : own;
  return Math.max(Math.min(own, 2), Math.min(want, Math.sqrt(16e6 / Math.max(1, w * h))));
}
/** Тонкая линия по текущему пути (или path): толщина одна под любым углом и не меньше MIN_HAIR точки страницы. */
const MIN_HAIR = 0.75;
export function hair(ctx, width, path) {
  const m = ctx.getTransform();
  if (path) { const q = new Path2D(); q.addPath(path, m); path = q; }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.lineWidth = Math.max(width * Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)), MIN_HAIR * (ctx.px || 1));
  if (path) ctx.stroke(path); else ctx.stroke();
  ctx.setTransform(m);
}
