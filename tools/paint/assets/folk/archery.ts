// Bogen, Pfeil, Köcher und die Bewegungen der Schützen: Pfeil aus dem Köcher, auflegen, spannen, lösen.
import { type Blatt, glied, hex, kurve, mix, zufall, type Gl, type RGB } from '../../core';
import { EISEN, HOLZ, HOLZ_D, LEDER, maserung, riemen } from './cloth';
import { eilig, gang, lauf, type Schrittmass, welle } from './gait';
import { stuetzen, type Stuetze } from './keys';
import { F, G, griff, kreuz, mitHand, plus, STAND, zwischen, type Abb, type Armlage, type Gerippe, type Haltung, type P2 } from './pose';

/** Sehne in Ruhe hinter dem Griff, Länge des Pfeils. */
export const SEHNE = -98;
export const PFEIL = 356;

/** Haltung eines Schützen: Bogenhand, Bogenwinkel (+ kippt nach vorn), Auszug, Hand an der Sehne, Pfeil in der Hand, dessen Winkel. */
export interface Schuetze extends Haltung { bx: number; by: number; bo: number; zug: number; nock: number; pfeil: number; pw: number }
export const bogenkreuz = (h: Haltung): Abb => kreuz([h.bx, h.by], h.bo);
export const kerbe = (h: Haltung): P2 => bogenkreuz(h)(SEHNE - h.zug, 0);

export interface Bogenart { holz: [RGB, RGB]; spitzen?: RGB; griff: RGB; /** Schwung der Enden nach vorn (Reiterbogen). */ schwung?: number }

export function bogen(b: Blatt, h: Haltung, o: Bogenart, lk = 0.95): void {
  const A = bogenkreuz(h), z = h.zug / 200, s = o.schwung ?? 0, tx = SEHNE - 2 - 66 * z, to = -410 + 58 * z, tu = 420 - 58 * z, m = -14 * z;
  const w: Gl[] = [[tx + s, to - s * 0.5, 4], [tx * 0.6 - s * 0.35, to * 0.87, 8], [2 + m, to * 0.6, 12], [12, to * 0.24, 15], [0, 0, 16], [14, tu * 0.24, 15], [6 + m, tu * 0.6, 12], [tx * 0.55 - s * 0.35, tu * 0.87, 8], [tx + s, tu + s * 0.5, 4]];
  b.form(glied(G(w, A)), { f: maserung(o.holz, ((90 + h.bo) * Math.PI) / 180, A(0, 0)), rund: 10, lk, ao: 0.4, win: ((90 + h.bo) * Math.PI) / 180 });
  if (o.spitzen) for (const [y, v] of [[to, -1], [tu, 1]] as const) b.strich(G([[tx + 6, y - v * 22, 8], [tx + s, y + v * 2, 6]], A), o.spitzen, { glanz: 1, lk });
  const k = h.nock > 0.5 ? kerbe(h) : A(SEHNE + (h.sirr ?? 0), 0);
  b.strich([[...A(tx, to), 3.4], [...zwischen(A(tx, to), k, 0.5), 3.4], [...k, 3.4]], hex('#e8dcc0'), { lk }).strich([[...k, 3.4], [...zwischen(k, A(tx, tu), 0.5), 3.4], [...A(tx, tu), 3.4]], hex('#e8dcc0'), { lk });
  b.form(glied(G([[-2, -30, 19], [0, 30, 19]], A)), { f: o.griff, rund: 10, lk, ao: 0.3 });
}

/** Pfeil ab der Kerbe in Richtung +x von A. */
export function pfeil(b: Blatt, A: Abb, feder: RGB, lk = 1): void {
  b.strich(G([[4, 0, 6], [180, 0, 6.5], [PFEIL - 24, 0, 6]], A), hex('#c8a470'), { lk, ao: 0.35, aoR: 5 });
  for (const s of [-1, 1]) b.form(kurve(F([[10, 0, 1], [0, s * 22, 1], [58, s * 17], [84, 0, 1]], A)), { f: feder, rund: 6, lk: s < 0 ? lk : lk * 0.8, ao: 0.2 });
  b.form(kurve(F([[PFEIL - 34, 0, 1], [PFEIL - 46, -16, 1], [PFEIL, 0, 1], [PFEIL - 46, 16, 1]], A)), { f: EISEN, rund: 6, lk, glanz: 1, ao: 0.2 });
}

/** Köcher auf dem Rücken, die Federn schauen über die Schulter. */
export function koecher(b: Blatt, g: Gerippe, federn: [RGB, RGB], beschlag?: RGB): void {
  const r = zufall(4), m = g.rumpf(318, 300), k = kreuz(m, g.h.neig + g.h.rund * 0.7 + g.h.weh * 0.2), A: Abb = (x, y) => k(x - 318, y - 300);
  for (let i = 0; i < 6; i++) {
    const x = 258 + i * 11, l = r() * 24;
    b.strich(G([[x + 8, 220, 5], [x - 12, 130 + l, 5]], A), HOLZ).strich(G([[x - 3, 176, 9], [x - 14, 124 + l, 8]], A), federn[i % 2]);
  }
  b.form(kurve(F([[254, 212, 1], [328, 194, 1], [402, 420], [350, 440]], A)), { f: LEDER, rund: 20 });
  for (const [y, d] of [[222, 0], [330, 34]] as const) riemen(b, [[258 + d, y + 2, 8], [296 + d, y - 4, 9], [334 + d, y - 18, 8]], A, beschlag ?? hex('#7a4f34'), { glanz: beschlag ? 0.8 : 0 });
}

/** Beide Arme zur Haltung: Bogenhand gegriffen, Zughand an der Sehne mit dem Ellbogen in der Pfeilachse. */
export function schuetzenarme(g: Gerippe): { nah: Armlage; fern: Armlage } {
  const h = g.h, fern = griff(g.fernArm.schulter, [h.bx - 4, h.by]);
  if (h.nock < 0.5) return { nah: g.nahArm, fern };
  const hand = plus(kerbe(h), [-6, 2]), s = g.nahArm.schulter, frei = griff(s, hand).ellbogen, k = Math.min(1, h.zug / 150);
  return { nah: { schulter: s, ellbogen: zwischen(frei, kreuz(hand, h.bo)(-112, 10), k), hand }, fern };
}

/** Pfeil in der freien Hand (pw = Winkel) oder auf der Sehne. */
export const pfeilkreuz = (g: Gerippe, hand: P2): Abb => (g.h.nock > 0.5 ? kreuz(kerbe(g.h), g.h.bo) : kreuz(hand, g.h.pw));

const RUHE = { bx: 214, by: -512, bo: 2, zug: 0, nock: 0, pfeil: 0, pw: 0, sirr: 0 };
const GUERTEL = (g: Gerippe): P2 => g.rumpf(468, 516);
const steht = (o: Partial<Schuetze>): Schuetze => ({ ...STAND, nx: -74, fx: 70, hy: 6, ...RUHE, ...o } as Schuetze);

/** Stand: Daumen im Gürtel, der Bogen steht vor ihm. */
export function ruht(t: number): Haltung {
  const a = welle(t, 1, 0.3), s = welle(t, 1, 0.62);
  return mitHand(steht({ hx: 3 * welle(t, 1, 0.8), hy: 7 - 2 * a, dehn: 1 + 0.008 * a, neig: 1 + 0.5 * a, kopf: 1 + 3 * s, heb: 2 * a, by: -512 - 3 * a, bx: 214 + 2 * s, bo: 2 + 0.8 * s, weh: 1 + 3 * welle(t, 1, 0.5), schw: welle(t, 1, 0.45) }), GUERTEL);
}

/** Bogen in der fernen Hand: `vor` = Abstand vor der Hüfte, `kippt` = Neigung nach vorn; er schwingt mit dem Arm. */
function traegtBogen(t: number, h: Haltung, { vor, hoch, schwung, kippt }: { vor: number; hoch: number; schwung: number; kippt: number }): Haltung {
  const k = welle(t, 1, 0.53);
  return { ...h, ...RUHE, bx: vor - schwung * k, by: -hoch - 0.5 * schwung * welle(t, 2, 0.24), bo: kippt + 3 * welle(t, 2, 0.3) } as Haltung;
}
/** Leichtfüßig und aufrecht, der Bogen pendelt neben dem Knie. */
export const bummelt = (t: number, m: Schrittmass): Haltung => traegtBogen(t, gang(t, m, { tief: 8, wippe: 8, arme: 21 }), { vor: 196, hoch: 486, schwung: 10, kippt: 12 });
/** Auf dem Weg zum Posten: Bogen nach vorn gekippt, der freie Arm zieht. */
export const eilt = (t: number, m: Schrittmass): Haltung => traegtBogen(t, eilig(t, m, { wippe: 12, neig: 7 }), { vor: 200, hoch: 494, schwung: 16, kippt: 22 });
/** Rennt geduckt um den Bogen. */
export const rennt = (t: number, m: Schrittmass): Haltung => traegtBogen(t, lauf(t, m, { weh: -20 + 6 * welle(t, 2, 0.5) }), { vor: 204, hoch: 500, schwung: 18, kippt: 32 });

const KOECHER = (g: Gerippe): P2 => g.rumpf(286, 176);
const RUHEBILD = mitHand(steht({ weh: 1 }), GUERTEL);
/** Voller Auszug: Bogenarm gestreckt auf Schulterhöhe, Kerbe an der Wange. */
const ZIEL: Partial<Schuetze> = { nx: -112, fx: 104, hy: 18, bx: 292, by: -734, bo: -3, zug: 208, nock: 1, pfeil: 1, neig: -3, rund: 0, kopf: 0, dreh: -26, becken: -1, weh: -4 };
const GELEGT = steht({ nx: -108, fx: 100, hy: 16, bx: 262, by: -640, bo: 14, zug: 12, nock: 1, pfeil: 1, neig: 4, rund: 4, kopf: 7, dreh: 4 });
/** Bild, in dem der Pfeil die Sehne verlässt (von 18). */
export const LOESEN = 12;
const L = LOESEN / 18;
const SCHUSS: Stuetze[] = [
  [0, RUHEBILD],
  [0.12, mitHand(steht({ nx: -90, fx: 86, hy: 12, bx: 236, by: -560, bo: 10, neig: 2, kopf: -2, dreh: -14, heb: 8, weh: 4 }), KOECHER)],
  [0.17, mitHand(steht({ nx: -96, fx: 90, hy: 13, bx: 242, by: -580, bo: 12, neig: 3, dreh: -12, heb: 8, pfeil: 1, pw: 62, weh: 4 }), (g) => plus(KOECHER(g), [-2, -26]))],
  [0.28, mitHand(steht({ nx: -104, fx: 96, hy: 15, bx: 256, by: -626, bo: 14, neig: 4, kopf: 5, dreh: 0, heb: 6, pfeil: 1, pw: 30 }), (g) => plus(kerbe(g.h), [-10, -70]))],
  [0.35, mitHand({ ...GELEGT, nock: 0, pw: 14 }, (g) => plus(kerbe(g.h), [-6, 2]))],
  [0.3501, GELEGT],
  [0.54, steht({ ...ZIEL, zug: 194 }), 'weich'],
  [L - 0.001, steht({ ...ZIEL, neig: -4, weh: 0 }), 'aus'],
  [L, mitHand(steht({ ...ZIEL, zug: 0, nock: 0, pfeil: 0, bx: 300, bo: 2, sirr: 14, neig: -5, weh: -7 }), [-34, -738]), 'gerade'],
  [0.74, mitHand(steht({ ...ZIEL, zug: 0, nock: 0, pfeil: 0, bx: 296, by: -706, bo: 16, sirr: -8, neig: -2, dreh: -30, weh: 5 }), [-66, -720]), 'aus'],
  [0.84, mitHand(steht({ nx: -100, fx: 94, hy: 12, bx: 272, by: -640, bo: 14, neig: 1, dreh: -14, weh: 2 }), [-30, -620])],
  [1, RUHEBILD],
];

export const schiesst = (t: number): Haltung => stuetzen(SCHUSS, t);
/** Spitze des Pfeils; ohne Pfeil die Stelle vor dem Griff, an der er austritt. */
export function pfeilspitze(g: Gerippe): P2 {
  const h = g.h;
  return h.nock > 0.5 ? kreuz(kerbe(h), h.bo)(PFEIL, 0) : bogenkreuz(h)(mix(30, 60, 0.5), 0);
}
export const LANGBOGEN: Bogenart = { holz: [hex('#c08a4c'), HOLZ_D], griff: LEDER };
