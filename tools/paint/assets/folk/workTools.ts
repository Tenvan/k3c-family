// Werkzeug und Last der Arbeiter: Axt mit Dorn, Schlegel, Schmiedehammer, Pflock und Reisigbündel. Ursprung = greifende Hand.
import { type Blatt, glied, hex, kurve, mix3, zufall, type Gl } from '../../core';
import { EISEN, EISEN_D, HOLZ, HOLZ_D, LEDER, maserung, stoff } from './cloth';
import { F, G, kreuz, type Abb, type P2 } from './pose';

/** Kreuz eines Stiels: -y zeigt zum Kopf des Werkzeugs, w = Winkel ab hängend. */
export const stielkreuz = (h: P2, w: number): Abb => kreuz(h, 180 - w);
const bogenmass = (w: number) => ((90 - w) * Math.PI) / 180;

function stiel(b: Blatt, A: Abb, p: Gl[], h: P2, w: number, lk: number, holz = hex('#a3794c')): void {
  b.form(glied(G(p, A)), { f: maserung([holz, HOLZ_D], bogenmass(w), h, 5), rund: 8, lk, ao: 0.45, aoR: 8, win: bogenmass(w) });
}

const stahl = (A: Abb) => stoff([EISEN, EISEN_D], 26, 6, A(0, 0));

/** Axt: vorn die Schneide, hinten ein Dorn für Erz. seite -1 dreht die Schneide um (geschultert). Liefert die Mitte der Schneide. */
export function axt(b: Blatt, h: P2, w: number, o: { seite?: number; lang?: number; unten?: number; lk?: number } = {}): P2 {
  const { seite: s = 1, lang: l = 330, unten = 120, lk = 1 } = o, K = stielkreuz(h, w), A: Abb = (x, y) => K(x * s, y);
  stiel(b, K, [[0, unten, 13], [0, unten - 20, 11], [2 * s, -l * 0.4, 11], [0, -l - 34, 11]], h, w, lk);
  b.form(kurve(F([[-14, -l - 14, 1], [-52, -l - 8], [-92, -l + 14, 1], [-54, -l + 14], [-14, -l + 20, 1]], A)), { f: stahl(A), rund: 9, lk, ao: 0.35, aoR: 7, glanz: 0.7, win: bogenmass(w) });
  b.form(kurve(F([[-18, -l - 24, 1], [20, -l - 26], [64, -l - 46], [104, -l - 72, 1], [120, -l - 6], [104, -l + 62, 1], [66, -l + 32], [24, -l + 24], [-18, -l + 26, 1]], A)), { f: stahl(A), rund: 16, lk, ao: 0.4, aoR: 8, glanz: 0.6, win: bogenmass(w) });
  b.strich(G([[98, -l - 62, 5], [112, -l - 6, 7], [99, -l + 54, 5]], A), hex('#cfd8de'), { lk, glanz: 1.2 });
  return A(112, -l - 6);
}

/** Schlegel aus Holz (Bauer) oder Hammer aus Eisen (Handwerker). Liefert die Schlagfläche. */
export function hammer(b: Blatt, h: P2, w: number, o: { eisen?: boolean; lang?: number; lk?: number } = {}): P2 {
  const { eisen = false, lang: l = 200, lk = 1 } = o, A = stielkreuz(h, w), br = eisen ? 70 : 86, ho = eisen ? 33 : 37;
  stiel(b, A, [[0, 52, 13], [0, 0, 11], [0, -l - ho - 8, 11]], h, w, lk, hex(eisen ? '#d2aa74' : '#a3794c'));
  const f = eisen ? stahl(A) : maserung([hex('#b08a5a'), HOLZ], bogenmass(w) + Math.PI / 2, A(0, -l), 8);
  b.form(kurve(F([[-br, -l - ho * 0.8, 1], [-br * 0.4, -l - ho], [br * 0.5, -l - ho], [br, -l - ho * 0.9, 1], [br + 6, -l], [br, -l + ho * 0.9, 1], [br * 0.4, -l + ho], [-br * 0.5, -l + ho], [-br, -l + ho * 0.8, 1]], A)), { f, rund: 17, lk, ao: 0.45, aoR: 8, glanz: eisen ? 0.8 : 0, win: bogenmass(w) + Math.PI / 2 });
  if (eisen) b.strich(G([[-br * 0.62, -l - ho, 6], [-br * 0.62, -l + ho, 6]], A), hex('#2f353e'), { lk, glanz: 0.5 });
  else for (const x of [-br + 5, br - 5]) b.strich(G([[x, -l - ho * 0.7, 8], [x, -l + ho * 0.7, 8]], A), hex('#d0aa72'), { lk });
  return A(br, -l);
}

/** Pflock im Boden, auf den gehämmert wird; `tief` = Einsinken beim Schlag. */
export function pflock(b: Blatt, [x, hoch]: P2, tief = 0): void {
  const o = -hoch + tief, A: Abb = (u, v) => [x + u, v];
  b.form(kurve(F([[-27, o + 6, 1], [0, o - 4], [27, o + 6, 1], [24, o + hoch * 0.5], [22, 2, 1], [-22, 2, 1], [-25, o + hoch * 0.5]], A)), { f: maserung([hex('#8d6a42'), HOLZ_D], Math.PI / 2, [x, o], 12), rund: 18, ao: 0.4, win: 1.57 });
  b.form(glied(G([[-20, o + 7, 8], [20, o + 7, 8]], A)), { f: hex('#c79f68'), rund: 6, ao: 0.2, win: 0 });
  b.strich(G([[-26, o + 52, 7], [0, o + 57, 8], [26, o + 52, 7]], A), hex('#bda578'), { ao: 0.4, aoR: 7 });
}

/** Reisigbündel wie beim Holzträger im Vorbild: Äste schräg über den Rücken, zwei Stricke. A = Kreuz am Rücken. */
export function buendel(b: Blatt, A: Abb): void {
  const r = zufall(9);
  for (let i = 0; i < 46; i++) {
    const t = r(), u = r(), x = 104 + t * 70, y = 170 + u * 190;
    const zug: Gl[] = [[x - 60 - r() * 60, y + 90 + r() * 30, 5 + r() * 6], [x + 110, y + 14, 7 + r() * 5], [x + 270 + r() * 70, y - 74 - r() * 40, 3]];
    b.strich(G(zug, A), mix3(HOLZ, r() < 0.5 ? HOLZ_D : hex('#a88250'), r() * 0.8), { rund: 7, lk: 0.55 + 0.45 * (1 - u), ao: 0.25, aoR: 6 });
  }
  b.strich(G([[150, 216, 10], [190, 300, 11], [194, 404, 10]], A), hex('#c9b58a'), { ao: 0.4, aoR: 7 }).strich(G([[284, 166, 10], [322, 250, 11], [326, 334, 10]], A), hex('#c9b58a'), { ao: 0.4, aoR: 7 });
}

/** Tragegurt des Bündels über Schulter und Brust. */
export function tragegurt(b: Blatt, R: Abb): void {
  b.strich(G([[366, 262, 11], [452, 326, 12], [430, 436, 10], [350, 470, 9]], R), LEDER, { ao: 0.35, aoR: 7 });
}
