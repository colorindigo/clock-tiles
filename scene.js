// Сцена: часы посередине, вокруг восемь карточек, дальше — стена карточек и экранов до края окна и за ним; под всем — подложка из точек.
// Два вида — изометрия и фронтальный, между ними поворот камеры. Сцену можно тянуть.
// Координаты — единицы фрейма Figma; (u, v) — оси колонок и рядов экрана часов, z — высота над ним.
import { mountClockTiles, dotDigits, DIGITS_PHONE, DOT_SECTION, SCREEN_MID, easeEnter, easeExit } from './clock-tiles.js?v=42';
import { mountWidgets, WIDGETS, slab, cellsOf, CARD, BODY, KNOB } from './widgets.js?v=42';
import { theme, dress } from './theme.js?v=42';
import { CARDS } from './cards.js?v=42';
import { CONTROL_WIDGETS, CONTROLS, STEPS, optionAt } from './controls.js?v=42';
import { TILES } from './tiles.js?v=42';
import { makeScreens, NAMES } from './screens.js?v=42';
import { wall, SCREEN } from './wall.js?v=42';
import { mountGround, GROUNDS } from './ground.js?v=42';
import { squircle, hair, camera, unproject, sweep } from './camera.js?v=42';
import { DEVICE } from './device.js?v=42';

const TURN_MS = 1200;                                     // полный поворот камеры
const GROW = { u: 204, v: 62 };                           // на сколько телефон шире и выше под цифры виджетов; g — доля роста 0…1
const PHONE = { u: 113, v: 826.3, w: 713.4, h: 168.3, r: 28.9 };   // стекло телефона
const S = 170 / CARD.w, STEP = 229;                       // рисунок карточки шириной 170, корпус 179, шаг ряда 229 — просвет 50, как между рядами
const row = (names, u, v, s = S, step = STEP) => Object.fromEntries(names.map((n, i) => [n, [u + i * step, v, s]]));

// place — [u, v, масштаб] каждой карточки в каждом виде; fit — доля окна под часы и восемь карточек (телефон из макета, выросший), дальше идёт стена
const LAYOUTS = {
  wide: {
    iso: { ...row(['steps', 'digits', 'show', 'heart'], 49.5, 603), ...row(['view', 'theme', 'tone', 'ground'], 49.5, 1114) },
    front: { ...row(['steps', 'digits', 'show', 'heart'], 41, 571), ...row(['view', 'theme', 'tone', 'ground'], 41, 1072) },
    fit: [0.8, 0.84],
  },
  tall: {
    iso: {
      ...row(['steps', 'digits'], 594.5, 288, 205 / CARD.w, 262), ...row(['heart', 'show'], 594.5, 550, 205 / CARD.w, 262),
      ...row(['view', 'theme'], -161.5, 1084, 205 / CARD.w, 262), ...row(['tone', 'ground'], -161.5, 1346, 205 / CARD.w, 262),
    },
    front: {
      ...row(['steps', 'heart'], 104.5, 2, 330 / CARD.w, 400), ...row(['digits', 'show'], 104.5, 402, 330 / CARD.w, 400),
      ...row(['view', 'theme'], 104.5, 1072, 330 / CARD.w, 400), ...row(['tone', 'ground'], 104.5, 1472, 330 / CARD.w, 400),
    },
    fit: [0.86, 0.94],
  },
};
const mix = (a, b, p) => a + (b - a) * p, clamp = (x) => Math.min(1, Math.max(0, x));

/* ---------- Телефон ---------- */
// матрица плоскости: (a, b) → картинка. top: (u, v) на высоте k; long: (u, z) при v = k; short: (v, z) при u = k
const planes = {
  top: (c, k) => [c.ux, c.uy, c.vx, c.vy, 0, -c.zy * k],
  long: (c, k) => [c.ux, c.uy, 0, -c.zy, c.vx * k, c.vy * k],
  short: (c, k) => [c.vx, c.vy, 0, -c.zy, c.ux * k, c.uy * k],
};
for (const i of DEVICE) {
  if (i.d) i.path = new Path2D(i.d); else { i.path = new Path2D(); squircle(i.path, 0, 0, ...i.r); }
  if (i.c) i.clip = new Path2D(i.c);
}
// куда деталь отъезжает, когда телефон растёт: [вдоль u, вдоль v]; углы — вместе с углами, середина стоит, двоеточия — между секциями
const nums = (d) => d.match(/-?\d+\.?\d*(?:e-?\d+)?/g).map(Number), U = GROW.u / 2, V = GROW.v / 2, side = (x, mid, d) => (x < mid ? -d : d);
for (const i of DEVICE) {
  const [x, y] = i.d ? nums(i.d) : [i.r[0] / 2, i.r[1] / 2], a = i.m[0] * x + i.m[2] * y + i.m[4], b = i.m[1] * x + i.m[3] * y + i.m[5];
  if (i.p === 'long') i.move = [a < 300 ? -U : a > 700 ? U : 0, side(i.k, 910, V)];
  else if (i.p === 'short') i.move = [side(i.k, 470, U), side(a, 910, V)];
  else if (i.k < 0) i.line = true;                                            // длинная стрелка на полу — тянется, а не едет
  else if (a < 300 || a > 700) i.move = [side(a, 470, U), a < 300 ? 0 : V];
  else i.move = [a < 470 ? SCREEN_MID[0] - DOT_SECTION / 2 - 360.6 : SCREEN_MID[0] + DOT_SECTION / 2 - 592.7, -5.5 + (b < 892 ? -18 : b > 940 ? 18 : 0)];
}
// контур пола: каждая точка едет со своим углом
function stretched(i, g) {
  if (i.at === g) return i.grown; i.at = g; const n = nums(i.d), out = []; let q = 0;
  for (let j = 0; j < n.length; j += 2) { const a = i.m[0] * n[j] + i.m[2] * n[j + 1] + i.m[4], b = i.m[1] * n[j] + i.m[3] * n[j + 1] + i.m[5]; out.push(a + side(a, 470, U) * g, b + side(b, 910, V) * g); }
  return (i.grown = new Path2D(i.d.replace(/-?\d+\.?\d*(?:e-?\d+)?/g, () => ` ${out[q++].toFixed(3)} `)));
}
function drawItems(ctx, items, w, dpr) {
  const k = w.k * dpr, { g } = w;
  for (const i of items) {
    if (i.p !== 'top' && w.cam.zy < 0.004) continue;                         // боковины фронтально сходятся в линию
    const [a, b, c, d, e, f] = planes[i.p](w.cam, i.k + (i.move && i.p !== 'top' ? i.move[i.p === 'long' ? 1 : 0] * g : 0));
    ctx.setTransform(k * a, k * b, k * c, k * d, dpr * w.ox + k * e, dpr * w.oy + k * f);
    if (i.line) { ctx.fillStyle = i.f; ctx.globalAlpha = i.o ?? 1; ctx.fill(stretched(i, g)); continue; }
    ctx.translate(i.move[i.p === 'short' ? 1 : 0] * g, i.p === 'top' ? i.move[1] * g : 0); ctx.transform(...i.m);
    ctx.globalAlpha = i.o ?? 1;
    if (i.clip) { ctx.save(); ctx.clip(i.clip); }
    if (i.f && i.f !== 'none') { ctx.fillStyle = i.f; ctx.fill(i.path); }
    if (i.s) { ctx.strokeStyle = i.s; hair(ctx, i.w, i.path); }
    if (i.clip) ctx.restore();
  }
  ctx.globalAlpha = 1;
}
const isFloor = (i) => i.p === 'top' && i.k < 0, FLOOR = DEVICE.filter(isFloor), DETAILS = DEVICE.filter((i) => !isFloor(i));
const body = (g) => ({ u: PHONE.u - U * g, v: PHONE.v - V * g, w: PHONE.w + GROW.u * g, h: PHONE.h + GROW.v * g, r: PHONE.r });
function drawPhone(ctx, w, dpr) {
  const PHONE = body(w.g);
  const { cam } = w, k = w.k * dpr;
  const plane = (z) => ctx.setTransform(k * cam.ux, k * cam.uy, k * cam.vx, k * cam.vy, dpr * w.ox, dpr * w.oy - k * z * cam.zy);
  const prism = (z, len, r, color) => {
    plane(z); ctx.fillStyle = color; ctx.beginPath(); sweep(ctx, cam, PHONE.u, PHONE.v, PHONE.w, PHONE.h, r, len * cam.zy); ctx.fill();
  };
  if (cam.zy > 0.004) {
    prism(-26, 15, 41.5, '#201e1e');
    for (let i = 6; i >= 1; i--) prism(-24, 10 * Math.sin(i / 6 * Math.PI / 2), PHONE.r + 7 * (1 - Math.cos(i / 6 * Math.PI / 2)), '#373434');   // низ стенки скруглён
    prism(0, 24, PHONE.r, '#373434');
  }
  plane(0); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.roundRect(PHONE.u, PHONE.v, PHONE.w, PHONE.h, PHONE.r); ctx.fill();
  ctx.strokeStyle = '#7d7575';
  for (const z of [0, 8]) { plane(z); ctx.beginPath(); ctx.roundRect(PHONE.u, PHONE.v, PHONE.w, PHONE.h, PHONE.r); hair(ctx, 0.6); }
}
function drawFloor(ctx, w, dpr) {                          // два контура под телефоном
  const { cam } = w, k = w.k * dpr; ctx.strokeStyle = '#696464';
  for (const z of [-45.7, -52.5]) {
    ctx.setTransform(k * cam.ux, k * cam.uy, k * cam.vx, k * cam.vy, dpr * w.ox, dpr * w.oy - k * z * cam.zy);
    ctx.beginPath(); ctx.roundRect(96 - U * w.g, 820.1 - V * w.g, 747.4 + GROW.u * w.g, 181 + GROW.v * w.g, 30.5); hair(ctx, 0.6);
  }
}

/* ---------- Монтаж ---------- */
export function mountScene(container) {
  const under = document.createElement('div'); under.style.cssText = 'position:absolute;inset:0'; container.appendChild(under);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const read = () => ({ front: location.hash.includes('front') ? 1 : 0, clean: location.hash.includes('clean') ? 1 : 0, old: location.hash.includes('old') ? 1 : 0, light: location.hash.includes('light') ? 1 : 0, warm: location.hash.includes('warm') ? 1 : 0, bg: Math.min(GROUNDS.length, Math.max(1, +(location.hash.match(/\d/) || [1])[0])) - 1 });
  const DIGITS = [dotDigits(cellsOf), DIGITS_PHONE]; let face = read().old, g = 1 - face, grow = null;   // цифры часов: как в виджетах или как в макете телефона
  let size = { w: 1, h: 1 }, p = read().front, goal = p, turn = null, w = null, raf = 0, over = false, hoverAt = {}, slides = {};
  let bare = read().clean, cl = bare;                     // bare — оставить только часы и точки, cl — сколько карточек уже убрано
  let painted = false; const ui = { h: {}, v: {}, count: 0 }, pan = { u: 0, v: 0, du: 0, dv: 0 }, born = performance.now(); let frozen = null;
  const ground = mountGround(under), screens = makeScreens(); ground.set(read().bg);

  /* ---------- Кнопки для клавиатуры ---------- */
  // Настройки живут в виджетах у часов. Эта полоса — те же настройки для клавиатуры: видна, только пока в ней фокус.
  // Красный слой с чёрными подписями лежит поверх и открыт только под ручкой, поэтому подпись меняет цвет ровно по её краю.
  const bar = document.createElement('div'); bar.className = 'scene-bar'; container.appendChild(bar);
  function pill(title, faces, pick) {
    const el = document.createElement('div'); el.className = 'pill'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', title); el.style.setProperty('--n', faces.length);
    el.innerHTML = faces.map(([n, full]) => `<button type="button" title="${full}" aria-label="${n}, ${full}">${n}</button>`).join('') + `<div class="pill__on" aria-hidden="true">${faces.map(([n]) => `<span>${n}</span>`).join('')}</div>`;
    const list = [...el.querySelectorAll('button')]; list.forEach((b, i) => b.addEventListener('click', () => pick(i))); bar.appendChild(el);
    return { move: (v) => el.style.setProperty('--p', v), mark: (i) => list.forEach((b, q) => b.setAttribute('aria-pressed', String(q === i))), el };
  }
  const views = pill('Вид сцены', [['3D', 'изометрия'], ['2D', 'фронтально']], (i) => SET.view(i));
  const grounds = pill('Фон из точек', GROUNDS.map((n, i) => [String(i + 1), n]), (i) => SET.ground(i)); grounds.el.classList.add('pill--slide');
  const shows = pill('Что на экране', [['Всё', 'часы и карточки'], ['Часы', 'только часы и фон']], (i) => SET.show(i)); shows.el.classList.add('pill--slide', 'pill--word');
  const faces = pill('Цифры часов', [['5×7', 'как в виджетах'], ['4×5', 'как в макете телефона']], (i) => SET.digits(i)); faces.el.classList.add('pill--slide', 'pill--word');
  const skins = pill('Тема', [['Ночь', 'светлое на чёрном'], ['День', 'инверсия: чёрное на светлом']], (i) => SET.theme(i, middle(skins))); skins.el.classList.add('pill--slide', 'pill--word');
  const lamps = pill('Режим темы', [['Холод', 'сине-серый тон'], ['Тепло', 'розовый тон']], (i) => SET.tone(i, middle(lamps))); lamps.el.classList.add('pill--slide', 'pill--word', 'pill--wide');
  // настройка: как включить вариант и какой включён; ими пользуются и виджеты, и кнопки
  const SET = {
    view: (i) => go(i), theme: (i, at) => reveal(at, i, +theme.warm), tone: (i, at) => reveal(at, +theme.light, i), ground: (i) => back(i),
    digits: (i) => { setFace(i); mark(); save(); }, show: (i) => { bare = i; mark(); save(); if (reduced) { cl = i; look(); } },
  };
  const GET = { theme: () => +theme.light, tone: () => +theme.warm, digits: () => face, show: () => bare, ground: () => ground.mode };
  // плашки виджетов едут к включённым вариантам
  function settle() {
    for (const n in GET) {
      const to = GET[n](), v = ui.v[n]; if (v === undefined || reduced) { ui.v[n] = to; slides[n] = null; continue; }
      if (v !== to && !(slides[n] && slides[n].to === to)) slides[n] = { from: v, to, t: performance.now() };
    }
  }
  function middle({ el }) { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
  function reveal([x, y], light, warm) {
    if (light === +theme.light && warm === +theme.warm) return; const run = () => { paint(light, warm); mark(); save(); };
    if (reduced || !document.startViewTransition) { run(); return; }                      // новая тема раскрывается кругом от тумблера
    document.startViewTransition(run).ready.then(() => document.documentElement.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px at ${x}px ${y}px)`] }, { duration: 900, easing: 'cubic-bezier(.72, 0, 0, 1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
  }
  function paint(light, warm) { dress(light, warm); screens.repaint(); ground.repaint(); if (w) ground.draw(w, performance.now()); if (painted) { widgets.repaint(); clock.repaint(); } }
  // телефон растёт или возвращается к размеру макета вместе со сменой цифр
  function setFace(i) { if (i === face) return; face = i; clock.setDigits(DIGITS[i]); if (reduced) { g = 1 - i; look(); } else grow = { from: g, to: 1 - i, t: performance.now() }; }
  const mark = () => { settle(); skins.mark(+theme.light); skins.move(+theme.light); lamps.mark(+theme.warm); lamps.move(+theme.warm); faces.mark(face); faces.move(face); shows.mark(bare); shows.move(bare); views.mark(goal); grounds.mark(ground.mode); grounds.move(ground.mode); };
  const save = () => { const h = [goal ? 'front' : '', ground.mode ? String(ground.mode + 1) : '', bare ? 'clean' : '', face ? 'old' : '', theme.light ? 'light' : '', theme.warm ? 'warm' : ''].filter(Boolean).join('-'); history.replaceState(null, '', h ? '#' + h : location.pathname + location.search); };
  // номер выбирает, что запустит нажатие, и сразу показывает это от часов
  function back(i) {
    ground.set(i); mark(); save(); const { cam: c, k, ox, oy } = w, u = PHONE.u + PHONE.w / 2, v = PHONE.v + PHONE.h / 2;
    poke(ox + k * (u * c.ux + v * c.vx), oy + k * (u * c.uy + v * c.vy));
  }
  function poke(x, y) { if (!reduced) ground.hit(w, x, y, size.w, size.h); }

  const measure = () => { const r = container.getBoundingClientRect(); size = { w: r.width, h: r.height }; };
  // вид: камера, раскладка между двумя видами и масштаб, при котором часы с восемью карточками занимают свою долю окна
  function look() {
    const cam = camera(p), kind = size.w >= size.h * 0.8 ? 'wide' : 'tall', L = LAYOUTS[kind], place = {};
    for (const n in L.iso) place[n] = L.iso[n].map((a, i) => mix(a, L.front[n][i], p) + (i === 1 ? side(L.iso[n][1], 830, V) * g : 0));
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    const X = (u, v) => u * cam.ux + v * cam.vx, Y = (u, v, z) => u * cam.uy + v * cam.vy - z * cam.zy;
    const add = (u, v, z) => { const x = X(u, v), y = Y(u, v, z); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); };
    // углы карточек скруглены, поэтому в счёт идут точки скругления, а не вершины
    const rect = (u, v, a, b, r, z) => { const q = r * 0.2929; for (const [du, dv] of [[q, q], [a - q, q], [q, b - q], [a - q, b - q], [r, 0], [a - r, 0], [r, b], [a - r, b], [0, r], [0, b - r], [a, r], [a, b - r]]) add(u + du, v + dv, z); };
    for (const n in place) {
      const [u, v, s] = place[n], g = BODY.grow * s;
      rect(u - g, v - g, CARD.w * s + 2 * g, CARD.h * s + 2 * g, (CARD.r + BODY.grow) * s, -(BODY.wall + BODY.floor + 5) * s);
      rect(u, v, CARD.w * s, CARD.h * s, CARD.r * s, BODY.lift * s);
    }
    rect(96 - U * g, 820 - V * g, 747.4 + GROW.u * g, 181 + GROW.v * g, 30.5, -52.5);
    const k = Math.min(size.w / (x1 - x0), size.h / (y1 - y0)) * mix(L.fit[0], L.fit[1], g);
    const ox = size.w / 2 - k * ((x0 + x1) / 2 - X(pan.u, pan.v)), oy = size.h / 2 - k * ((y0 + y1) / 2 - Y(pan.u, pan.v, 0));
    // что из стены видно в окне
    const list = Object.entries(place), tv = [], H = size.h;
    for (const c of wall(kind)) {
      const u = mix(c.iso[0], c.front[0], p) + c.du * U * g, v = mix(c.iso[1], c.front[1], p) + c.dv * V * g, s = mix(c.iso[2], c.front[2], p), a = c.w * s, b = 198 * s, e = 40;
      const xs = [X(u, v), X(u + a, v), X(u, v + b), X(u + a, v + b)], ys = [Y(u, v, 0), Y(u + a, v, 0), Y(u, v + b, 0), Y(u + a, v + b, 0)];
      if (ox + k * Math.max(...xs) < -e || ox + k * Math.min(...xs) > size.w + e || oy + k * Math.max(...ys) < -e || oy + k * Math.min(...ys) > H + e) continue;
      (c.card ? list : tv).push([c.name, [u, v, s]]);
    }
    // карточки уходят от часов к краям: каждая сжимается в свой центр
    if (cl > 0) {
      const far = Math.hypot(size.w, H) / 2, fold = (all, W) => all.flatMap(([n, [u, v, s]]) => {
        if (n === 'show') return [[n, [u, v, s]]];                 // остаётся у часов: им же стена и возвращается
        const a = (TILES[n] ? 198 : W) * s / 2, b = 99 * s, x = ox + k * X(u + a, v + b), y = oy + k * Y(u + a, v + b, 0);
        const q = clamp(cl * 1.7 - 0.7 * Math.min(1, Math.hypot(x - size.w / 2, y - size.h / 2) / far)), z = bare ? 1 - easeExit(q) : easeEnter(1 - q);
        return z < 0.02 ? [] : [[n, [u + a * (1 - z), v + b * (1 - z), s * z]]];
      });
      list.splice(0, list.length, ...fold(list, CARD.w)); tv.splice(0, tv.length, ...fold(tv, SCREEN.w));
    }
    w = { cam, k, ox, oy, g, place, list, tv, names: [...new Set(tv.map((c) => c[0]))], ui: { ...ui } };
    views.move(p);
  }

  const lights = new Map();                               // экраны под курсором: доля светлой темы
  const clockTime = () => (frozen != null ? frozen : reduced ? 5 : (performance.now() - born) / 1000);
  paint(read().light, read().warm); mark(); measure(); look();
  ui.count = Object.keys({ ...WIDGETS, ...CARDS, ...TILES, ...CONTROL_WIDGETS }).length + NAMES.length;
  const widgets = mountWidgets(under, {
    extra: { ...CARDS, ...TILES, ...CONTROL_WIDGETS }, state: () => w,
    under(ctx, s, dpr, seat) {
      drawFloor(ctx, s, dpr); drawItems(ctx, FLOOR, s, dpr);
      for (const [, q] of s.tv) { seat(ctx, s, q); slab(ctx, s.cam, SCREEN); }
      drawPhone(ctx, s, dpr); drawItems(ctx, DETAILS, s, dpr);
    },
    over(ctx, s, dpr, seat) {
      const age = frozen != null || reduced ? 9 : (performance.now() - born) / 1100;
      screens.draw(s.names, clockTime(), age); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      for (const [n, q] of s.tv) {
        seat(ctx, s, q); const l = lights.has(n);              // у светлого экрана фон залит — держим его в скруглении корпуса
        if (l) { ctx.save(); ctx.beginPath(); ctx.roundRect(0.6, 0.6, SCREEN.w - 1.2, SCREEN.h - 1.2, SCREEN.r - 0.6); ctx.clip(); }
        ctx.drawImage(screens.image(n), 0, 0, SCREEN.w, SCREEN.h); if (l) ctx.restore();
      }
    },
  });
  const clock = mountClockTiles(container, { view: () => w, digits: DIGITS[face] });
  container.appendChild(bar); painted = true;

  /* ---------- Поворот ---------- */
  function go(to) {
    goal = to; turn = null; pan.du = pan.dv = 0; mark(); save();
    if (reduced) { p = to; pan.u = pan.v = 0; look(); return; }
    // сцена поворачивается и заодно возвращается к часам, если её утянули
    const far = Math.hypot(pan.u, pan.v) > 1;
    if (p !== to || far) turn = { from: p, to, u: pan.u, v: pan.v, t: performance.now(), ms: Math.max(far ? 900 : 420, TURN_MS * Math.abs(to - p)) };
  }
  function step(now) {
    raf = requestAnimationFrame(step);
    let dirty = false; const gone = Math.min(50, now - (step.last || now)) / 1000; step.last = now;
    if (cl !== bare) { cl = bare ? Math.min(1, cl + gone) : Math.max(0, cl - gone); dirty = true; }
    if (turn) {
      const q = clamp((now - turn.t) / turn.ms), e = turn.to ? easeEnter(q) : easeExit(q);   // вперёд и назад — кривые владельца
      p = mix(turn.from, turn.to, e); pan.u = mix(turn.u, 0, e); pan.v = mix(turn.v, 0, e); dirty = true;
      if (q >= 1) { p = turn.to; turn = null; }
    } else if (!drag && Math.hypot(pan.du, pan.dv) > 0.3) {                                  // отпустили на ходу — доезжает
      shift(pan.du, pan.dv); pan.du *= 0.92; pan.dv *= 0.92; dirty = true;
    }
    if (grow) {
      const q = clamp((now - grow.t) / 760); g = mix(grow.from, grow.to, grow.to ? easeEnter(q) : easeExit(q)); dirty = true; if (q >= 1) grow = null;
    }
    for (const n of CONTROLS) if (hoverAt[n]) {
      const on = over === n, q = clamp((now - hoverAt[n].t) / (on ? 300 : 500)); ui.h[n] = mix(hoverAt[n].from, on ? 1 : 0, on ? easeEnter(q) : easeExit(q)); dirty = true;
      if (q >= 1) hoverAt[n] = null;
    }
    for (const n in slides) if (slides[n]) { const { from, to, t } = slides[n], q = clamp((now - t) / 760); ui.v[n] = q < 1 ? mix(from, to, to > from ? easeEnter(q) : easeExit(q)) : to; dirty = true; if (q >= 1) slides[n] = null; }
    for (const [n, l] of lights) {                          // экран под курсором переворачивается в светлую тему россыпью
      const on = n === lit, q = clamp((now - l.t) / (on ? 420 : 560)); l.v = mix(l.from, on ? 1 : 0, on ? easeEnter(q) : easeExit(q)); screens.light(n, l.v);
      if (q >= 1 && !on) { screens.light(n, 0); lights.delete(n); }
    }
    if (dirty) look();
    ground.draw(w, now);
  }

  /* ---------- Мышь: карточки-настройки переключают сцену, нажатие в любом другом месте оживляет подложку, движение тянет сцену ---------- */
  const plane = (e) => { const r = container.getBoundingClientRect(); return unproject(w.cam, (e.clientX - r.left - w.ox) / w.k, (e.clientY - r.top - w.oy) / w.k); };
  const at = (e) => { const [u, v] = plane(e); for (const n of CONTROLS) { if (cl > 0.3 && n !== 'show') continue; const [a, b, s] = w.place[n], x = (u - a) / s, y = (v - b) / s; if (x > 8 && x < CARD.w - 8 && y > 52 && y < 152) return { n, i: optionAt(n, x) }; } return null; };
  let drag = null, lit = null;
  const shine = (n) => { if (n === lit) return; for (const q of [lit, n]) if (q) { const l = lights.get(q) || { v: 0 }; lights.set(q, { v: l.v, from: l.v, t: performance.now() }); } lit = n; };
  const el = clock.canvas; el.style.touchAction = 'none'; el.style.cursor = 'grab';
  const setOver = (v) => { if (v !== over) { for (const n of [over, v]) if (n) hoverAt[n] = { from: ui.h[n] || 0, t: performance.now() }; over = v; el.style.cursor = v ? 'pointer' : 'grab'; } };
  const FAR = 2400;
  function shift(du, dv) { pan.u = Math.max(-FAR, Math.min(FAR, pan.u + du)); pan.v = Math.max(-FAR, Math.min(FAR, pan.v + dv)); }
  const onMove = (e) => {
    if (!drag) {
      setOver((at(e) || {}).n || false); const [u, v] = plane(e), c = w.tv.find(([, [a, b, s]]) => u > a && u < a + SCREEN.w * s && v > b && v < b + SCREEN.h * s); shine(c && e.pointerType === 'mouse' ? c[0] : null); return;
    }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.hypot(dx, dy) > 4) drag.moved = true; if (!drag.moved) return;
    if (drag.knob && drag.knob.n !== 'view') { const { n } = drag.knob, m = STEPS[n]; slides[n] = null; ui.v[n] = Math.min(m, Math.max(0, drag.v + dx / drag.span * (m > 1 ? 2 : 1))); look(); return; }
    turn = null;
    if (drag.knob) { p = clamp(drag.p + dx / drag.span); look(); return; }
    const [du, dv] = unproject(w.cam, (e.clientX - drag.lx) / w.k, (e.clientY - drag.ly) / w.k), dt = Math.max(1, e.timeStamp - drag.t);
    shift(du, dv); pan.du = mix(pan.du, du * 16 / dt, 0.5); pan.dv = mix(pan.dv, dv * 16 / dt, 0.5); Object.assign(drag, { lx: e.clientX, ly: e.clientY, t: e.timeStamp }); look();
  };
  const onDown = (e) => {
    if (e.button) return; const knob = at(e); e.preventDefault(); el.setPointerCapture(e.pointerId); pan.du = pan.dv = 0; if (!knob) el.style.cursor = 'grabbing';
    drag = { knob, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: e.timeStamp, p, v: knob ? ui.v[knob.n] : 0, span: Math.max(90, (KNOB.x1 - KNOB.x0) * w.place.view[2] * w.k * 1.3), moved: false };
  };
  const onUp = (e) => {
    if (!drag) return; const d = drag; drag = null; el.style.cursor = over ? 'pointer' : 'grab';
    if (d.knob && d.knob.n !== 'view') { const { n, i } = d.knob, now = GET[n](), to = d.moved ? Math.round(ui.v[n]) : STEPS[n] > 1 ? i : 1 - now; if (to === now && d.moved) settle(); else SET[n](to, [e.clientX, e.clientY]); }
    else if (d.knob) go(d.moved ? (p > 0.5 ? 1 : 0) : 1 - goal); else if (!d.moved) { pan.du = pan.dv = 0; const r = container.getBoundingClientRect(); poke(e.clientX - r.left, e.clientY - r.top); }
    else if (p !== goal) go(goal); else if (e.timeStamp - d.t > 80) pan.du = pan.dv = 0;
  };
  el.addEventListener('pointermove', onMove); el.addEventListener('pointerdown', onDown); el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', () => { drag = null; settle(); if (p !== goal) go(goal); }); el.addEventListener('pointerleave', () => { if (!drag) { setOver(false); shine(null); } });
  const onHash = () => { const h = read(); if (h.bg !== ground.mode) ground.set(h.bg); bare = h.clean; setFace(h.old); if (h.light !== +theme.light || h.warm !== +theme.warm) paint(h.light, h.warm); go(h.front); }; window.addEventListener('hashchange', onHash);

  const ro = new ResizeObserver(() => { measure(); look(); ground.resize(); widgets.resize(); });
  ro.observe(container); ground.resize();
  raf = requestAnimationFrame(step);
  return {
    clock, widgets, ground, go, back,
    /** Отладка: поставить камеру на p (0 — изометрия, 1 — фронтально). */
    pose(v) { turn = null; p = v; goal = v > 0.5 ? 1 : 0; mark(); look(); },
    /** Отладка: остановить экраны и фон на секунде t (null — пустить). */
    freeze(t) { frozen = t; widgets.freeze(t == null ? null : t % 8); },
    get p() { return p; }, get pan() { return pan; }, get view() { return w; },
    destroy() { cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener('hashchange', onHash); clock.destroy(); widgets.destroy(); ground.destroy(); under.remove(); bar.remove(); },
  };
}
