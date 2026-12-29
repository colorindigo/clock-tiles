// Стена вокруг часов: ряды карточек и экранов без края. Ряд — список имён; вправо он идёт с начала, влево — с конца,
// дальше повторяется со сдвигом. Одно и то же место есть в обоих видах: положение между ними — смесь двух.
import { CARD, WIDGETS } from './widgets.js?v=42';
import { CARDS } from './cards.js?v=42';
import { TILES } from './tiles.js?v=42';
export const SCREEN = { w: 198, h: 198, r: 24 };            // все плитки стены — квадраты 198 × 198
const LISTS = [
  'wifi forecast stacks training fly0 luna band1 tokyo solo tictac waves band6 note toggles time2 power portrait donut chat pan compass band3 fly5 eject kcust pay gain station dots date time7 radio ecg tempo pills quads risk band9 petals koi fly10 light band2 audio',
  'arrival reveal focus trip ride band2 time0 area sleeper snake flight disturb blocks alarm night fly3 band8 stereo captions grain mono calc split band5 time5 month energy menu sun bars zones locked fly8 band10 eq bulb flt memory pinch vote failed band4 time10 route',
  'run today koi record cutout band5 fly1 charge soil dino band10 assist rays rev time3 ribbed limit radial tall email ktr band7 fly6 aeroplane peaks mute bezel finger comp digital band1 time8 cru spinner smile storage relief watering agenda citrus fly11 rate band3 analog battery',
  'habit photo weather slots energy band8 scooter time1 cho orbit rings stopwatch band4 buds total fly4 transfer trec fall hilo fader bubbles band9 columns time6 recorder ksynth call homefx jack reveal contrast fly9 globe band6 progress torch stripes sleeper commits frz time11 player',
  'gate walk today24 band7 fly2 bezel sleep focustime dst poster partly band3 pomodoro line time4 cover citrus home tuesday sending tsync blossom fly7 solom band2 tpe rec contacts filter luna week time9 sticks fxsend wallet fall tpause pair rain band10 search humidity skills band5 ret activity',
].map((s) => s.split(' '));
const mod = (a, n) => ((a % n) + n) % n;
// ряд: v — верх, h — высота карточки, L и R — края того, что стоит посередине; top, bottom — середина рядов без часов
const VIEWS = {
  wide: {
    iso: { rows: [[603, 179, 45, 911], [834, 179, 45, 911], [1114, 179, 45, 911]], pitch: 229, gap: 50, top: 478, bottom: 478 },
    front: { rows: [[571, 179, 36.5, 902.5], [821, 179, 36.5, 902.5], [1072, 179, 36.5, 902.5]], pitch: 229, gap: 50, top: 469.5, bottom: 469.5 },
  },
  tall: {
    iso: { rows: [[288, 216, 589, 1067], [550, 216, 589, 1067], [804, 216, 50, 860], [1084, 216, -167, 311], [1346, 216, -167, 311]], pitch: 262, gap: 46, top: 828, bottom: 72 },
    front: { rows: [[2, 347.5, 95.75, 843.25], [402, 347.5, 95.75, 843.25], [775, 270, 50, 890], [1072, 347.5, 95.75, 843.25], [1472, 347.5, 95.75, 843.25]], pitch: 400, gap: 52.5, top: 469.5, bottom: 469.5 },
  },
};
function row(V, r) {
  const m = V.rows.length; if (r >= 0 && r < m) return V.rows[r];
  const [v, h] = V.rows[r < 0 ? 0 : m - 1], c = r < 0 ? V.top : V.bottom; return [v + (r < 0 ? r : r - m + 1) * V.pitch, h, c + V.gap / 2, c - V.gap / 2];
}
const cache = {};
export function wall(kind) {
  if (cache[kind]) return cache[kind];
  const { iso, front } = VIEWS[kind], out = [], mid = (iso.rows.length - 1) / 2;   // mid — ряд, где стоят часы
  for (let r = -13; r < iso.rows.length + 13; r++) {
    const list = LISTS[mod(r, 5)], n0 = list.length, shift = Math.floor(r / 5) * 4, A = row(iso, r), B = row(front, r);
    for (const side of [1, -1]) {
      let a = side > 0 ? A[3] : A[2], b = side > 0 ? B[3] : B[2];
      for (let n = 0; n < 22; n++) {
        const name = list[mod((side > 0 ? n : n0 - 1 - n) + shift, n0)], own = name in CARDS || name in WIDGETS, card = own || name in TILES, W = SCREEN.w, o = own ? (W - CARD.w) / 2 : 0, sa = A[1] / 198, sb = B[1] / 198;
        if (side > 0) { a += iso.gap; b += front.gap; } else { a -= iso.gap + W * sa; b -= front.gap + W * sb; }
        out.push({ name, card, w: W, iso: [a + o * sa, A[0], sa], front: [b + o * sb, B[0], sb], du: r === mid ? side : 0, dv: Math.sign(r - mid) });   // du, dv — куда отъезжает, когда часы растут
        if (side > 0) { a += W * sa; b += W * sb; }
      }
    }
  }
  return (cache[kind] = out);
}
