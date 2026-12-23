// Rüstzeug der Krieger: Kettenhaube, Nasalhelm mit oder ohne Helmbusch, Rundschild, Schwert, Schulterplatte.
import { type Blatt, glied, hex, kurve, zufall, mix3, type Pt, type RGB } from '../../core';
import { EISEN, falten, geflecht, GOLD, LEDER, type Paar, stoff } from './cloth';
import { gesicht } from './head';
import { F, G, type Abb, type Armlage, type Gerippe, type P2 } from './pose';
import { stielkreuz } from './workTools';

export const KETTE: Paar = [hex('#8b939e'), hex('#434a55')];
/** Halsberge unter dem Helm: dunkler als der Helm, damit sie nicht wie Haar wirkt. */
const BERGE: Paar = [hex('#6b737e'), hex('#2c323b')];
export const STAHL: Paar = [hex('#a9b3bd'), hex('#59636f')];
export const ZIER = hex('#d8a748');

/** Kettenkragen um Hals und Schultern mit Lederrand; der Kopf selbst steckt im Helm. */
export function haube(b: Blatt, g: Gerippe): void {
  const K = g.kopf, R = g.rumpf, rand = mix3(LEDER, [0, 0, 0], 0.25);
  gesicht(b, K, { bart: 0.5 });
  b.form(kurve([...F([[398, 150], [470, 190], [486, 228], [502, 246]], K), ...F([[532, 292], [508, 326], [420, 334], [346, 314], [350, 266]], R), ...F([[384, 206]], K)]), { f: geflecht(BERGE, K(440, 200)), rund: 26, ao: 0.5, win: 0.2, glanz: 0.15 });
  for (const y of [252, 284]) b.wulst(glied(G([[362, y + 6, 6], [440, y + 16, 7], [518, y, 6]], R)), 0.7, 8, 0.1);
  b.strich(G([[346, 312, 7], [420, 332, 7], [506, 324, 7], [530, 294, 6]], R), rand, { ao: 0.35, aoR: 6 });
}

export interface Helm { stahl: Paar; band: RGB; busch?: Paar; /** Wehen des Buschs in Grad. */ weh?: number }

/** Spitz zulaufender Helm mit Nackenschirm, Wangenklappe und Nasenschutz; Stirnreif und Grat in der Farbe des Bands. */
export function helm(b: Blatt, K: Abb, o: Helm): void {
  if (o.busch) helmbusch(b, K, o.busch, o.weh ?? 0);
  const m = K(440, 80), blech = (r: number, win: number) => ({ f: stoff(o.stahl, 34, 6, m), rund: r, ao: 0.5, win, glanz: 0.8 });
  // Nackenschirm: schwingt nach hinten aus
  b.form(kurve(F([[386, 130, 1], [446, 130, 1], [442, 190], [424, 226, 1], [380, 228], [336, 214, 1], [366, 180]], K)), { ...blech(20, 1.2), lk: 0.86 });
  b.strich(G([[338, 213, 6], [380, 227, 6], [424, 224, 6]], K), o.band, { glanz: 0.7, ao: 0.3, aoR: 5 });
  // Wangenklappe
  b.form(kurve(F([[436, 134, 1], [478, 134, 1], [482, 168], [496, 200], [486, 236, 1], [456, 226], [438, 190]], K)), blech(13, 1.4));
  b.strich(G([[478, 138, 4], [482, 168, 5], [496, 200, 5], [486, 234, 4]], K), o.band, { glanz: 0.6 });
  b.form(kurve(F([[384, 144, 1], [390, 84], [432, 36], [470, 12, 1], [508, 50], [530, 100], [534, 134, 1], [460, 142]], K)), blech(34, 1.3));
  b.strich(G([[470, 18, 5], [480, 80, 7], [484, 130, 7]], K), o.band, { glanz: 0.7, ao: 0.35, aoR: 6 });
  b.strich(G([[386, 138, 11], [460, 136, 11], [534, 127, 11]], K), o.band, { glanz: 0.7, ao: 0.4, aoR: 6 });
  b.form(kurve(F([[512, 122, 1], [534, 122, 1], [546, 184, 1], [530, 190, 1]], K)), { f: o.band === ZIER ? ZIER : EISEN, rund: 8, ao: 0.4, glanz: 0.9 });
}

/** Federbusch auf dem Scheitel, fällt nach hinten und weht. */
function helmbusch(b: Blatt, K: Abb, p: Paar, weh: number): void {
  const r = zufall(8);
  for (let i = 0; i < 26; i++) {
    const t = r(), l = 120 + r() * 60, w = (-0.5 - 0.95 * t) + (weh / 90) * (0.5 + t), x = 466 - 14 * t, y = 30 - 8 * r(), u = Math.sin(w) * l, v = Math.cos(w) * l;
    b.strich(G([[x, y, 9], [x + u * 0.45, y - v * 0.62, 15], [x + u * 0.95, y - v * 0.62 + 34 * t + 14, 11], [x + u * 1.16, y - v * 0.3 + 80 * t + 26, 2]], K), mix3(p[0], p[1], r() * 0.9), { rund: 9, lk: 0.7 + 0.3 * r(), ao: 0.2, aoR: 6 });
  }
}

export interface Schildart { feld: [RGB, RGB]; rand: Paar; buckel: RGB; krone?: RGB }

/** Rundschild am fernen Arm, schräg von vorn: Feld in zwei Farben, Eisenrand, Buckel. */
export function schild(b: Blatt, m: P2, dreh: number, o: Schildart): void {
  const c = Math.cos(dreh), s = Math.sin(dreh), A: Abb = (x, y) => [m[0] + x * c - y * s, m[1] + x * s + y * c];
  const oval = (a: number, h: number): Pt[] => F(Array.from({ length: 14 }, (_v, i) => [Math.cos((i / 14) * 6.2832) * a, Math.sin((i / 14) * 6.2832) * h] as Pt), A);
  const grund = stoff([o.feld[0], mix3(o.feld[0], [0, 0, 0], 0.45)], 30, 4, m), hell = stoff([o.feld[1], mix3(o.feld[1], [0.2, 0.12, 0.05], 0.5)], 30, 7, m);
  b.form(kurve(oval(100, 138)), { f: stoff(o.rand, 24, 6, m), rund: 13, ao: 0.6, glanz: 0.6 });
  b.form(kurve(oval(86, 122)), { f: (x, y) => ((x - m[0]) * c + (y - m[1]) * s < -4 ? grund(x, y) : hell(x, y)), rund: 60, ao: 0.25, win: 1.57 });
  for (const x of [-44, 40]) b.strich(G([[x, -96, 2.4], [x, 96, 2.4]], A), mix3(o.feld[0], [0, 0, 0], 0.6), { lk: 0.8 });
  for (let i = 0; i < 8; i++) { const w = i * 0.785 + 0.4, p = A(Math.cos(w) * 93, Math.sin(w) * 130); b.form(glied([[p[0], p[1], 6], [p[0] + 2, p[1], 6]]), { f: o.buckel, rund: 5, ao: 0.3, glanz: 0.8 }); }
  b.form(kurve(oval(29, 38)), { f: o.buckel, rund: 22, ao: 0.6, glanz: 0.9 });
  if (o.krone) b.form(kurve(F([[-34, 84, 1], [-40, 52, 1], [-18, 68], [0, 44, 1], [18, 68], [40, 52, 1], [34, 84, 1]], A)), { f: o.krone, rund: 7, ao: 0.3, glanz: 0.7 });
}

/** Schwert ab der Hand. */
export function schwert(b: Blatt, h: P2, w: number, zier: RGB, lk = 1): void {
  const A = stielkreuz(h, w), win = ((90 - w) * Math.PI) / 180;
  b.form(kurve(F([[-16, -34, 1], [-17, -330], [-13, -372], [0, -416, 1], [13, -372], [17, -330], [16, -34, 1]], A)), { f: stoff([hex('#c3ccd3'), hex('#7d8894')], 40, 3, h), rund: 10, lk, ao: 0.4, aoR: 8, glanz: 1, win });
  b.strich(G([[0, -50, 3.4], [0, -330, 3]], A), hex('#6b7682'), { lk }).strich(G([[13, -60, 2.6], [14, -330, 2.6], [4, -400, 2]], A), hex('#f1f5f6'), { lk, glanz: 1 });
  b.form(glied(G([[0, 44, 9], [0, -30, 10]], A)), { f: LEDER, rund: 7, lk, ao: 0.3 });
  b.form(glied(G([[-56, -36, 9], [0, -32, 11], [56, -36, 9]], A)), { f: zier, rund: 8, lk, ao: 0.45, glanz: 0.8 }).form(glied(G([[-2, 54, 14], [2, 54, 14]], A)), { f: zier, rund: 10, lk, ao: 0.3, glanz: 0.8 });
}
export const klingenspitze = (h: P2, w: number): P2 => stielkreuz(h, w)(0, -416);

/** Gewölbte Platte auf der nahen Schulter. */
export function schulterplatte(b: Blatt, l: Armlage, p: Paar, rand?: RGB): void {
  const [x, y] = l.schulter, w = Math.atan2(l.ellbogen[0] - x, l.ellbogen[1] - y) * 0.5, c = Math.cos(-w), s = Math.sin(-w), A: Abb = (u, v) => [x + u * c - v * s, y + u * s + v * c];
  b.form(kurve(F([[-62, 34], [-60, -16], [-24, -50], [28, -48], [60, -10], [58, 34], [30, 58], [-30, 60]], A)), { f: stoff(p, 26, 5, l.schulter), rund: 32, ao: 0.6, glanz: 0.6, win: 0.4 });
  b.wulst(glied(G([[-58, 14, 6], [0, 26, 7], [56, 12, 6]], A)), -0.8, 8, -0.24);
  if (rand) b.strich(G([[-60, 38, 7], [-28, 60, 7], [30, 58, 7], [58, 36, 7]], A), rand, { glanz: 0.8, ao: 0.3, aoR: 6 });
}

/** Kettenhemd unter dem Waffenrock: Schoß schaut unten heraus. */
export function kettenschoss(b: Blatt, g: Gerippe): void {
  b.form(kurve(F([[340, 540], [518, 540], [552, 690], [530, 734], [430, 742], [326, 728], [304, 690]], g.schoss)), { f: geflecht(KETTE, g.rumpf(430, 640)), rund: 40, ao: 0.4, win: 1.5, glanz: 0.2 });
}

/** Waffenrock mit Gürtel; `wappen` malt das Zeichen auf die Brust. */
export function waffenrock(b: Blatt, g: Gerippe, p: Paar, o: { saum?: RGB; streif?: RGB }): void {
  const S = g.schoss, m = g.rumpf(430, 480);
  b.form(kurve(F([[366, 262], [474, 258], [524, 324], [522, 430], [518, 524], [536, 600], [552, 684, 1], [486, 704], [452, 690, 1], [396, 708], [308, 690, 1], [322, 600], [336, 524], [334, 410], [342, 312]], S)), { f: stoff(p, 60, 5, m), rund: 64, win: 1.5 });
  if (o.streif) b.strich(G([[474, 300, 15], [474, 420, 16], [470, 520, 15]], S), o.streif, { rund: 30, lk: 0.95 }).strich(G([[430, 384, 14], [474, 382, 15], [516, 378, 12]], S), o.streif, { rund: 30, lk: 0.95 });
  falten(b, [[[398, 545, 8], [350, 690, 15]], [[428, 545, 8], [410, 700, 13]], [[460, 545, 8], [478, 696, 16]], [[492, 542, 8], [528, 676, 11]], [[372, 330, 12], [390, 480, 12]]], S, 0.85, 12);
  if (o.saum) b.strich(G([[310, 682, 8], [396, 698, 8], [450, 684, 7]], S), o.saum, { glanz: 0.6 }).strich(G([[454, 684, 7], [486, 696, 8], [550, 676, 8]], S), o.saum, { glanz: 0.6 });
  b.strich(G([[332, 520, 15], [430, 536, 15], [520, 516, 15]], S), LEDER, { ao: 0.35, aoR: 6 }).strich(G([[448, 534, 14], [468, 532, 14]], S), GOLD, { glanz: 1 });
}

/** Gewölbter Brustharnisch über dem Rock, mit Grat und Zierrand an Hals und Taille. */
export function brustplatte(b: Blatt, g: Gerippe, p: Paar, rand: RGB): void {
  const R = g.rumpf, S = g.schoss, m = R(440, 390);
  b.form(kurve(F([[364, 268], [420, 262], [484, 264], [530, 322], [538, 400], [524, 500], [430, 516], [336, 502], [332, 410], [342, 314]], S)), { f: stoff(p, 44, 6, m), rund: 70, ao: 0.4, win: 1.4, glanz: 0.6 });
  b.wulst(glied(G([[492, 290, 6], [512, 390, 9], [496, 494, 6]], S)), 0.8, 11, 0.14).wulst(glied(G([[352, 440, 6], [430, 456, 7], [524, 442, 6]], S)), -0.7, 9, -0.2);
  b.strich(G([[372, 274, 8], [430, 286, 8], [486, 270, 8]], R), rand, { glanz: 0.9, ao: 0.3, aoR: 6 }).strich(G([[336, 498, 8], [430, 513, 9], [524, 496, 8]], S), rand, { glanz: 0.9, ao: 0.3, aoR: 6 });
}
