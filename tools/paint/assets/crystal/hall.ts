// Die Halle: zwei ferne Kathedralwände aus Prismen (Art „fern“, halber Maßstab) und die Felsdecke mit Zacken (Art „stamm“).
// In der Ferne trägt Blau den Dunstanteil: oben klar, zum Boden hin löst sich alles auf.
import { glatt, klemme, ringfbm, zufall, type Ebenen, type Stueck } from '../../core';
import { pm, Tonbild } from '../landscape/toneImage';
import { BREITE, GEH, Grund, HALB, OBEN, ruhend, ringweit } from './common';
import { bueschel, p, prismen, type Malweise, type Prisma } from './prism';

/** Maße im halben Maßstab. */
const W = BREITE / 2, HOCH = (GEH - OBEN) / 2;

/** Eine Gruppe ferner Türme: Mitte, höchster Turm, Zahl, Breite, Seed. */
type Turmgruppe = readonly [x: number, hoch: number, zahl: number, breit: number, seed: number];

/** Türme einer Gruppe: der höchste nahe der Mitte, nach außen niedriger und schräger. */
function tuerme([x, hoch, zahl, breit, seed]: Turmgruppe, fuss: number, dichte: number): Prisma[] {
  const r = zufall(seed);
  return Array.from({ length: zahl }, (_v, i) => {
    const u = zahl > 1 ? (i / (zahl - 1)) * 2 - 1 + (r() - 0.5) * 0.3 : 0, k = (1 - 0.62 * Math.abs(u) ** 0.8) * (0.72 + 0.45 * r());
    return p((x + u * breit * zahl * dichte) / 2, fuss / 2, (hoch * k) / 2, (breit * (0.55 + 0.6 * k)) / 2, u * 0.09 + (r() - 0.5) * 0.08, seed * 10 + i);
  });
}

const HAUCH: Turmgruppe[] = [[180, 330, 6, 48, 601], [620, 210, 4, 36, 602], [1010, 270, 5, 42, 603], [1480, 360, 7, 50, 604], [1930, 190, 4, 34, 605], [2290, 300, 6, 46, 606], [2760, 240, 4, 40, 607], [3130, 350, 6, 50, 608], [3560, 220, 5, 38, 609]];
const WAND: Turmgruppe[] = [[120, 640, 4, 50, 611], [560, 400, 3, 46, 612], [1290, 560, 5, 52, 613], [1760, 300, 3, 40, 614], [2480, 700, 5, 54, 615], [2900, 360, 3, 44, 616], [3420, 520, 4, 50, 617]];
/** Büschel von der fernen Decke: Mitte, Länge, Zahl. */
const HAENGER = [[390, 200, 5], [860, 150, 4], [1270, 230, 5], [1700, 170, 4], [2080, 240, 5], [2600, 160, 4], [3010, 220, 5], [3380, 180, 4], [3730, 210, 4]] as const;

/** Unterkante der fernen Decke in Punkten des Vorbilds. */
const deckenkante = (x: number, tief: number, seed: number) => {
  const zack = Math.abs(((((x / 76 + ringfbm(x, seed, BREITE, 90, 1, 2, seed) * 2.4) % 1) + 1) % 1) - 0.5) * 2;
  return tief * (0.35 + 1.5 * ringfbm(x, 5, BREITE, 420, 1, 2, seed + 3) + 0.22 * zack);
};

/** Wand mit Türmen, Hängern und Decke; `dunst` = Dunstanteil oben und unten. */
function wand(gruppen: readonly Turmgruppe[], o: { fuss: number; dichte: number; ton: number; dunst: [number, number]; decke: number; seed: number; laenge: number }): Ebenen {
  const z = new Grund(W, HOCH, 0, OBEN / 2, true), dunst = (_x: number, y: number) => klemme(o.dunst[0] + (o.dunst[1] - o.dunst[0]) * glatt(130, o.fuss / 2, y));
  const M: Malweise = { l: 9, br: 1.7, saum: 0.6, hell: o.ton, dritte: dunst, durch: 0.25, flach: 0.8 };
  const decke = new Tonbild(W, HOCH, true).fuelle((x, j) => {
    const X = x * 2, y = (j + OBEN / 2) * 2, d = deckenkante(X, o.decke, o.seed) - y;
    return d < 0 ? null : [klemme((0.18 + 0.3 * (ringfbm(X, y, BREITE, 40, 26, 4, o.seed) - 0.4) + 0.08 * Math.exp(-d / 12)) * o.ton), 0.5, klemme(o.dunst[0] * 0.35 + 0.16 * Math.exp(-d / 30)), klemme(d / 3)];
  });
  decke.uebermale({ abstand: 5, l: 10, b: 2, winkel: (x) => 1.2 + ringfbm(x * 2, 2, BREITE, 60, 1, 2, 6) * 1.6, seed: o.seed, deck: 0.6, ton: 0.16, sperre: true });
  z.ton.d.set(decke.ebene().d);
  const haenger = HAENGER.flatMap(([x, l, n], i) => bueschel((x + o.seed * 61) / 2 % W, -20, n, (l * o.laenge) / 2, 21, 640 + i * 10 + o.seed, 0.32));
  prismen(z, [...gruppen.flatMap((g) => tuerme(g, o.fuss, o.dichte)), ...haenger], M);
  return z.ebenen(0, GEH / 2, false);
}

/** Tiefste Stellen der Decke über dem Weg. */
const BUCKEL = [[260, 210, 60], [980, 160, 34], [1540, 260, 74], [2210, 180, 40], [2840, 240, 66], [3440, 190, 46]] as const;

/** Decke über dem Weg: dunkler Fels mit Zacken, dazwischen flache Stellen, damit die Halle hoch bleibt. */
function decke(): Ebenen {
  const kante = (x: number) => 26 + BUCKEL.reduce((s, [m, w, t]) => s + t * Math.exp(-((ringweit(x, m) / w) ** 2)), 0) + (ringfbm(x, 3, BREITE, 130, 1, 3, 41) - 0.5) * 34 + 16 * Math.abs(((((x / 58 + ringfbm(x, 9, BREITE, 80, 1, 2, 43) * 2) % 1) + 1) % 1) - 0.5) * 2;
  const linie = new Float32Array(BREITE).map((_v, x) => kante(x)), h = 200, b = new Tonbild(BREITE, h, true).fuelle((x, j) => {
    const y = j + OBEN, d = linie[x] - y;
    if (d < 0) return null;
    const n = ringfbm(x + y * 0.6, y, BREITE, 34, 26, 4, 45) - 0.5, seite = (linie[(x + 5) % BREITE] - linie[(x + BREITE - 5) % BREITE]) / 14;
    return [klemme(0.1 + 0.2 * n + 0.17 * Math.exp(-d / 9)), pm(klemme(seite + n * 0.8, -0.9, 0.9) * Math.exp(-d / 40)), 0, klemme(d / 2)];
  });
  b.uebermale({ abstand: 8, l: 18, b: 3.4, winkel: (x, y) => 1.2 + ringfbm(x, y, BREITE, 60, 60, 2, 47) * 1.6, seed: 49, deck: 0.7, ton: 0.18, sperre: true });
  return { farbe: b.ebene(), fx: 0, fy: -OBEN };
}

const halb = { ring: true, masstab: HALB };
export const halle: Stueck[] = [
  ruhend('wand-fern', () => wand(HAUCH, { fuss: 590, dichte: 0.62, ton: 0.55, dunst: [0.5, 0.92], decke: 70, seed: 7, laenge: 0.8 }), halb),
  ruhend('wand-nah', () => wand(WAND, { fuss: 602, dichte: 0.8, ton: 0.6, dunst: [0.12, 0.7], decke: 60, seed: 12, laenge: 1.05 }), halb),
  ruhend('decke', decke, { ring: true }),
];
