// Rüstkammer: breite, schwere Halle unter einem Walmdach, in der Mitte das Tor mit Schild und gekreuzten Schwertern,
// links die Waffenwand, rechts Rüstungen auf Ständern.
import { BLAU, HOLZ, STUFEN, type Stoff } from '../shared/build/materials';
import { krone } from '../shared/build/cloth';
import { axt } from './tools';
import { band, laterne, tuer } from './openings';
import { dachflaeche, first, ortgang, sparren, type Dachfeld, type Giebel } from './roofs';
import { Haus } from './sheet';
import { balken, bretter, innen } from './timber';
import { DUNKELHOLZ, GEBAELK, ROT, STAHL, type Nr } from './tones';
import { banner, kristalle, wimpel } from './trims';
import { hauswand, kante, mauerfeld, pfosten } from './walls';
import { helm, ruestung, schwert, speer, wappenschild } from './weapons';

interface Plan { st: Stoff; traufe: number; first: number; giebel: Giebel }

const plan = (nr: Nr): Plan => {
  const t = (nr - 1) / 4, traufe = -92 - 10 * t;
  return { st: STUFEN[nr], traufe, first: -138 - 20 * t, giebel: { x: 0, b: 43, traufe: traufe - 4, spitze: -152 - 22 * t, ueber: 8 } };
};

/** Zwei dunkle Nischen hinter Pfosten, außen Mauerpfeiler. */
function nischen(h: Haus, p: Plan): void {
  const st = p.st, g = GEBAELK[st.nr as Nr];
  innen(h, [[-142, 1, 1], [-142, p.traufe, 1], [142, p.traufe, 1], [142, 1, 1]], g);
  bretter(h, [-140, 140], () => p.traufe + 2, () => -1, 3, DUNKELHOLZ, { lk: 0.8 });
  for (const q of [-1, 1]) hauswand(h, { x0: q * 141 - 9, x1: q * 141 + 9, y0: p.traufe, y1: 0 }, st.nr === 1 ? st : STUFEN[Math.max(3, st.nr) as Nr], 5 + q);
  h.dunkle([[-140, p.traufe - 4], [140, p.traufe - 4], [140, p.traufe + 14], [-140, p.traufe + 14]], 0.45, 6);
}

/** Waffenwand: Schwerter und Axt am Balken, Helme auf dem Bord, Speere im Ständer. */
function waffenwand(h: Haus, p: Plan): void {
  const st = p.st, g = GEBAELK[st.nr as Nr], n = st.nr;
  for (const y of [-68, -22]) balken(h, [-130, y, -46, y], 2.4, 10 + y, g);
  for (const [i, x] of [-122, -108].entries()) schwert(h, [x, -72, Math.PI, 0.86], 12 + i, st.zier);
  axt(h, [-86, -27, 0, 0.98], 15, 1);
  for (let i = 0; i < Math.min(3, n); i++) speer(h, -54 + i * 6, 0, 74 + i * 3, 0.03 * (i - 1), 17 + i, i === 1);
  for (const [i, x] of [-122, -100, -78].entries()) if (i < n) helm(h, x, -24.5, 15, 20 + i, STAHL, st.zier);
}

/** Rüstungen auf Ständern, mit den Stufen prächtiger. */
function ruestungen(h: Haus, p: Plan): void {
  const n = p.st.nr, t = n === 3 ? { ...STAHL, g: p.st.zier.g } : STAHL;
  ruestung(h, 71, 1, 80, 30, STAHL, p.st.zier, n >= 3 ? ROT : undefined);
  ruestung(h, 117, 1, 80, 31, n >= 3 ? t : { ...STAHL, g: HOLZ.h }, p.st.zier, n >= 2 ? BLAU : undefined);
  balken(h, [54, 1, 134, 1], 3, 32, DUNKELHOLZ);
}

/** Walmdach: die Enden fallen schräg zur Traufe ab. */
function dach(h: Haus, p: Plan): void {
  const st = p.st, g = GEBAELK[st.nr as Nr], weit = st.nr === 1 ? 146 : 155, f: Dachfeld = { a: [-96, p.first], b: [96, p.first], c: [weit, p.traufe + 5], d: [-weit, p.traufe + 5], hang: st.nr < 3 ? 4 : 1.5 };
  balken(h, [1 - weit, p.traufe + 1, weit - 1, p.traufe + 1], 4.6, 40, g);
  for (const q of [-1, 1]) for (const v of [-1, 1]) balken(h, [q * 92 + v * 40, p.traufe + 22, q * 92 + v * 24, p.traufe + 3], 2.4, 41 + q + v, g);
  sparren(h, f, st, 44);
  dachflaeche(h, f, st, 45);
  first(h, f.a, f.b, st, 46, f.hang);
}

/** Torhaus in der Mitte: schweres Tor, darüber Schild und Schwerter bis über den First. */
function torhaus(h: Haus, p: Plan): void {
  const { b, traufe, spitze } = p.giebel, st = p.st, g = GEBAELK[st.nr as Nr];
  hauswand(h, { x0: -b, x1: b, y0: traufe, y1: 0 }, st, 50, 30);
  bretter(h, [-b, b], (x) => spitze + (Math.abs(x) / b) * (traufe - spitze), () => traufe + 1, 51, st.nr >= 3 ? DUNKELHOLZ : g);
  balken(h, [-b - 3, traufe, b + 3, traufe], 4, 52, g);
  for (const q of [-1, 1]) {
    if (st.nr < 3) pfosten(h, q * (b - 2), traufe + 2, 0, st, 53 + q, 4.4);
    else mauerfeld(h, { x0: q * (b - 3) - 6, x1: q * (b - 3) + 6, y0: traufe + 2, y1: 0 }, st, 53 + q);
    if (st.nr >= 3) kante(h, [q * (b - 3) - 8, -8, q * (b - 3) + 8, -8], 3, st);
  }
  tuer(h, 0, 56, 80, st, 55, true);
  for (const v of [-20, -40, -58]) band(h, [-26, v, 24, v], st);
  h.strich([[0.5, -2, 0.7], [0.5, -76, 0.7]], [0.06, 0.05, 0.05]);
  ortgang(h, p.giebel, st, 56);
  const y = spitze + 30, k = 1.06 + st.nr * 0.03;
  for (const q of [-1, 1]) schwert(h, [q * 31, y + 31, -q * 0.8, k * 1.42], 57 + q, st.zier);
  wappenschild(h, 0, y + 2, 30 + st.nr, 59, st.nr >= 4 ? BLAU : ROT, st.nr === 1 ? STAHL : st.zier);
  if (st.nr >= 2) krone(h, 0, y + 1, 7.5);
}

function vorplatz(h: Haus, p: Plan): void {
  const st = p.st;
  for (const [i, x] of [-90, 95].entries()) laterne(h, x, p.traufe + 5, st, i ? 'licht2' : 'licht', { r: 88 });
  if (st.nr >= 4) for (const q of [-1, 1]) banner(h, q * 141, p.traufe + 14, 14, 40, 60 + q);
  if (st.nr >= 3) for (const q of [-1, 1]) wimpel(h, q * 92, p.first + 1, 30 + st.nr * 2, 24, 62 + q, st);
  if (st.nr === 5) for (const q of [-1, 1]) kristalle(h, q * 64, p.first + 1, 20, 64 + q, { n: 3 });
}

export function ruestkammer(nr: Nr): Haus {
  const p = plan(nr), h = new Haus(336, 226);
  nischen(h, p);
  waffenwand(h, p);
  ruestungen(h, p);
  dach(h, p);
  torhaus(h, p);
  vorplatz(h, p);
  return h;
}
