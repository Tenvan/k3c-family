// Kristallwächter: ein Ritter aus geschliffenen Platten. Helm mit Klingenkamm, gehörnte Schultern, Herzstein in der Brust, Prismenschild und Speer.
import { klemme } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { kreuz, neben, plus, richtung, strecke, type P2 } from '../foes/rig';
import type { Arm, Bein, Gerippe, Mass, Waffenhaltung } from '../foes/skeleton';
import { zwischenlage } from './gem';
import { huelle, knolle, prisma, type P3 } from './gemHull';
import { zeichner, type Wurf, type Zeichner } from './shatter';
import { bruch, fassung, kerbe, raute, type Herz } from './shine';

/** Haltung mit Griff (Abstand der Hand zur Speerspitze), Schild (Winkel), Dornen vor ihm und hinter ihm 0..1, Ort des Einschlags, Sekunden seit die Dornen zersplittern, Glut, Phase, Sekunden seit dem Zerspringen. */
export interface Ritterhaltung extends Waffenhaltung { griff: number; schild: number; dorn: number; dh: number; dx: number; zer: number; atem: number; glut: number; ph: number; bruch: number }
export type Rittergerippe = Gerippe<Ritterhaltung>;
export const MASS: Mass = { bein: [335, 325], arm: [285, 290], rumpf: 540, schulterN: [-96, 26], schulterF: [140, 4], huefteN: [-92, 10], huefteF: [84, 0], knoechel: 74, ballen: 122, ferse: 84 };
/** Länge des Speers von der Spitze bis zum Schuh. */
export const SPEER = 1960;

const RUMPF = prisma([[-60, 128], [90, 142], [560, 226, -6], [800, 214, -10], [980, 96, -4]], 7, 203, 0.82, true), BECKEN = prisma([[-150, 96], [-60, 150], [70, 156], [150, 118]], 6, 204, 0.85, true);
const HELM = prisma([[-150, 74, -26], [-96, 142, -14], [54, 146, 0], [138, 84, 34], [168, 40, 64]], 7, 208, 0.94), KINN = prisma([[-60, 60], [40, 74], [150, 26, 24]], 5, 206), KAMM = prisma([[-90, 26], [180, 74], [420, 58], [1000, 0, 26]], 4, 207, 0.4);
const SCHULTER = [knolle(188, 138, 150, 15, 211), knolle(150, 118, 120, 14, 212)], HORN = [221, 222, 223].map((s) => prisma([[-120, 30], [220, 66], [1000, 0, 20]], 5, s));
// Arme und Beine sind lange, längs geschliffene Schienen; dazwischen sitzen Kacheln über Ellbogen und Knie
const OBER = [231, 232].map((s) => prisma([[-30, 104], [1010, 92]], 5, s, 0.9, true)), UNTER = [233, 234].map((s) => prisma([[-40, 106], [1000, 66]], 5, s, 0.9, true)), ELLBOGEN = knolle(104, 88, 90, 12, 236);
const HAND = prisma([[-66, 52], [20, 74], [78, 60]], 5, 235, 0.9), FINGER = prisma([[-46, 21], [24, 27], [62, 17]], 5, 237);
const SCHENKEL = [241, 242].map((s) => prisma([[-90, 104], [1010, 92]], 5, s, 1, true)), SCHIENE = [243, 244].map((s) => prisma([[-90, 74], [1090, 118]], 5, s, 1, true)), KNIE = knolle(108, 98, 92, 12, 245);
const FUSS = prisma([[-116, 78, -10], [-20, 92, -14], [120, 58, 10], [196, 22, 38]], 5, 246, 1.15, true);
const SCHURZ = [251, 252, 253].map((s) => prisma([[-40, 72], [620, 88], [1000, 0]], 4, s, 0.4, true));
const SCHAFT = prisma([[-20, 20], [500, 23], [1020, 18]], 5, 261, 1, true), KLINGE = prisma([[-60, 30], [230, 96], [360, 86], [1000, 0]], 4, 262, 0.42), MUFFE = knolle(52, 46, 46, 11, 263);
/** Schild: hohes Prisma, längs von oben nach unten, mit einem Grat zum Betrachter. */
const RAND: [number, number][] = [[-440, -30], [-370, -190], [-60, -236], [230, -170], [460, -10], [250, 176], [-40, 226], [-380, 170]];
const SCHILD = huelle([...RAND.map(([x, y]): P3 => [x, y, 0]), ...RAND.map(([x, y]): P3 => [x * 0.94, y * 0.9, -46]), [-250, -20, 84], [200, 0, 70], [-60, -10, 104]], 271);
// Links vom Grat ein dunkler, rechts ein heller Ton, die Flächen einer Seite weichen nur wenig ab
for (const f of SCHILD.flaechen) f.ton = (f.mitte[1] < 0 ? 0.3 : 0.66) + 0.2 * f.ton;
for (const f of RUMPF.flaechen) f.ton = 0.36 + 0.5 * f.ton;
/** Kristalle, die der Schlag aus dem Boden treibt: Abstand zum Einschlag, Höhe, Dicke, Winkel. */
const DORNEN: [number, number, number, number][] = [[-560, 220, 0.9, -114], [-420, 330, 1.1, -102], [-260, 260, 1, -117], [-120, 470, 1.35, -99], [30, 640, 1.7, -86], [150, 400, 1.2, -69], [270, 530, 1.4, -77], [360, 300, 1.1, -70], [410, 190, 0.85, -66]];
/** Kleinere Kristalle hinter ihm, ab Fußpunkt: Auch dort trifft der Schlag. */
const HINTEN: [number, number, number, number][] = [[-390, 220, 0.85, -78], [-520, 310, 1, -101], [-650, 260, 0.95, -84], [-790, 320, 1, -106], [-930, 230, 0.85, -92], [-1050, 220, 0.85, -104]];
const ZAPFEN = [281, 282, 283].map((s) => prisma([[-100, 62], [420, 72], [1000, 0, 16]], 5, s));

/** Die Bodenkristalle zerspringen in zwei Hälften und stürzen schnell. */
const STURZ: Wurf = { weit: 700, hoch: 900, fall: 30000, zug: 0, seed: 43 };
const GRAD = Math.PI / 180;
const WURF: Wurf = { weit: 330, hoch: 700, fall: 14000, zug: 0, seed: 41 };
/** Beim Zerspringen fällt der Ritter von oben nach unten auseinander. */
const spaet = (nr: number) => (nr >= 60 ? 0.02 : nr >= 40 ? 0.05 : nr >= 30 ? 0.09 : 0.15) + (nr % 3) * 0.02;
const licht = (nah: boolean) => (nah ? { hell: 1.1, lk: 1 } : { hell: 0.62, lk: 0.5 });

function bein(z: Zeichner, l: Bein, nah: boolean): void {
  const i = nah ? 0 : 1, nr = nah ? 10 : 20, o = licht(nah), F = kreuz(l.knoechel, l.dreh), w = strecke(l.knie, l.knoechel);
  z(SCHENKEL[i], nr, { ...zwischenlage(l.huefte, l.knie), ...o }, 100);
  z(FUSS, nr + 3, { ort: F(18, 6), w: l.dreh, ...o }, 70);
  z(SCHIENE[i], nr + 1, { ...zwischenlage(l.knie, l.knoechel), ...o, roll: 24 }, 90, 14);
  z(KNIE, nr + 2, { ort: neben(l.huefte, l.knie, 1, -18), w: (w * 180) / Math.PI - 60, ...o, hell: o.hell * 1.12 }, 80);
}
/** Arm mit breiter Oberplatte, Ellbogenkachel und Panzerhandschuh, dessen drei Finger um den Schaft greifen (`schaft` = Richtung des Speers in Grad). */
function arm(z: Zeichner, a: Arm, nah: boolean, schaft?: number): void {
  const i = nah ? 0 : 1, nr = nah ? 40 : 50, o = licht(nah), w = (strecke(a.ellbogen, a.hand) * 180) / Math.PI;
  z(OBER[i], nr, { ...zwischenlage(a.schulter, a.ellbogen), ...o, roll: 20 }, 84);
  z(UNTER[i], nr + 1, { ...zwischenlage(a.ellbogen, plus(a.hand, [Math.cos(w * GRAD) * -30, Math.sin(w * GRAD) * -30])), ...o, roll: 30 }, 80);
  z(ELLBOGEN, nr + 2, { ort: a.ellbogen, w: w - 40, ...o, hell: o.hell * 1.12 }, 84);
  z(HAND, nr + 3, { ort: a.hand, w: schaft === undefined ? w : 90 - schaft, dick: 1.05, ...o }, 60);
  if (schaft === undefined) return;
  for (const q of [-1, 0, 1]) z(FINGER, nr + 7 + q, { ort: plus(a.hand, richtung(schaft, q * 50)), w: -schaft, ...o, hell: o.hell * 1.3, ao: 0.75 }, 24, 9);
}
function schulter(z: Zeichner, g: Rittergerippe, nah: boolean): void {
  const { h } = g, i = nah ? 0 : 1, nr = nah ? 44 : 54, o = licht(nah), [x, y] = nah ? g.armN.schulter : g.armF.schulter, s = nah ? 1 : 0.85, w = h.bw + h.weh * 0.5;
  for (const [k, dx, dy, dw, l] of nah ? [[0, -92, -70, -128, 0.33], [1, 6, -92, -98, 0.25]] : [[2, 50, -70, -68, 0.26]]) z(HORN[k], nr + 1 + k, { ort: [x + dx * s, y + dy * s - 26], w: w + dw, lang: l, ...o }, 40, 10, nah);
  z(SCHULTER[i], nr, { ort: [x - 6, y - 38 - 0.2 * h.atem], w: w - 12, ...o, hell: o.hell * 1.08 }, 110, 12);
}

/** Sehschlitz: ein langer, schmaler Spalt; vorn heller. */
export const AUGE = { u: 74, v: 12, w: 0.1, l: 50, b: 11 };
function kopf(b: Fellblatt, z: Zeichner, g: Rittergerippe): void {
  const { h } = g, w = h.kw;
  z(KAMM, 62, { ort: g.kopf(-34, -96), w: w - 122 + h.weh * 0.3, lang: 0.4, dick: 1 }, 40, 12, true);
  z(KAMM, 63, { ort: g.kopf(50, -110), w: w - 104 + h.weh * 0.2, lang: 0.24, dick: 0.75 }, 34, 10, true);
  z(KINN, 61, { ort: g.kopf(18, 108), w: w + 16, hell: 0.72 }, 50);
  z(HELM, 60, { ort: g.kopf(0, 0), w }, 110, 13);
  if (h.bruch > 0) return;
  kerbe(b, [[...g.kopf(-18, -2), 4], [...g.kopf(60, 10), 20], [...g.kopf(140, 24), 10]]);
}

export const herzort = (g: Rittergerippe): P2 => g.brust(44, 130);
export const herz = (g: Rittergerippe): Herz => raute(herzort(g), 52, 92, ((g.h.bw - 4) * Math.PI) / 180);
/** Risse vom Herzstein zu Schulter und Hüfte. */
export const risse = (g: Rittergerippe) => ([[[70, 60], [118, 6], [104, -56]], [[34, 214], [-10, 280], [18, 350]], [[4, 100], [-70, 70]]] as P2[][]).map((p, i) => bruch(p.map(([x, y]) => g.brust(x, y)), 12, 8 + i));

function rumpf(b: Fellblatt, z: Zeichner, g: Rittergerippe): void {
  const { h } = g, tief = klemme(h.glut);
  z(SCHURZ[2], 32, { ort: g.becken(96, 40), w: h.pw + 84 + h.schw, lang: 0.27, hell: 0.6, lk: 0.6 }, 60);
  z(BECKEN, 30, { ort: g.becken(0, -4), w: h.pw }, 110);
  z(RUMPF, 65, { ...zwischenlage(g.becken(0, -50), g.brust(6, -30)), dick: 1 + h.atem * 0.0008, kern: { ort: herzort(g), r: 270, k: 0.6 * tief } }, 170, 14);
  z(SCHURZ[0], 31, { ort: g.becken(20, 34), w: h.pw + 90 + h.schw, lang: 0.33 }, 60);
  z(SCHURZ[1], 33, { ort: g.becken(-104, 34), w: h.pw + 98 + h.schw * 1.2, lang: 0.29, hell: 0.95 }, 60);
  if (h.bruch > 0) return;
  for (const p of risse(g)) kerbe(b, p);
  fassung(b, herz(g));
}

export const speerspitze = (h: Ritterhaltung, l = h.griff): P2 => plus([h.nx, h.ny], richtung(h.kwi, l));
function speer(z: Zeichner, g: Rittergerippe): void {
  const { h } = g, an = (l: number) => speerspitze(h, l), w = 90 - h.kwi, hals = h.griff - 430;
  z(SCHAFT, 70, { ...zwischenlage(an(h.griff - SPEER), an(hals + 20)) }, 22, 9);
  z(MUFFE, 71, { ort: an(hals), w }, 44, 9);
  z(KLINGE, 72, { ort: an(hals), w, lang: 0.43, dick: 0.95 }, 40, 13, true);
}
/** Bodenkristalle mit Ort, Winkel und dem Anteil, zu dem sie ausgefahren sind: Vorn läuft die Welle vom Einschlag nach außen, hinter ihm vom Fuß nach hinten. */
interface Dorn { ort: P2; hoch: number; dick: number; w: number; k: number }
export const dornen = (h: Ritterhaltung): Dorn[] => [
  ...DORNEN.map(([x, hoch, dick, w]): Dorn => ({ ort: [h.dx + x, 12], hoch, dick, w, k: klemme(h.dorn * 1.9 - Math.abs(x) / 620) })),
  ...HINTEN.map(([x, hoch, dick, w]): Dorn => ({ ort: [x, 12], hoch, dick, w, k: klemme(h.dh * 1.9 - Math.abs(x + 390) / 860) })),
];
function kristalle(b: Fellblatt, h: Ritterhaltung, vorn: number): void {
  const z = zeichner(b, STURZ, h.zer, 11), rest = 1 - klemme((h.zer - 0.07) / 0.1);
  dornen(h).forEach(({ ort, hoch, dick, w, k }, i) => {
    if (i % 2 !== vorn || k <= 0.02 || rest < 0.15) return;
    const o = { w, dick: dick * (0.5 + 0.5 * k) * rest, kern: { ort: [ort[0], 0] as P2, r: 230, k: 0.7 } }, lang = (hoch / 1000) * k;
    if (h.zer <= 0) return z(ZAPFEN[i % 3], 90 + i, { ...o, ort, lang }, 40, 11, i % 3 !== 0);
    // Zersplittert: Spitze und Stumpf fallen getrennt
    z(ZAPFEN[i % 3], 90 + i, { ...o, ort: plus(ort, richtung(90 - w, hoch * 0.45)), lang: lang * 0.55 * rest, dick: o.dick * 0.8 }, 30, 10, true);
    z(ZAPFEN[(i + 1) % 3], 120 + i, { ...o, ort, lang: lang * 0.45 * rest }, 34, 10);
  });
}
/** Risse in den Bodenkristallen kurz bevor sie zersplittern. */
export const dornrisse = (h: Ritterhaltung) => dornen(h).filter((d) => d.k > 0.5 && d.hoch > 250).map((d, i) => {
  const an = (l: number, q: number): P2 => plus(plus(d.ort, richtung(90 - d.w, d.hoch * l)), richtung(-d.w, q * 30 * d.dick));
  return bruch([an(0.1, 0.5), an(0.32, -0.7), an(0.5, 0.6), an(0.74, -0.2)], 10, 20 + i);
});
export function male(b: Fellblatt, g: Rittergerippe): void {
  const z = zeichner(b, WURF, g.h.bruch, 11, spaet), { h } = g;
  kristalle(b, h, 0);
  arm(z, g.armF, false);
  bein(z, g.beinF, false);
  schulter(z, g, false);
  z(SCHILD, 80, { ort: plus(g.armF.hand, [44, 10]), w: 90 + h.schild, kipp: 0, roll: -38, dick: 0.98 }, 80, 13);
  bein(z, g.beinN, true);
  // Ausgeholt liegt der Schaft hinter Leib und Helm, sonst davor
  if (h.kvorn < 0.5) speer(z, g);
  rumpf(b, z, g);
  kopf(b, z, g);
  if (h.kvorn >= 0.5) speer(z, g);
  arm(z, g.armN, true, h.kwi);
  schulter(z, g, true);
  kristalle(b, h, 1);
}
