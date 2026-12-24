// Was die Ratten-Königin trägt und womit sie zupackt: Kette mit der Lampe eines toten Bergmanns, dürre Arme mit Krallenhänden.
import { fbm, glied, hex, klemme, kurve, mix, mix3, zufall } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, kreuz, lot, strecke, zwischen, type P2 } from '../foes/rig';
import { mal } from '../foes/goblinBody';
import type { Arm } from '../foes/skeleton';
import { FELL, FELL_D, haut, HAUT_D, HAUT_H, HORN, straehne } from './ratQueenFur';
import type { Koerper } from './ratQueenPose';

const GOLD = hex('#c79a4a');
const MESSING_D = hex('#5a4326');

/** Halskrause aus abstehendem Nackenfell, darüber die Kette mit der Lampe. */
export function kragen(b: Fellblatt, k: Koerper): void {
  const r = zufall(62), w = k.win(0.9) + Math.PI;
  for (let i = 0; i < 74; i++) {
    const v = mix(-1.02, 0.95, (i + r()) / 74), u = 0.85 + 0.09 * r();
    straehne(b, r, { ort: k.haut(u, v), w: w - 0.62 * v + (v > 0.2 ? -0.5 * v : 0.1), l: 104 + 50 * r(), b: 17, ton: 0.35 + 0.6 * r(), bauch: 0.35 * klemme(v), nk: 0.6, bg: -0.3 });
  }
}

/** Halbe Breite und Länge der Lampe. */
const LAMPE: P2 = [66, 244];
/** Ort der Lampe: hängt senkrecht an der Kette und pendelt mit; ist der Boden zu nah, legt sie sich hin. */
export function lampenkreuz(k: Koerper): { an: P2; L: (x: number, y: number) => P2 } {
  const an = k.haut(0.75, 0.9), platz = -8 - an[1], legt = platz < LAMPE[1] ? (Math.acos(klemme((platz - LAMPE[0] * 0.8) / LAMPE[1], 0.06, 1)) * 180) / Math.PI : 0, w = -k.h.schw * 0.9 * (1 - legt / 90) - legt;
  const kante = Math.max(...[-LAMPE[0], LAMPE[0]].map((x) => kreuz([0, an[1] - 6], w)(x, LAMPE[1])[1]));
  return { an, L: mal(kreuz([an[0] + 6, an[1] - 6 - Math.max(0, kante + 8)], w), 1.4) };
}
export function lampe(b: Fellblatt, k: Koerper): void {
  const { L } = lampenkreuz(k), zug = [[0.95, -0.35], [0.9, 0.1], [0.85, 0.5], [0.79, 0.76], [0.75, 0.9]].map(([u, v]) => k.haut(u, v)), m = kurve(zug, false, 5);
  for (let i = 0; i < m.length - 1; i++) {
    const [x, y] = m[i], [X, Y] = m[i + 1], a = i % 2 ? 1 : 0.6;
    b.form(glied([[x, y, 15 * a], [X, Y, 15 * a]], 3), { f: i % 2 ? GOLD : mix3(GOLD, MESSING_D, 0.45), rund: 8, ao: 0.5, aoR: 8, glanz: 0.9 });
  }
  const M = (x: number, y: number) => mix3(MESSING_D, GOLD, klemme(fbm(x / 20, y / 20, 2, 4) * 1.5 - 0.2));
  b.strich(G([[0, 0, 6], [0, 34, 6]], L), GOLD, { glanz: 0.9 });
  b.feinform(kurve(F([[-40, 62, 1], [0, 26], [40, 62, 1]], L)), { f: M, rund: 12, ao: 0.6, aoR: 12, glanz: 0.9 }, 0.6);
  b.feinform([L(-34, 62), L(34, 62), L(38, 146), L(-38, 146)], { f: hex('#3a1636'), rund: 14, ao: 0.4, aoR: 10, lk: 0.7 }, 0.7);
  for (const x of [-36, 0, 36]) b.haar(G([[x, 58, 8], [x * 1.08, 104, 8], [x, 150, 8]], L), MESSING_D, GOLD, { glanz: 0.8, fein: 0.7 });
  b.feinform(kurve(F([[-46, 142, 1], [46, 142, 1], [40, 172, 1], [-40, 172, 1]], L)), { f: M, rund: 10, ao: 0.4, aoR: 8, glanz: 0.9 }, 0.6);
}

/** Dürrer Arm: am Oberarm Fell, ab dem Ellbogen Haut mit Sehnen. */
export function arm(b: Fellblatt, a: Arm, lk: number, seed: number): void {
  const { schulter: s, ellbogen: e, hand: h } = a, r = zufall(seed), w = strecke(s, e), f = haut(e, seed);
  b.form(glied([[...e, 48], [...zwischen(e, h, 0.4), 44], [...h, 32]]), { f, rund: 26, lk, ao: 0.55, aoR: 20, win: strecke(e, h) });
  b.wulst(glied([[...zwischen(e, h, 0.1), 9], [...zwischen(e, h, 0.85), 7]]), 0.8, 10, 0.12);
  b.form(glied([[...s, 104], [...zwischen(s, e, 0.5), 84], [...e, 58]]), { f: mix3(FELL_D, FELL, 0.5), rund: 44, lk, ao: 0.5, aoR: 24, win: w });
  for (let i = 0; i < 62; i++) {
    const t = 1.12 - (i / 62) * 1.35, v = r() * 2 - 1, p = zwischen(s, e, klemme(t, -0.2, 1.1)), R = mix(104, 58, klemme(t));
    straehne(b, r, { ort: [p[0] - Math.sin(w) * R * v * 0.95, p[1] + Math.cos(w) * R * v * 0.95], w: w + 0.25 * v + (r() - 0.5) * 0.4, l: 58 + 34 * r(), b: 13, ton: 0.2 + 0.7 * r(), lk });
  }
}

/** Hand mit vier langen Fingern; `klaue` 0 = gekrümmt, 1 = weit gespreizt. w = Drehung gegen den Unterarm. */
export function hand(b: Fellblatt, a: Arm, dreh: number, klaue: number, lk: number, seed: number): void {
  const w = 90 - lot(a.ellbogen, a.hand) + dreh, A = kreuz(a.hand, w), f = haut(a.hand, seed), s = 1.12;
  const finger = (x: number, y: number, grad: number, l: number, d: number) => {
    const B = kreuz(A(x * s, y * s), w + grad), krumm = mix(58, 14, klaue), C = kreuz(B(l * s * 0.55, 0), w + grad + krumm), D = kreuz(C(l * s * 0.5, 0), w + grad + krumm * 1.7);
    b.feinform(glied([[...B(0, 0), d], [...B(l * s * 0.52, 0), d * 1.08], [...C(l * s * 0.48, 0), d * 0.8]]), { f, rund: 11, lk, ao: 0.55, aoR: 9, win: ((w + grad) * Math.PI) / 180 }, 0.4);
    b.haar([[...C(l * s * 0.44, 0), 12], [...D(30, 0), 9], [...D(74, 8), 1.5]], HORN, mix3(HORN, HAUT_D, 0.2), { lk, glanz: 0.6, nk: 1, fein: 0.7 });
  };
  const weit = mix(6, 17, klaue);
  finger(44, -20, -1.6 * weit, 66, 15);
  b.feinform(kurve(F([[-26, -34], [24, -44], [62, -28], [66, 14], [40, 40], [-18, 34]].map(([x, y]) => [x * s, y * s]), A)), { f, rund: 22, lk, ao: 0.5, aoR: 14, win: (w * Math.PI) / 180 }, 0.3);
  finger(54, -10, -0.5 * weit, 78, 16);
  finger(52, 8, 0.6 * weit, 76, 16);
  finger(40, 26, 1.8 * weit, 62, 15);
  b.wulst(glied(G([[20, -24, 5], [44, -12, 6]], A)), 0.8, 8, 0.1);
  b.haar(G([[-20, -30, 5], [30, -38, 6], [56, -24, 2]], A), HAUT_H, undefined, { deck: 0.5, nk: 0.6 });
}
