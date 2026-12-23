// Köpfe: Gesicht im Profil, Haar und Bart, Strohhut, Kapuze, Helme. Alles in Vorbildmaßen des aufrechten Kopfs (Hals bei 440, 250).
import { type Blatt, fbm, glatt, glied, hex, klemme, kurve, mix3, type Gl, type RGB } from '../../core';
import { DUNKEL, HAAR, HAUT, HAUT_D, type Paar, riemen, stoff } from './cloth';
import { F, G, type Abb } from './pose';

export interface Gesicht { haut?: RGB; /** Bart: 0 glatt, 0,5 Stoppeln und Kinnbart, 1 Vollbart. */ bart?: number; haar?: RGB; lk?: number; auge?: number }

/** Stirn, Nase, Mund und Kinn; das Auge ist ein dunkler Strich unter der Braue. */
export function gesicht(b: Blatt, K: Abb, o: Gesicht = {}): void {
  const f = o.haut ?? HAUT, haar = o.haar ?? HAAR, lk = o.lk ?? 1, bart = o.bart ?? 0.5, d = mix3(f, HAUT_D, 0.55);
  b.form(glied(G([[424, 214, 40], [420, 268, 46]], K)), { f: d, rund: 24, lk: lk * 0.8, ao: 0.3 });
  b.form(kurve(F([[436, 84], [496, 84], [510, 112], [511, 128], [522, 146], [539, 164, 1], [520, 174], [518, 184], [522, 192], [515, 200], [516, 214], [498, 236], [466, 240], [424, 226], [410, 150]], K)), { f, rund: 26, lk, win: 1.2 });
  b.wulst(glied(G([[486, 176, 12], [496, 192, 10]], K)), 0.6, 10, 0.1).wulst(glied(G([[482, 146, 10], [508, 144, 7]], K)), -0.7, 8, -0.3);
  b.strich(G([[474, 126, 5], [492, 120, 7], [512, 126, 5]], K), haar, { lk }).strich(G([[492, 143, 7], [510, 143, 5]], K), o.auge === 0 ? d : DUNKEL, { lk: lk * 0.8 });
  b.strich(G([[500, 199, 3], [519, 198, 3]], K), mix3(f, hex('#5a2a26'), 0.7), { lk });
  if (bart > 0) bartwuchs(b, K, haar, bart, lk);
}

function bartwuchs(b: Blatt, K: Abb, f: RGB, k: number, lk: number): void {
  if (k < 0.75) {
    b.strich(G([[503, 188, 7], [514, 190, 5]], K), f, { lk }).strich(G([[506, 206, 10], [494, 226, 15], [474, 240, 8]], K), f, { lk });
    return;
  }
  b.form(kurve(F([[446, 168], [464, 188], [488, 186], [512, 183], [524, 194], [522, 224], [508, 262], [480, 284, 1], [452, 262], [436, 220]], K)), { f: stoff([mix3(f, [1, 0.8, 0.6], 0.16), mix3(f, [0, 0, 0], 0.4)], 14, 5, K(480, 220)), rund: 18, lk, ao: 0.35, win: 1.4 });
  b.strich(G([[500, 200, 3.4], [518, 200, 3]], K), hex('#4a1f1c'), { lk });
}

/** Haupthaar für bloße Köpfe und unter Hüten. */
export function haar(b: Blatt, K: Abb, f: RGB, lang = 0): void {
  b.form(kurve(F([[500, 74], [512, 98], [488, 104], [466, 116], [458, 146], [450, 166], [444, 196 + lang], [420, 222 + lang], [394, 206 + lang], [382, 150], [392, 96], [432, 58], [476, 54]], K)), { f: stoff([mix3(f, [1, 0.85, 0.65], 0.16), mix3(f, [0, 0, 0], 0.4)], 16, 8, K(440, 140)), rund: 26, ao: 0.4, win: 1.7 });
  b.form(glied(G([[456, 152, 12], [454, 172, 9]], K)), { f: HAUT, rund: 8, ao: 0.3 });
}

const STROH: Paar = [hex('#cda95f'), hex('#7a5c34')];
/** Strohhut mit breiter Krempe und Band. */
export function strohhut(b: Blatt, K: Abb, kippen = 0): void {
  const m = K(440, 90), f = (x: number, y: number): RGB => mix3(STROH[0], STROH[1], klemme(fbm((x - m[0]) / 40 + 9, (y - m[1]) / 8 + 9, 3, 4) * 1.5 - 0.4 + glatt(8, 44, y - m[1]) * 0.45));
  b.form(kurve(F([[304, 138 + kippen, 1], [352, 98], [384, 40], [446, 16], [500, 42], [520, 86], [592, 112 - kippen * 0.4, 1], [520, 130], [428, 134]], K)), { f, rund: 30, ao: 0.55, win: 0.1 });
  b.wulst(glied(G([[360, 104, 6], [440, 112, 7], [520, 92, 6]], K)), -0.8, 9, -0.2);
  riemen(b, [[366, 90, 9], [444, 101, 9], [514, 84, 9]], K, hex('#5b3a2a'));
}

/** Kapuze mit Schulterkragen; `zipfel` hängt hinten und weht (Einheiten nach oben). */
export function kapuze(b: Blatt, K: Abb, p: Paar, zipfel = 0): void {
  b.form(kurve(F([[384, 110], [430, 54], [492, 44], [530, 76], [514, 98], [482, 114], [470, 168], [482, 222], [500, 252], [430, 272], [372, 252], [318, 250 - zipfel, 1], [284, 214 - zipfel * 1.3, 1], [340, 190 - zipfel * 0.4]], K)), { f: stoff(p, 40, 7, K(440, 140)), rund: 42, ao: 0.45, win: 1.9 });
  b.wulst(glied(G([[514, 82, 9], [476, 118, 10], [464, 176, 10], [482, 236, 8]], K)), 0.8, 9, 0.16).wulst(glied(G([[470, 70, 9], [424, 120, 11], [410, 200, 10]], K)), -0.5, 12, -0.14);
}

/** Kragen der Kapuze über Schultern und Brust, folgt dem Rumpf. */
export function kragen(b: Blatt, R: Abb, p: Paar, saum?: RGB): void {
  b.form(kurve(F([[352, 236], [430, 232], [508, 242], [552, 318], [528, 350], [470, 366], [390, 370], [324, 352], [314, 300]], R)), { f: stoff(p, 40, 12, R(430, 300)), rund: 36, ao: 0.5, win: 0.4 });
  const zuege: Gl[][] = [[[390, 260, 8], [360, 352, 12]], [[430, 260, 8], [420, 362, 10]], [[470, 260, 8], [480, 358, 12]]];
  zuege.forEach((z, i) => b.wulst(glied(G(z, R)), i % 2 ? -0.7 : 0.7, 11, i % 2 ? -0.24 : 0.12));
  if (saum) b.strich(G([[322, 346, 6], [390, 363, 7], [470, 359, 7], [530, 342, 6]], R), saum, { glanz: 0.5 });
}
