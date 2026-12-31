// König ohne Kopf: Bein mit Bügel, Waffenrock, Brust, Zügel, Arm und Hermelinkragen.
import { fbm, glatt, hex, klemme, kurve, mix, mix3, zufall, type Gl, type Pt } from '../../core';
import { aermel, beinkleid, hand as handfarbe, tuch } from './attire';
import type { Abb } from './chain';
import { EISEN, GOLD, LEDER, PELZ, RIEMEN } from './measures';
import { beinAbb, zuegelAbb, type Haltung } from './pose';
import { linie, umriss, type Figurenblatt } from './sheet';

export function bein(b: Figurenblatt, h: Haltung): void {
  const { R } = h, k = beinkleid(b);
  if (b.tracht.bein) return b.tracht.bein(b, h);
  b.teil('bein').glied([[570, 396, 50], [640, 440, 48], [704, 500, 38]], beinAbb(h), { f: k.hose, rund: 26, ao: 0.4, win: 0.7 });
  b.glied([[708, 494, 38], [706, 560, 36], [690, 630, 30], [684, 680, 26]], R, { f: k.schaft, rund: 22, ao: 0.35, win: 1.6 }).falte([[716, 520, 10], [706, 620, 7]], R, 0.7, 8, 0.1);
  b.flaeche([[656, 664], [708, 660], [752, 688], [788, 706], [784, 724], [700, 726], [654, 718]], R, { f: k.schuh, rund: 14, ao: 0.2, win: 0.3 });
  b.glied([[672, 500, 9], [708, 506, 10], [744, 496, 9]], R, { f: k.stulpe, rund: 8 });
  buegel(b, h);
}

/** Steigbügel am Riemen. */
export function buegel(b: Figurenblatt, { R }: Haltung): void {
  b.zug([[694, 520, 3.4], [716, 640, 3.4], [722, 668, 3]], R, RIEMEN).zug([[704, 726, 5], [752, 728, 5]], R, EISEN, { glanz: 1 });
  b.zug([[722, 664, 3.5], [702, 700, 3.5], [704, 726, 4]], R, EISEN).zug([[722, 664, 3.5], [750, 700, 3.5], [752, 728, 4]], R, EISEN);
}

export function rock(b: Figurenblatt, h: Haltung): void {
  const { Q, T } = h, t = tuch(b);
  if (b.tracht.rock) return b.tracht.rock(b, h);
  b.teil('rock').flaeche([[520, 330], [650, 326], [676, 392], [716, 452], [690, 500], [622, 508], [548, 486], [498, 440], [500, 380]], Q, { ...t, rund: 26, ao: 0.4, win: 1.1 });
  b.falte([[580, 350, 5], [600, 420, 9], [650, 490, 10]], Q, 0.6, 10, 0.08).falte([[620, 350, 5], [650, 410, 8], [694, 460, 9]], Q, 0.6, 10, 0.08);
  b.falte([[598, 350, 4], [626, 420, 7], [672, 490, 8]], Q, -0.9, 7, -0.2).falte([[548, 350, 6], [540, 440, 10], [570, 484, 8]], Q, -0.8, 9, -0.2);
  b.zug([[546, 480, 5], [622, 500, 5], [690, 492, 5], [712, 456, 5]], Q, GOLD, { glanz: 0.5 });
  b.teil('brust').flaeche([[540, 180], [600, 172], [648, 190], [672, 240], [668, 300], [654, 348], [590, 362], [526, 352], [512, 280], [518, 220]], T, { ...t, rund: 40, ao: 0.4, win: 1.3 });
  b.falte([[620, 210, 22], [650, 260, 20], [640, 320, 10]], T, 0.7, 14, 0.1);
  b.zug([[522, 344, 9], [590, 356, 9], [656, 342, 9]], T, LEDER).zug([[616, 354, 9], [628, 352, 9]], T, GOLD, { glanz: 1 });
}

/** Weiter Ärmel: hängt am Unterarm und fällt immer nach unten, auch wenn der Arm sich hebt. */
const faellt = (h: Haltung): Abb => (x, y) => {
  const p = h.arm.punkt(x, 334, 1), v = h.arm.punkt(600, 334, 1), w = h.arm.punkt(700, 334, 1), quer = 1 - Math.min(1, Math.abs(w[0] - v[0]) / 100);
  return [p[0] + (x - 646) * 0.55 * quer, p[1] + (y - 334) * (1 - 0.25 * quer)];
};
export function zuegel(b: Figurenblatt, h: Haltung, los: number): void {
  const Z = zuegelAbb(h, los);
  b.teil('rumpf').zug([[1006, 408, 3], [900, 396, 3], [800, 366, 3], [742, 338, 3]], Z, RIEMEN);
  b.zug([[738, 344, 3], [716, 400, 3], [742, 470, 2.6], [800, 430, 2.6], [880, 404, 2.4]], Z, RIEMEN, { a: 0.7 });
}

/** Mittellinie am Arm: vierter Wert = Lage auf der Kette. */
type Armglied = [x: number, y: number, breite: number, k: number];
const amArm = (h: Haltung, p: Armglied[]): Gl[] => p.map(([x, y, w, k]) => [...h.arm.punkt(x, y, k), w]);
const EINS: Abb = (x, y) => [x, y];

/** Unterarm mit Stulpe, in jeder Haltung gleich. */
function unterarm(b: Figurenblatt, h: Haltung, dick: number, a: number): void {
  const A = (p: Armglied[]) => amArm(h, p), k = aermel(b);
  if (k.vorArm) k.vorArm(b, faellt(h), a);
  b.glied(A([[606, 334, 27 * k.dick + dick, 1], [662, 338, 23 * k.dick + dick, 1], [704, 334, 18 * k.dick + dick, 1]]), EINS, { ...k.unten, rund: 16, ao: 0.3 * a, a, win: 0.1 + h.arm.d[1] });
  b.falte(A([[612, 318, 6, 1], [660, 326, 5, 1]]), EINS, 0.8 * a, 6, 0.12).glied(A([[694, 332, 21 * k.dick + dick, 1], [712, 332, 20 * k.dick + dick, 1]]), EINS, { f: k.stulpe, rund: 10, ao: 0.4 * a, a, glanz: k.glanz });
  k.zier?.(b, (x, y, t) => h.arm.punkt(x, y, t), a);
}

/** Arm am Zügel, unter dem Kragen; `hand` malt statt der Zügelhand etwas anderes. */
export function zuegelarm(b: Figurenblatt, h: Haltung, hand?: (b: Figurenblatt) => void): void {
  const k = aermel(b), oben = amArm(h, [[584, 220, 40 * k.dick, 0], [592, 276, 34 * k.dick, 0], [604, 326, 28 * k.dick, 0.3], [622, 340, 26 * k.dick, 0.7]]);
  b.teil('arm').glied(oben, EINS, { ...k.oben, rund: 24, ao: 0.5, win: 1.4 + h.arm.d[0] });
  unterarm(b, h, 0, 1);
  if (hand) hand(b);
  else b.flaeche([[708, 316], [736, 314], [752, 326], [748, 346], [726, 354], [706, 348]], (x, y) => h.arm.punkt(x, y, 1), { f: handfarbe(b), rund: 10 });
}

/** Gehobener Arm über dem Kragen, mit `a` eingeblendet. `vorn` = erst ab halbem Oberarm, damit der Pelz frei bleibt. */
export function freierArm(b: Figurenblatt, h: Haltung, a: number, vorn = false): void {
  const k = aermel(b), d = k.dick, p: Armglied[] = vorn ? [[593, 288, 33 * d, 0], [599, 306, 31 * d, 0.1], [604, 324, 29 * d, 0.3], [622, 340, 27 * d, 0.7]] : [[582, 226, 42 * d, 0], [592, 276, 35 * d, 0], [604, 324, 29 * d, 0.3], [622, 340, 27 * d, 0.7]];
  b.teil('arm').glied(amArm(h, p), EINS, { ...k.oben, rund: 24, ao: 0.5 * a, a, win: 1.4 + h.arm.d[0] });
  b.falte(amArm(h, [[600, 236, 10, 0], [612, 290, 8, 0]]), EINS, 0.6 * a, 9, 0.1).falte(amArm(h, [[574, 262, 5, 0], [588, 306, 5, 0.2]]), EINS, -0.7 * a, 7, -0.15);
  unterarm(b, h, 1, a);
}

const DUNKLER_PELZ = hex('#8c7c68');
const pelzfarbe = (h: Haltung) => (X: number, Y: number) => {
  const [x, y] = h.rT(X, Y);
  return mix3(PELZ, DUNKLER_PELZ, klemme(fbm(x / 13, y / 13, 3, 2) * 1.5 - 0.45));
};
const SCHWAENZE: [number, number][] = [[530, 212], [566, 226], [604, 206], [640, 206]];
const schwaenze = (b: Figurenblatt, m: Abb, n: number, a: number) => {
  for (const [x, y] of SCHWAENZE.slice(0, n)) b.zug([[x, y, 4], [x + 1, y + 14, 1]], m, hex('#2a2020'), { a });
};

export function kragen(b: Figurenblatt, h: Haltung, r: () => number): void {
  if (b.tracht.kragen) return b.tracht.kragen(b, h, r);
  const { T } = h, form: Pt[] = [[524, 178], [556, 152], [612, 146], [650, 168], [672, 204], [650, 232], [612, 238], [586, 262], [548, 250], [512, 262], [494, 224]];
  b.teil('brust').flaeche(form, T, { f: pelzfarbe(h), rund: 24, ao: 0.5, win: 1.4 });
  for (let i = 0; i < 34; i++) {
    const t = r(), x = mix(500, 664, t), y = 208 + r() * 40;
    b.zug([[x, y, 4], [x - 3 + r() * 6, y + 14 + r() * 8, 0.8]], T, mix3(PELZ, hex('#6f604f'), r() * 0.8));
  }
  schwaenze(b, T, 4, 1);
  b.zug([[640, 220, 9], [646, 224, 9]], T, GOLD, { glanz: 1 });
}

/** Der Hermelin liegt auch über der gehobenen Schulter, der Ärmel kommt darunter hervor. `heb` 0..1 = wie weit der Arm den Pelz anhebt. */
/** Abbildung der Schulter, die der gehobene Arm mitnimmt. */
export const schulterAbb = (h: Haltung, heb: number): Abb => (x, y) => h.T(x + 5 * heb * Math.exp(-(((x - 618) / 34) ** 2)), y - 11 * heb * Math.exp(-(((x - 606) / 40) ** 2)) * glatt(262, 200, y));
export function schulterpelz(b: Figurenblatt, h: Haltung, a: number, heb: number): void {
  if (b.tracht.schulter) return b.tracht.schulter(b, h, a, heb);
  const r = zufall(41), S = schulterAbb(h, heb);
  const form: Pt[] = [[524, 178], [556, 152], [600, 147], [632, 162], [648, 188], [644, 214], [620, 236], [588, 262], [548, 250], [512, 262], [494, 224]];
  b.teil('brust').form(kurve(umriss(form, S)), { f: pelzfarbe(h), rund: 24, ao: 0.5 * a, a, win: 1.4 });
  const haar = (p: Gl[], dunkel: number) => b.strich(linie(p, S), mix3(PELZ, hex('#6f604f'), dunkel), { a });
  for (let i = 0; i < 30; i++) {
    const t = r(), x = mix(500, 638, t), y = 208 + r() * 36 - 14 * glatt(610, 640, x);
    haar([[x, y, 4], [x - 3 + r() * 6, y + 14 + r() * 8, 0.8]], r() * 0.8);
  }
  for (let i = 0; i < 14; i++) {
    const t = r(), x = 634 + 8 * Math.sin(Math.PI * t) + r() * 6, y = mix(168, 226, t);
    haar([[x - 8, y - 3, 4], [x + 6 + r() * 7, y + 4 + r() * 8, 0.8]], r() * 0.7);
  }
  schwaenze(b, S, 3, a);
}
