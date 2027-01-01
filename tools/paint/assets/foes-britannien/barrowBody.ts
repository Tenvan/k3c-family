// Hügelgrabkrieger: Gebein, in dem noch die Erde des Grabs steckt. Haltung, Knochen und Schädel kommen vom Skelett der Höhle, die Tracht ist die eines Häuptlings.
import { fbm, glied, hex, klemme, kurve, mix, mix3, zufall, type Gl, type Pt } from '../../core';
import { arm, bein, gebein, GRAU, hand, HOHL } from '../foes-cave/skeletonBones';
import type { Knochengerippe } from '../foes-cave/skeletonBody';
import { kopf } from '../foes-cave/skeletonHead';
import type { Fellblatt } from '../foes/fur';
import { F, G, kreuz, neben, strecke, type Abb, type P2 } from '../foes/rig';
import { waffe, type Bein } from '../foes/skeleton';
import { moos } from '../foes-worlds/bogHead';
import { blattschwert, buckelschild, graeser, helm, PLAID, torques, ueberwurf, umhang } from './barrowGear';
import { GOLD, grabbronze, karo, LEDER, LEDER_D } from './tones';

const ERDE = hex('#6a4c34'), ERDE_D = hex('#22160f'), STEIN = hex('#8c8880');

/** Erdklumpen mit Steinchen und Moos im Brustkorb, davor Rippen und Brustbein. */
function brustkorb(b: Fellblatt, g: Knochengerippe): void {
  const { brust: B, becken: P } = g, o = B(0, 0), r = zufall(61), f = gebein(o, 40);
  for (let i = 0; i < 5; i++) {
    const t = i / 4, p: P2 = [mix(B(-44, 80)[0], P(-20, -20)[0], t), mix(B(-44, 80)[1], P(-20, -20)[1], t)];
    b.feinform(glied(G([[-20, 0, 14], [20, 0, 14]], kreuz(p, g.h.bw * 0.5))), { f: gebein(p, 16), rund: 10, ao: 0.5, aoR: 7 });
  }
  b.form(kurve(F([[-66, -112], [10, -122], [74, -98], [98, -36], [94, 34], [62, 82], [30, 108], [-10, 96], [-54, 84], [-82, 10], [-84, -60]], B)), { f: (x, y) => mix3(ERDE, ERDE_D, klemme(fbm((x - o[0]) / 26 + 30, (y - o[1]) / 26 + 30, 3, 9) * 2 - 0.6)), rund: 44, ao: 0.5, lk: 0.85 });
  for (let i = 0; i < 9; i++) {
    const p = B(mix(-50, 72, r()), mix(-70, 76, r())), d = 7 + 8 * r();
    b.form(glied([[p[0], p[1], d], [p[0] + d * 0.7, p[1] + 2, d * 0.8]]), { f: mix3(STEIN, ERDE, r() * 0.5), rund: d, ao: 0.5, aoR: 5 });
  }
  b.feinform(glied(G([[80, -98, 13], [90, -40, 12], [84, 26, 11], [74, 54, 6]], B)), { f, rund: 11, ao: 0.5, aoR: 7 });
  for (let i = 4; i >= 0; i--) {
    const y = -98 + i * 38, kurz = i === 3;
    const linie: Gl[] = [[-70, y - 4, 11], [-90, y + 18, 12], [-54, y + 43, 13], [4, y + 48, 13], [52, y + 32, 12], [84, y + 6, 10]];
    b.feinform(glied(G(kurz ? [...linie.slice(0, 3), [-12, y + 49, 6]] : linie, B), 7), { f, rund: 11, ao: 0.6, aoR: 8, win: 0.2, glanz: 0.12 }, 0.7);
  }
  moos(b, r, (u, v) => B(mix(-40, 70, u), mix(20, 96, v)), 34, 12);
  graeser(b, (t) => B(mix(-50, 60, t), 92 + 10 * Math.sin(t * 9)), 12, 62, g.h.weh * 0.5);
}

/** Becken, Schurz aus Karotuch und Lederstreifen, Gürtel mit Goldscheibe. */
function schurz(b: Fellblatt, g: Knochengerippe): void {
  const { becken: P, h } = g, w = (-h.schw * Math.PI) / 180, H = (x: number, l: number): P2 => {
    const [a, c] = P(x, 0);
    return [a + Math.sin(w) * l + x * l * 0.0012, Math.min(-8, c + Math.cos(w) * l)];
  };
  b.feinform(kurve(F([[-72, -40], [-30, -46], [6, -24], [44, -48], [82, -40], [78, -2], [52, 34], [16, 50], [-22, 48], [-58, 26], [-76, -6]], P)), { f: gebein(P(0, 0), 36, mix3(hex('#d9cda8'), GRAU, 0.2)), rund: 26, ao: 0.5 });
  const saum: Pt[] = [[96, 148], [74, 196], [50, 160], [22, 204], [-8, 168], [-34, 210], [-60, 172], [-88, 190]].map(([x, l]) => [...H(x, l), 1]);
  b.form(kurve([P(-80, -16), P(0, -6), P(84, -16), ...saum] as Pt[], true, 5), { f: karo(PLAID, P(0, 0), -h.schw, 84), rund: 28, ao: 0.6, win: 1.5 });
  for (const x of [-48, 6, 56]) b.wulst(glied([[...H(x, 20), 7], [...H(x + 4, 160), 11]]), x > 0 ? 0.9 : -0.9, 13, x > 0 ? 0.14 : -0.22);
  for (const x of [-66, -22, 24, 66]) {
    b.form(glied([[...H(x, 6), 13], [...H(x, 96), 14], [...H(x + 1, 122), 11]]), { f: mix3(LEDER, LEDER_D, x % 4 ? 0.5 : 0.2), rund: 9, ao: 0.6, aoR: 8 });
    b.form(glied([[...H(x, 106), 7], [...H(x + 1, 106), 7]]), { f: GOLD, rund: 5, ao: 0.4, aoR: 4, glanz: 1 });
  }
  b.form(glied(G([[-84, -20, 15], [0, -4, 17], [88, -20, 15]], P)), { f: LEDER_D, rund: 12, ao: 0.6, aoR: 10 });
  b.form(glied(G([[34, -8, 30], [37, -8, 30]], P)), { f: grabbronze(P(0, 0), 18, 0.25), rund: 18, ao: 0.6, aoR: 9, glanz: 1 });
  b.form(glied(G([[36, -8, 12], [38, -8, 12]], P)), { f: GOLD, rund: 10, ao: 0.5, aoR: 5, glanz: 1.3 });
}

/** Beinschiene aus Bronze vor dem Schienbein, um den Knöchel Erde und Gras. */
function schiene(b: Fellblatt, l: Bein, lk: number, seed: number): void {
  const { knie: k, knoechel: a } = l, q = (t: number, v: number) => neben(k, a, t, v), w = strecke(k, a), f = grabbronze(k, 30, 0.6);
  b.form(kurve([[...q(0.02, -34)], [...q(-0.05, 0)], [...q(0.04, 30)], [...q(0.45, 32)], [...q(0.84, 20), 1], [...q(0.86, -22), 1], [...q(0.45, -36)]] as Pt[]), { f, rund: 26, lk, ao: 0.6, win: w, glanz: 0.7 });
  b.wulst(glied([[...q(0.06, -8), 6], [...q(0.8, -6), 5]]), 1, 9, 0.16);
  for (const t of [0.12, 0.76]) b.strich([[...q(t, 30 - t * 8), 6], [...q(t + 0.02, 0), 7], [...q(t, t * 8 - 34), 6]], GOLD, { lk, glanz: 0.9, ao: 0.4, aoR: 5 });
  moos(b, zufall(seed), (u, v) => q(0.9 + 0.12 * v, mix(-30, 30, u)), 12, 11, lk);
}

export function male(b: Fellblatt, g: Knochengerippe): void {
  const { h, brust: B } = g, haelt = h.keule > 0.5, vorn = h.kvorn > 0.5, wF = strecke(g.armF.ellbogen, g.armF.hand), wN = strecke(g.armN.ellbogen, g.armN.hand), klinge = () => blattschwert(b, waffe(h), h.kwi);
  const H: Abb = kreuz(B(-6, -124), h.bw * 0.6 + 6);
  umhang(b, B, -h.weh * 0.9 - 12 - Math.max(0, h.bw) * 0.5, Math.min(520, -B(0, -100)[1] * 0.8));
  arm(b, g.armF, 0.7, 3);
  bein(b, g.beinF, 0.68, 12);
  schiene(b, g.beinF, 0.66, 64);
  if (!vorn) klinge();
  brustkorb(b, g);
  bein(b, g.beinN, 1, 16);
  schiene(b, g.beinN, 1, 65);
  schurz(b, g);
  hand(b, g.armF.hand, wF, 0.74, false);
  buckelschild(b, neben(g.armF.ellbogen, g.armF.hand, 0.8, 0), wF, 0.86);
  // Hals: zwei Wirbel verschwinden im Halsreif
  for (const t of [0.15, 0.6]) b.feinform(glied(G([[-18, 0, 14], [16, 0, 14]], kreuz([mix(H(0, 0)[0], g.kopf(-40, 40)[0], t), mix(H(0, 0)[1], g.kopf(-40, 40)[1], t)], h.bw))), { f: t < 0.5 ? HOHL : GRAU, rund: 10, ao: 0.5, aoR: 7 });
  ueberwurf(b, B);
  torques(b, (x, y) => H(x * 1.2 + 34, y * 1.05 + 22));
  kopf(b, g.kopf, h.maul);
  helm(b, g.kopf);
  arm(b, g.armN, 1, 4);
  if (vorn) klinge();
  hand(b, g.armN.hand, wN, 1, haelt);
  const S = kreuz(g.armN.schulter, h.bw);
  b.form(kurve(F([[-62, -20], [-30, -56], [26, -56], [60, -18], [52, 34], [4, 60, 1], [-48, 38]], S)), { f: karo(PLAID, g.armN.schulter, 20, 84), rund: 30, ao: 0.6, win: 0.3 });
  moos(b, zufall(66), (u, v) => S(mix(-50, 34, u), mix(-54, -14, v)), 22, 13);
}
