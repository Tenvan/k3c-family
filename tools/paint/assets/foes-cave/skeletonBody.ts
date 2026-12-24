// Skelett: Wirbelsäule, Brustkorb, Becken und die Reihenfolge, in der alles übereinanderliegt. Einheiten: stehend rund 1000 hoch.
import { glied, kurve, mix, mix3 } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, kreuz, strecke, zwischen, type Abb, type P2 } from '../foes/rig';
import { waffe, type Gerippe, type Mass, type Waffenhaltung } from '../foes/skeleton';
import { arm, bein, BLEICH, gebein, GRAU, hand, HOHL, TIEF, wirbel } from './skeletonBones';
import { kragen, lumpenHinten, lumpenVorn, schulterplatte, schwert, umhang } from './skeletonGear';
import { kopf } from './skeletonHead';

export const MASS: Mass = { bein: [232, 226], arm: [196, 190], rumpf: 220, schulterN: [-74, -92], schulterF: [84, -88], huefteN: [-40, 24], huefteF: [44, 18], knoechel: 42, ballen: 80, ferse: 38 };
export type Knochengerippe = Gerippe<Waffenhaltung>;

/** Wirbel vom Becken bis zum Schädel, je Stück ein Kreuz in Richtung der Kette. */
function wirbelsaeule(b: Fellblatt, g: Knochengerippe, von: number, bis: number): void {
  const stuetz: P2[] = [g.becken(-14, -20), g.becken(-34, -76), g.brust(-52, 92), g.brust(-66, 10), g.brust(-52, -84), g.brust(-14, -132), g.kopf(-44, 34)];
  const kette = kurve(stuetz.map(([x, y]) => [x, y]), false, 3), n = kette.length - 1;
  for (let i = von; i <= Math.min(bis, n); i++) {
    const p = kette[i], q = kette[Math.min(n, i + 1)], v = kette[Math.max(0, i - 1)];
    wirbel(b, kreuz(p, (strecke(v, q) * 180) / Math.PI + 90), mix(1.35, 0.96, i / n), 0.95);
  }
}

/** Ferne Rippen und das Dunkel im Brustkorb. */
function brusthoehle(b: Fellblatt, B: Abb): void {
  b.form(kurve(F([[-62, -112], [10, -122], [72, -98], [96, -36], [92, 36], [56, 84], [0, 92], [-54, 80], [-78, 10], [-80, -60]], B)), { f: HOHL, rund: 40, lk: 0.3, ao: 0.3 });
  for (let i = 0; i < 5; i++) {
    const y = -96 + i * 38;
    b.feinform(glied(G([[-40, y + 2, 7], [20, y - 14, 8], [78, y + 4, 7]], B)), { f: mix3(GRAU, TIEF, 0.5), rund: 7, lk: 0.42, ao: 0.2, aoR: 5 }, 0.5);
  }
}

/** Nahe Rippen schwingen vom Rücken nach vorn unten und steigen zum Brustbein an; eine ist abgebrochen. */
function rippen(b: Fellblatt, B: Abb): void {
  const f = gebein(B(0, 0), 40);
  b.feinform(glied(G([[80, -98, 13], [90, -40, 12], [84, 26, 11], [74, 54, 6]], B)), { f, rund: 11, ao: 0.5, aoR: 7 });
  for (let i = 5; i >= 0; i--) {
    const y = -104 + i * 34, eng = i > 3 ? (i - 3) * 16 : 0, vorn = 84 - eng * 1.5, bruch = i === 3;
    const linie: [number, number, number][] = [[-66, y - 4, 10], [-88 + eng * 0.4, y + 18, 11], [-56 + eng * 0.3, y + 42, 12], [2, y + 47, 12], [50 - eng, y + 32, 11], [vorn, y + 6, 9]];
    if (i > 4) linie.length = 4;
    if (bruch) linie.splice(3, 3, [-14, y + 49, 11], [6, y + 44, 5]);
    b.feinform(glied(G(linie, B), 7), { f, rund: 10, lk: 1 - i * 0.03, ao: 0.6, aoR: 8, win: 0.2, glanz: 0.12 }, 0.7);
  }
}

/** Becken: zwei Schaufeln mit Loch. */
function becken(b: Fellblatt, P: Abb): void {
  const f = gebein(P(0, 0), 36);
  b.feinform(kurve(F([[-70, -40], [-30, -46], [6, -24], [44, -48], [80, -40], [78, -2], [52, 34], [16, 50], [-22, 48], [-58, 26], [-76, -6]], P)), { f, rund: 26, ao: 0.5 });
  b.feinform(glied(G([[-24, 18, 11], [-20, 24, 10]], P)), { f: HOHL, rund: 6, ao: 0, lk: 0.35 });
}

/** Schlüsselbeine und Hals. */
function schultern(b: Fellblatt, g: Knochengerippe): void {
  const { brust: B } = g, f = gebein(B(0, 0), 26, mix3(BLEICH, GRAU, 0.15));
  b.feinform(glied([[...B(66, -98), 9], [...zwischen(B(66, -98), g.armF.schulter, 0.6), 8], [...g.armF.schulter, 11]]), { f, rund: 8, lk: 0.7, ao: 0.4, aoR: 6 });
  b.feinform(glied([[...B(60, -100), 10], [...B(4, -106), 9], [...g.armN.schulter, 12]]), { f, rund: 9, ao: 0.5, aoR: 7 });
}

export function male(b: Fellblatt, g: Knochengerippe): void {
  const { h, brust: B, becken: P } = g, haelt = h.keule > 0.5, vorn = h.kvorn > 0.5, wF = strecke(g.armF.ellbogen, g.armF.hand), wN = strecke(g.armN.ellbogen, g.armN.hand), klinge = () => schwert(b, waffe(h), h.kwi);
  umhang(b, B, -h.weh);
  arm(b, g.armF, 0.7, 3);
  hand(b, g.armF.hand, wF, 0.74, false);
  lumpenHinten(b, P, -h.schw);
  bein(b, g.beinF, 0.68, 12);
  if (!vorn) klinge();
  brusthoehle(b, B);
  wirbelsaeule(b, g, 0, 8);
  becken(b, P);
  rippen(b, B);
  bein(b, g.beinN, 1, 16);
  lumpenVorn(b, P, -h.schw);
  wirbelsaeule(b, g, 13, 18);
  schultern(b, g);
  kragen(b, B, h.weh);
  kopf(b, g.kopf, h.maul);
  arm(b, g.armN, 1, 4);
  if (vorn) klinge();
  hand(b, g.armN.hand, wN, 1, haelt);
  schulterplatte(b, kreuz(g.armN.schulter, h.bw + 8 + (strecke(g.armN.schulter, g.armN.ellbogen) * 180) / Math.PI * 0.22 - 20));
}
