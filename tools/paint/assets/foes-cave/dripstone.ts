// Tropfstein: spitze Zapfen mit Wachstumsringen und Moos am Fuß. Rücken des Kolosses, Krone und Zepter des Troll-Königs.
import { fbm, glied, klemme, mix, mix3, zufall, type Gl, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { G, kreuz, strecke, type P2 } from '../foes/rig';
import { zottel } from '../foes/shag';
import { MOOS, MOOS_D, MOOS_H } from './rock';

export interface Zapfen { fuss: P2; w: number; l: number; b: number; seed: number; tief: RGB; hell: RGB; lk?: number; krumm?: number; ringe?: number }

/** Zapfen vom Fuß in Richtung w (Grad, 0 = nach oben, + = nach rechts geneigt), Länge l, halbe Breite b am Fuß. */
export function zapfen(b: Fellblatt, o: Zapfen): void {
  const K = kreuz(o.fuss, o.w), n = 7, k = (o.krumm ?? 0.12) * o.l, r = zufall(o.seed + 11), achse: Gl[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    achse.push([k * t * t, -o.l * t, Math.max(1.5, o.b * ((1 - t) ** 0.85 + 0.09 * Math.sin(t * 17 + o.seed) * (1 - t)))]);
  }
  const spitze = K(k, -o.l), rad = strecke(o.fuss, spitze), c = Math.cos(rad), s = Math.sin(rad);
  const farbe = (x: number, y: number): RGB => {
    const u = (x - o.fuss[0]) * c + (y - o.fuss[1]) * s, v = -(x - o.fuss[0]) * s + (y - o.fuss[1]) * c, streif = fbm(v / (o.b * 0.22) + 50, u / (o.l * 0.5) + 50, 2, o.seed), ring = 0.5 + 0.5 * Math.sin(u / (o.b * 0.17) + 3 * streif);
    return mix3(o.tief, o.hell, klemme(0.12 + 0.75 * (u / o.l) + (streif - 0.5) * 1.1 + (ring - 0.5) * 0.24));
  };
  b.form(glied(G(achse, K), 5), { f: farbe, rund: o.b * 0.8, lk: o.lk, ao: 0.5, aoR: o.b * 0.4, win: rad, glanz: 0.12 });
  for (let i = 0; i < (o.ringe ?? 4); i++) {
    const t = 0.12 + 0.17 * i + 0.05 * r(), q = o.b * (1 - t) ** 0.85, y = -o.l * t, x = k * t * t;
    b.wulst(glied(G([[x - q, y + q * 0.1, q * 0.1], [x, y + q * 0.32, q * 0.13], [x + q, y, q * 0.1]], K), 4), i % 2 ? -0.8 : 0.9, q * 0.14, i % 2 ? -0.25 : 0.12);
  }
}

/** Moosbart: hängende Strähnen entlang einer Linie; `weh` = Auslenkung in Grad. */
export function moosbart(b: Fellblatt, linie: (t: number) => P2, o: { n: number; l: number; b: number; seed: number; weh: number; lk?: number; hell?: number }): void {
  const r = zufall(o.seed);
  for (let i = 0; i < o.n; i++) {
    const t = (i + r()) / o.n, k = r(), lang = o.l * (0.45 + 0.75 * r()), f = k < (o.hell ?? 0.35) ? mix3(MOOS, MOOS_H, r() * 0.8) : mix3(MOOS_D, MOOS, r());
    zottel(b, { ort: linie(t), w: -o.weh * mix(0.6, 1.1, r()) + (r() - 0.5) * 14, l: lang, b: o.b * (0.6 + 0.6 * r()), f, lk: (o.lk ?? 1) * (0.75 + 0.25 * r()), bieg: -o.weh });
  }
}
