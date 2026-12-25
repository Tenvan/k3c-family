// Zeug der edlen Pferde: Decke mit Borte und Troddeln, Sattel, Brustriemen und Zaum.
import { fbm, klemme, kurve, mix, mix3, type Gl, type Pt, type RGB } from '../../core';
import type { Abb, P2 } from '../king/chain';
import { GOLD, GOLD_HELL, LEDER, TAU, type Paar, type Stoff } from '../king/measures';
import type { Haltung } from '../king/pose';
import type { Figurenblatt } from '../king/sheet';

/** Pendel an der Stelle x: im Stand kaum, im Gang zweimal je Umlauf. */
export const pendel = (h: Haltung, x: number) => (h.gang === 'stand' ? 1.2 : h.gang === 'schritt' ? 5 : 11) * Math.sin(TAU * ((h.gang === 'stand' ? 1 : 2) * h.phase - 0.3) + x / 45) + (h.gang === 'trab' ? 6 : 0);

/** Troddel: Knauf und Fransen. */
export function troddel(b: Figurenblatt, [x, y]: P2, l: number, schwung: number, [f, tief]: Paar): void {
  for (let i = 0; i < 5; i++) {
    const v = (i - 2) / 2;
    b.strich([[x + v * 3, y + 4, 4], [x + v * 5 - schwung * 0.5, y + l * 0.55, 4.4], [x + v * 9 - schwung, y + l * (1 - 0.12 * Math.abs(v)), 1.4]], mix3(f, tief, i % 2 ? 0.7 : 0.1));
  }
  b.strich([[x - 1, y, 6], [x + 1, y + 3, 6]], GOLD, { glanz: 1 });
}

export interface Decke { form: Pt[]; farbe: Paar; stoff?: Stoff; borte: RGB; zier?: (b: Figurenblatt, m: Abb) => void; troddeln: P2[]; quaste: Paar }
/** Decke unter dem Sattel; der Rand läuft ohne die Oberkante. */
export function decke(b: Figurenblatt, h: Haltung, o: Decke): void {
  const { D } = h, mitte: P2 = [596, 520], rand = (k: number, w: number): Gl[] => o.form.slice(2).concat([o.form[0]]).map(([x, y]) => [mix(mitte[0], x, k), mix(mitte[1], y, k), w]);
  b.teil('schabracke').flaeche(o.form, D, {
    stoff: o.stoff, rund: 26, ao: 0.4, win: 1.5, f: (X, Y) => {
      const [x, y] = h.rD(X, Y);
      return mix3(o.farbe[0], o.farbe[1], klemme(fbm(x / 50, y / 34, 3, 8) * 1.1 - 0.1));
    },
  });
  b.falte([[540, 430, 8], [528, 640, 14]], D, 0.6, 12).falte([[640, 430, 8], [650, 640, 12]], D, 0.55, 12).falte([[586, 430, 6], [590, 650, 10]], D, -0.5, 12, -0.12);
  b.zug(rand(0.96, 7), D, o.borte, { glanz: 0.7, nur: true }).zug(rand(0.85, 2.2), D, o.borte, { glanz: 0.5 });
  o.zier?.(b, D);
  for (const [x, y] of o.troddeln) troddel(b, D(x, y), 34, pendel(h, x) * 0.7, o.quaste);
}

export function sattel(b: Figurenblatt, h: Haltung, leder: RGB = LEDER): void {
  const { R } = h;
  b.teil('schabracke').flaeche([[474, 388], [500, 384], [524, 412], [600, 420], [676, 392], [700, 346], [720, 346], [716, 400], [700, 430], [640, 448], [540, 450], [480, 432], [462, 400]], R, { f: leder, rund: 14, glanz: 0.4 });
  b.zug([[466, 396, 3], [482, 381, 3.5], [502, 386, 3], [526, 413, 2.2]], R, GOLD, { glanz: 1 }).zug([[676, 392, 2.2], [698, 348, 3], [711, 341, 4], [722, 352, 3], [716, 400, 2.2]], R, GOLD, { glanz: 1 });
}

/** Riemen mit hellem Rand. */
export function riemen(b: Figurenblatt, m: Abb, p: Gl[], f: RGB, kante: RGB = GOLD): void {
  b.zug(p, m, f, { ao: 0.35, aoR: 6 }).zug(p.map(([x, y, w]): Gl => [x, y - w * 0.62, 1.5]), m, kante, { glanz: 0.7 });
}

/** Zaum: Genickstück, Stirnriemen, Backenstück, Nasenriemen und Gebissring; ohne Mundstück nur mit Ring am Nasenriemen. */
export function zaum(b: Figurenblatt, K: Abb, f: RGB, kante: RGB = GOLD_HELL): void {
  b.teil('pferdekopf');
  riemen(b, K, [[934, 206, 4.4], [944, 268, 4.4], [998, 396, 4]], f, kante);
  riemen(b, K, [[974, 354, 4.4], [1004, 332, 4.4], [1028, 314, 4.4]], f, kante);
  riemen(b, K, [[898, 262, 4.4], [920, 238, 4.4], [966, 226, 4.4]], f, kante);
  b.zug([[1000, 400, 6.4], [1008, 408, 6.4]], K, GOLD, { glanz: 1 });
  for (const [x, y] of [[944, 230], [984, 348]]) b.knopf(x, y, 5.4, K, GOLD);
}

/** Scheibe aus Metall mit Rand und Licht. */
export function scheibe(b: Figurenblatt, [x, y]: P2, r: number, f: RGB, kern: RGB): void {
  const rund = (q: number): Pt[] => Array.from({ length: 10 }, (_v, i): Pt => [x + q * Math.cos((i / 10) * TAU), y + q * Math.sin((i / 10) * TAU)]);
  b.form(kurve(rund(r)), { f, rund: r * 0.7, glanz: 1, ao: 0.4, aoR: 6 }).form(kurve(rund(r * 0.52)), { f: kern, rund: r * 0.5, glanz: 1, ao: 0.4, aoR: 3 });
}
