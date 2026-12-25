// Zeug der Reittiere: Satteldecke mit Krone, Sattel, Brustgeschirr mit Schild und Halfter. Jedes Tier trägt seine Farben, Schnitt und Krone gehören zum König.
import { fbm, hex, klemme, mix, mix3, type Gl, type Pt, type RGB } from '../../core';
import type { Abb } from '../king/chain';
import { GOLD, GOLD_HELL, LEDER } from '../king/measures';
import type { Haltung } from '../king/pose';
import type { Figurenblatt } from '../king/sheet';

export interface Zeug {
  /** Tuch außen und in den Falten, Borte, Metall und sein Licht, Leder der Riemen und des Sattels. */
  tuch: [RGB, RGB]; borte: RGB; metall: RGB; metallHell: RGB; riemen: RGB; sattel: RGB; stein: RGB;
  /** Metall der Krone auf der Decke, sonst wie `metall`. */
  krone?: RGB;
  /** Saum aus Pelz statt Fransen; ausgerissener Saum. */
  pelz?: RGB; zerrissen?: boolean;
}
export const WALDZEUG: Zeug = { tuch: [hex('#7a2430'), hex('#470f1a')], borte: GOLD, metall: GOLD, metallHell: GOLD_HELL, riemen: hex('#5a3420'), sattel: LEDER, stein: hex('#2a62c8') };
export const FROSTZEUG: Zeug = {
  tuch: [hex('#2fa3ad'), hex('#155c70')], borte: hex('#f2f7fb'), krone: GOLD, metall: hex('#c3d0dc'), metallHell: [1, 1, 1], riemen: hex('#4a5564'), sattel: hex('#3a4250'), stein: hex('#7fe0ff'), pelz: hex('#eef4fb'),
};

const DECKE: Pt[] = [[468, 414], [520, 424], [600, 426], [690, 400], [722, 420], [732, 520], [724, 606], [690, 646], [600, 660], [500, 644], [456, 604], [452, 500]];
const SATTEL: Pt[] = [[478, 392], [520, 414], [600, 420], [676, 392], [704, 352], [718, 372], [708, 420], [650, 450], [540, 452], [474, 432], [460, 380]];
const SAUM: Gl[] = [[458, 596, 7], [500, 634, 7], [600, 650, 7], [690, 636, 7], [722, 602, 6]];

/** Krone als Zeichen auf der Decke. */
function kronzeichen(b: Figurenblatt, m: Abb, [x, y]: [number, number], g: number, z: Zeug): void {
  b.flaeche(([[-30, 20, 1], [-34, -14, 1], [-16, 2, 1], [0, -26, 1], [16, 2, 1], [34, -14, 1], [30, 20, 1]] as Pt[]).map(([u, v, e]) => [x + u * g, y + v * g, e]), m, { f: z.krone ?? z.metall, rund: 6, ao: 0.25, aoR: 5, glanz: 0.8 }, 4);
  b.zug([[x - 30 * g, y + 26 * g, 3.4 * g], [x + 30 * g, y + 26 * g, 3.4 * g]], m, z.krone ?? z.metallHell, { glanz: 1 });
  for (const [u, v] of [[-34, -18], [0, -30], [34, -18]]) b.knopf(x + u * g, y + v * g, 4 * g, m, z.krone ?? z.metallHell);
}

export function decke(b: Figurenblatt, h: Haltung, z: Zeug): void {
  const { D, R } = h, form = z.zerrissen ? zerfetzt(DECKE) : DECKE;
  b.teil('schabracke').flaeche(form, D, {
    f: (X, Y) => {
      const [x, y] = h.rD(X, Y);
      return mix3(z.tuch[0], z.tuch[1], klemme(fbm(x / 50, y / 34, 3, 8) * 1.15 - 0.1));
    }, rund: 28, ao: 0.5, win: 1.5,
  });
  b.falte([[540, 440, 9], [530, 640, 15]], D, 0.6, 11).falte([[676, 430, 9], [690, 630, 13]], D, 0.6, 11).falte([[600, 470, 8], [596, 640, 12]], D, -0.4, 12, -0.12);
  if (z.zerrissen) b.zug([[452, 566, 3.4], [500, 594, 3.4], [600, 606, 3.4], [690, 594, 3.4], [728, 566, 3]], D, z.borte, { glanz: 0.6 });
  else b.zug(SAUM, D, z.borte, { glanz: 0.6 }).zug(SAUM.map(([x, y]) => [x + (590 - x) * 0.05, y - 20, 2.4]), D, z.metall, { glanz: 0.5 });
  if (z.pelz) pelzsaum(b, D, z.pelz);
  else if (!z.zerrissen) fransen(b, h, z.borte);
  // Mitte des Stücks, das zwischen Umhang und Bein frei bleibt
  kronzeichen(b, D, [578, 556], 1, z);
  b.teil('sattel').flaeche(SATTEL, R, { f: z.sattel, rund: 14, ao: 0.5 });
  b.zug([[676, 396, 3], [702, 358, 4], [716, 376, 3]], R, z.metall, { glanz: 0.9 });
}
/** Unterkante in Zacken. */
const zerfetzt = (p: Pt[]): Pt[] => {
  const oben = p.slice(0, 6), unten: Pt[] = Array.from({ length: 15 }, (_v, i) => {
    const t = i / 14, x = mix(730, 452, t), tief = 626 + 24 * Math.sin(t * Math.PI);
    return [x, tief + (i % 2 ? 34 : -22) + 14 * Math.sin(i * 2.7), 1];
  });
  return [...oben, ...unten, p[p.length - 1]];
};
function fransen(b: Figurenblatt, h: Haltung, f: RGB): void {
  for (let i = 0; i < 17; i++) {
    const x = 470 + i * 15.4, y = 634 + Math.sin((i / 16) * Math.PI) * 20, [X, Y] = h.D(x, y), s = h.franse(i);
    b.strich([[X, Y, 3], [X - s * 0.5, Y + 13, 2.8], [X - s, Y + 25, 1.6]], f);
  }
}
function pelzsaum(b: Figurenblatt, D: Abb, f: RGB): void {
  for (let i = 0; i < 44; i++) {
    const t = ((i * 17) % 44) / 43, j = Math.min(3, Math.floor(t * 4)), u = t * 4 - j, x = mix(SAUM[j][0], SAUM[j + 1][0], u), y = mix(SAUM[j][1], SAUM[j + 1][1], u);
    b.zug([[x, y - 6, 5], [x - 5, y + 8, 7], [x - 9 + (i % 3) * 5, y + 24, 1]], D, mix3(f, hex('#9fb2c8'), (i % 5) / 7));
  }
}


/** Riemen in Ruhelage: dunkle Kante, Leder, Steppnaht. */
export function riemen(b: Figurenblatt, m: Abb, p: Gl[], z: Zeug): void {
  b.zug(p.map(([x, y, w]) => [x, y + 2, w + 2.4]), m, mix3(z.riemen, [0, 0, 0], 0.55), { ao: 0.35, aoR: 7 }).zug(p, m, z.riemen).zug(p.map(([x, y, w]) => [x, y - w * 0.45, 1.2]), m, mix3(z.riemen, z.metall, 0.55));
}
/** Brustgeschirr vom Sattel über Schulter und Brust, vorn ein Schild mit Stein. */
export function brustgeschirr(b: Figurenblatt, h: Haltung, z: Zeug): void {
  const { N } = h;
  b.teil('sattel');
  riemen(b, N, [[712, 440, 8], [780, 500, 9], [860, 556, 9.5], [930, 584, 8]], z);
  riemen(b, N, [[722, 640, 8], [790, 640, 8.5], [860, 604, 8.5], [908, 574, 8]], z);
  for (const [x, y] of [[752, 476], [806, 520]]) b.knopf(x, y, 6.5, N, z.metall);
  b.flaeche([[886, 548], [912, 540], [938, 550], [940, 584], [914, 616, 1], [888, 586]], N, { f: z.metall, rund: 12, ao: 0.5, aoR: 9, glanz: 1 });
  b.zug([[892, 554, 2], [913, 547, 2.4], [933, 555, 2]], N, z.metallHell, { glanz: 1 }).zug([[912, 572, 9], [914, 575, 9]], N, z.stein, { glanz: 1 });
}
/** Halfter ohne Gebiss: Nasenriemen, Backenstück und Genickstück; Kopfmaße des Hundekopfs. */
export function halfter(b: Figurenblatt, H: Abb, z: Zeug): void {
  b.teil('sattel');
  riemen(b, H, [[126, -42, 5.5], [135, 4, 6], [130, 64, 5.5]], z);
  riemen(b, H, [[132, 18, 5], [84, 20, 5.5], [24, 8, 6], [-18, -8, 5]], z);
  riemen(b, H, [[24, -78, 5], [30, -40, 5.5], [24, 10, 5.5], [10, 82, 5]], z);
  b.knopf(133, 18, 8, H, z.metall).knopf(26, 9, 8, H, z.metall);
}
