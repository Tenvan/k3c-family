// Schmiede: gewaltiger Rauchfang mit offener Esse links, daneben die offene Halle mit Amboss, Blasebalg und Werkzeugwand.
import { glied, kurve, reihe, zufall, type Gl } from '../../core';
import { HOLZ, STUFEN, stimme, type Stoff } from '../shared/build/materials';
import { FEUER } from '../shared/build/flames';
import { eimer, fass, metall } from './goods';
import { laterne } from './openings';
import { dachflaeche, first, sparren, type Dachfeld } from './roofs';
import { Haus } from './sheet';
import { balken, bretter, innen } from './timber';
import { DUNKELHOLZ, GEBAELK, LEDER, RUSS, STAHL, type Nr } from './tones';
import { amboss, dreh, hammer, werkbank } from './tools';
import { kristalle, wimpel } from './trims';
import { dachreiter } from './turrets';
import { bogensteine, kante, mauer, mauerfeld, pfosten } from './walls';
import { schwert } from './weapons';

interface Plan { st: Stoff; traufe: number; first: number; schlot: number }
const EX = -99;

const plan = (nr: Nr): Plan => {
  const t = (nr - 1) / 4;
  return { st: STUFEN[nr], traufe: -92 - 10 * t, first: -134 - 18 * t, schlot: -176 - 24 * t };
};

/** Glühende Kohlen in einer Mulde: dunkle Schlacke, dazwischen helle Stücke. */
export function glutbett(h: Haus, x: number, y: number, b: number, hoch: number, s: number): void {
  const r = zufall(s);
  h.form(kurve([[x - b / 2, y, 1], [x - b * 0.4, y - hoch * 0.7], [x, y - hoch], [x + b * 0.4, y - hoch * 0.7], [x + b / 2, y, 1]], true, 6), { f: [0.16, 0.07, 0.04], rund: 4, ao: 0.4, aoR: 3 });
  h.leuchte((X, Y) => reihe(FEUER, 0.24 + 0.3 * (1 - Math.abs(X - x) / b) + 0.2 * ((y - Y) / hoch)), 0.75);
  for (let i = 0; i < b * 1.7; i++) {
    const u = r() * 2 - 1, X = x + u * b * 0.46, Y = y - r() * hoch * (1 - Math.abs(u) ** 2) * 0.94, l = 1.5 + r() * 2.6, w = r() * 3, hitze = 0.4 + r() * 0.62 - Math.abs(u) * 0.22;
    h.form(kurve([[X - l, Y - l * 0.3], [X + l * 0.3 * Math.cos(w), Y - l * 0.8], [X + l, Y], [X, Y + l * 0.6]], true, 4), { f: [0.3, 0.12, 0.06], rund: 1.2, ao: 0.2, aoR: 1 }).leuchte(reihe(FEUER, hitze), 0.95);
  }
}

/** Esse: gemauerter Block, Feuerraum mit Bogen, Rauchmantel, der sich zum Schlot verjüngt. */
function esse(h: Haus, p: Plan): void {
  const { st, schlot } = p, b = 38, m = b * 0.46;
  mauer(h, [[EX - b * 0.84, -84, 1], [EX - m - 3, -122, 1], [EX - m, schlot, 1], [EX + m, schlot, 1], [EX + m + 3, -122, 1], [EX + b * 0.84, -84, 1]], { x0: EX - b * 0.84, x1: EX + b * 0.84, y0: schlot, y1: -84 }, st, 5);
  h.dunkle([[EX - m, schlot], [EX + m, schlot], [EX + m, schlot + 34], [EX - m, schlot + 34]], 0.6, 9);
  mauerfeld(h, { x0: EX - m - 4, x1: EX + m + 4, y0: schlot - 7, y1: schlot + 2 }, st, 6);
  h.form([[EX - m + 2, schlot - 8.5], [EX + m - 2, schlot - 8.5], [EX + m - 3, schlot - 5], [EX - m + 3, schlot - 5]], { f: RUSS, rund: 1, ao: 0 });
  h.merke('rauch', EX, schlot - 8);
  mauerfeld(h, { x0: EX - b, x1: EX + b, y0: -84, y1: 0 }, st, 7);
  if (st.nr >= 3) for (const y of [-84, schlot + 9]) kante(h, [EX - (y > -90 ? b + 2 : m + 2), y, EX + (y > -90 ? b + 2 : m + 2), y], 2.6, st);
  else balken(h, [EX - b - 4, -84, EX + b + 4, -84], 4, 8, GEBAELK[st.nr as Nr]);
  const u = -26, r = 23;
  h.form(kurve([[EX - r, u, 1], [EX - r, u - 20], [EX, u - 20 - r], [EX + r, u - 20], [EX + r, u, 1]], true, 8), { f: RUSS, rund: 5, lk: 0.5, ao: 0.7, aoR: 7 });
  h.leuchte((X, Y) => reihe(FEUER, 0.1 + 0.36 * Math.max(0, 1 - Math.hypot(X - EX, Y - u) / 40)), 0.5);
  glutbett(h, EX, u, 44, 17, 9);
  bogensteine(h, [EX, u - 20, r, 8], st, 10);
  mauerfeld(h, { x0: EX - b - 3, x1: EX + b + 3, y0: u, y1: u + 8 }, st, 11);
  h.licht(EX, u - 12, 128, 1.45, 'glut', [1, 0.46, 0.16]);
}

/** Halle: dunkle Rückwand mit Zangen, Hämmern und fertigen Klingen. */
function halle(h: Haus, p: Plan): void {
  const g = GEBAELK[p.st.nr as Nr], l = EX + 30, r = 128;
  innen(h, [[l, 1, 1], [l, p.traufe, 1], [r, p.traufe, 1], [r, 1, 1]], g);
  if (p.st.nr < 3) bretter(h, [l, r - 2], () => p.traufe + 2, () => -1, 20, DUNKELHOLZ, { lk: 0.95 });
  else mauerfeld(h, { x0: l, x1: r - 2, y0: p.traufe + 2, y1: 0 }, { ...p.st, mauer: { ...p.st.mauer, g: stimme(p.st.mauer, -0.6) } }, 20);
  balken(h, [28, -70, r - 8, -70], 1.9, 21, g);
  for (const [i, x] of [40, 54].entries()) zange(h, x, -68, 0.05 * (i ? 1 : -1), 22 + i);
  hammer(h, [70, -41, 0.05, 0.66], 24, STAHL, HOLZ, 0.5);
  schwert(h, [87, -72, Math.PI, 0.72], 25, p.st.zier);
  if (p.st.nr >= 2) schwert(h, [102, -72, Math.PI, 0.72], 26, p.st.zier);
  h.dunkle([[l, p.traufe - 4], [r, p.traufe - 4], [r, p.traufe + 13], [l, p.traufe + 13]], 0.45, 6);
}

/** Schmiedezange, hängt mit dem Maul nach unten. */
function zange(h: Haus, x: number, y: number, w: number, s: number): void {
  const g = (u: number, v: number, d: number): Gl => [...dreh(u, v, x, y, w), d];
  for (const q of [-1, 1]) h.strich([g(q * 4, 0, 1), g(q * 2, 14, 1.1), g(-q * 1.6, 20, 1.3), g(-q * 4, 27, 1.4), g(-q * 0.6, 33, 0.8)], stimme(STAHL, -0.5 + s * 0.01), { ao: 0.5, aoR: 1.6, glanz: 0.5 });
}

/** Blasebalg zwischen Esse und Halle. */
function balg(h: Haus, x: number, y: number): void {
  for (const q of [0, 1]) balken(h, [x + 6 + q * 22, 1, x + 6 + q * 22, y + 4], 2.2, 30 + q, DUNKELHOLZ);
  h.form(kurve([[x - 13, y - 1, 1], [x + 4, y - 12], [x + 30, y - 17, 1], [x + 35, y + 2], [x + 30, y + 7, 1], [x + 4, y + 5]], true, 6), { f: (a, b) => stimme(LEDER, Math.sin((a + b * 0.4) * 1.3) * 0.75), rund: 5, ao: 0.5, aoR: 4 });
  balken(h, [x - 8, y - 5, x + 33, y - 19], 2, 32);
  balken(h, [x - 8, y + 2, x + 33, y + 8], 2, 33);
  h.strich([[x - 9, y - 1, 2.6], [x - 24, y - 2, 1.6]], stimme(STAHL, -0.6), { ao: 0.5, aoR: 2, glanz: 0.4 });
}

/** Tragwerk und Dach; der Schlot bleibt davor frei stehen. */
function dach(h: Haus, p: Plan): void {
  const st = p.st, g = GEBAELK[st.nr as Nr], f: Dachfeld = { a: [-74, p.first], b: [120, p.first + 2], c: [136, p.traufe + 4], d: [-66, p.traufe + 4], hang: st.nr < 3 ? 4 : 1.5 };
  for (const [i, x] of [22, 124].entries()) {
    pfosten(h, x, p.traufe, 0, st, 40 + i, 4.6);
    for (const q of i ? [-1] : [-1, 1]) balken(h, [x + q * 3, p.traufe + 26, x + q * 21, p.traufe + 3], 2.3, 42 + i + q, g);
  }
  balken(h, [-66, p.traufe + 1, 134, p.traufe + 2], 4.2, 45, g);
  sparren(h, f, st, 46);
  dachflaeche(h, f, st, 47);
  first(h, f.a, f.b, st, 48, f.hang);
}

/** Großes Hufeisen als Zeichen am Rauchmantel. */
function hufeisen(h: Haus, x: number, y: number, k: number, st: Stoff): void {
  const p: Gl[] = ([[-8, -11, 2.6], [-11.5, 0, 3.4], [-7, 10, 3.8], [0, 13, 4], [7, 10, 3.8], [11.5, 0, 3.4], [8, -11, 2.6]] as Gl[]).map(([u, v, d]) => [x + u * k, y + v * k, d * k]);
  h.form(glied(p), { f: metall(st.nr === 1 ? STAHL : st.zier, 4), rund: 2.4 * k, ao: 0.6, aoR: 4, glanz: 0.6 });
  for (const i of [1, 2, 4, 5]) h.strich([[p[i][0], p[i][1], 0.8], [p[i][0] + 0.3, p[i][1], 0.8]], RUSS);
}

function vorplatz(h: Haus, p: Plan): void {
  const st = p.st;
  balg(h, -46, -34);
  werkbank(h, 92, 0, 46, 36, 50);
  h.strich([[74, -42.4, 1.7], [96, -43.4, 1.5], [110, -42.6, 0.5]], stimme(STAHL, 0.4), { ao: 0.5, aoR: 2, glanz: 0.7 });
  amboss(h, 28, 2, 1.2, 51, st.nr === 1 ? STAHL : { ...st.zier, g: stimme(STAHL, -0.3) });
  h.strich([[19, -47.4, 1.7], [38, -47.6, 1.5], [52, -47, 0.7]], [0.5, 0.2, 0.1], { ao: 0 });
  h.waehle([[19, -49], [52, -48], [52, -46], [19, -46]]).leuchte((x) => reihe(FEUER, 0.42 + 0.5 * Math.max(0, 1 - Math.abs(x - 44) / 22)), 0.8);
  hammer(h, [12, 1, -0.32, 0.72], 52);
  fass(h, 62, 3, 25, 27, 53, st.zier);
  eimer(h, -58, 4, 15, 54, [0.1, 0.16, 0.2]);
  hufeisen(h, EX, -107, 0.98, st);
  h.licht(40, -48, 74, 0.75, undefined, [1, 0.5, 0.2]);
  if (st.nr >= 2) laterne(h, 114, p.traufe + 6, st, 'licht', { r: 78 });
  if (st.nr >= 4) wimpel(h, 116, p.first + 3, 38, 26, 55, st);
  if (st.nr >= 3) dachreiter(h, 28, p.first + 4, 17 + st.nr, st, 56);
  if (st.nr === 5) kristalle(h, -46, p.first + 1, 18, 57, { n: 3 });
}

export function schmiede(nr: Nr): Haus {
  const p = plan(nr), h = new Haus(304, 226);
  halle(h, p);
  dach(h, p);
  esse(h, p);
  vorplatz(h, p);
  return h;
}
