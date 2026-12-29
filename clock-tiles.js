// Часы из плашек — изометрический телефон, цифры собраны из плашек-клавиш, показывают текущее время: часы, минуты, секунды.
// Источник: Figma «Appbooster-Branding», Playground II, фрейм 6583:68791, средний телефон (группа 6583:68794).
// Фон (телефон без цифр) — bg-long.svg: тот же телефон, удлинённый на секцию секунд (tools/build_long.py).
// Цифры рисуются здесь, на canvas поверх фона.
//
// Смена цифры: старые плашки поднимаются и тают (кривая «назад»), новые поднимаются снизу на место (кривая «вперёд»).
// Наведение — как у плиток хиро главной: верх почти белый, боковина по высоте уходит из розового через красный
// в темноту. Ступени цвета — слой depth тех плиток (SPLINE.icon.hover). Кривые и длительности наведения — те же, что у плиток хиро главной (prototype/hero-tiles/tiles-hero.js).

import { theme, themed, tone } from './theme.js?v=42';
import { density, ISO, sweep } from './camera.js?v=42';

export const EASE_ENTER = [0.72, 0, 0, 1]; // вперёд: появление, подъём наведения
export const EASE_EXIT = [1, 0, 0.28, 1];  // назад: уход старой цифры, опускание после наведения

/* ---------- Геометрия, снятая с Figma ---------- */
// Плоскость экрана телефона — изометрия 30°: ось колонок U = (cos30, −sin30), ось рядов V = (cos30, sin30).
// Точка плоскости (u, v) → кадр: x = (u + v)·cos30, y = (v − u) / 2.
const COS30 = Math.cos(Math.PI / 6);
export const FRAME = { x0: 800, y0: -98, w: 817, h: 652 }; // кадр в единицах фрейма Figma, вместе с третьей секцией
export const GEOM = {
  pitch: 21.1,      // шаг плашек (по центрам)
  face: 21.27,      // сторона верха плашки
  long: 42.21,      // длинная плашка на две клетки
  radius: 6.33,     // скругление верха
  side: 2.0,        // видимая толщина плашки под верхом
  stroke: 0.33,     // обводка верха
  top: '#e1e5ea',
  edge: '#696464',
};
// Начало решётки телефона: центр клетки (0, 0) первой цифры, в координатах плоскости.
// Цифры стоят в колонках 0, 5 · 11, 16 · 22, 27: 4 колонки на цифру, зазор 1, между парами — 2 под двоеточие.
export const PHONES = [
  { u0: 162.1, v0: 864.8 },
];
const BOX = [0, 5, 11, 16, 22, 27];

// Шрифт 4 × 5 из макета: [колонка, ряд, длина, направление]. s — одна клетка, h — две по колонкам, v — две по рядам.
// Все десять цифр есть в макете (90:17, 42:53, 68:53); длинные плашки — там же, где в макете.
export const GLYPHS = {
  0: [[1,0,1,'s'],[2,0,1,'s'],[0,1,1,'s'],[3,1,2,'v'],[0,2,2,'v'],[3,3,1,'s'],[1,4,1,'s'],[2,4,1,'s']],
  1: [[2,0,1,'s'],[1,1,1,'s'],[2,1,1,'s'],[0,2,1,'s'],[2,2,1,'s'],[2,3,1,'s'],[1,4,2,'h']],
  2: [[0,0,1,'s'],[1,0,1,'s'],[2,0,1,'s'],[3,0,2,'v'],[1,2,1,'s'],[2,2,1,'s'],[0,3,1,'s'],[0,4,1,'s'],[1,4,1,'s'],[2,4,2,'h']],
  3: [[0,0,1,'s'],[1,0,1,'s'],[2,0,1,'s'],[3,1,1,'s'],[0,2,2,'h'],[2,2,1,'s'],[3,3,1,'s'],[0,4,1,'s'],[1,4,1,'s'],[2,4,1,'s']],
  4: [[1,0,1,'s'],[0,1,1,'s'],[3,1,1,'s'],[0,2,1,'s'],[1,2,2,'h'],[3,2,1,'s'],[3,3,1,'s'],[3,4,1,'s']],
  5: [[0,0,2,'v'],[1,0,1,'s'],[2,0,1,'s'],[3,0,1,'s'],[0,2,1,'s'],[1,2,1,'s'],[2,2,1,'s'],[3,2,1,'s'],[3,3,1,'s'],[0,4,1,'s'],[1,4,2,'h']],
  6: [[1,0,1,'s'],[2,0,1,'s'],[3,0,1,'s'],[0,1,1,'s'],[0,2,2,'h'],[2,2,1,'s'],[3,2,1,'s'],[0,3,1,'s'],[3,3,1,'s'],[1,4,1,'s'],[2,4,1,'s']],
  7: [[0,0,2,'h'],[2,0,1,'s'],[3,0,1,'s'],[3,1,1,'s'],[2,2,1,'s'],[1,3,1,'s'],[1,4,1,'s']],
  8: [[1,0,1,'s'],[2,0,1,'s'],[0,1,1,'s'],[3,1,1,'s'],[1,2,2,'h'],[0,3,1,'s'],[3,3,1,'s'],[1,4,1,'s'],[2,4,1,'s']],
  9: [[0,0,2,'v'],[1,0,1,'s'],[2,0,1,'s'],[3,0,1,'s'],[3,1,2,'v'],[1,2,1,'s'],[2,2,1,'s'],[3,3,1,'s'],[1,4,2,'h']],
};

// Начертание цифр: решётка, размер плашки и буквы. Пара цифр всегда стоит по центру своей секции телефона.
export const DIGITS_PHONE = { glyphs: GLYPHS, pitch: GEOM.pitch, face: GEOM.face, long: GEOM.long, radius: GEOM.radius, line: true, rowMs: 34, at: (k) => [BOX[k] * GEOM.pitch, 0] };
/** Цифры виджетов: 5 × 7 одинаковых плашек. Плашка чуть толще, чем у цифр макета; телефон под них вырастает (GROW).
 *  cells(d) → [[колонка, ряд], …]; size и radius — доли шага. Цифры стоят по центру экрана, секции — на шаге DOT_SECTION. */
export const DOT_SECTION = 296, SCREEN_MID = [469.7, 910.45];
export function dotDigits(cells, { pitch = 23.2, size = 0.97, radius = 0.3 } = {}) {
  const du = SCREEN_MID[0] - PHONES[0].u0, dv = SCREEN_MID[1] - PHONES[0].v0;
  return {
    glyphs: Array.from({ length: 10 }, (_, d) => cells(d).map(([c, r]) => [c, r, 1, 's'])),
    pitch, face: pitch * size, long: pitch * (1 + size), radius: pitch * size * radius, line: false, rowMs: 24,
    at: (k) => [du + ((k >> 1) - 1) * DOT_SECTION + (k % 2 ? 1 : -5) * pitch, dv - 3 * pitch],
  };
}

export const DEFAULTS = {
  digits: DIGITS_PHONE,
  change: {
    outMs: 520,       // старая плашка: подъём и таяние, кривая «назад»
    outRise: 26,      // на сколько поднимается, единицы кадра
    inMs: 560,        // новая плашка: подъём снизу на место, кривая «вперёд»
    inDepth: 22,      // откуда поднимается: столько ниже своего места
    inAfterMs: 140,   // новая цифра стартует через столько после старой
                      // волна по рядам цифры, сверху вниз, — rowMs начертания
    colMs: 12,        // и внутри ряда
  },
  hover: {
    riseMs: 500,      // как у плиток хиро: подъём, кривая «вперёд»
    fallMs: 1000,     // опускание, кривая «назад»
    lift: 13,         // подъём плашки, единицы кадра
    glowTop: '#fff6f4',
    // боковина от верха (0) до основания (1): те же пять ступеней, что у плиток хиро
    // последняя ступень — цвет фона: в темноту ночью, в светлый тон днём
    glowSideLight: [[0, [60, 0, 0]], [0.028, [120, 3, 1]], [0.253, [255, 6, 2]], [0.653, '#730301'], [1, '#000']],
    glowSide: [[0, [255, 215, 215]], [0.028, [255, 176, 176]], [0.253, [255, 97, 97]], [0.653, [109, 0, 0]], [1, '#000']],
  },
  view: null,          // () => { cam, ox, oy, k }: камера сцены; без неё — изометрия в кадре FRAME
  pointerTarget: null, // где слушать курсор; по умолчанию canvas
  debug: false,
};

/* ---------- Кубическая Безье → таблица ---------- */
function makeEase([x1, y1, x2, y2], n = 1024) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const X = (s) => ((ax * s + bx) * s + cx) * s;
  const Y = (s) => ((ay * s + by) * s + cy) * s;
  const lut = new Float32Array(n + 1);
  for (let i = 0; i <= n; i++) {
    const x = i / n; let lo = 0, hi = 1;
    for (let k = 0; k < 28; k++) { const m = (lo + hi) / 2; if (X(m) < x) lo = m; else hi = m; }
    lut[i] = Y((lo + hi) / 2);
  }
  return (p) => {
    if (p <= 0) return 0; if (p >= 1) return 1;
    const f = p * n, i = f | 0; return lut[i] + (lut[i + 1] - lut[i]) * (f - i);
  };
}
export const easeEnter = makeEase(EASE_ENTER);
export const easeExit = makeEase(EASE_EXIT);
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);

/* ---------- Плашка ---------- */
function makePlate(phone, slot, [c, r, len, dir], D) {
  const P = D.pitch, [du, dv] = D.at(slot);
  let u = phone.u0 + du + c * P, v = phone.v0 + dv + r * P;
  if (dir === 'h') u += P / 2;
  if (dir === 'v') v += P / 2;
  return {
    key: `${c},${r},${len},${dir}`, c, r,
    u, v,                                    // центр верха в покое, координаты плоскости экрана
    lu: dir === 'h' ? D.long : D.face,       // размер вдоль колонок
    lv: dir === 'v' ? D.long : D.face,       // вдоль рядов
    rad: D.radius, line: D.line,
    state: 'idle', t0: 0, delay: 0, z0: 0, a0: 1,
    z: 0, a: 1,                              // подъём смены (вверх по экрану) и прозрачность
    h: 0, hFrom: 0, hTarget: 0, hT0: -1e9,   // наведение
  };
}

/* ---------- Монтаж ---------- */
export function mountClockTiles(container, options = {}) {
  const o = {
    ...DEFAULTS, ...options,
    change: { ...DEFAULTS.change, ...(options.change || {}) },
    hover: { ...DEFAULTS.hover, ...(options.hover || {}) },
  };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  container.appendChild(canvas);
  const ctx = themed(canvas.getContext('2d'));
  // точка (u, v) на высоте z → CSS px: ox + k·(u·ux + v·vx), oy + k·(u·uy + v·vy − z)
  let own = null;
  const view = () => (o.view ? o.view() : own);
  const place = (p, w) => [w.ox + w.k * (p.u * w.cam.ux + p.v * w.cam.vx), w.oy + w.k * (p.u * w.cam.uy + p.v * w.cam.vy)];
  const rise = (p, w) => (p.z + o.hover.lift * p.h) * w.cam.lift;   // на сколько верх выше своего места по картинке

  // время: настоящее или замороженное для проверки по кадрам
  const t0 = performance.now();
  let frozen = null;
  const clock = () => (frozen != null ? frozen : performance.now());

  // текущее время; shiftMs — отладочный сдвиг (tick() перематывает на следующую смену)
  let shiftMs = 0;
  const fmt = () => {
    const d = new Date(Date.now() + shiftMs);
    return [d.getHours(), d.getMinutes(), d.getSeconds()].flatMap((n) => [Math.floor(n / 10), n % 10]);
  };
  let D = o.digits;
  const phones = PHONES.map((ph) => {
    const slots = fmt().map((d, k) => ({ digit: d, plates: D.glyphs[d].map((g) => makePlate(ph, k, g, D)) }));
    return { ...ph, slots };
  });

  function changeSlot(phone, k, digit, now, force = false) {
    const slot = phone.slots[k];
    if (slot.digit === digit && !force) return;
    slot.digit = digit;
    const ch = o.change;
    for (const p of slot.plates) {
      if (p.state === 'out') continue;
      p.state = 'out'; p.z0 = p.z; p.a0 = p.a; p.t0 = now;
      p.delay = reduced ? 0 : p.r * D.rowMs + p.c * ch.colMs;
    }
    for (const g of D.glyphs[digit]) {
      const p = makePlate(phone, k, g, D);
      p.state = 'in'; p.t0 = now + (reduced ? 0 : ch.inAfterMs);
      p.delay = reduced ? 0 : p.r * D.rowMs + p.c * ch.colMs;
      p.z = -ch.inDepth; p.a = 0;
      slot.plates.push(p);
    }
  }

  function sync(phone, now) {
    fmt().forEach((d, k) => changeSlot(phone, k, d, now));
  }

  /* ---------- Курсор ---------- */
  let pointer = null; // CSS px холста
  const target = o.pointerTarget || canvas;
  const onMove = (e) => {
    const r = canvas.getBoundingClientRect();
    pointer = [e.clientX - r.left, e.clientY - r.top];
  };
  const onLeave = () => { pointer = null; };
  target.addEventListener('pointermove', onMove);
  target.addEventListener('pointerdown', onMove);
  target.addEventListener('pointerleave', onLeave);

  // попадание в плашку целиком, от основания до поднятого верха: иначе она уходит вверх из-под курсора и гаснет
  const hitPlate = (p, w) => {
    if (p.a < 0.5) return false;
    const [X, Y] = place(p, w), { ux, uy, vx, vy, det } = w.cam, z0 = p.z * w.cam.lift;
    const x = (pointer[0] - X) / w.k, y = (pointer[1] - Y) / w.k + z0;
    // точка на высоте L над основанием: (du, dv) = A + L·B; ищем L, при котором обе координаты внутри верха
    let lo = 0, hi = o.hover.lift * p.h * w.cam.lift;
    for (const [A, B, half] of [[(x * vy - y * vx) / det, -vx / det, p.lu / 2], [(ux * y - uy * x) / det, ux / det, p.lv / 2]]) {
      if (Math.abs(B) < 1e-9) { if (Math.abs(A) > half) return false; continue; }
      const l1 = (-half - A) / B, l2 = (half - A) / B;
      lo = Math.max(lo, Math.min(l1, l2)); hi = Math.min(hi, Math.max(l1, l2));
    }
    return lo <= hi;
  };

  /* ---------- Обновление ---------- */
  let order = [];  // все плашки в порядке рисования: от дальних к ближним
  function update(now) {
    const ch = o.change, hv = o.hover;
    for (const ph of phones) {
      // время сменилось — меняются только те цифры, что стали другими
      if (!ticksPaused) sync(ph, now);
      for (const s of ph.slots) {
        for (const p of s.plates) {
          if (p.state === 'in') {
            const q = clamp01((now - p.t0 - p.delay) / ch.inMs), e = easeEnter(q);
            p.z = -ch.inDepth * (1 - e); p.a = e;
            if (q >= 1) { p.state = 'idle'; p.z = 0; p.a = 1; }
          } else if (p.state === 'out') {
            const q = clamp01((now - p.t0 - p.delay) / ch.outMs), e = easeExit(q);
            p.z = p.z0 + (ch.outRise - p.z0) * e; p.a = p.a0 * (1 - e);
            if (q >= 1) p.dead = true;
          }
        }
        if (s.plates.some((p) => p.dead)) s.plates = s.plates.filter((p) => !p.dead);
      }
    }
    order = [];
    for (const ph of phones) for (const s of ph.slots) for (const p of s.plates) order.push(p);
    const w = view(), { ux, uy, vx, vy } = w.cam;
    order.sort((a, b) => (a.u - b.u) * uy + (a.v - b.v) * vy || (a.u - b.u) * ux + (a.v - b.v) * vx);

    // наведение: самая ближняя плашка под курсором
    let hit = null;
    if (pointer) for (let i = order.length - 1; i >= 0; i--) if (hitPlate(order[i], w)) { hit = order[i]; break; }
    for (const p of order) {
      const want = p === hit ? 1 : 0;
      if (want !== p.hTarget) { p.hTarget = want; p.hFrom = p.h; p.hT0 = now; }
      if (p.hTarget === 1) {
        const q = clamp01((now - p.hT0) / hv.riseMs);
        p.h = p.hFrom + (1 - p.hFrom) * easeEnter(q);
      } else if (p.h > 0) {
        const q = clamp01((now - p.hT0) / hv.fallMs);
        p.h = p.hFrom * (1 - easeExit(q));
      }
    }
    return order.some((p) => p.state !== 'idle' || (p.h > 0 && p.h < 1) || (p.hTarget === 1 && p.h < 1));
  }

  /* ---------- Рисование ---------- */
  let scale = 1, dirty = true, drawn = null;   // drawn — камера последнего кадра
  function resize() {
    const r = container.getBoundingClientRect();
    const dpr = density(r.width, r.height);
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
    scale = dpr;
    own = { cam: ISO, ox: -FRAME.x0 * r.width / FRAME.w, oy: -FRAME.y0 * r.width / FRAME.w, k: r.width / FRAME.w };
    dirty = true;
  }

  const GLOW_STEP = 0.5;       // слой боковины наведения, CSS px
  const ramp = (stops, d) => {
    let i = 1; while (i < stops.length - 1 && stops[i][0] < d) i++;
    const at = (c) => (typeof c === 'string' ? tone(c) : c), d0 = stops[i - 1][0], a = at(stops[i - 1][1]), d1 = stops[i][0], b = at(stops[i][1]), q = clamp01((d - d0) / (d1 - d0));
    return `rgb(${a.map((v, n) => Math.round(v + (b[n] - v) * q)).join(',')})`;
  };

  function draw() {
    const w = view(), { cam } = w, S = w.k * scale;
    drawn = w;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const hv = o.hover;
    for (const p of order) {
      if (p.a <= 0.002 || (only && !only(p))) continue;
      const [X, Y] = place(p, w), up = rise(p, w);
      const seat = (z) => ctx.setTransform(S * cam.ux, S * cam.uy, S * cam.vx, S * cam.vy, scale * X, scale * Y - S * z);
      const face = () => { ctx.beginPath(); ctx.roundRect(-p.lu / 2, -p.lv / 2, p.lu, p.lv, p.rad); };
      const side = (len) => { ctx.beginPath(); sweep(ctx, cam, -p.lu / 2, -p.lv / 2, p.lu, p.lv, p.rad, len); ctx.fill(); };
      const rest = GEOM.side * cam.zy + hv.lift * p.h * cam.lift;   // подъём наведения вытягивает боковину до экрана
      ctx.globalAlpha = p.a;
      seat(up);
      if (p.h < 1) { ctx.fillStyle = GEOM.edge; side(rest); }
      if (p.h > 0.01) {
        // слои от основания к верху: цвет зависит только от высоты, как у плиток хиро
        const n = Math.max(2, Math.ceil(rest * w.k / GLOW_STEP));
        ctx.globalAlpha = p.a * p.h;
        for (let i = n; i > 0; i--) {
          seat(up - rest * (i - 1) / n);
          ctx.fillStyle = ramp(theme.light ? hv.glowSideLight : hv.glowSide, i / n); side(rest / n);
        }
        ctx.globalAlpha = p.a; seat(up);
      }
      face();
      ctx.fillStyle = GEOM.top; ctx.fill();
      if (p.h > 0.01) { ctx.globalAlpha = p.a * p.h; ctx.fillStyle = hv.glowTop; ctx.fill(); ctx.globalAlpha = p.a; }
      // обводка разделяет плашки, стоящие вплотную; между плашками с просветом она лишняя
      if (p.line) { ctx.lineWidth = GEOM.stroke; ctx.strokeStyle = GEOM.edge; ctx.globalAlpha = p.a * (1 - p.h); ctx.stroke(); }
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- Цикл ---------- */
  let ticksPaused = false; // отладка: часы стоят, цифры меняет только tick(i)
  let only = null;   // отладка: рисовать только плашки, прошедшие фильтр
  let raf = 0, visible = true, lastPointer = null, onFrame = null;
  function loop() {
    raf = requestAnimationFrame(loop);
    if (!visible && frozen == null) return;
    const now = clock();
    const animating = update(now);
    const pointerMoved = pointer !== lastPointer; lastPointer = pointer;
    if (animating || dirty || pointerMoved || frozen != null || view() !== drawn) { draw(); dirty = false; }
    if (onFrame) onFrame(now - t0);
  }
  const ro = new ResizeObserver(resize); ro.observe(container); resize();
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }); io.observe(container);
  update(clock()); draw();
  raf = requestAnimationFrame(loop);

  return {
    /** Сменить начертание: старые цифры уходят вверх, новые поднимаются, волной по секциям. */
    setDigits(next) {
      if (next === D) return; D = next; const now = clock();
      for (const ph of phones) fmt().forEach((d, k) => changeSlot(ph, k, d, now + (reduced ? 0 : k * 60), true));
    },
    /** Перерисовать: сменилась тема. */
    repaint() { dirty = true; },
    /** Отладка: остановить время на ms от старта (null — пустить снова). */
    freeze(ms) { frozen = ms == null ? null : t0 + ms; if (ms != null) { update(frozen); draw(); } },
    /** Отладка: перемотать часы на ms вперёд (по умолчанию секунда) и сыграть смену сейчас. */
    tick(i = 0, ms = 1000) { shiftMs += ms; const now = clock(); sync(phones[i], now); update(now); draw(); },
    /** Отладка: где плашки сейчас — центр верха с подъёмом, в CSS px контейнера. */
    probe() {
      const w = view();
      return phones.map((ph) => ph.slots.map((s) => s.plates.map((p) => {
        const [x, y] = place(p, w);
        return { key: p.key, state: p.state, x, y: y - rise(p, w) * w.k, a: +p.a.toFixed(3), h: +p.h.toFixed(3) };
      })));
    },
    /** Отладка: остановить и пустить автоматические тики. */
    pauseTicks(v = true) { ticksPaused = v; if (!v) shiftMs = 0; },
    /** Отладка: рисовать только плашки, для которых fn(plate) истинно (null — все). */
    only(fn) { only = fn; draw(); },
    /** Отладка: плашки как объекты — для фильтра only(). */
    plates(i, k) { return phones[i].slots[k].plates; },
    digits() { return phones.map((ph) => ph.slots.map((s) => s.digit).join('')); },
    set onFrame(fn) { onFrame = fn; },
    elapsed() { return clock() - t0; },
    canvas,
    destroy() {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      target.removeEventListener('pointermove', onMove);
      target.removeEventListener('pointerdown', onMove);
      target.removeEventListener('pointerleave', onLeave);
      canvas.remove();
    },
  };
}
