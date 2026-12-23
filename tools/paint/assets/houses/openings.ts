// Fenster, Türen und Laternen. Scheiben und Laternen leuchten im Glutbild; Sprossen und Rahmen liegen davor.
import { fbm, klemme, kurve, mix3, rausch, type Pt, type RGB } from '../../core';
import { DUNKEL, FENSTERLICHT, stimme, type Stoff } from '../shared/build/materials';
import type { Haus } from './sheet';
import { GEBAELK, type Nr } from './tones';
import { balken, bretter, type Wand } from './timber';
import { bogensteine, kante } from './walls';

/** Farbe einer Scheibe ohne Glut: trüb bernsteinfarben, unten dunkler. */
const scheibe: RGB = [0.42, 0.27, 0.13];

/** Scheibenfläche mit Licht dahinter: hell um die Lampe, zum Rand hin wärmer und dunkler. */
export function licht(h: Haus, p: Pt[], [cx, cy, r]: [number, number, number], k = 1): void {
  h.form(kurve(p, true, 5), { f: (x, y) => mix3(scheibe, [0.62, 0.42, 0.2], klemme(1 - Math.hypot(x - cx, y - cy) / r)), rund: 1.4, ao: 0.5, aoR: 1.6, win: 1.57 });
  h.leuchte((x, y) => {
    const d = klemme(1 - Math.hypot(x - cx, (y - cy) * 0.9) / (r * 1.5)), s = (0.42 + 0.62 * d) * (0.85 + 0.3 * fbm(x / 5, y / 6, 2, 4));
    return [FENSTERLICHT[0] * s, (FENSTERLICHT[1] * 0.86 + 0.14 * d) * s, (FENSTERLICHT[2] * 0.7 + 0.34 * d) * s];
  }, k);
}

/** Fenster mit Rahmen, Sprossen und Sims; `bogen` rundet oben. Liefert Licht auf die Wand. */
export function fenster(h: Haus, x: number, y: number, b: number, hoch: number, st: Stoff, s: number, o: { bogen?: boolean; k?: number } = {}): void {
  const g = GEBAELK[st.nr as Nr], t = y - hoch / 2, u = y + hoch / 2, l = x - b / 2, r = x + b / 2, stein = st.nr >= 3;
  h.dunkle([[l - 3, t - 3], [r + 3, t - 3], [r + 3, u + 3], [l - 3, u + 3]], 0.4, 3);
  if (o.bogen) {
    licht(h, [[l, u, 1], [l, t + b * 0.42], [x, t], [r, t + b * 0.42], [r, u, 1]], [x, y + hoch * 0.12, hoch * 0.6], o.k);
    if (stein) bogensteine(h, [x, t + b * 0.5, b * 0.52, 5.5], st, s);
  } else licht(h, [[l, u, 1], [l, t, 1], [r, t, 1], [r, u, 1]], [x, y + hoch * 0.1, hoch * 0.6], o.k);
  const rahmen = stein ? 1.7 : 2.3;
  balken(h, [l, u, l, t + (o.bogen ? b * 0.35 : -2)], rahmen, s, g);
  balken(h, [r, u, r, t + (o.bogen ? b * 0.35 : -2)], rahmen, s + 1, g);
  if (!o.bogen) balken(h, [l - 3, t, r + 3, t], rahmen + 0.4, s + 2, g);
  for (let i = 1; i < Math.round(b / 9); i++) balken(h, [l + (b * i) / Math.round(b / 9), u, l + (b * i) / Math.round(b / 9), t + 1], 0.75, s + 3, g, { ao: 0.2, aoR: 1 });
  for (let i = 1; i < Math.round(hoch / 10); i++) balken(h, [l, t + (hoch * i) / Math.round(hoch / 10), r, t + (hoch * i) / Math.round(hoch / 10)], 0.75, s + 4, g, { ao: 0.2, aoR: 1 });
  if (stein) h.form(kurve([[l - 5, u - 0.6, 1], [r + 5, u - 0.6, 1], [r + 4.4, u + 3.6, 1], [l - 4.4, u + 3.6, 1]], true, 3), { f: (a, c) => stimme(st.mauer, (fbm(a / 5, c / 4, 2, s) - 0.35) * 1.4), rund: 1.8, ao: 0.6, aoR: 3, win: 0 }).neige(0, -0.2);
  else balken(h, [l - 5, u + 1, r + 5, u + 1], 2.4, s + 5, g);
  h.licht(x, y, 34 + hoch * 0.5, 0.42 * (o.k ?? 1));
}

/** Bohlentür mit Beschlägen, wahlweise mit Rundbogen; steht mit der Schwelle auf y = 0. */
export function tuer(h: Haus, x: number, b: number, hoch: number, st: Stoff, s: number, bogen = false): void {
  const g = GEBAELK[st.nr as Nr], l = x - b / 2, r = x + b / 2, oben = (X: number) => (bogen ? -hoch + b / 2 - Math.sqrt(Math.max(0, (b / 2) ** 2 - (X - x) ** 2)) * 0.94 : -hoch);
  h.form(kurve([[l - 3, 2, 1], [l - 3, oben(l) - 2, bogen ? 0 : 1], [x, -hoch - 3], [r + 3, oben(r) - 2, bogen ? 0 : 1], [r + 3, 2, 1]], true, 6), { f: DUNKEL, rund: 2, lk: 0.4, ao: 0.5, aoR: 4 });
  bretter(h, [l, r], (X) => oben(klemme(X, l + 0.5, r - 0.5)) + 1, () => 0, s, g, { breit: 7, ao: 0.6 });
  for (const v of [0.22, 0.74]) band(h, [l + 1, -hoch * v, r - b * 0.22, -hoch * v], st);
  if (st.nr >= 3 && bogen) bogensteine(h, [x, -hoch + b / 2, b / 2 + 0.5, 7], st, s + 3);
  if (!bogen) balken(h, [l - 7, -hoch - 2, r + 7, -hoch - 2], 4, s + 4, g);
  if (!(st.nr >= 3 && bogen)) for (const q of [l - 3, r + 3]) balken(h, [q, 0, q, -hoch], 3, s + q, g);
  h.strich([[r - b * 0.2, -hoch * 0.46, 1.5], [r - b * 0.2 + 1.6, -hoch * 0.42, 1.5], [r - b * 0.2, -hoch * 0.39, 1.4]], stimme(st.zier, 0.5), { ao: 0.5, aoR: 1.5, glanz: 0.5 });
}

/** Türband oder Fassreif: schmales Metall mit Nägeln. */
export function band(h: Haus, [x0, y0, x1, y1]: [number, number, number, number], st: Stoff): void {
  h.strich([[x0, y0, 1.7], [(x0 + x1) / 2, (y0 + y1) / 2, 1.5], [x1, y1, 0.9]], stimme(st.zier, -0.2), { ao: 0.5, aoR: 1.6, glanz: st.zierGlanz, rund: 1.3 });
  for (let i = 0; i < 3; i++) h.strich([[x0 + 2 + ((x1 - x0) * i) / 3.4, y0, 0.8], [x0 + 2.4 + ((x1 - x0) * i) / 3.4, y0, 0.8]], stimme(st.zier, 0.9), { glanz: 0.5 });
}

/** Laterne an einem Haken; (x, y) ist die Aufhängung. Der Merkpunkt sitzt in der Flamme. */
export function laterne(h: Haus, x: number, y: number, st: Stoff, name: string, o: { gross?: number; k?: number; r?: number } = {}): void {
  const g = o.gross ?? 1, rahmen = st.nr === 1 ? stimme(GEBAELK[1], -0.6) : stimme(st.zier, -0.35), c = y + 13 * g, hell = [1, 0.8, 0.42] as RGB;
  h.strich([[x, y - 1, 0.8], [x, y + 5 * g, 0.8]], rahmen);
  h.form(kurve([[x - 4.6 * g, c + 6 * g, 1], [x - 5.2 * g, c - 5 * g, 1], [x + 5.2 * g, c - 5 * g, 1], [x + 4.6 * g, c + 6 * g, 1]], true, 3), { f: [0.75, 0.5, 0.22], rund: 2, ao: 0.4, aoR: 2 });
  h.leuchte((X, Y) => { const d = klemme(1 - Math.hypot(X - x, Y - c - g) / (8 * g)); return [1, 0.5 + 0.45 * d, 0.16 + 0.6 * d * d]; }, 1.05);
  h.form(kurve([[x - 7 * g, c - 4.4 * g, 1], [x - 2.4 * g, c - 9.4 * g], [x + 2.4 * g, c - 9.4 * g], [x + 7 * g, c - 4.4 * g, 1]], true, 4), { f: rahmen, rund: 2, ao: 0.3, aoR: 1.4, glanz: st.zierGlanz });
  for (const q of [-4.8, 0, 4.8]) h.strich([[x + q * g, c - 5 * g, 0.75], [x + q * 0.92 * g, c + 6 * g, 0.75]], rahmen, { glanz: st.zierGlanz });
  h.strich([[x - 6 * g, c + 6.4 * g, 1.3], [x + 6 * g, c + 6.4 * g, 1.3]], rahmen, { glanz: st.zierGlanz });
  h.licht(x, c, o.r ?? 78, o.k ?? 0.95, name, mix3([1, 0.6, 0.27], hell, 0.25));
}

/** Kragarm aus der Wand für Schild oder Laterne. */
export function kragarm(h: Haus, [x0, y0, x1, y1]: [number, number, number, number], st: Stoff, s: number): void {
  const g = GEBAELK[st.nr as Nr];
  balken(h, [x0, y1, x1, y1], 2.3, s, g);
  balken(h, [x0, y0, x0 + (x1 - x0) * 0.7, y1 + 1], 1.7, s + 1, g);
  if (st.nr >= 3) kante(h, [x1 - 3, y1, x1 + 1, y1], 2.8, st);
}

/** Fachwerk über Putz oder Mauer: Riegel, Ständer und Streben eines Felds. */
export function fachwerk(h: Haus, w: Wand, felder: number, st: Stoff, s: number, d = 3): void {
  const g = GEBAELK[st.nr as Nr], b = (w.x1 - w.x0) / felder;
  for (let i = 0; i < felder; i++) if (i % 2 === (s & 1)) balken(h, [w.x0 + b * i, w.y1, w.x0 + b * (i + 1), w.y0], d * 0.8, s + i + 20, g);
  for (let i = 0; i <= felder; i++) balken(h, [w.x0 + b * i, w.y1, w.x0 + b * i + (rausch(i, s, 3) - 0.5) * 1.5, w.y0], d, s + i, g);
  balken(h, [w.x0 - d, w.y0, w.x1 + d, w.y0], d, s + 40, g);
  balken(h, [w.x0 - d, w.y1, w.x1 + d, w.y1], d, s + 41, g);
}

