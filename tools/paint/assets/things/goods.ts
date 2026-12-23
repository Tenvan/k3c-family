// Waren der Händlerstände: Sack, Kiste, Krug, Tuchballen, Fass, Waage, Münzstapel und die Laterne.
import { fbm, glied, hash2, hex, klemme, kurve, mix3, type Blatt, type Gl, type Pt, type RGB } from '../../core';
import { EISEN, GOLD, GOLD_D, GOLD_H, holz, kippe, lage, oval, SEIL, STAHL_H, stoff, type P2 } from './common';
import type { Glut } from './glow';

/** Offener Sack mit Korn, Mehl oder Bohnen; steht mit der Mitte auf (x, y). */
export function sack(b: Blatt, x: number, y: number, s: number, inhalt: RGB, seed = 1): void {
  const l = lage(x, y, 0, s), k = (i: number) => (hash2(i, seed) - 0.5) * 1.4;
  b.form(kurve(l.pt([[-9 + k(1), 0], [-11 + k(2), -7], [-8.4, -15], [-7.4, -18.6], [7.4, -18.6], [8.6, -15], [11 + k(3), -7], [9 + k(4), 0], [0, 1]])), { f: stoff(hex('#c2a472'), hex('#7a6040'), 5, seed), rund: 5 * s, ao: 0.6, aoR: 3 * s });
  for (const [u, d] of [[-4, 0.8], [1, -0.6], [5, 0.7]]) b.wulst(glied(l.gl([[u, -16, 0.4], [u + d, -9, 1], [u + d * 2, -2, 0.6]])), -0.9, s, -0.3);
  b.form(oval(...l.p(0, -18.4), 8 * s, 3 * s), { f: hex('#a98c5e'), rund: 1.6 * s, ao: 0.4, aoR: s });
  b.form(kurve(l.pt([[-6.8, -18.2], [-3, -21.4], [2, -22], [6.8, -18.4], [0, -16.6]])), { f: (u, v) => mix3(inhalt, [inhalt[0] * 0.55, inhalt[1] * 0.5, inhalt[2] * 0.45], klemme(fbm(u / 1.1, v / 1.1, 2, seed) * 2.4 - 0.8)), rund: 2.6 * s, ao: 0.4, aoR: s });
}

/** Lattenkiste mit runden Früchten. */
export function kiste(b: Blatt, x: number, y: number, w: number, h: number, frucht: string[], seed = 1): void {
  b.form([[x, y - 2], [x + w, y - 2], [x + w, y - h - 2], [x, y - h - 2]], { f: hex('#2a1b12'), rund: 1.4, lk: 0.5 });
  for (let i = 0; i < Math.round(w / 2.6); i++) {
    const r = 3.1 + hash2(i, seed + 2) * 0.8, u = x + 3 + (w - 6) * hash2(i, seed), v = y - h - 0.6 - hash2(i, seed + 1) * 3.6, f = hex(frucht[i % frucht.length]);
    b.form(oval(u, v, r, r * 0.94), { f: (p, q) => mix3(f, [f[0] * 0.45, f[1] * 0.4, f[2] * 0.4], klemme((q - v + (p - u) * -0.3) / (r * 1.7) + 0.2)), rund: r * 0.8, ao: 0.6, aoR: 1.6, glanz: 0.5 });
    b.strich([[u, v - r * 0.7, 0.35], [u + 0.8, v - r * 1.25, 0.25]], hex('#3d2c18'));
  }
  const latten = Math.max(2, Math.round(h / 6));
  for (let i = 0; i < latten; i++) {
    const v = y - (i / latten) * h;
    b.form([[x - 0.6, v], [x + w + 0.6, v + 0.3], [x + w + 0.4, v - h / latten + 1.1], [x - 0.4, v - h / latten + 0.9]], { f: holz(seed + i, 0, hex('#a07a50'), hex('#5f432c'), hex('#cba272')), rund: 1.2, ao: 0.5, aoR: 1.2, win: 0 });
  }
  for (const u of [x + 1.4, x + w - 1.4]) b.form([[u - 1.6, y + 0.4], [u + 1.6, y + 0.4], [u + 1.6, y - h - 0.8], [u - 1.6, y - h - 0.8]], { f: holz(seed + 9, 1.57, hex('#94704a'), hex('#553c28'), hex('#c09868')), rund: 1.1, ao: 0.5, aoR: 1.2, win: 1.57 });
}

/** Tonkrug mit Henkel und Glasurrand. */
export function krug(b: Blatt, x: number, y: number, s: number, f: RGB, rand: RGB): void {
  const l = lage(x, y, 0, s);
  b.strich(l.gl([[4, -15, 1], [8.6, -13.4, 1.1], [7.4, -7, 1]]), f, { ao: 0.3, aoR: s });
  b.form(kurve(l.pt([[-4, 0, 1], [-7, -7], [-4.6, -13], [-3.4, -16.6, 1], [3.4, -16.6, 1], [4.6, -13], [7, -7], [4, 0, 1]])), { f: stoff(f, mix3(f, hex('#1d120c'), 0.6), 6, 3), rund: 3.6 * s, ao: 0.6, aoR: 2 * s, glanz: 0.8, win: 0 });
  b.strich(l.gl([[-3.6, -16.4, 1.1], [3.6, -16.4, 1.1]]), rand, { glanz: 0.8, ao: 0.3, aoR: 0.8 }).strich(l.gl([[-6.2, -9.4, 0.7], [0, -8.6, 0.8], [6.2, -9.4, 0.7]]), rand);
}

/** Tuchballen, liegend: Rolle mit sichtbarer Spirale am Ende. */
export function ballen(b: Blatt, x: number, y: number, lang: number, r: number, f: RGB): void {
  const d = mix3(f, hex('#120c12'), 0.6);
  b.form(glied([[x, y - r, r], [x + lang, y - r, r]]), { f: stoff(f, d, 7, 2), rund: r * 0.8, ao: 0.6, aoR: 2, win: 0 });
  for (const u of [0.35, 0.7]) b.strich([[x + lang * u, y - r * 1.96, 0.5], [x + lang * u + 0.6, y - r, 0.6], [x + lang * u, y - 0.2, 0.5]], SEIL, { ao: 0.3, aoR: 0.8 });
  b.form(oval(x - 0.6, y - r, r * 0.72, r), { f: (u, v) => mix3(f, d, 0.5 + 0.5 * Math.sin(Math.hypot((u - x) * 1.3, v - y + r) * 3.2 + Math.atan2(v - y + r, u - x))), rund: 1, ao: 0.3, aoR: 0.8 });
}

/** Stehendes Fass mit drei Reifen. */
export function fass(b: Blatt, x: number, y: number, w: number, h: number): void {
  b.form(kurve([[x - w * 0.42, y, 1], [x - w * 0.52, y - h * 0.5], [x - w * 0.42, y - h, 1], [x + w * 0.42, y - h, 1], [x + w * 0.52, y - h * 0.5], [x + w * 0.42, y, 1], [x, y + 1.4]]), { f: holz(21, 1.57, hex('#8a5f3c'), hex('#48301f'), hex('#b88856')), rund: w * 0.36, ao: 0.5, aoR: 4, win: 1.57 });
  for (let i = 1; i < 6; i++) { const u = (i / 6 - 0.5) * w * 0.92; b.wulst(glied([[x + u * 0.9, y - 1, 0.35], [x + u * 1.12, y - h * 0.5, 0.45], [x + u * 0.9, y - h + 1, 0.35]]), -1.2, 0.6, -0.7); }
  b.form(oval(x, y - h, w * 0.42, w * 0.11), { f: holz(22, 0, hex('#a87f55'), hex('#6a4a30'), hex('#cfa678')), rund: 1.4, ao: 0.2, aoR: 1, win: 0 });
  for (const [v, k] of [[0.1, 0.455], [0.36, 0.512], [0.82, 0.47]]) b.strich([[x - w * k, y - h * v - 0.4, 1.4], [x, y - h * v + 1.5, 1.5], [x + w * k, y - h * v - 0.4, 1.4]], EISEN, { glanz: 0.7, ao: 0.5, aoR: 1.4 });
}

/** Stapel Münzen, n hoch. */
export function muenzstapel(b: Blatt, x: number, y: number, n: number, seed = 1): void {
  for (let i = 0; i < n; i++) {
    const u = x + (hash2(i, seed) - 0.5) * 1.2, v = y - 1.2 - i * 1.6;
    b.form(oval(u, v, 4.2, 1.7, 0, 18), { f: GOLD_D, rund: 0.8, ao: 0.4, aoR: 1, glanz: 0.7 });
    b.form(oval(u, v - 0.8, 4.1, 1.5, 0, 18), { f: i === n - 1 ? GOLD_H : GOLD, rund: 0.8, ao: 0, glanz: 1 });
  }
}

/** Balkenwaage aus Messing: links Münzen, rechts ein Stein. */
export function waage(b: Blatt, x: number, y: number): void {
  const G: RGB = GOLD, kette = (u: number, v: number, w: number) => { for (const d of [-6, 0, 6]) b.strich([[u, v, 0.35], [u + d, v + w, 0.35]], GOLD_D); };
  b.form(kurve([[x - 7, y, 1], [x - 5, y - 2.4], [x, y - 3.6], [x + 5, y - 2.4], [x + 7, y, 1]]), { f: G, rund: 1.6, ao: 0.5, aoR: 1.6, glanz: 1 });
  b.form(glied([[x, y - 2, 1.3], [x, y - 17, 1], [x, y - 32, 1.1]]), { f: G, rund: 1, glanz: 1, ao: 0.4, aoR: 1.4 });
  b.form(glied([[x - 15, y - 27.6, 0.9], [x, y - 31, 1.3], [x + 15, y - 33, 0.9]]), { f: G, rund: 1, glanz: 1, ao: 0.4, aoR: 1.4 });
  b.strich([[x, y - 34.6, 1.8], [x + 0.1, y - 34.6, 1.8]], GOLD_H, { glanz: 1 });
  for (const [s, v] of [[-1, -27.6], [1, -33]] as P2[]) {
    kette(x + s * 15, y + v, 15);
    if (s < 0) muenzstapel(b, x + s * 15, y + v + 15, 3, 4);
    else b.form(kurve([[x + 11, y + v + 15], [x + 12, y + v + 10.6], [x + 17, y + v + 10], [x + 19, y + v + 15]]), { f: hex('#8b8f98'), rund: 1.6, ao: 0.4, aoR: 1 });
    b.form(kurve([[x + s * 15 - 7.4, y + v + 14.4, 1], [x + s * 15 - 4.6, y + v + 17.4], [x + s * 15 + 4.6, y + v + 17.4], [x + s * 15 + 7.4, y + v + 14.4, 1]]), { f: (_u, q) => mix3(GOLD_H, GOLD_D, klemme((q - y - v - 14) / 4)), rund: 1.2, ao: 0.4, aoR: 1, glanz: 1 });
  }
}

/** Hängende Laterne mit Mitte (x, y); die Flamme malt `laternenlicht`. */
export function laterne(b: Blatt, x: number, y: number, seil: number): void {
  b.strich([[x, y - 9 - seil, 0.5], [x, y - 9, 0.5]], hex('#2a2628'));
  b.strich([[x - 2, y - 9.4, 0.7], [x, y - 12, 0.7], [x + 2, y - 9.4, 0.7]], EISEN, { glanz: 0.7 });
  b.form([[x - 4.6, y + 6], [x + 4.6, y + 6], [x + 5, y - 5], [x - 5, y - 5]], { f: hex('#9a6a2c'), rund: 2, glanz: 0.6 });
  b.form(kurve([[x - 6.4, y - 4.6, 1], [x - 2.4, y - 9.4, 1], [x + 2.4, y - 9.4, 1], [x + 6.4, y - 4.6, 1]]), { f: EISEN, rund: 1.6, ao: 0.4, aoR: 1, glanz: 0.7 });
  for (const u of [-4.8, 0, 4.8]) b.strich([[x + u, y - 5, 0.65], [x + u * 0.96, y + 6, 0.65]], EISEN, { glanz: 0.6 });
  b.form([[x - 5.8, y + 8], [x + 5.8, y + 8], [x + 5.2, y + 5.4], [x - 5.2, y + 5.4]], { f: EISEN, rund: 1.2, ao: 0.4, aoR: 1, glanz: 0.7 });
}

/** Licht der Laterne: Flamme hinter dem Glas und warmer Hof. */
export const laternenlicht = (g: Glut, x: number, y: number, weit = 40): Glut => g.schein(x, y, weit, [1, 0.57, 0.25], 0.46, 2).schein(x, y, 9, [1, 0.72, 0.32], 0.95, 1.1).zug([[x, y + 4, 1.6], [x + 0.3, y, 1.5], [x, y - 3.6, 0.3]], (t) => [mix3([1, 0.95, 0.75], [1, 0.7, 0.3], t), 0.9]);

/** Aufgeschlagenes Rechnungsbuch mit Feder. */
export function buch(b: Blatt, x: number, y: number): void {
  const seite = (s: number): Pt[] => [[x, y - 2.6, 1], [x + s * 6, y - 4], [x + s * 11, y - 3, 1], [x + s * 12, y + 0.4, 1], [x + s * 6, y - 0.8], [x, y + 0.6, 1]];
  b.form(kurve([[x - 12.6, y + 1.2, 1], [x + 12.6, y + 1.2, 1], [x + 11.8, y - 2.8, 1], [x - 11.8, y - 2.8, 1]]), { f: hex('#6b2a2a'), rund: 1, ao: 0.5, aoR: 1.6 });
  for (const s of [-1, 1]) {
    b.form(kurve(seite(s)), { f: hex('#efe3c4'), rund: 1.6, ao: 0.2, aoR: 0.8, win: 0 });
    kippe(b, -s * 0.3, -0.6);
    for (let i = 0; i < 3; i++) b.strich([[x + s * 2.4, y - 2.4 + i, 0.18], [x + s * 9.6, y - 2.9 + i, 0.18]], hex('#6b5a48'));
  }
  const f: Gl[] = [[x + 8, y - 1.6, 0.3], [x + 13, y - 9, 1.5], [x + 18, y - 15, 0.4]];
  b.strich(f, STAHL_H, { ao: 0.3, aoR: 1 });
}
