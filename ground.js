// Подложка под часами — плоскость точек (по картинке владельца с точечными растворениями).
// В покое точки стоят. Нажатие запускает анимацию: она расходится от места нажатия, проигрывается один раз и тает.
// Точки лежат на полу сцены и поворачиваются вместе с камерой. Рисует видеокарта, и только когда есть что менять.
//
// У каждой точки свой порог, вариант задаёт плотность: где плотность выше порога — точка есть.
import { theme, TINGE } from './theme.js?v=42';
import { easeEnter, easeExit } from './clock-tiles.js?v=42';

export const GROUNDS = ['Волна', 'Рассыпание', 'Столбцы', 'Облака'];
const MAX = 6, LIFE = [1900, 4200, 4200, 4200], FLOOR = 52.5;   // сколько нажатий живёт сразу; мс; глубина пола
const FRAG = `#version 300 es
precision highp float;
uniform vec2 o, res; uniform vec4 inv; uniform vec3 wb; uniform float k, px, lt; uniform int n; uniform vec4 hit[${MAX}], how[${MAX}]; out vec4 col;
float h(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13 + p.y * 3.7); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
// a: место нажатия, радиус, сила; b: вариант, время, сдвиг рисунка
vec2 dens(vec4 a, vec4 b, vec2 p, vec2 c) {
  float d = distance(p, a.xy), t = b.y;
  if (b.x < .5) { float w = (d - a.z) / (d < a.z ? 210. : 38.), s = exp(-w * w) * a.w; return vec2(.95 * s, s); }   // волна
  float in_ = smoothstep(a.z, a.z - 160., d) * a.w; vec2 q;
  if (b.x < 1.5) {                                    // полосы: с одного края сплошные, к другому рассыпаются
    float row = floor(c.y / 14.), f = fract(p.x / 1100. - t * .16 + h(vec2(row, 3. + b.z)) * .9), e = h(vec2(row, 9.)) > .5 ? f : 1. - f;
    q = vec2(step(1.5, mod(c.y, 14.)) * pow(e, 1.5), e * e);
  } else if (b.x < 2.5) {                             // столбцы: каждая колонка осыпается в своём темпе
    float g = floor(c.x / 3.), f = fract(p.y / 900. - t * (.14 + .3 * h(vec2(g, 1.))) + h(vec2(g, 5. + b.z))); q = vec2(pow(f, 2.6), smoothstep(.9, 1., f));
  } else {                                            // облака
    float f = n2(p / 230. + b.z + vec2(t * .5, -t * .3)) * .65 + n2(p / 95. - vec2(t * .7, t * .15)) * .35; q = vec2(smoothstep(.34, .78, f), smoothstep(.55, .85, f));
  }
  return q * in_;
}
void main() {
  vec2 s = (vec2(gl_FragCoord.x, res.y - gl_FragCoord.y) / px - o) / k;
  vec2 p = vec2(inv.x * s.x + inv.y * s.y, inv.z * s.x + inv.w * s.y);
  const float P = 12.; vec2 c = floor(p / P), q = (c + .5) * P, D = vec2(.07, 0.);          // покой: редкие тусклые точки
  float thr = .06 + .94 * fract(h(c) + .5 * h(c.yx + 71.));
  for (int i = 0; i < n; i++) D = max(D, dens(hit[i], how[i], q, c));
  float on = smoothstep(thr - .1, thr + .06, D.x), r = 3.5 * on;
  float d = length(p - q), e = max(fwidth(d), .001), dot_ = smoothstep(r + e * .6, r - e * .6, d) * step(.05, on);
  vec3 ink = mix(vec3(.115, .106, .106), vec3(.34, .32, .32), clamp(D.y, 0., 1.));
  ink = mix(ink, mix(vec3(.79, .81, .84), vec3(.5, .53, .57), clamp(D.y, 0., 1.)), lt);
  ink = ink * wb + (1. - lt) * (1. - wb.b) * .16;                                            // тёплый режим: белый смещён к лампе, фон чуть светлее
  if (h(c + 17.) > .955) ink = mix(ink, mix(vec3(.62, .012, .004), vec3(1., .024, .008), lt), smoothstep(.15, .6, D.y));       // редкие красные искры
  col = vec4(ink * dot_, dot_);
}`;
export function mountGround(container) {
  const canvas = document.createElement('canvas'); canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none';
  container.appendChild(canvas);
  let mode = 0;
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return { draw() {}, set(m) { mode = m; }, hit() {}, resize() {}, repaint() {}, live: 0, get mode() { return mode; }, destroy() { canvas.remove(); } };
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, '#version 300 es\nvoid main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.; gl_Position = vec4(p, 0, 1); }'], [gl.FRAGMENT_SHADER, FRAG]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(prog, s);
  }
  gl.linkProgram(prog); gl.useProgram(prog); gl.bindVertexArray(gl.createVertexArray());
  const U = Object.fromEntries(['o', 'res', 'inv', 'k', 'px', 'lt', 'wb', 'n', 'hit', 'how'].map((n) => [n, gl.getUniformLocation(prog, n)]));
  const A = new Float32Array(MAX * 4), B = new Float32Array(MAX * 4);
  let hits = [], px = 1, last = null, dirty = true, frames = 0;
  return {
    get mode() { return mode; }, get live() { return hits.length; }, get frames() { return frames; },
    set(m) { mode = m; },
    repaint() { dirty = true; },
    /** Запустить анимацию из точки окна (x, y); w — вид сцены, W и H — размер окна. */
    hit(w, x, y, W, H, now = performance.now()) {
      const at = (a, b) => { const X = (a - w.ox) / w.k, Y = (b - w.oy) / w.k - FLOOR * w.cam.zy, c = w.cam, det = c.ux * c.vy - c.vx * c.uy; return [(X * c.vy - Y * c.vx) / det, (c.ux * Y - c.uy * X) / det]; };
      const c = at(x, y), far = Math.max(...[[0, 0], [W, 0], [0, H], [W, H]].map(([a, b]) => { const q = at(a, b); return Math.hypot(q[0] - c[0], q[1] - c[1]); }));
      hits.push({ c, far: far + 200, mode, t: now, seed: Math.floor(Math.random() * 50) }); if (hits.length > MAX) hits.shift();
    },
    resize() { const r = container.getBoundingClientRect(); px = Math.min(window.devicePixelRatio || 1, 2); canvas.width = Math.max(1, Math.round(r.width * px)); canvas.height = Math.max(1, Math.round(r.height * px)); gl.viewport(0, 0, canvas.width, canvas.height); dirty = true; },
    draw(w, now) {
      const had = hits.length; hits = hits.filter((q) => now - q.t < LIFE[q.mode]);
      if (!had && w === last && !dirty) return;             // покой: ничего не меняется — не рисуем
      last = w; dirty = false; frames++;
      hits.forEach((q, i) => {
        const a = Math.max(0, now - q.t), z = a / LIFE[q.mode], wave = q.mode === 0;
        const r = q.far * easeEnter(Math.min(1, wave ? z : a / 1900)), fade = 1 - easeExit(Math.max(0, wave ? (z - 0.3) / 0.7 : (z - 0.5) / 0.5));
        A.set([...q.c, r + (wave ? 0 : 60), fade * Math.min(1, a / 80)], i * 4); B.set([q.mode, a / 1000, q.seed, 0], i * 4);
      });
      const { ux, uy, vx, vy, zy } = w.cam, det = ux * vy - vx * uy;
      gl.uniform2f(U.o, w.ox, w.oy + w.k * FLOOR * zy); gl.uniform2f(U.res, canvas.width, canvas.height); gl.uniform4f(U.inv, vy / det, -vx / det, -uy / det, ux / det);
      gl.uniform1f(U.k, w.k); gl.uniform1f(U.px, px); gl.uniform1f(U.lt, theme.light ? 1 : 0); gl.uniform3f(U.wb, ...(theme.warm ? TINGE : [1, 1, 1])); gl.uniform1i(U.n, hits.length); gl.uniform4fv(U.hit, A); gl.uniform4fv(U.how, B);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    destroy() { canvas.remove(); },
  };
}
