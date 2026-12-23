// Bogner: schmales, steiles Giebelhaus unter einem Riesenbogen mit Pfeil, davor Pultdach mit Bogenständer, rechts die Zielscheibe.
import { zufall } from '../../core';
import { HOLZ, HOLZ_FRISCH, KRISTALL, LEINEN, STROH, STUFEN, stimme, type Stoff } from '../shared/build/materials';
import { fass, streu } from './goods';
import { fenster, laterne, tuer } from './openings';
import { dachflaeche, first, ortgang, sparren, type Dachfeld, type Giebel } from './roofs';
import { Haus } from './sheet';
import { balken, bretter } from './timber';
import { DUNKELHOLZ, GEBAELK, ROT, STAHL, type Nr } from './tones';
import { kristalle, wimpel } from './trims';
import { bogen, pfeil, zielscheibe } from './weapons';
import { hauswand, kante, pfosten } from './walls';

interface Plan { st: Stoff; vor: number; giebel: Giebel }

function plan(nr: Nr): Plan {
  const t = (nr - 1) / 4;
  return { st: STUFEN[nr], vor: -78 - 8 * t, giebel: { x: -36, b: 58, traufe: -94 - 12 * t, spitze: -156 - 26 * t, ueber: 10 } };
}

/** Giebelhaus mit Tür und Fenster. */
function haus(h: Haus, p: Plan): void {
  const { x, b, traufe, spitze } = p.giebel, st = p.st, g = GEBAELK[st.nr as Nr], kontur = (X: number) => spitze + (Math.abs(X - x) / b) * (traufe - spitze);
  hauswand(h, { x0: x - b, x1: x + b, y0: traufe, y1: 0 }, st, 10, 34);
  bretter(h, [x - b, x + b], kontur, () => traufe + 1, 11, st.nr >= 3 ? DUNKELHOLZ : g);
  balken(h, [x - b - 3, traufe, x + b + 3, traufe], 3.8, 12, g);
  fenster(h, x, traufe - 16, 20, 21, st, 13, { bogen: st.nr >= 3 });
  tuer(h, x + 26, 38, 74, st, 14, st.nr >= 3);
  ortgang(h, p.giebel, st, 15);
}

/** Bogenständer an der Wand: drei Bögen nebeneinander und ein Köcher. */
function staender(h: Haus, p: Plan): void {
  const { x, b } = p.giebel, l = x - b;
  h.dunkle([[l + 5, -64], [l + 60, -64], [l + 60, -8], [l + 5, -8]], 0.55, 5);
  balken(h, [l + 6, -58, l + 58, -58], 2, 20, GEBAELK[p.st.nr as Nr]);
  balken(h, [l + 6, -14, l + 58, -14], 2, 21, GEBAELK[p.st.nr as Nr]);
  for (const [i, t] of [HOLZ_FRISCH, HOLZ, HOLZ_FRISCH].entries()) bogen(h, [l + 12 + i * 17, -36, -Math.PI / 2, 28], 22 + i, t, 0.095, 1.2);
}

/** Pultdach auf zwei Pfosten vor der ganzen Front. */
function vordach(h: Haus, p: Plan): void {
  const { x, b } = p.giebel, f: Dachfeld = { a: [x - b + 1, p.vor - 21], b: [x + b - 1, p.vor - 21], c: [x + b + 12, p.vor + 4], d: [x - b - 12, p.vor + 4], hang: p.st.nr < 3 ? 2.5 : 0.6, neig: [0, -0.42] };
  for (const [i, q] of [-1, 1].entries()) {
    pfosten(h, x + q * (b + 4), p.vor + 2, 0, p.st, 30 + i, 3.8);
    balken(h, [x + q * (b + 2), p.vor + 21, x + q * (b - 14), p.vor + 4], 2, 33 + i, GEBAELK[p.st.nr as Nr]);
  }
  sparren(h, f, p.st, 35);
  dachflaeche(h, f, p.st, 36);
  if (p.st.nr >= 3) first(h, f.a, f.b, { ...p.st, nr: 3 }, 37, 0);
}

/** Riesenbogen quer über dem Giebel, der Pfeil zeigt in den Himmel. */
function zeichen(h: Haus, p: Plan): void {
  const { x, spitze } = p.giebel, st = p.st, w = 56 + st.nr * 1.6;
  bogen(h, [x, spitze - 4, 0, w], 40, st.nr >= 4 ? DUNKELHOLZ : HOLZ, 0.06, 1.7);
  pfeil(h, [x, spitze + 15, x, spitze - 25], 1.7, 41, st.nr === 5 ? KRISTALL : st.nr === 3 ? st.zier : STAHL, stimme(ROT, 0.2));
  if (st.nr < 3) return;
  for (const q of [-0.52, 0.52]) kante(h, [x + q * w - 2, spitze + w * 0.18 - 3, x + q * w + 2, spitze + w * 0.18 + 5], 3, st);
}

/** Köcherfass, Zielscheibe, Lichter. */
function vorplatz(h: Haus, p: Plan): void {
  const st = p.st, { x, b } = p.giebel, r = zufall(50);
  if (st.nr >= 4) wimpel(h, 62, 2, 96 + st.nr * 5, 30, 53, st);
  laterne(h, x + 2, p.vor + 6, st, 'licht', { r: 84 });
  for (let i = 0; i < 9; i++) {
    const X = 34 + i * 2.1, n = (r() - 0.5) * 9;
    h.strich([[X, -30, 0.9], [X + n, -52 - r() * 6, 0.9]], stimme(HOLZ, 0.5), { ao: 0.3, aoR: 1 });
    h.strich([[X + n * 0.86, -48, 1.9], [X + n * 1.05, -57, 1.3]], stimme(i % 3 ? LEINEN : ROT, 0.3), { ao: 0.4, aoR: 1.2 });
  }
  fass(h, 43, 2, 24, 32, 51, st.zier);
  zielscheibe(h, 90, 2, 25 + st.nr * 0.9, 52, 2 + Math.min(3, st.nr), st.nr >= 3 ? st.zier : STROH);
  if (st.nr === 5) kristalle(h, x - b - 4, p.vor - 14, 17, 54, { n: 3 });
  if (st.nr === 5) kristalle(h, x + b + 4, p.vor - 14, 17, 55, { n: 3 });
  streu(h, 60, 118, 30, 56, STROH);
}

export function bogner(nr: Nr): Haus {
  const p = plan(nr), h = new Haus(262, 224);
  haus(h, p);
  staender(h, p);
  vordach(h, p);
  zeichen(h, p);
  vorplatz(h, p);
  return h;
}
