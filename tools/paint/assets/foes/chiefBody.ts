// Waldhäuptling: uralter Riese aus Borke und Moos. Auf seinem Buckel wachsen Tannen, in der Brust glimmt die Glut der Schattenbrut.
import { glatt, glied, hex, klemme, kurve, mix, mix3, zufall, type Gl } from '../../core';
import type { Fellblatt } from './fur';
import { baumpilz, borke, MOOS, MOOS_D, moos, RINDE, RINDE_D, RINDE_H, stamm, tanne } from './chiefGear';
import { kopf } from './chiefHead';
import { schnalle, mal } from './goblinBody';
import { arm, bein, faust, type Gliedart } from './goblinLimbs';
import { F, G, kreuz, neben, strecke, type P2 } from './rig';
import { pelz, zottel } from './shag';
import { waffe, type Bein, type Gerippe, type Mass, type Waffenhaltung } from './skeleton';

/** Einheiten: Geweihspitzen im Stand, Scheitel des Buckels bei rund 1450. */
export const HOCH = 1850;
export const MASS: Mass = { bein: [330, 300], arm: [420, 400], rumpf: 470, schulterN: [-190, -120], schulterF: [250, -110], huefteN: [-130, 46], huefteF: [140, 38], knoechel: 84, ballen: 117, ferse: 87 };
const ART: Gliedart = { haut: [RINDE, RINDE_D], hell: RINDE_H, haar: [MOOS_D, MOOS], dick: 1.55, kralle: hex('#cbb48e'), fuss: 1.5 };
type G1 = Gerippe<Waffenhaltung>;

/** Risse in der Brust, im Brustkreuz: dunkel gemalt, darin leuchtet die Glut. */
export const RISSE: Gl[][] = [
  [[210, -150, 6], [170, -84, 13], [214, -20, 15], [176, 60, 12], [206, 140, 4]], [[214, -20, 11], [286, 8, 9], [320, 64, 3]], [[172, -84, 10], [96, -96, 8], [44, -60, 3]], [[180, 56, 9], [104, 92, 8], [70, 160, 3]],
];

/** Leib: Buckel, Brustkorb, Bauch in einem Stück, oben bemoost, unten Borke. */
function rumpf(b: Fellblatt, g: G1): void {
  const { brust: B, becken: P, h } = g, o = B(0, 0), f = borke(o, 1.35 + (h.bw * Math.PI) / 180, 1.5), top = B(-150, -330), r = zufall(63);
  b.form(kurve([...F([[60, -330], [260, -260], [372, -100], [390, 80]], B), ...F([[372, -190], [340, 0], [220, 130], [0, 160], [-230, 110], [-320, -20], [-350, -200]], P), ...F([[-420, 30], [-396, -170], [-230, -318]], B)]), {
    f: (x, y) => mix3(f(x, y), MOOS, 0.75 * glatt(330, 60, Math.hypot((x - top[0]) * 0.6, y - top[1]))), rund: 185, ao: 0.5, win: 1.4,
  });
  b.wulst(glied(G([[60, -60, 70], [200, -60, 80], [320, -40, 50]], B)), 0.6, 60, 0.12).wulst(glied(G([[30, 60, 14], [190, 84, 16], [350, 40, 12]], B)), -0.7, 22, -0.26).wulst(glied(G([[90, 240, 110], [240, 250, 90]], B)), 0.5, 80, 0.1);
  // Borkenplatten, dachziegelartig von hinten nach vorn
  for (let i = 0; i < 34; i++) {
    const u = r(), v = r(), A = kreuz(B(mix(-370, 60, u), mix(-190, 330, v)), h.bw + (r() - 0.5) * 34), l = 60 + 50 * r(), q = 34 + 26 * r();
    b.form(kurve(F([[-q, -l, 1], [q * 0.6, -l * 0.9], [q, -l * 0.1], [q * 0.7, l, 1], [-q * 0.2, l * 0.8], [-q * 0.9, l * 0.3]], A)), { f, rund: 18, lk: 0.86 + 0.14 * r(), ao: 0.5, aoR: 14 });
  }
  for (const s of RISSE) b.strich(G(s.map(([x, y, w]) => [x, y, w * 1.9] as Gl), B), hex('#1a0d12'), { lk: 0.5 });
  for (const [x, y, w, s] of [[-330, 90, 12, 62], [-300, 170, 6, 50], [-344, 10, 16, 42]]) baumpilz(b, B(x, y), w, s, 1);
}

/** Moos, Farn und Tannen auf dem Buckel. */
function buckel(b: Fellblatt, g: G1): void {
  const { brust: B, h } = g, n = -h.bw * 0.25 - h.weh * 0.2;
  tanne(b, B(-300, -230), n - 12, 250, 0.8, 21);
  tanne(b, B(-60, -318), n + 6, 210, 0.75, 22);
  tanne(b, B(-196, -296), n - 3, 340, 1, 23);
  pelz(b, { n: 110, seed: 64, ort: (u, v) => B(mix(-400, 190, u), mix(-330, -120, v) + 190 * Math.abs(u - 0.55) ** 1.5), w: -20 - h.bw * 0.5, l: 84, b: 19, lk: 1, dunkel: [MOOS_D, MOOS], hell: [MOOS, hex('#aebb62')], anteil: 0.5 });
}

/** Schurz aus Moos, Flechten und Tannenzweigen am Wurzelgürtel. */
function schurz(b: Fellblatt, g: G1): void {
  const { becken: P, h } = g, r = zufall(65);
  for (let q = 0; q < 3; q++) for (let i = 0; i < 17; i++) {
    const x = mix(-320, 350, (i + r()) / 17), nadel = r() < 0.3;
    zottel(b, { ort: P(x, -10 + q * 50 + r() * 24), w: -h.schw + x * 0.04 + (r() - 0.5) * 20, l: 130 + r() * 110 - q * 14, b: 30, f: nadel ? mix3(hex('#1f3a2a'), hex('#4f7a48'), r()) : moos(r, 0.3 + 0.1 * q), lk: 0.72 + 0.12 * q, bieg: -h.schw * 0.6 });
  }
  const f = borke(P(0, 0), 0.1), zug: Gl[][] = [[[-330, -70, 26], [-150, -28, 30], [40, -14, 32], [220, -34, 30], [366, -84, 24]], [[-326, -30, 20], [-120, -40, 24], [90, -44, 24], [250, 6, 22], [350, -30, 16]]];
  for (const s of zug) b.form(glied(G(s, P)), { f, rund: 24, ao: 0.6, aoR: 16 });
  for (const [x, y, s] of [[-40, 34, 1.1], [92, 44, 1.5], [214, 24, 1.1]]) schnalle(b, mal(kreuz(P(x, y), h.pw + h.schw * 0.6), s));
}

/** Wurzeln, die sich um das Bein winden. */
function ranken(b: Fellblatt, l: Bein, lk: number): void {
  const f = borke(l.knie, 1.2), q = (t: number, v: number): P2 => neben(l.knie, l.knoechel, t, v);
  for (const [t, d] of [[0.12, 20], [0.46, 17], [0.76, 15]]) b.form(glied([[...q(t - 0.12, 112), d * 0.7], [...q(t + 0.02, 40), d], [...q(t + 0.1, -40), d], [...q(t + 0.24, -106), d * 0.6]]), { f, rund: 15, lk, ao: 0.5, aoR: 12 });
}

/** Wurzelfinger-Schultern: Moospolster über dem nahen Arm. */
function polster(b: Fellblatt, [x, y]: P2, bw: number): void {
  const r = zufall(66);
  for (let i = 0; i < 44; i++) {
    const t = r(), v = r();
    zottel(b, { ort: [x + mix(-150, 150, t), y - 150 * Math.sin(Math.PI * t) * (0.55 + 0.45 * v) + 60 * v], w: mix(-44, 34, t) - bw * 0.3 + (r() - 0.5) * 24, l: 80 + r() * 80, b: 22, f: moos(r, 0.5), lk: 1 });
  }
}

export function male(b: Fellblatt, g: G1): void {
  const { h } = g, haelt = h.keule > 0.5, zwei = h.zwei > 0.5, vorn = h.kvorn > 0.5, waffen = () => stamm(b, waffe(h), h.kwi);
  if (!vorn) waffen();
  arm(b, g.armF, ART, 0.6, 3, 'alles', zwei);
  bein(b, g.beinF, ART, 0.6, 12);
  ranken(b, g.beinF, 0.6);
  rumpf(b, g);
  bein(b, g.beinN, ART, 1, 16);
  ranken(b, g.beinN, 1);
  schurz(b, g);
  buckel(b, g);
  kopf(b, g.kopf, klemme(h.maul), h.weh);
  if (vorn) waffen();
  arm(b, g.armN, ART, 1, 4, 'alles', haelt);
  polster(b, g.armN.schulter, h.bw);
  if (zwei && vorn) faust(b, g.armF.hand, strecke(g.armF.ellbogen, g.armF.hand), ART, 0.85, true);
}
