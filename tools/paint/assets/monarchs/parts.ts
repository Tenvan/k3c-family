// Bausteine der Trachten: Gesicht, Hals, langes Haar, Kleid und Schalkragen. Maße in der Ruhelage des Königs (king/measures.ts).
import { fbm, glatt, hex, klemme, kurve, mix, mix3, type Form, type Gl, type Pt, type RGB } from '../../core';
import type { Tuch } from '../king/attire';
import { zwischen, type Abb } from '../king/chain';
import { haarAbb, type Haltung } from '../king/pose';
import { linie, umriss, type Figurenblatt, type Figurform } from '../king/sheet';

/** Zwei Farben, wolkig gemischt; `fein` = Größe der Flecken. */
export const wolkig = (hell: RGB, dunkel: RGB, fein = 40, seed = 5) => (x: number, y: number): RGB => mix3(hell, dunkel, klemme(fbm(x / fein, y / fein, 3, seed) * 1.2 - 0.2));

export interface Gesicht { haut: RGB; schatten: RGB; wange?: RGB; lippe: RGB; auge: RGB; braue: RGB; /** Lidstrich mit Schwung nach hinten. */ lid?: RGB }
/** Weiches Profil ohne Bart. */
const WEICH: Pt[] = [[588, 58], [634, 48], [658, 60], [662, 80], [660, 93], [679, 113, 1], [668, 121], [668, 127], [676, 132], [669, 136], [673, 143], [663, 159], [640, 168], [610, 160], [590, 136], [582, 92]];
/** Kantiges Profil, Kinn frei. */
const HERB: Pt[] = [[588, 58], [636, 50], [660, 62], [664, 84], [662, 94], [684, 116, 1], [670, 123], [670, 129], [677, 134], [671, 139], [674, 147], [668, 166], [640, 174], [608, 166], [590, 138], [582, 92]];

export function antlitz(b: Figurenblatt, h: Haltung, g: Gesicht, herb = false): void {
  const { TK, rTK, T } = h, hals: Abb = (x, y) => zwischen(TK(x, y), T(x, y), glatt(150, 200, y));
  b.teil('kopf').glied([[606, 146, 24], [604, 176, 22], [600, 206, 27]], hals, { f: mix3(g.haut, g.schatten, 0.45), rund: 18, ao: 0.4, win: 1.5 });
  b.flaeche(herb ? HERB : WEICH, TK, {
    f: (X, Y) => {
      const [x, y] = rTK(X, Y), rot = g.wange ? 0.55 * Math.exp(-(((x - 640) / 15) ** 2) - ((y - 124) / 13) ** 2) : 0, c = mix3(g.haut, g.schatten, 0.55 * glatt(630, 590, x) + 0.35 * glatt(146, 168, y));
      return g.wange ? mix3(c, g.wange, rot) : c;
    }, glanz: 0.8, rund: 16, ao: 0.35, win: 1.3,
  });
  b.zug([[630, 84, 1.6], [646, 80, 2.4], [660, 84, 1.3]], TK, g.braue);
  b.zug([[642, 97, 3.4], [653, 97, 3.2]], TK, g.auge);
  if (g.lid) b.zug([[620, 94, 1.2], [638, 92, 2.6], [658, 93, 2.2]], TK, g.lid);
  b.zug([[660, 134, 2.6], [673, 134, 2.8]], TK, g.lippe);
}
/** Schnurr- und Kinnbart in dünnen Strähnen. */
export function strahlen(b: Figurenblatt, m: Abb, r: () => number, zahl: number, bahn: (t: number) => [von: Gl, bis: Gl], hell: RGB, dunkel: RGB): void {
  for (let i = 0; i < zahl; i++) {
    const [p, q] = bahn((i + r()) / zahl);
    b.zug([p, [(p[0] + q[0]) / 2 + (r() - 0.5) * 5, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], q], m, mix3(dunkel, hell, r()));
  }
}

/** Langes Haar: am Kopf fest, ab den Schultern weht es mit dem Umhang. */
export const langhaar = (h: Haltung, ab = 170, bis = 330): Abb => {
  const H = haarAbb(h);
  return (x, y) => zwischen(H(x, y), h.U(x, y), glatt(ab, bis, y) * 0.9);
};
export interface Haar { form: Pt[]; hell: RGB; dunkel: RGB; zahl: number; /** Spitzen: Höhe von … bis. */ ende: [number, number]; /** Ausschlag der Locken. */ locke: number; dick?: number }
/** Haar vom Scheitel nach hinten hinab, Strähne für Strähne. */
export function haarpracht(b: Figurenblatt, h: Haltung, r: () => number, o: Haar): void {
  const m = langhaar(h), dick = o.dick ?? 4.5;
  b.teil('kopf').flaeche(o.form, m, { f: mix3(o.dunkel, o.hell, 0.25), rund: 22, ao: 0.45, aoR: 9, win: 1.6 });
  for (let i = 0; i < o.zahl; i++) {
    const t = (i + r()) / o.zahl, x0 = mix(536, 596, t), x1 = mix(500, 590, t), y1 = mix(o.ende[0], o.ende[1], r()), w = o.locke, p = r() * 6;
    b.zug([
      [x0 + 8, 62 + r() * 24, dick * 0.7], [x0 + w * 0.4 * Math.sin(p), 124, dick], [mix(x0, x1, 0.4) + w * Math.sin(p + 1.9), mix(124, y1, 0.35), dick], [mix(x0, x1, 0.75) - w * Math.sin(p + 3.4), mix(124, y1, 0.7), dick * 0.8],
      [x1 + w * 0.6 * Math.sin(p + 5), y1, 0.8],
    ], m, mix3(o.dunkel, o.hell, r()));
  }
}
/** Haar über Schädel und Stirn, nach hinten gekämmt. */
export function scheitelhaar(b: Figurenblatt, h: Haltung, r: () => number, hell: RGB, dunkel: RGB, form?: Pt[]): void {
  const m = haarAbb(h);
  b.flaeche(form ?? [[530, 112], [532, 68], [550, 45], [582, 33], [614, 31], [644, 40], [662, 58], [658, 72], [634, 72], [610, 86], [598, 112], [592, 142], [570, 158], [540, 146]], m, { f: mix3(dunkel, hell, 0.3), rund: 20, ao: 0.25, aoR: 6, win: 2.7 });
  for (let i = 0; i < 26; i++) {
    const t = (i + r()) / 26, x = 660 - t * 92, y = 44 + Math.abs(t - 0.45) * 18 + r() * 18, l = 42 + r() * 26;
    b.zug([[x, y, 3], [x - l * 0.5, y - 5 + r() * 5 + t * 12, 4], [Math.max(531 + 6 * t, x - l), y + 14 + t * 34, 0.9]], m, mix3(dunkel, hell, r()));
  }
}

/** Langes Kleid im Reitsitz: fällt über Bein und Flanke, vorn schaut der Stiefel heraus. */
const KLEID: Pt[] = [[534, 338], [650, 334], [680, 392], [724, 446], [748, 520], [752, 610], [738, 690], [700, 706], [656, 690], [604, 700], [560, 672], [536, 600], [508, 500], [504, 420]];
const KLEIDSAUM: Gl[] = [[548, 655, 6], [560, 674, 6], [604, 698, 6], [656, 688, 6], [700, 704, 6], [738, 689, 6]];
const KLEIDFALTEN: [Gl[], number][] = [
  [[[580, 350, 5], [590, 480, 12], [584, 670, 16]], 0.8], [[[606, 350, 5], [640, 480, 12], [646, 670, 16]], 0.8], [[[630, 350, 5], [694, 470, 12], [712, 680, 14]], 0.8],
  [[[592, 352, 4], [606, 480, 9], [622, 680, 10]], -1], [[[620, 352, 4], [660, 470, 9], [690, 680, 10]], -1], [[[560, 360, 5], [550, 480, 10], [560, 640, 10]], -0.8],
];
export function kleid(b: Figurenblatt, h: Haltung, o: { tuch: Tuch; saum: RGB; muster?: () => void }): void {
  const { Q } = h;
  if (b.thront) return;
  b.teil('bein').flaeche(KLEID, Q, { ...o.tuch, rund: 34, ao: 0.45, aoR: 12, win: 1.45 });
  KLEIDFALTEN.forEach(([p, k]) => b.falte(p, Q, k * 0.75, 15, k * 0.07));
  o.muster?.();
  b.zug(KLEIDSAUM, Q, o.saum, { glanz: 0.6 });
}
/** Schmales Mieder mit Brust und Taille. */
export function mieder(b: Figurenblatt, h: Haltung, t: Tuch): void {
  const { T } = h;
  b.teil('brust').flaeche([[546, 180], [600, 172], [644, 190], [668, 232], [676, 262], [660, 296], [642, 326], [640, 356], [590, 364], [540, 354], [532, 310], [528, 240]], T, { ...t, rund: 34, ao: 0.4, win: 1.35 });
  b.falte([[640, 226, 16], [656, 256, 20], [642, 282, 10]], T, 0.8, 14, 0.12).falte([[620, 290, 8], [648, 292, 8]], T, -0.6, 9, -0.12);
}

/** Zeichnet Text wie Muster auf eine Bahn: Punkte in Abständen entlang einer Linie. */
export function perlen(b: Figurenblatt, m: Abb, von: [number, number], bis: [number, number], n: number, r: number, f: RGB, bogen = 0): void {
  for (let i = 0; i < n; i++) {
    const t = n > 1 ? i / (n - 1) : 0;
    b.knopf(mix(von[0], bis[0], t), mix(von[1], bis[1], t) + bogen * Math.sin(Math.PI * t), r, m, f);
  }
}
/** Fläche über einer eigenen Abbildung, mit Deckkraft `a`: für Kragen und Schultern, die sich beim Heben des Arms einblenden. */
export const flaeche = (b: Figurenblatt, p: Pt[], m: Abb, o: Figurform): Figurenblatt => b.form(kurve(umriss(p, m)), o);
export const zug = (b: Figurenblatt, p: Gl[], m: Abb, f: RGB, o: Partial<Form> = {}): Figurenblatt => b.strich(linie(p, m), f, o);

export const WEISS: RGB = [1, 0.97, 0.9];
export const ROT = hex('#b3242f');
