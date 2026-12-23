// Часы из плашек — изометрический телефон, цифры собраны из плашек-клавиш, показывают текущее время.
// Источник: Figma «Appbooster-Branding», Playground II, фрейм 6583:68791, средний телефон (группа 6583:68794).
// Фон (телефон без цифр) — bg-phone@3x.webp: кадр x 800…1416, y 18…554 фрейма, снят ×3.
// Цифры рисуются здесь, на canvas поверх фона.
//
// Смена цифры: старые плашки поднимаются и тают (кривая «назад»), новые поднимаются снизу на место (кривая «вперёд»).
// Наведение: плашка под курсором поднимается и загорается — верх светлеет, боковина красная, под ней красное гнездо.
// Кривые и длительности наведения — те же, что у плиток хиро главной (prototype/hero-tiles/tiles-hero.js).

export const EASE_ENTER = [0.72, 0, 0, 1]; // вперёд: появление, подъём наведения
export const EASE_EXIT = [1, 0, 0.28, 1];  // назад: уход старой цифры, опускание после наведения

/* ---------- Геометрия, снятая с Figma ---------- */
// Плоскость экрана телефона — изометрия 30°: ось колонок U = (cos30, −sin30), ось рядов V = (cos30, sin30).
// Точка плоскости (u, v) → кадр: x = (u + v)·cos30, y = (v − u) / 2.
const COS30 = Math.cos(Math.PI / 6);
export const FRAME = { x0: 800, y0: 18, w: 616, h: 536 }; // кадр внутри фрейма Figma, единицы фрейма
export const GEOM = {
  pitch: 21.1,      // шаг плашек (по центрам)
  face: 21.27,      // сторона верха плашки
  long: 42.21,      // длинная плашка на две клетки
  radius: 6.33,     // скругление верха
  side: 2.0,        // видимая толщина плашки под верхом
  stroke: 0.33,     // обводка верха
  top: '#d4caca',
  edge: '#696464',
};
// Начало решётки телефона: центр клетки (0, 0) первой цифры, в координатах плоскости.
// Цифры стоят в колонках 0, 5, 11, 16: 4 колонки на цифру, зазор 1, между парами — 2 под двоеточие.
export const PHONES = [
  { u0: 162.1, v0: 864.8 },
];
const BOX = [0, 5, 11, 16];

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

export const DEFAULTS = {
  seconds: false,   // false — часы:минуты; true — минуты:секунды (видно смену каждую секунду)
  change: {
    outMs: 520,       // старая плашка: подъём и таяние, кривая «назад»
    outRise: 26,      // на сколько поднимается, единицы кадра (ширина кадра 2269)
    inMs: 560,        // новая плашка: подъём снизу на место, кривая «вперёд»
    inDepth: 22,      // откуда поднимается: столько ниже своего места
    inAfterMs: 140,   // новая цифра стартует через столько после старой
    rowMs: 34,        // волна по рядам цифры: сверху вниз
    colMs: 12,        // и внутри ряда
  },
  hover: {
    riseMs: 500,      // как у плиток хиро: подъём, кривая «вперёд»
    fallMs: 1000,     // опускание, кривая «назад»
    lift: 9,          // подъём плашки, единицы кадра
    glowTop: '#fff6f4',
    glowSideTop: '#ff8a8a',
    glowSideBottom: '#ff0602', // красный из той же иллюстрации (двоеточие)
  },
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

const toFrame = (u, v) => [(u + v) * COS30, (v - u) / 2];

/* ---------- Плашка ---------- */
function makePlate(phone, slot, [c, r, len, dir]) {
  const P = GEOM.pitch, col = BOX[slot] + c;
  let u = phone.u0 + col * P, v = phone.v0 + r * P;
  if (dir === 'h') u += P / 2;
  if (dir === 'v') v += P / 2;
  const [fx, fy] = toFrame(u, v), x = fx - FRAME.x0, y = fy - FRAME.y0;
  return {
    key: `${c},${r},${len},${dir}`, c, r,
    x, y,                                    // центр верха в покое, единицы кадра
    lu: dir === 'h' ? GEOM.long : GEOM.face, // размер вдоль колонок
    lv: dir === 'v' ? GEOM.long : GEOM.face, // вдоль рядов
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
  const ctx = canvas.getContext('2d');

  // время: настоящее или замороженное для проверки по кадрам
  const t0 = performance.now();
  let frozen = null;
  const clock = () => (frozen != null ? frozen : performance.now());

  // текущее время; shiftMs — отладочный сдвиг (tick() перематывает на следующую смену)
  let shiftMs = 0;
  const fmt = () => {
    const d = new Date(Date.now() + shiftMs);
    const a = o.seconds ? d.getMinutes() : d.getHours(), b = o.seconds ? d.getSeconds() : d.getMinutes();
    return [Math.floor(a / 10), a % 10, Math.floor(b / 10), b % 10];
  };
  const phones = PHONES.map((ph) => {
    const slots = fmt().map((d, k) => ({ digit: d, plates: GLYPHS[d].map((g) => makePlate(ph, k, g)) }));
    return { ...ph, slots };
  });

  function changeSlot(phone, k, digit, now) {
    const slot = phone.slots[k];
    if (slot.digit === digit) return;
    slot.digit = digit;
    const ch = o.change;
    for (const p of slot.plates) {
      if (p.state === 'out') continue;
      p.state = 'out'; p.z0 = p.z; p.a0 = p.a; p.t0 = now;
      p.delay = reduced ? 0 : p.r * ch.rowMs + p.c * ch.colMs;
    }
    for (const g of GLYPHS[digit]) {
      const p = makePlate(phone, k, g);
      p.state = 'in'; p.t0 = now + (reduced ? 0 : ch.inAfterMs);
      p.delay = reduced ? 0 : p.r * ch.rowMs + p.c * ch.colMs;
      p.z = -ch.inDepth; p.a = 0;
      slot.plates.push(p);
    }
  }

  function sync(phone, now) {
    fmt().forEach((d, k) => changeSlot(phone, k, d, now));
  }

  /* ---------- Курсор ---------- */
  let pointer = null; // в единицах кадра
  const target = o.pointerTarget || canvas;
  const onMove = (e) => {
    const r = canvas.getBoundingClientRect();
    pointer = [((e.clientX - r.left) / r.width) * FRAME.w, ((e.clientY - r.top) / r.height) * FRAME.h];
  };
  const onLeave = () => { pointer = null; };
  target.addEventListener('pointermove', onMove);
  target.addEventListener('pointerdown', onMove);
  target.addEventListener('pointerleave', onLeave);

  // попадание в верх плашки на её текущей высоте: точка переводится в оси U, V плашки
  const hitPlate = (p, px, py) => {
    if (p.a < 0.5) return false;
    const lift = p.z + o.hover.lift * p.h;
    const dx = px - p.x, dy = py - (p.y - lift);
    const lu = dx / (2 * COS30) - dy;   // проекция на U
    const lv = dx / (2 * COS30) + dy;   // на V
    return Math.abs(lu) <= p.lu / 2 && Math.abs(lv) <= p.lv / 2;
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
    order.sort((a, b) => a.y - b.y || a.x - b.x);

    // наведение: самая ближняя плашка под курсором
    let hit = null;
    if (pointer) for (let i = order.length - 1; i >= 0; i--) if (hitPlate(order[i], pointer[0], pointer[1])) { hit = order[i]; break; }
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
  let scale = 1;
  function resize() {
    const r = container.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
    scale = canvas.width / FRAME.w;
    dirty = true;
  }

  const R = GEOM.radius, K = Math.SQRT1_2;
  // крайние левая и правая точки скруглённого ромба относительно центра верха — по ним идёт боковина
  const extremes = (lu, lv) => {
    const lx = -lu / 2 + R - R * K, ly = -lv / 2 + R - R * K;   // левый угол (локальные 0,0)
    const rx = lu / 2 - R + R * K, ry = lv / 2 - R + R * K;     // правый угол (локальные w,h)
    return [[(lx + ly) * COS30, (ly - lx) / 2], [(rx + ry) * COS30, (ry - rx) / 2]];
  };
  const face = (p, cx, cy) => {
    ctx.setTransform(scale * COS30, -scale * 0.5, scale * COS30, scale * 0.5, scale * cx, scale * cy);
    ctx.beginPath();
    ctx.roundRect(-p.lu / 2, -p.lv / 2, p.lu, p.lv, R);
  };
  const sidePath = (p, cx, cy, H) => {
    // низ — тот же ромб на H ниже, между ними — полоса от левой крайней точки до правой
    face(p, cx, cy + H); ctx.fill();
    const [[lx, ly], [rx, ry]] = extremes(p.lu, p.lv);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.beginPath();
    ctx.moveTo(cx + lx, cy + ly); ctx.lineTo(cx + rx, cy + ry);
    ctx.lineTo(cx + rx, cy + ry + H); ctx.lineTo(cx + lx, cy + ly + H);
    ctx.closePath(); ctx.fill();
  };

  function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const hv = o.hover;
    for (const p of order) {
      if (p.a <= 0.002 || (only && !only(p))) continue;
      const lift = p.z + hv.lift * p.h;
      const cy = p.y - lift, H = GEOM.side + hv.lift * p.h;   // подъём наведения вытягивает боковину до экрана
      ctx.globalAlpha = p.a;
      // красное гнездо на экране под горящей плашкой
      if (p.h > 0.01) {
        ctx.save();
        face(p, p.x, p.y + GEOM.side);
        ctx.shadowColor = `rgba(255, 6, 2, ${0.7 * p.h})`;
        ctx.shadowBlur = 22 * scale;
        ctx.fillStyle = `rgba(255, 6, 2, ${0.45 * p.h})`;
        ctx.fill();
        ctx.restore();
      }
      // боковина
      ctx.fillStyle = GEOM.edge;
      sidePath(p, p.x, cy, H);
      if (p.h > 0.01) {
        ctx.globalAlpha = p.a * p.h;
        const g = ctx.createLinearGradient(0, (cy - 6) * scale, 0, (cy + H + 10) * scale);
        g.addColorStop(0, hv.glowSideTop); g.addColorStop(1, hv.glowSideBottom);
        ctx.fillStyle = g;   // градиент в координатах экрана: задаётся при единичной матрице
        sidePath(p, p.x, cy, H);
        ctx.globalAlpha = p.a;
      }
      // верх
      face(p, p.x, cy);
      ctx.fillStyle = GEOM.top; ctx.fill();
      if (p.h > 0.01) { ctx.globalAlpha = p.a * p.h; ctx.fillStyle = hv.glowTop; ctx.fill(); ctx.globalAlpha = p.a; }
      ctx.lineWidth = GEOM.stroke; ctx.strokeStyle = GEOM.edge; ctx.globalAlpha = p.a * (1 - p.h);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- Цикл ---------- */
  let ticksPaused = false; // отладка: часы стоят, цифры меняет только tick(i)
  let only = null;   // отладка: рисовать только плашки, прошедшие фильтр
  let raf = 0, visible = true, dirty = true, lastPointer = null, onFrame = null;
  function loop() {
    raf = requestAnimationFrame(loop);
    if (!visible && frozen == null) return;
    const now = clock();
    const animating = update(now);
    const pointerMoved = pointer !== lastPointer; lastPointer = pointer;
    if (animating || dirty || pointerMoved || frozen != null) { draw(); dirty = false; }
    if (onFrame) onFrame(now - t0);
  }
  const ro = new ResizeObserver(resize); ro.observe(container); resize();
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }); io.observe(container);
  update(clock()); draw();
  raf = requestAnimationFrame(loop);

  return {
    /** Отладка: остановить время на ms от старта (null — пустить снова). */
    freeze(ms) { frozen = ms == null ? null : t0 + ms; if (ms != null) { update(frozen); draw(); } },
    /** Отладка: перемотать часы на следующую смену (минуту или секунду) и сыграть её сейчас. */
    tick(i = 0) { const step = o.seconds ? 1000 : 60000; shiftMs += step; const now = clock(); sync(phones[i], now); update(now); draw(); },
    /** Отладка: где плашки сейчас — центр верха с подъёмом, в CSS px контейнера. */
    probe() {
      const k = canvas.getBoundingClientRect().width / FRAME.w;
      return phones.map((ph) => ph.slots.map((s) => s.plates.map((p) => ({
        key: p.key, state: p.state, x: p.x * k, y: (p.y - p.z - o.hover.lift * p.h) * k, a: +p.a.toFixed(3), h: +p.h.toFixed(3),
      }))));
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
    destroy() {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      target.removeEventListener('pointermove', onMove);
      target.removeEventListener('pointerdown', onMove);
      target.removeEventListener('pointerleave', onLeave);
      canvas.remove();
    },
  };
}
