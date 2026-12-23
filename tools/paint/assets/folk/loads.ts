// Rückenlast des Handwerkers: Kraxe mit gestapelten Holzscheiten, deren helle Schnittflächen auch in Spielgröße lesbar sind.
import { type Blatt, fbm, glied, hex, klemme, kurve, mix3, type Pt, type RGB } from '../../core';
import { HOLZ, HOLZ_D, LEDER, maserung } from './cloth';
import { F, G, kreuz, type Abb, type Gerippe } from './pose';

/** Kreuz am Rücken in Vorbildmaßen: folgt Neigung und Rundung, federt mit dem Stoff leicht nach. */
export const rueckenkreuz = (g: Gerippe): Abb => {
  const k = kreuz(g.rumpf(370, 330), g.h.neig + g.h.rund * 0.7 + g.h.weh * 0.12);
  return (x, y) => k(x - 370, y - 330);
};

const SCHNITT: [RGB, RGB] = [hex('#f6dba6'), hex('#c4935a')];
const RINDE = hex('#38271d');

/** Stirnseite eines Scheits: Rinde, helles Holz mit Jahresringen, ein Riss. */
function scheit(b: Blatt, A: Abb, x: number, y: number, r: number, seed: number): void {
  const [mx, my] = A(x, y), rund = (q: number): Pt[] => F(Array.from({ length: 9 }, (_v, i) => {
    const w = (i / 9) * Math.PI * 2, k = q * (0.94 + 0.12 * fbm(Math.cos(w) + seed, Math.sin(w) + 7, 2, seed));
    return [x + Math.cos(w) * k, y + Math.sin(w) * k] as Pt;
  }), A);
  b.form(kurve(rund(r + 1)), { f: maserung([hex('#5c4230'), RINDE], 0.4, [mx, my], seed), rund: 12, ao: 0.6 });
  const ringe = (u: number, v: number): RGB => {
    const d = Math.hypot(u - mx, v - my);
    return mix3(SCHNITT[0], SCHNITT[1], klemme(0.28 + 0.3 * Math.sin(d / 3.4) + (d / r) * 0.2 + (fbm(u / 20, v / 20, 2, seed) - 0.5) * 0.5));
  };
  b.form(kurve(rund(r - 9)), { f: ringe, rund: 20, ao: 0.15 });
  const w = seed * 1.7;
  b.strich(G([[x, y, 3], [x + Math.cos(w) * (r - 10), y + Math.sin(w) * (r - 10), 4]], A), hex('#6b4a2e'));
}

const STAPEL: [number, number, number][] = [
  [280, 494, 49], [182, 497, 47], [276, 397, 48], [180, 402, 50], [230, 310, 50],
];

/** Kraxe am Rücken: Holm, Boden und Strebe, darauf die Scheite, darüber ein Strick. */
export function kraxe(b: Blatt, g: Gerippe): void {
  const A = rueckenkreuz(g), f = maserung([HOLZ, HOLZ_D], Math.PI / 2, A(320, 400), 6);
  b.form(glied(G([[338, 206, 9], [334, 400, 10], [330, 566, 10]], A)), { f, rund: 8, ao: 0.4 });
  b.form(kurve(F([[320, 536], [150, 538], [140, 420], [180, 330], [240, 290], [316, 350]], A)), { f: hex('#2c1f19'), rund: 20, ao: 0.4, lk: 0.5 });
  STAPEL.forEach(([x, y, r], i) => scheit(b, A, x, y, r, i + 3));
  b.form(glied(G([[344, 552, 12], [240, 555, 12], [118, 550, 11]], A)), { f, rund: 8, ao: 0.45 });
  b.form(glied(G([[126, 550, 9], [120, 480, 8], [118, 430, 7]], A)), { f, rund: 7, ao: 0.3 });
  b.strich(G([[334, 300, 6], [286, 262, 7], [226, 254, 7], [160, 318, 6], [122, 440, 6]], A), hex('#c9b58a'), { ao: 0.4, aoR: 7 });
}

/** Träger der Kraxe über Schulter und Brust. */
export function kraxengurt(b: Blatt, R: Abb): void {
  b.strich(G([[362, 258, 12], [436, 288, 13], [448, 370, 12], [400, 448, 11], [340, 476, 10]], R), LEDER, { ao: 0.35, aoR: 7 });
}
