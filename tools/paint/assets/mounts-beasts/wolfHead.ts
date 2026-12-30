// Kopf des Reitwolfs in eigenen Maßen: Ursprung Genick, x zur Nase, y nach unten. Geschlossener Fang, aufrechte Ohren, ruhiger Blick: ein Gefährte, kein Feind.
import { fbm, glatt, klemme, mix, mix3, zug, type Gl, type Pt, type RGB } from '../../core';
import type { Abb } from '../king/chain';
import type { Figurenblatt } from '../king/sheet';
import type { Leuchten } from '../mounts-worlds/glow';
import { GENICK, type Hund } from './caninePose';
import { bueschel, type Pelz } from './coat';

const GROSS = 1.06;
/** Neigung des Kopfs in Ruhe. */
const NICK = 0.1;
/** Kopfmaße in die Haltung. */
export const kopfAbb = (k: Hund, gross = GROSS, nick = NICK): Abb => {
  const c = Math.cos(nick) * gross, s = Math.sin(nick) * gross;
  return (x, y) => k.K(GENICK[0] + x * c - y * s, GENICK[1] + x * s + y * c);
};

const SCHAEDEL: Pt[] = [
  [-62, -14], [-46, -52], [-10, -76], [32, -78], [66, -68], [88, -52], [106, -42], [138, -36], [170, -30], [194, -25], [210, -13], [210, 6], [202, 20],
  [182, 27], [152, 33], [122, 42], [98, 58], [70, 76], [28, 88], [-22, 84], [-58, 54],
];
const KIEFER: Pt[] = [[70, 46], [110, 36], [150, 28], [186, 22], [198, 26], [196, 40], [172, 53], [138, 63], [100, 76], [56, 86], [30, 76]];

/** Ohr um seinen Ansatz; `w` legt es an. */
function ohr(b: Figurenblatt, H: Abb, p: Pelz, [x0, y0]: [number, number], gross: number, w: number, fern: boolean): void {
  const c = Math.cos(w) * gross, s = Math.sin(w) * gross, O: Abb = (x, y) => H(x0 + x * c - y * s, y0 + x * s + y * c), lk = fern ? 0.5 : 1;
  b.flaeche([[-34, 16], [-32, -28], [-14, -74], [8, -112, 1], [24, -70], [34, -26], [32, 16]], O, { f: fern ? mix3(p.sattel, p.fern, 0.5) : mix3(p.sattel, p.flanke, 0.35), rund: 14, lk, ao: fern ? 0 : 0.35, aoR: 9, win: 1.7 + w });
  if (fern) return;
  b.flaeche([[-12, 8], [-10, -30], [8, -88, 1], [18, -44], [22, 6]], O, { f: mix3(p.ohr, p.tief, 0.35), rund: 9, flach: -0.7, ao: 0.1, aoR: 4, lk: 0.7, win: 1.7 + w });
  for (let i = 0; i < 7; i++) bueschel(b, O, { x: -20 + i * 6, y: 14 - (i % 2) * 5, w: -1.35 - i * 0.03, l: 44 - Math.abs(i - 3) * 5, b: 5, f: mix3(p.flanke, p.bauch, (i % 3) / 2) });
}

/** Farbe am Kopf: dunkle Stirn und Nasenrücken, heller Fang, heller Backenbart. */
function maske(p: Pelz, X: number, Y: number): RGB {
  const n = fbm(X / 26 + 3, Y / 15 + 3, 3, 5) - 0.5, oben = glatt(6, -26, Y + n * 26 + 0.12 * (X - 90));
  return mix3(mix3(p.bauch, p.flanke, klemme(0.12 + n + 0.35 * glatt(40, -40, X))), mix3(p.sattel, p.flanke, 0.28), oben * 0.92);
}
/** Kopfmaße zurück aus der Haltung. */
const zurueck = (k: Hund): Abb => (X, Y) => {
  const [x, y] = k.rK(X, Y), dx = (x - GENICK[0]) / GROSS, dy = (y - GENICK[1]) / GROSS, c = Math.cos(NICK), s = Math.sin(NICK);
  return [dx * c + dy * s, -dx * s + dy * c];
};

export function kopf(b: Figurenblatt, k: Hund, p: Pelz, r: () => number): void {
  const H = kopfAbb(k), I = zurueck(k), [o1, o2] = k.h.ohr;
  b.teil('pferdekopf');
  ohr(b, H, p, [44, -58], 0.92, 0.16 + o2 * 0.7, true);
  b.flaeche(KIEFER, H, { f: (X, Y) => mix3(maske(p, I(X, Y)[0], 40), p.tief, 0.25), rund: 12, ao: 0.3, aoR: 8, lk: 0.85, win: 0.1 });
  b.flaeche(SCHAEDEL, H, { f: (X, Y) => maske(p, ...I(X, Y)), rund: 26, ao: 0.35, aoR: 14, win: 0.25 });
  // Stirnwulst, Nasenrücken, Tränenrinne, Backe
  b.falte([[40, -56, 10], [78, -44, 9], [104, -30, 5]], H, 0.8, 8, 0.1).falte([[108, -36, 6], [150, -28, 6], [194, -19, 4]], H, 0.55, 6, 0.1);
  b.falte([[82, -12, 8], [112, -4, 6], [156, 2, 4]], H, -0.55, 8, -0.2).falte([[24, 26, 28], [70, 36, 20]], H, 0.6, 15, 0.12);
  // Lefze mit ruhigem Mundwinkel, Nase
  b.zug([[206, 20, 2], [180, 28, 3], [150, 34, 3], [122, 43, 2.8], [102, 50, 1]], H, mix3(p.nase, p.tief, 0.3));
  b.zug([[182, 12, 1], [176, 13, 1]], H, p.tief).zug([[164, 16, 1.2], [159, 17, 1.2]], H, p.tief);
  b.flaeche([[188, -28], [202, -33], [217, -24], [221, -11], [214, 1], [203, 3], [193, -9]], H, { f: p.nase, rund: 7, ao: 0.25, aoR: 4, glanz: 1 });
  b.zug([[206, -25, 2.8], [212, -22, 2.2]], H, [0.75, 0.78, 0.85], { glanz: 1 });
  auge(b, H, p);
  backenbart(b, H, p, r);
  ohr(b, H, p, [2, -56], 1, 0.02 + o1 * 0.7, false);
}

function auge(b: Figurenblatt, H: Abb, p: Pelz): void {
  b.flaeche([[62, -30], [78, -40], [98, -34], [112, -18, 1], [92, -16], [74, -20]], H, { f: p.nase, rund: 6, ao: 0.3, aoR: 8, lk: 0.7 });
  b.zug([[76, -27, 5.5], [90, -26, 6.2], [98, -23, 3]], H, p.auge, { glanz: 1 }).zug([[88, -26, 3.2], [89, -25, 3.2]], H, p.nase).zug([[92, -30, 1.8], [93, -30, 1.8]], H, p.augeHell, { glanz: 1 });
  // Heller Brauenfleck
  b.zug([[58, -44, 4], [80, -50, 6], [102, -40, 3]], H, mix3(p.flanke, p.bauch, 0.75)).zug([[60, -37, 2], [82, -43, 3], [106, -30, 1.5]], H, mix3(p.sattel, p.tief, 0.3));
}

/** Backenbart und Stirnhaar: Büschel strahlen vom Gesicht nach hinten. */
function backenbart(b: Figurenblatt, H: Abb, p: Pelz, r: () => number): void {
  for (let i = 0; i < 64; i++) {
    const t = 1 - i / 64, x = mix(74, -56, t) + (r() - 0.5) * 16, y = mix(-34, 74, r()) * (0.75 + 0.25 * t), v = Math.PI - 0.2 - 0.85 * klemme((y + 20) / 90), z = r();
    bueschel(b, H, { x, y, w: v + (r() - 0.5) * 0.3, l: (38 + 34 * t + 14 * z) * p.zottig, b: 7, f: mix3(mix3(maske(p, x + 20, y + 14), p.bauch, 0.35 * glatt(0, 50, y)), z < 0.3 ? p.tief : p.spitze, 0.4 * r()), bg: -0.3 });
  }
  for (let i = 0; i < 16; i++) bueschel(b, H, { x: 64 - i * 7, y: -64 - 8 * r(), w: Math.PI + 0.16, l: 34, b: 5, f: mix3(p.sattel, r() < 0.4 ? p.spitze : p.tief, 0.5 * r()), bg: -0.2 });
}

/** Auge ganz obenauf, damit die Pinselstriche es nicht verwischen: dunkler Lidrand, Iris, Pupille, Lichtpunkt. */
export function blick({ farbe, imBild, mass }: Leuchten, k: Hund, p: Pelz): void {
  const H = kopfAbb(k), z = (q: Gl[], f: RGB) => zug(farbe, q.map(([x, y, w]): Gl => [...imBild(...H(x, y)), w * GROSS * mass]), () => f);
  z([[60, -28, 1.5], [74, -31, 8], [90, -28, 9], [104, -20, 4], [114, -16, 1]], p.nase);
  z([[74, -30, 5], [86, -28, 7], [97, -23, 3]], mix3(p.auge, p.nase, 0.25));
  z([[76, -28, 3], [86, -26, 5.4], [95, -22, 2.4]], p.auge);
  z([[86, -28, 3.3], [87, -26, 3.3]], p.nase);
  z([[90, -32, 1.9], [91, -31, 1.9]], p.augeHell);
}
