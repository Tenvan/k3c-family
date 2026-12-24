// Goblin: gedrungener Leib mit Buckel, Fellschurz mit Knochenschädel am Gürtel, darüber Zotteln. Einheiten: stehend rund 980 hoch.
import { glatt, glied, hex, klemme, kurve, mix, mix3, zufall, type RGB } from '../../core';
import { keule } from './club';
import type { Fellblatt } from './fur';
import { kopf, ohr } from './goblinHead';
import { arm, bein, faust, GOBLIN, type Gliedart } from './goblinLimbs';
import { F, G, kreuz, strecke, type Abb } from './rig';
import { pelz, reihe, zottel, type Pelz } from './shag';
import { waffe, type Gerippe, type Mass, type Waffenhaltung } from './skeleton';
import { EISEN, FELL, FELL_D, knochen, LEDER, LEDER_D, stoff } from './tones';

export const MASS: Mass = { bein: [212, 196], arm: [232, 222], rumpf: 250, schulterN: [-78, -72], schulterF: [128, -66], huefteN: [-62, 30], huefteF: [66, 24], knoechel: 56, ballen: 78, ferse: 58 };
type G1 = Gerippe<Waffenhaltung>;
const BAUCH = hex('#7d6c6e');
export const haare = (a: Gliedart) => (k: number, r: () => number): RGB => mix3(a.haar[0], a.haar[1], k * (0.6 + 0.2 * r()));

/** Abbildung um s vergrößert. */
export const mal = (m: Abb, s: number): Abb => (x, y) => m(x * s, y * s);

/** Rumpf mit Buckel; s vergrößert ihn gegenüber den Gliedern. */
export function rumpf(b: Fellblatt, g: G1, a: Gliedart, bauch: RGB, s = 1): void {
  const { h } = g, B = mal(g.brust, s), P = mal(g.becken, s), o = B(0, 0), haut = stoff(a.haut[0], a.haut[1], 80, 11, o), bk = B(150, 60), haarton = haare(a);
  // Rückenkamm
  reihe(b, { n: Math.round(20 * s), seed: 5, ort: (t) => B(mix(-20, -205, t ** 0.8), mix(-190, 120, t)), w: (t) => mix(196, 296, t) - h.bw - h.weh, streu: 30, l: [66, 60], b: 20, f: haarton, lk: 0.9, bieg: 46 - h.weh });
  b.form(kurve([...F([[20, -188], [130, -150], [206, -60], [226, 40]], B), ...F([[222, -96], [204, 0], [130, 74], [0, 96], [-130, 70], [-182, -6], [-196, -100]], P), ...F([[-226, 30], [-212, -80], [-120, -176]], B)]), {
    f: (x, y) => mix3(haut(x, y), bauch, 0.55 * glatt(190 * s, 40 * s, Math.hypot(x - bk[0], (y - bk[1]) * 0.8))), rund: 105 * s, ao: 0.5, win: (x) => 1.2 + (x - o[0]) / 420,
  });
  b.wulst(glied(G([[30, -40, 40], [110, -30, 46], [180, -30, 30]], B)), 0.55, 36, 0.12).wulst(glied(G([[20, 24, 9], [110, 38, 10], [206, 18, 8]], B)), -0.7, 14, -0.26);
  b.wulst(glied(G([[60, 130, 60], [130, 140, 60]], B)), 0.5, 48, 0.1).wulst(glied(G([[-20, 70, 8], [60, 196, 9], [190, 190, 7]], B)), -0.45, 14, -0.16).wulst(glied(G([[-150, -60, 30], [-170, 50, 26]], B)), 0.5, 26, 0.08);
  const fell: Pick<Pelz, 'lk' | 'dunkel' | 'hell'> = { lk: 1, dunkel: [a.haar[0], a.haut[1]], hell: [a.haut[0], a.hell] };
  pelz(b, { ...fell, n: Math.round(46 * s * s), seed: 91, ort: (u, v) => B(mix(-214, 40, u), mix(-150, 190, v)), w: -26 - h.bw * 0.6, l: 62, b: 11, anteil: 0.45 });
  pelz(b, { ...fell, n: 18, seed: 93, ort: (u, v) => B(mix(20, 190, u), mix(-110, 40, v)), w: 6 - h.bw * 0.6, l: 40, b: 8, anteil: 0.55 });
  b.strich(G([[70, 66, 5], [118, 92, 7], [160, 84, 3]], B), hex('#9a7080')).strich(G([[88, 92, 4], [110, 66, 4]], B), hex('#9a7080'));
}

/** Knochenschädel als Gürtelschnalle. */
export function schnalle(b: Fellblatt, T: Abb): void {
  b.feinform(kurve(F([[-40, -46], [0, -60], [40, -46], [44, -8], [22, 14], [18, 50], [-18, 50], [-22, 14], [-44, -8]], T)), { f: knochen(T(0, 0), 16), rund: 18, ao: 0.6, aoR: 12, win: 1.5 });
  for (const x of [-20, 20]) b.feinform(glied(G([[x, -16, 11], [x * 0.9, -8, 9]], T)), { f: hex('#120a12'), rund: 5, ao: 0 });
  for (const x of [-10, 0, 10]) b.strich(G([[x, 28, 2.4], [x, 48, 2]], T), hex('#2a1c20'));
}

/** Schurz: Bahn aus Fell, darüber Zottelreihen und der Gürtel. */
export function schurz(b: Fellblatt, g: G1, s = 1): void {
  const { h } = g, P = mal(g.becken, s), sw = Math.tan((h.schw * Math.PI) / 180) * 150, U: Abb = (x, y) => P(x + sw * klemme(y / 170) ** 1.4 + (x > 40 ? 0.12 : -0.06) * y, y), r = zufall(5);
  b.form(kurve(F([[-196, -34], [0, -10], [214, -44], [222, 20], [204, 78], [120, 108], [20, 100], [-90, 104], [-180, 82], [-206, 20]], U)), { f: stoff(FELL, FELL_D, 40, 31, [h.hx, h.hy]), rund: 60, ao: 0.6, win: 1.5 });
  for (let q = 0; q < 3; q++) for (let n = 0; n < 15; n++) {
    const x = mix(-196, 206, (n + r()) / 15), k = r();
    zottel(b, { ort: U(x, 4 + q * 40 + r() * 18), w: -h.schw * 1.1 + x * 0.07 + (r() - 0.5) * 22, l: 58 + r() * 50, b: 18, f: mix3(FELL_D, mix3(FELL, hex('#a07c5c'), r() * 0.6), 0.12 + k * 0.8 - q * 0.05), lk: 0.72 + 0.28 * (1 - q / 3), bieg: -h.schw * 0.6 });
  }
  b.form(glied(G([[-196, -44, 27], [-90, -20, 29], [20, -12, 30], [130, -22, 29], [214, -54, 26]], P)), { f: stoff(LEDER, LEDER_D, 30, 41, [h.hx, h.hy]), rund: 18, ao: 0.6, aoR: 12, win: 0.1 });
  for (const x of [-140, -84, -28, 166]) b.form(glied(G([[x, -26 - Math.abs(x) * 0.05, 9], [x + 4, -26 - Math.abs(x) * 0.05, 9]], P)), { f: EISEN, rund: 6, glanz: 1.2, ao: 0.3, aoR: 6 });
  schnalle(b, mal(kreuz(P(82, 8), h.pw + h.schw * 0.5), s));
}

export function male(b: Fellblatt, g: G1): void {
  const { h, brust: B, kopf: K } = g, haelt = h.keule > 0.5, zwei = h.zwei > 0.5, vorn = h.kvorn > 0.5, waffen = () => keule(b, waffe(h), h.kwi);
  ohr(b, K, true, h.ohr);
  if (!vorn) waffen();
  arm(b, g.armF, GOBLIN, 0.62, 3, 'alles', zwei);
  bein(b, g.beinF, GOBLIN, 0.6, 12);
  rumpf(b, g, GOBLIN, BAUCH);
  bein(b, g.beinN, GOBLIN, 1, 16);
  schurz(b, g);
  // Nackenfell über Schulter und Brust
  reihe(b, { n: 18, seed: 6, ort: (t) => B(mix(-130, 150, t), mix(-150, -128, t) + 10 * Math.sin(t * 34)), w: (t) => mix(-46, 34, t) - h.bw - h.weh * 0.4, streu: 24, l: [84, 60], b: 21, f: haare(GOBLIN), lk: 0.95 });
  kopf(b, K, h.maul);
  ohr(b, K, false, h.ohr);
  if (vorn) waffen();
  arm(b, g.armN, GOBLIN, 1, 4, 'alles', haelt);
  if (zwei && vorn) faust(b, g.armF.hand, strecke(g.armF.ellbogen, g.armF.hand), GOBLIN, 0.85, true);
}
