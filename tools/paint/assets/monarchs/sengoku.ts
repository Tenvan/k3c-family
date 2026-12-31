// Gemeinsames der Monarchen von Sengoku: Katana, Familienwappen (Mon), Kirschblüten und geschnürte Schuppenreihen.
import { hex, mix, type Pt, type RGB } from '../../core';
import type { Tracht } from '../king/attire';
import type { Abb } from '../king/chain';
import { GOLD, GOLD_HELL } from '../king/measures';
import type { Figurenblatt } from '../king/sheet';
import { flaeche, WEISS, zug } from './parts';

export const LACK = hex('#1c1a24'), ELFENBEIN: RGB = [1, 0.95, 0.84], KIRSCHE = hex('#f7a8bd');

/** Katana: schmal, leicht gebogen, rundes Stichblatt, umwickelter Griff. */
export const katana: NonNullable<Tracht['klinge']> = (b, m, lang, frei, win) => {
  const L = lang, biegung = (l: number) => -26 * (l / 268) ** 2;
  if (L > 26) {
    const k = (l: number, q: number, e?: number): Pt => [l, q + biegung(l), e];
    b.flaeche([k(16, -7, 1), k(L * 0.5, -7), k(L - 18, -6), ...(frei > 0.93 ? [k(L, 4, 1)] : [k(L, -5, 1), k(L, 7, 1)]), k(L - 18, 7), k(L * 0.5, 7), k(16, 7, 1)], m, { f: [0.86, 0.9, 0.97], rund: 7, ao: 0.45, aoR: 8, glanz: 1, win }, 6);
    b.zug([[20, 5, 2.4], [L * 0.5, 5 + biegung(L * 0.5), 2.2], [L - 14, 4 + biegung(L - 14), 1.4]], m, [1.2, 1.24, 1.3], { glanz: 1 });
  }
  b.zug([[-46, 3, 7], [14, 0, 7]], m, LACK);
  for (let i = 0; i < 4; i++) b.zug([[-42 + i * 13, -5, 2], [-34 + i * 13, 6, 2]], m, ELFENBEIN);
  b.zug([[14, -15, 5.5], [16, 0, 6.5], [14, 15, 5.5]], m, GOLD, { glanz: 1 });
};

/** Mon: Ring mit drei Blättern; `r` = Radius. */
export function mon(b: Figurenblatt, m: Abb, [cx, cy]: [number, number], r: number, f: RGB, dick = 6): void {
  b.zug(Array.from({ length: 17 }, (_v, i): [number, number, number] => [cx + Math.cos((i / 16) * 2 * Math.PI) * r, cy + Math.sin((i / 16) * 2 * Math.PI) * r, dick]), m, f, { glanz: 0.3 });
  for (let i = 0; i < 3; i++) {
    const w = -Math.PI / 2 + (i * 2 * Math.PI) / 3, c = Math.cos(w), s = Math.sin(w), q = (l: number, n: number): Pt => [cx + (c * l - s * n) * r, cy + (s * l + c * n) * r];
    b.flaeche([q(0.06, 0), q(0.34, -0.3), q(0.68, -0.24), q(0.78, 0), q(0.68, 0.24), q(0.34, 0.3)], m, { f, rund: 6, ao: 0.1, aoR: 3 }, 5);
  }
}
export const monSchild: NonNullable<Tracht['wappen']> = (b, m) => mon(b, m, [0, -6], 62, GOLD_HELL, 9);

/** Kirschblüte mit fünf Blättern. */
export function bluete(b: Figurenblatt, m: Abb, x: number, y: number, r: number, f: RGB = KIRSCHE): void {
  for (let i = 0; i < 5; i++) {
    const w = -1.57 + (i * 2 * Math.PI) / 5;
    b.zug([[x + Math.cos(w) * r * 0.35, y + Math.sin(w) * r * 0.35, r * 0.32], [x + Math.cos(w) * r * 0.8, y + Math.sin(w) * r * 0.8, r * 0.42]], m, i % 2 ? f : WEISS);
  }
  b.knopf(x, y, r * 0.24, m, hex('#d8485f'));
}

/** Geschnürte Platte: Reihen aus Lack und Schnur zwischen Ober- und Unterkante. */
export function schuppen(b: Figurenblatt, m: Abb, form: Pt[], reihen: { oben: [Pt, Pt]; unten: [Pt, Pt]; n: number }, schnur: { f: RGB; stoff?: 'rock' }, a = 1): void {
  flaeche(b, form, m, { ...schnur, rund: 20, ao: 0.5 * a, a, win: 0.1, glanz: 0.3 });
  const { oben: [ol, or], unten: [ul, ur], n } = reihen;
  for (let i = 0; i <= n; i++) {
    const t = i / n, l = [mix(ol[0], ul[0], t), mix(ol[1], ul[1], t)], r = [mix(or[0], ur[0], t), mix(or[1], ur[1], t)];
    zug(b, [[l[0], l[1], 3.6], [(l[0] + r[0]) / 2, (l[1] + r[1]) / 2 + 5, 3.8], [r[0], r[1], 3.6]], m, i === 0 || i === n ? GOLD : LACK, { a, glanz: 0.7 });
  }
}
