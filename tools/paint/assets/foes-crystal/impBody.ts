// Splitterwicht: Bau aus losen Splittern, großer Kopf mit Ohrkristallen, Grinsen aus Glut, eine Scherbe als Klinge.
import { klemme, type Gl } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { kreuz, plus, richtung, strecke, type P2 } from '../foes/rig';
import type { Arm, Bein, Gerippe, Mass, Waffenhaltung } from '../foes/skeleton';
import { BLAU, SCHNEIDE, zwischenlage } from './gem';
import { huelle, knolle, prisma, type P3 } from './gemHull';
import { zeichner, type Wurf, type Zeichner } from './shatter';
import { bruch, fassung, kerbe, raute, type Herz } from './shine';

/** Haltung mit Ohren (Grad), Grinsen 0..1, Glut, Phase und Sekunden seit dem Zerspringen. */
export interface Wichthaltung extends Waffenhaltung { grins: number; glut: number; ph: number; bruch: number }
export type Wichtgerippe = Gerippe<Wichthaltung>;
export const MASS: Mass = { bein: [178, 182], arm: [150, 150], rumpf: 190, schulterN: [-34, 26], schulterF: [44, 14], huefteN: [-34, 6], huefteF: [40, 0], knoechel: 34, ballen: 62, ferse: 40 };
/** Länge der Klinge ab der Hand. */
export const KLINGE = 330;

const RUMPF = prisma([[-140, 48], [180, 104], [760, 132], [1040, 74], [1090, 0]], 6, 104, 0.9), BECKEN = knolle(92, 74, 80, 13, 105);
/** Kopf aus wenigen großen Flächen: breite Stirn, die über die Augen ragt, kurze stumpfe Schnauze, kantiges Kinn. */
const KOPF = huelle(([[-150, -58, 60], [-138, 74, 62], [-50, -150, 44], [112, -108, 48], [26, -84, 116], [168, -22, 34], [146, 104, 26], [0, 132, 50], [20, 60, 116]] as P3[]).flatMap(([x, y, z]): P3[] => [[x, y, z], [x, y, -z]]), 118), KIEFER = prisma([[-70, 34], [20, 48], [150, 14, -14]], 5, 107);
const OHR = [111, 112, 113].map((s) => prisma([[-60, 20], [260, 66], [560, 44], [1000, 0, 14]], 5, s)), ZACKE = [121, 122, 123].map((s) => prisma([[-90, 16], [140, 42], [1000, 0]], 5, s));
const OBER = [131, 132].map((s) => prisma([[-40, 24], [300, 46], [1010, 30]], 5, s)), UNTER = [133, 134].map((s) => prisma([[0, 26], [380, 40], [1030, 20]], 5, s));
const SCHENKEL = [135, 136].map((s) => prisma([[-60, 34], [280, 62], [1020, 36]], 5, s)), WADE = [137, 138].map((s) => prisma([[-60, 34], [240, 46], [1040, 24]], 5, s));
const FUSS = prisma([[-52, 30, -6], [6, 42, -8], [104, 14, 14]], 5, 141, 1.2), KLAUE = prisma([[-10, 11], [24, 15], [92, 0]], 4, 142), SCHERBE = prisma([[-60, 14], [40, 30], [170, 50], [1000, 0, -16]], 4, 143, 0.6);

const WURF: Wurf = { weit: 1150, hoch: 1250, fall: 14500, zug: -120, seed: 29, prall: 0.1 };
const licht = (nah: boolean) => (nah ? { hell: 1.12, lk: 1 } : { hell: 0.42, lk: 0.42 });

function bein(z: Zeichner, l: Bein, nah: boolean): void {
  const i = nah ? 0 : 1, nr = nah ? 10 : 20, o = licht(nah);
  z(SCHENKEL[i], nr, { ...zwischenlage(l.huefte, l.knie), ...o }, 40);
  z(WADE[i], nr + 1, { ...zwischenlage(l.knie, l.knoechel), ...o, roll: 40 }, 32);
  z(FUSS, nr + 2, { ort: kreuz(l.knoechel, l.dreh)(0, 8), w: l.dreh, ...o }, 26);
}
function arm(z: Zeichner, a: Arm, nah: boolean): void {
  const i = nah ? 0 : 1, nr = nah ? 30 : 40, o = licht(nah), w = (strecke(a.ellbogen, a.hand) * 180) / Math.PI;
  z(OBER[i], nr, { ...zwischenlage(a.schulter, a.ellbogen), ...o }, 30);
  if (!nah) for (const [k, dw] of [[0, -34], [1, 4], [2, 40]]) z(KLAUE, nr + 2 + k, { ort: plus(a.hand, richtung(90 - w, 8)), w: w + dw, lang: 1.35, dick: 1.25, ...o, hell: 0.7, lk: 0.8 }, 12, 7);
  z(UNTER[i], nr + 1, { ...zwischenlage(a.ellbogen, a.hand), ...o, roll: 30 }, 26);
}

/** Augen im Kopfkreuz: Mitte, Neigung, Länge, Dicke; das ferne schmaler. */
export const AUGEN = [{ u: 34, v: -20, w: 0.5, l: 42, b: 13 }, { u: 128, v: -6, w: -0.35, l: 18, b: 12 }];
/** Grinsen: Zackenreihe von der Schnauze bis unter das nahe Auge; `k` zieht den Winkel hoch und die Zacken weit. */
export const grinsen = (g: Wichtgerippe): Gl[] => {
  const k = klemme(g.h.grins, 0, 1.2), zahn = 13 + 9 * k;
  return [[154, 74], [126, 86], [98, 88], [70, 88], [42, 84], [14, 74], [-24, 56 - 24 * k]].map(([x, y], i): Gl => [...g.kopf(x, y + (i % 2 ? zahn : -zahn)), i === 6 ? 3 : 9]);
};
export const herzort = (g: Wichtgerippe): P2 => g.brust(26, 52);
export const herz = (g: Wichtgerippe): Herz => raute(herzort(g), 32, 50, ((g.h.bw - 10) * Math.PI) / 180);
export const riss = (g: Wichtgerippe) => bruch([[12, 92], [-14, 140], [10, 184]].map(([x, y]): P2 => g.brust(x, y)), 9, 12);

function kopf(b: Fellblatt, z: Zeichner, g: Wichtgerippe): void {
  const { h } = g, w = h.kw;
  // Ohren: das ferne hinten, das nahe vorn; dazwischen ein kurzer Kamm
  z(OHR[1], 51, { ort: g.kopf(12, -96), w: w - 74 + h.ohr * 0.8, lang: 0.27, dick: 0.95, hell: 0.72, lk: 0.7 }, 30, 10, BLAU);
  z(OHR[2], 52, { ort: g.kopf(-98, -78), w: w - 128 + h.ohr * 1.1, lang: 0.2, dick: 0.85 }, 26, 9, BLAU);
  z(KIEFER, 53, { ort: g.kopf(48, 98), w: w - 4 + 14 * klemme(h.maul), hell: 0.8 }, 30, 9);
  z(KOPF, 50, { ort: g.kopf(0, 0), w }, 100, 13);
  z(OHR[0], 54, { ort: g.kopf(-52, -104), w: w - 102 + h.ohr, lang: 0.34, dick: 1.1 }, 34, 12, BLAU);
  if (h.bruch > 0.02) return;
  for (const a of AUGEN) kerbe(b, [-1, 0, 1].map((q) => [...g.kopf(a.u + q * a.l * 1.5 * Math.cos(a.w), a.v + q * a.l * 1.5 * Math.sin(a.w)), q ? 4 : a.b * 1.5]));
  // Dunkler Schlund, vor dem die Zacken leuchten
  kerbe(b, [[154, 74, 10], [70, 88, 27], [-30, 50 - 22 * klemme(h.grins, 0, 1.2), 6]].map(([x, y, w]): Gl => [...g.kopf(x, y), w]));
}

function rumpf(b: Fellblatt, z: Zeichner, g: Wichtgerippe): void {
  const { h } = g;
  [[-70, -30, -148, 0.2, 1.05], [-96, 60, -172, 0.16, 0.92], [-74, 140, -196, 0.11, 0.72]].forEach(([x, y, w, lang, dick], i) => z(ZACKE[i], 60 + i, { ort: g.brust(x, y), w: h.bw + w + h.weh * 0.4, lang, dick, hell: 1.05 }, 28, 10, true));
  z(BECKEN, 64, { ort: g.becken(0, -6), w: h.pw }, 60);
  z(RUMPF, 65, { ...zwischenlage(g.becken(-4, -30), g.brust(-2, -34)), kern: { ort: herzort(g), r: 150, k: 0.6 * klemme(h.glut) } }, 90, 13);
  if (h.bruch > 0.02) return;
  kerbe(b, riss(g));
  fassung(b, herz(g));
}

export function male(b: Fellblatt, g: Wichtgerippe): void {
  const z = zeichner(b, WURF, g.h.bruch, 11), { h } = g, griff = plus(g.armN.hand, richtung(h.kwi, -10));
  arm(z, g.armF, false);
  bein(z, g.beinF, false);
  rumpf(b, z, g);
  bein(z, g.beinN, true);
  kopf(b, z, g);
  z(SCHERBE, 70, { ort: griff, w: 90 - h.kwi, lang: KLINGE / 1000, dick: 1.15 }, 24, 7, SCHNEIDE);
  arm(z, g.armN, true);
}
