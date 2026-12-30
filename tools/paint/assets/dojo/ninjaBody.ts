// Kleidung des Ninjas: Wadenwickel, Ärmel, Jacke mit Schärpe und Kapuze mit Sehschlitz.
import { type Blatt, glied, hex, kurve, mix3, type Gl } from '../../core';
import { falten, HAUT, HAUT_D, riemen, stoff } from '../folk/cloth';
import { gesicht } from '../folk/head';
import { arm, bein, hand } from '../folk/limbs';
import { F, G, neben, strecke, zwischen, type Armlage, type Beinlage, type Gerippe } from '../folk/pose';
import { HAUBE, SAUM, SCHAERPE, SOCKE, TUCH, TUCH_D, WICKEL, WICKEL_D } from './ninjaTones';

/** Bein mit Zehensocke und gewickelter Wade. */
export function wadenbein(b: Blatt, l: Beinlage, lk: number, seed: number, fern: boolean): void {
  bein(b, l, { hose: fern ? TUCH_D : TUCH, stiefel: SOCKE, schaft: 0.62, dick: 1.06 }, lk, seed);
  const w = strecke(l.knie, l.knoechel), P = (t: number, v: number, d: number): Gl => [...neben(l.knie, l.knoechel, t, v), d];
  b.form(glied([P(0.2, -5, 45), P(0.5, -6, 42), P(0.96, 0, 33)]), { f: stoff(fern ? WICKEL_D : WICKEL, 26, seed, l.knie), rund: 26, lk, ao: 0.45, win: w + 1.2 });
  for (let i = 0; i < 6; i++) { const t = 0.24 + i * 0.125, d = 43 - i * 2; b.strich([P(t, d, 2.6), P(t + 0.05, 0, 3.4), P(t + 0.11, -d, 2.6)], mix3(WICKEL[1], [0.1, 0.12, 0.25], 0.5), { lk }); }
  b.strich([P(0.2, 45, 7), P(0.225, 0, 8), P(0.2, -48, 7)], fern ? SCHAERPE[1] : SCHAERPE[0], { lk, ao: 0.35, aoR: 6 });
}

/** Unterarm mit Wickeln über dem Ärmel, dunkler Halbhandschuh. */
export function wickelarm(b: Blatt, l: Armlage, lk: number, seed: number, art: 'faust' | 'offen' | 'keine', fern: boolean): void {
  arm(b, l, { oben: fern ? TUCH_D : TUCH, dick: 1, hand: SOCKE }, lk, seed, 'keine');
  const w = strecke(l.ellbogen, l.hand), P = (t: number, v: number, d: number): Gl => [...neben(l.ellbogen, l.hand, t, v), d];
  b.form(glied([P(0.26, 0, 34), P(0.6, 0, 31), P(1, 0, 24)]), { f: stoff(fern ? WICKEL_D : WICKEL, 24, seed, l.ellbogen), rund: 20, lk, ao: 0.45, win: w + 1.2 });
  for (let i = 0; i < 5; i++) { const t = 0.32 + i * 0.13, d = 32 - i * 2; b.strich([P(t, d, 2.4), P(t + 0.05, 0, 3.2), P(t + 0.1, -d, 2.4)], mix3(WICKEL[1], [0.1, 0.12, 0.25], 0.5), { lk }); }
  if (art !== 'keine') hand(b, zwischen(l.ellbogen, l.hand, 1.1), w, lk, art, mix3(HAUT, HAUT_D, fern ? 0.7 : 0.25));
}

/** Kurze Jacke mit Kreuzkragen, darüber die Schärpe mit zwei Enden und der Riemen der Scheide. */
export function jacke(b: Blatt, g: Gerippe): void {
  const S = g.schoss, R = g.rumpf, o = R(430, 480), h = g.h;
  b.form(kurve(F([[366, 250], [472, 246], [522, 318], [522, 420], [508, 520], [528, 600], [540, 664, 1], [474, 690], [440, 676, 1], [388, 694], [318, 672, 1], [330, 600], [346, 520], [336, 410], [340, 304]], S)), { f: stoff(TUCH, 56, 5, o), rund: 66, win: 1.5 });
  falten(b, [[[372, 330, 12], [392, 484, 12]], [[372, 548, 8], [346, 676, 14]], [[404, 552, 8], [392, 684, 12]], [[470, 548, 8], [494, 680, 13]], [[474, 400, 8], [456, 490, 10]]], S, 0.85, 12);
  b.strich(G([[446, 246, 9], [492, 316, 10], [500, 410, 9], [470, 500, 8]], R), SAUM, { ao: 0.35, aoR: 7 }).strich(G([[322, 666, 6], [390, 688, 6], [438, 672, 5]], S), SAUM, { lk: 0.9 }).strich(G([[444, 672, 5], [476, 684, 6], [538, 660, 6]], S), SAUM, { lk: 0.9 });
  for (const [i, dx] of [-26, 2].entries()) {
    const w = h.weh * (1.1 + i * 0.5), p = R(356, 520);
    b.form(glied([[p[0], p[1], 11], [p[0] + dx + w * 1.6, p[1] + 62 - Math.abs(w) * 0.5, 14], [p[0] + dx * 1.5 + w * 4, p[1] + 122 - Math.abs(w) * 1.8, 12]]), { f: stoff(SCHAERPE, 24, 6 + i, p), rund: 10, ao: 0.45, lk: 0.85 + 0.15 * i });
  }
  riemen(b, [[340, 502, 22], [430, 520, 23], [518, 500, 22]], S, SCHAERPE[0]);
  b.strich(G([[340, 508, 3.4], [430, 527, 3.4], [518, 506, 3.4]], S), SCHAERPE[1]);
  b.form(glied(G([[352, 498, 15], [360, 522, 17]], S)), { f: stoff(SCHAERPE, 20, 9, o), rund: 12, ao: 0.5 });
}

/** Kapuze mit Mundtuch: frei bleibt nur ein Sehschlitz; hinten ein Knoten mit zwei Zipfeln. */
export function kopf(b: Blatt, g: Gerippe): void {
  const K = g.kopf, w = g.h.weh, m = K(440, 140), f = stoff(HAUBE, 34, 7, m);
  for (const [y, k] of [[34, 0.7], [2, 1]]) b.form(glied(G([[392, 126, 9], [344 - w * k, 138 + y - w * 1.1 * k, 14], [292 - w * 1.5 * k, 166 + y * 1.6 - w * 2.2 * k, 7]], K)), { f: stoff(TUCH, 22, 6, m), rund: 10, lk: 0.7 + 0.3 * k, ao: 0.4 });
  gesicht(b, K, { bart: 0, haar: mix3(HAUT, HAUT_D, 0.7), auge: 0 });
  b.form(kurve(F([[384, 214], [486, 214], [526, 262], [540, 312], [470, 344], [388, 338], [328, 306], [344, 258]], (x, y) => (y > 250 ? g.rumpf(x, y) : K(x, y)))), { f: stoff(TUCH, 40, 12, m), rund: 32, ao: 0.5, win: 0.4 });
  // Sehschlitz: helle Haut, schmale Mandelaugen mit deutlicher Pupille, darüber nur ein dünner Brauenstrich
  b.form(kurve(F([[452, 126], [484, 118], [522, 120], [530, 140], [528, 160], [488, 164], [456, 160]], K)), { f: mix3(HAUT, [1, 0.86, 0.7], 0.25), rund: 12, ao: 0 });
  for (const [x, l] of [[492, 14], [519, 7]]) {
    b.form(kurve(F([[x - l, 144, 1], [x - l * 0.1, 135.5], [x + l, 140, 1], [x + l * 0.2, 148.5]], K)), { f: hex('#f4f7f8'), rund: 3, ao: 0.25, aoR: 3 });
    b.form(glied(G([[x + l * 0.28, 139, l * 0.36], [x + l * 0.3, 145, l * 0.36]], K)), { f: hex('#141a2a'), rund: 2, ao: 0 });
    b.strich(G([[x - l, 143, 1.6], [x - l * 0.1, 134.6, 2.2], [x + l, 139, 1.6]], K), hex('#2a1c1c'), { ao: 0 });
  }
  b.strich(G([[474, 129, 1.6], [490, 124, 2.6], [506, 128, 1.6]], K), hex('#3a2620'), { ao: 0 }).strich(G([[513, 128, 1.6], [525, 126, 2]], K), hex('#3a2620'), { ao: 0 });
  // Mundtuch über Nase und Kinn, Haube über Stirn und Hinterkopf
  b.form(kurve(F([[446, 156, 1], [500, 155], [530, 161], [540, 174], [528, 198], [516, 226], [486, 250], [436, 254], [400, 226], [412, 176]], K)), { f, rund: 26, ao: 0.4, win: 0.5 });
  b.form(kurve(F([[514, 104, 1], [480, 107], [460, 124], [450, 156], [444, 214], [420, 252], [382, 236], [368, 160], [382, 88], [424, 44], [474, 31], [504, 50], [516, 78]], K)), { f, rund: 34, ao: 0.45, win: 1.9 });
  b.wulst(glied(G([[470, 48, 8], [418, 104, 11], [404, 190, 10]], K)), -0.55, 12, -0.16).wulst(glied(G([[534, 176, 6], [490, 196, 8], [446, 190, 7]], K)), -0.7, 9, -0.2).wulst(glied(G([[526, 206, 5], [486, 222, 7], [446, 214, 6]], K)), 0.6, 8, 0.12);
  b.strich(G([[382, 120, 6], [440, 116, 7], [480, 103, 6], [513, 98, 4]], K), SAUM, { ao: 0.4, aoR: 6 });
  b.strich(G([[454, 158, 3.4], [500, 157, 3.6], [532, 163, 3]], K), SAUM);
}
