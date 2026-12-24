// Kristallspinne: Leib aus geschliffenem Rauchkristall, Klingenbeine, Rückenkristalle und ein Herzstein in der Flanke.
import { klemme } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { strecke, type P2 } from '../foes/rig';
import { zwischenlage } from './gem';
import { huelle, knolle, prisma, type Kristall } from './gemHull';
import { zeichner, type Wurf, type Zeichner } from './shatter';
import { bruch, fassung, kerbe, raute, type Herz } from './shine';
import { bauch, herzort, type Bein, type Gerippe } from './spiderPose';

const LEIB = knolle(292, 226, 220, 22, 5), BRUST = knolle(168, 104, 110, 18, 12), 
  // Kopf aus wenigen großen Flächen: Stirn, Wange, Kinn und ein spitzer Fang
  KOPF = huelle([[-112, -46, 34], [-112, -46, -34], [-100, 52, 36], [-100, 52, -36], [-14, -92, 26], [-14, -92, -30], [22, -6, 92], [22, -6, -80], [10, 70, 40], [10, 70, -40], [186, 40, 10], [186, 40, -10], [120, 66, 0]], 21);
/** Schenkel und Schiene je Bein mit eigenem Schliff, längs 0 bis 1000. */
const SCHENKEL = [31, 32, 33, 34].map((s) => prisma([[-20, 20], [140, 46], [800, 38], [1010, 24]], 5, s));
const SCHIENE = [41, 42, 43, 44].map((s) => prisma([[-34, 14], [70, 42], [420, 31], [860, 16], [1000, 0]], 5, s));
const KNIE = knolle(48, 44, 44, 11, 51), DORN = prisma([[0, 13], [30, 15], [100, 0]], 4, 52);
/** Rückenkristalle: Fuß im Leibkreuz, Winkel, Länge, Dicke. */
const KAMM: [number, number, number, number, number][] = [[-452, -170, -138, 210, 40], [-372, -232, -112, 262, 48], [-262, -262, -90, 330, 56], [-150, -230, -66, 235, 46], [-318, -250, -124, 150, 34]];
const ZACKE = [61, 62, 63, 64, 65].map((s) => prisma([[-0.35, 0.7], [0.3, 1], [1, 0, 0.12]].map(([x, r, y]) => [x * 100, r * 40, (y ?? 0) * 40]), 6, s));
const HAUER = prisma([[0, 20], [34, 26], [130, 0, -16]], 5, 71);

/** Bruchstücke des Hinterleibs: Lage im Leibkreuz, Winkel. */
const BROCKEN: [Kristall, number, number, number][] = [[knolle(150, 118, 120, 14, 81), -390, -120, 20], [knolle(136, 128, 110, 13, 82), -230, -170, 70], [knolle(150, 104, 110, 14, 83), -150, -20, -15], [knolle(118, 96, 100, 12, 84), -330, 40, 40]];

const WURF: Wurf = { weit: 1000, hoch: 2100, fall: 20000, zug: -20, seed: 17 };

function bein(z: Zeichner, g: Gerippe, b: Bein): void {
  const { huefte: h, knie: k, fuss: f } = g.bein[b], nah = b[0] === 'n', p = Number(b[1]) - 1, nr = 10 + p * 4 + (nah ? 0 : 20), d = nah ? 1 : 0.84, licht = { hell: nah ? 1.12 : 0.58, lk: nah ? 1 : 0.5 };
  // Zersprungen zählen nur noch die großen Stücke
  if (g.o.bruch > 0.02) {
    if (nah) z(SCHENKEL[p], nr, { ...zwischenlage(h, k, d), ...licht, roll: p * 40 }, 34, 9);
    return z(SCHIENE[p], nr + 1, { ...zwischenlage(k, f, d * 1.1), ...licht, roll: 30 + p * 55 }, 30, 9);
  }
  const w = strecke(h, k), auf: P2 = [k[0] - Math.cos(w) * 6, k[1] + 10];
  z(SCHENKEL[p], nr, { ...zwischenlage(h, k, d), ...licht, roll: p * 40, ao: 0.6 }, 34, 9);
  z(SCHIENE[p], nr + 1, { ...zwischenlage(auf, f, d), ...licht, roll: 30 + p * 55, ao: 0.6 }, 30, 9);
  // Dornen an der Außenseite der Schiene
  const t = strecke(k, f), aussen = p < 2 ? -1 : 1;
  for (const [q, l] of [[0.26, 0.9], [0.46, 0.7]]) z(DORN, nr + 2, { ort: [k[0] + (f[0] - k[0]) * q - Math.sin(t) * aussen * 16 * d, k[1] + (f[1] - k[1]) * q + Math.cos(t) * aussen * 16 * d], w: ((t + aussen * 0.95) * 180) / Math.PI, lang: l * d, dick: d, ...licht, ao: 0.2 }, 10, 5);
  z(KNIE, nr + 3, { ort: k, w: (w * 180) / Math.PI + p * 30, dick: d, lang: d, ...licht, hell: licht.hell * 1.1 }, 30, 7);
}

/** Herzstein der Flanke. */
export const herz = (g: Gerippe): Herz => raute(herzort(g), 46, 74, ((g.o.neig * 0.7 + g.o.leib + 8) * Math.PI) / 180);
/** Risse, die vom Herzstein ausgehen. */
export const risse = (g: Gerippe) => ([[[-26, -30], [-92, -92], [-120, -150]], [[34, 22], [96, 66], [150, 72]], [[-34, 30], [-104, 74]]] as P2[][]).map((p, i) => bruch(p.map(([x, y]) => g.leib(-232 + x, -52 + y)), 9 * Math.max(1, g.o.glut) ** 1.5, 5 + i));

function hinterleib(b: Fellblatt, z: Zeichner, g: Gerippe): void {
  const { o, leib } = g, w = o.neig * 0.7 + o.leib, gross = 1 + 0.05 * o.blaeh, mitte = bauch(g);
  KAMM.forEach(([x, y, k, l, d], i) => z(ZACKE[i], 50 + i, { ort: leib(-262 + (x + 262) * gross, -74 + (y + 74) * gross), w: w + k + 3 * o.blaeh * (i - 2), lang: l / 100, dick: d / 40, roll: i * 47, hell: 1.05, ao: 0.4 }, d, 9, i !== 4));
  if (o.bruch > 0.02) {
    BROCKEN.forEach(([k, x, y, dw], i) => z(k, 63 + i, { ort: leib(x, y), w: w + dw, hell: 0.95 }, 92, 10));
    return;
  }
  z(LEIB, 60, { ort: mitte, w: w + 8, lang: gross, dick: gross, kern: { ort: herzort(g), r: 230, k: 0.6 * klemme(o.glut) } }, 190, 11);
  for (const p of risse(g)) kerbe(b, p);
  fassung(b, herz(g), o.glut > 0 ? 1 : 0.35);
}

function kopf(b: Fellblatt, z: Zeichner, g: Gerippe): void {
  const { o } = g, w = o.neig + o.kopf, k = klemme(o.klaue, 0, 1.4);
  // Kieferklauen: eine ferne, eine nahe, sie klaffen auseinander
  z(HAUER, 72, { ort: g.kopf(118, 48), w: w + 84 - 52 * k, lang: 1.15, hell: 0.74, lk: 0.6 }, 16, 6, true);
  z(KOPF, 70, { ort: g.kopf(20, 0), w: w + 4, lang: 1.08, dick: 1.1 }, 66, 9);
  if (o.bruch < 0.02) for (const a of AUGEN) kerbe(b, [[...g.kopf(a.u - a.l * 1.5, a.v - 8), 2], [...g.kopf(a.u, a.v), 13], [...g.kopf(a.u + a.l * 1.5, a.v + 9), 2]]);
  z(HAUER, 71, { ort: g.kopf(70, 58), w: w + 92 + 16 * k, lang: 1.25, dick: 1.1 }, 18, 7, true);
}
/** Augen: ein schmaler Schlitz, darüber ein kleines Nebenauge. */
export const AUGEN = [{ u: 84, v: 6, l: 30, b: 9 }, { u: 14, v: -24, l: 11, b: 7 }];

export function male(b: Fellblatt, g: Gerippe): void {
  const z = zeichner(b, WURF, g.o.bruch, 8, (nr) => (nr % 5) * 0.012);
  for (const q of ['f4', 'f1', 'f3', 'f2'] as Bein[]) bein(z, g, q);
  hinterleib(b, z, g);
  z(BRUST, 61, { ort: g.K(0, 0), w: g.o.neig, kern: { ort: g.K(-120, 0), r: 170, k: 0.4 * klemme(g.o.glut) } }, 90, 9);
  // Der Kopf steht vor dem vordersten Bein: So bleibt das Gesicht in jeder Bewegung frei
  bein(z, g, 'n1');
  kopf(b, z, g);
  for (const q of ['n4', 'n3', 'n2'] as Bein[]) bein(z, g, q);
}
