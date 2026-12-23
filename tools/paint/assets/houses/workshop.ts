// Werkstatt: offene Halle mit Werkbank, Giebelhaus mit gekreuztem Hammer und Axt über dem First, links Schleppdach mit Holzstoß.
import { kurve } from '../../core';
import { DUNKEL, HOLZ_FRISCH, STUFEN, type Stoff } from '../shared/build/materials';
import { fass, holzstoss, streu } from './goods';
import { fenster, kragarm, laterne, tuer } from './openings';
import { dachflaeche, dachkante, first, ortgang, sparren, type Dachfeld, type Giebel } from './roofs';
import { Haus } from './sheet';
import { balken, bretter, innen, stange, stirn } from './timber';
import { DUNKELHOLZ, GEBAELK, STAHL, type Nr } from './tones';
import { axt, hammer, saege, saegebock, werkbank } from './tools';
import { kristalle, wimpel } from './trims';
import { hauswand, kante, pfosten, schornstein } from './walls';

/** Maße einer Stufe: Traufe und First wachsen mit. */
interface Plan { st: Stoff; traufe: number; first: number; giebel: Giebel }

function plan(nr: Nr): Plan {
  const t = (nr - 1) / 4, traufe = -88 - 18 * t, spitze = -146 - 32 * t;
  return { st: STUFEN[nr], traufe, first: -134 - 28 * t, giebel: { x: 62, b: 47, traufe, spitze, ueber: 9 } };
}

/** Offene Halle: dunkle Rückwand mit Werkzeug, Laterne unter dem Balken. */
function halle(h: Haus, p: Plan): void {
  const g = GEBAELK[p.st.nr as Nr];
  innen(h, [[-88, 1, 1], [-88, p.traufe, 1], [20, p.traufe, 1], [20, 1, 1]], g);
  bretter(h, [-86, 18], () => p.traufe + 2, () => -2, 41, DUNKELHOLZ, { lk: 0.85 });
  balken(h, [-84, -72, 16, -72], 1.8, 3, g, { lk: 0.8 });
  saege(h, [-72, -58, 0.1, 0.95], 5);
  hammer(h, [-18, -44, 0.06, 0.62], 6);
  axt(h, [0, -43, -0.05, 0.6], 7, 1);
    h.dunkle([[-90, p.traufe - 4], [20, p.traufe - 4], [20, p.traufe + 14], [-90, p.traufe + 14]], 0.45, 6);
}

/** Schleppdach links: Holzstoß im Trockenen. */
function schuppen(h: Haus, p: Plan): void {
  const y0 = p.traufe + 12, y1 = p.traufe + 34;
  h.form(kurve([[-134, 1, 1], [-134, y1 + 2, 1], [-88, y0, 1], [-88, 1, 1]], true, 3), { f: DUNKEL, rund: 4, lk: 0.4 });
  holzstoss(h, -111, 0, 5, 4, 5.4, 60, HOLZ_FRISCH);
  pfosten(h, -135, y1, 0, STUFEN[Math.min(p.st.nr, 2) as Nr], 11, 3.4);
  dachkante(h, [-86, y0 - 4, -142, y1 + 1], -1, p.st, 12);
  balken(h, [-88, y0 + 3, -140, y1 + 7], 2.6, 13, GEBAELK[p.st.nr as Nr]);
}

/** Tragwerk vorn und Dach der Halle. */
function hallendach(h: Haus, p: Plan): void {
  const g = GEBAELK[p.st.nr as Nr], f: Dachfeld = { a: [-90, p.first], b: [48, p.first + 1], c: [54, p.traufe + 3], d: [-99, p.traufe + 4], hang: p.st.nr < 3 ? 4 : 1.5 };
  for (const [i, x] of [-86, -34].entries()) {
    pfosten(h, x, p.traufe, 0, p.st, 20 + i, 4.4);
    for (const q of i ? [-1, 1] : [1]) balken(h, [x + q * 3, p.traufe + 24, x + q * 19, p.traufe + 3], 2.2, 25 + i + q, g);
  }
  balken(h, [-96, p.traufe + 1, 24, p.traufe + 2], 4, 30, g);
  sparren(h, f, p.st, 31);
  if (p.st.nr > 1) schornstein(h, -58, p.first - 20, p.first + 26, 8.5, p.st, 33);
  dachflaeche(h, f, p.st, 32);
  first(h, f.a, f.b, p.st, 34, f.hang);
}

/** Giebelhaus rechts mit Tür, Fenster im Giebel und Zunftzeichen. */
function giebelhaus(h: Haus, p: Plan): void {
  const { x, b, traufe, spitze } = p.giebel, st = p.st, g = GEBAELK[st.nr as Nr];
  hauswand(h, { x0: x - b, x1: x + b, y0: traufe, y1: 0 }, st, 50, 32);
  const kontur = (X: number) => spitze + (Math.abs(X - x) / b) * (traufe - spitze);
  bretter(h, [x - b, x + b], (X) => kontur(X), () => traufe + 1, 51, st.nr >= 3 ? DUNKELHOLZ : g, { breit: 7 });
  balken(h, [x - b - 3, traufe, x + b + 3, traufe], 3.8, 52, g);
  if (st.nr < 3) for (const q of [-1, 1]) pfosten(h, x + q * (b - 3), traufe + 2, 0, st, 53 + q, 4);
  else for (const q of [-1, 1]) kante(h, [x + q * (b - 11), traufe + 7, x + q * b, traufe + 7], 2, st);
  tuer(h, x + 6, 42, 80, st, 55, st.nr >= 3);
  ortgang(h, p.giebel, st, 57);
  fenster(h, x, traufe - 17, st.nr >= 3 ? 17 : 14, 17, st, 58, { bogen: st.nr >= 3 });
}

/** Zunftzeichen über dem Giebel, aus dem Metall der Stufe. */
function zeichen(h: Haus, p: Plan): void {
  const { x, spitze } = p.giebel, y = spitze + 23, k = 1.28 + p.st.nr * 0.03, kopf = p.st.nr === 1 ? STAHL : p.st.nr === 4 ? STAHL : p.st.zier;
  axt(h, [x + 14, y, -0.86, k], 71, -1, kopf);
  hammer(h, [x - 14, y, 0.86, k * 0.92], 70, kopf);
  if (p.st.nr === 5) kristalle(h, x, spitze - 5, 21, 73, { n: 3 });
}

/** Werkbank mit angefangenem Stück, Sägebock und Späne vor der Halle. */
function vorplatz(h: Haus, p: Plan): void {
  const y = p.traufe + 6;
  laterne(h, -60, y, p.st, 'licht', { r: 92 });
  werkbank(h, -40, 0, 66, 40, 80);
  balken(h, [-66, -47, -20, -47], 2.8, 81, HOLZ_FRISCH);
  hammer(h, [-14, -46, 1.36, 0.6], 82);
  saegebock(h, 12, 3, 40, 24, 84);
  stange(h, [[-12, -29, 5.4], [36, -31, 5]], 85, HOLZ_FRISCH);
  stirn(h, -12, -29, 5.2, 86, HOLZ_FRISCH);
  if (p.st.nr >= 2) fass(h, 122, 1, 25, 36, 87, p.st.zier);
  if (p.st.nr >= 3) {
    kragarm(h, [109, p.traufe + 40, 126, p.traufe + 24], p.st, 91);
    laterne(h, 122, p.traufe + 25, p.st, 'licht2', { r: 64, k: 0.85 });
  }
  if (p.st.nr >= 4) wimpel(h, -92, p.first + 2, 42, 28, 88, p.st);
  if (p.st.nr === 5) kristalle(h, -20, p.first + 1, 24, 89, { n: 5 });
  streu(h, -70, 40, 46, 90, HOLZ_FRISCH);
}

export function werkstatt(nr: Nr): Haus {
  const p = plan(nr), h = new Haus(300, 214);
  halle(h, p);
  schuppen(h, p);
  hallendach(h, p);
  giebelhaus(h, p);
  zeichen(h, p);
  vorplatz(h, p);
  return h;
}
