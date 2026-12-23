// Kaserne: Wehrturm mit Zinnen und Tor, daneben das Langhaus mit einer Reihe Rundschilde und Speeren, rechts die Übungspuppe.
import { BLAU, HOLZ, LEINEN, STUFEN, type Stoff } from '../shared/build/materials';
import { zinnenkranz } from '../shared/build/battlements';
import { scharte } from '../shared/build/openings';
import { bohlenwand } from '../shared/build/timber';
import { streu } from './goods';
import { laterne, tuer } from './openings';
import { dachflaeche, first, sparren, type Dachfeld } from './roofs';
import { Haus } from './sheet';
import { balken, blockwand } from './timber';
import { GEBAELK, ROT, STAHL, type Nr } from './tones';
import { banner, kristalle, wimpel } from './trims';
import { gaube } from './turrets';
import { hauswand, kante, mauerfeld, pfosten } from './walls';
import { rundschild, speer, uebungspuppe } from './weapons';

interface Plan { st: Stoff; traufe: number; first: number; kranz: number }
const TX = -100;

const plan = (nr: Nr): Plan => {
  const t = (nr - 1) / 4;
  return { st: STUFEN[nr], traufe: -82 - 11 * t, first: -120 - 22 * t, kranz: -124 - 22 * t };
};

/** Langhaus: Wand, Dach und Pfosten. */
function langhaus(h: Haus, p: Plan): void {
  const st = p.st, f: Dachfeld = { a: [-74, p.first], b: [54, p.first + 1], c: [68, p.traufe + 4], d: [-74, p.traufe + 4], hang: st.nr < 3 ? 3 : 1 };
  if (st.nr === 1) blockwand(h, { x0: -72, x1: 56, y0: p.traufe, y1: 1 }, 3, HOLZ, 5.4, 3);
  else hauswand(h, { x0: -72, x1: 58, y0: p.traufe, y1: 0 }, st, 3, 30);
  pfosten(h, 56, p.traufe, 0, st, 5, 4.4);
  h.dunkle([[-72, p.traufe], [58, p.traufe], [58, p.traufe + 12], [-72, p.traufe + 12]], 0.45, 6);
  balken(h, [-70, p.traufe + 1, 64, p.traufe + 1], 3.8, 6, GEBAELK[st.nr as Nr]);
  sparren(h, f, st, 7);
  dachflaeche(h, f, st, 8);
  first(h, f.a, f.b, st, 9, f.hang);
}

/** Schilde über gekreuzten Speeren: die Reihe ist das Zeichen der Kaserne. */
function schildreihe(h: Haus, p: Plan): void {
  const rand = p.st.nr <= 2 ? STAHL : p.st.zier, y = p.traufe + 33, r = 13.4 + p.st.nr * 0.3;
  for (const x of [-48, 22]) for (const q of [-1, 1]) speer(h, x - q * 19, 0, 82, q * 0.42, 20 + x + q);
  for (const [i, x] of [-48, -13, 22].entries()) rundschild(h, x, y + (i % 2) * 2, i % 2 ? r + 1.5 : r, 30 + i, i % 2 ? ROT : BLAU, LEINEN, rand);
  balken(h, [-66, -10, 44, -10], 2.4, 35, GEBAELK[p.st.nr as Nr]);
}

/** Wehrturm: auf Stufe 1 ein Blockhaus mit Bohlenkranz, danach gemauert mit Zinnen. */
function turm(h: Haus, p: Plan): void {
  const st = p.st, b = 31, y = p.kranz;
  if (st.nr === 1) {
    blockwand(h, { x0: TX - b, x1: TX + b, y0: y, y1: 1 }, 40, HOLZ, 5.6, 2.5);
    bohlenwand(h, { x0: TX - b - 6, x1: TX + b + 6, oben: y - 24, unten: y + 6, seed: 41, breite: 9, ungleich: 7 });
    for (const v of [y - 14, y + 1]) balken(h, [TX - b - 5.5, v, TX + b + 5.5, v + 1], 2.8, 42 + v);
  } else {
    mauerfeld(h, { x0: TX - b, x1: TX + b, y0: y, y1: 0 }, st, 40);
    zinnenkranz(h, { x0: TX - b - 6, x1: TX + b + 6, y: y + 2, stoff: st, seed: 41, hoch: 12, zinne: 13, n: 4, krag: 9, rueck: false });
  }
  tuer(h, TX, 40, 76, st, 45, true);
  for (const q of [-1, 1]) scharte(h, TX + q * 21, y + 22, 17, st, 0.95);
  if (st.nr >= 2) banner(h, TX, y + 9, 20, 27 + st.nr * 2, 46);
  if (st.nr >= 3) for (const q of [-1, 1]) kante(h, [TX + q * b - 3, -62, TX + q * b + 3, -62], 3, st);
}

function vorplatz(h: Haus, p: Plan): void {
  const st = p.st;
  laterne(h, -66, -72, st, 'licht', { r: 76 });
  if (st.nr >= 2) laterne(h, 50, p.traufe + 5, st, 'licht2', { r: 66, k: 0.8 });
  uebungspuppe(h, 97, 2, 82 + st.nr, 50, st.nr >= 4 ? BLAU : ROT);
  if (st.nr >= 2) wimpel(h, TX - 14, p.kranz - 10, 42 + st.nr * 2, 30, 51, st);
  if (st.nr >= 3) gaube(h, -10, p.traufe - 9, 24, st, 52);
  if (st.nr === 5) kristalle(h, 34, p.first + 1, 22, 53, { n: 5 });
  streu(h, 70, 134, 30, 54, st.nr >= 3 ? st.mauer : HOLZ);
}

export function kaserne(nr: Nr): Haus {
  const p = plan(nr), h = new Haus(292, 222);
  langhaus(h, p);
  schildreihe(h, p);
  turm(h, p);
  vorplatz(h, p);
  return h;
}
