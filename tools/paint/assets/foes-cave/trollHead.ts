// Kopf des Höhlentrolls: hängt tief vor den Schultern, Brauenwulst, Hakennase, schwerer Unterkiefer mit Hauern. K = Kopfkreuz: x zur Nase, y nach unten.
import { glied, hex, kurve, mix3, zufall, type Gl, type Pt } from '../../core';
import type { Fellblatt } from '../foes/fur';
import type { Glut } from '../foes/glow';
import { F, G, kreuz, type Abb, type P2 } from '../foes/rig';
import { zottel } from '../foes/shag';
import { MAGENTA } from '../foes/tones';
import { aufrauen, falte, HAUT, HAUT_D, HAUT_H, HAUT_T, hautstellen, MOOS_D, moos, NASE, rauh, warze } from './trollSkin';

const HOHL = hex('#120d12');
const ZAHN = hex('#e6dcb6');
const GELENK: [number, number] = [-100, 40];

export function ohr(b: Fellblatt, K: Abb, fern: boolean, w: number): void {
  const A = kreuz(K(fern ? -30 : -112, fern ? -140 : -92), w * (fern ? 0.8 : 1)), s = fern ? 0.8 : 1, Q: Abb = (x, y) => A(x * s, y * s), lk = fern ? 0.55 : 0.95;
  b.form(kurve(F([[34, 20], [-10, -36], [-72, -84], [-128, -92, 1], [-116, -40], [-84, 2], [-90, 22, 1], [-40, 52], [20, 56]], Q)), { f: rauh(A(0, 0), mix3(HAUT, HAUT_D, 0.3), HAUT_T, 40), rund: 17, lk, ao: 0.5 });
  if (fern) return;
  b.form(kurve(F([[12, 14], [-26, -26], [-104, -78, 1], [-64, -12], [-20, 30]], Q)), { f: hex('#5a4446'), rund: 12, lk: 0.7, ao: 0 });
  b.strich(G([[-100, 14, 6], [-104, 32, 7], [-92, 42, 6], [-82, 28, 5]], Q), hex('#b08a4e'), { glanz: 1.1 });
}

/** Unterkiefer mit Moosbart und Hauern; J dreht sich um das Kiefergelenk. */
function kiefer(b: Fellblatt, J: Abb, r: () => number, weh: number): void {
  for (let i = 0; i < 16; i++) zottel(b, { ort: J(-70 + i * 15, 150 + 14 * Math.sin(i * 0.4)), w: -8 - weh * 1.6 + (r() - 0.5) * 30, l: 40 + r() * 50, b: 11, f: moos(r, 0.35), lk: 0.85, bieg: -weh * 1.8 });
  b.form(kurve(F([[-120, 10], [-120, 100], [-64, 160], [28, 184], [124, 168], [174, 124], [186, 72, 1], [136, 64], [50, 68], [-30, 44]], J)), { f: rauh(J(0, 0), HAUT, HAUT_D, 50), rund: 38, ao: 0.55, win: 0.2, lk: 0.95 });
  aufrauen(b, J(0, 0));
  hautstellen(b, r, { n: 9, ort: (u, v) => J(-60 + u * 200, 92 + v * 66), quer: 0.1, lk: 0.95, glatt: true });
  falte(b, G([[100, 146, 5], [30, 160, 7], [-50, 138, 4]], J), 0.8);
}

function hauer(b: Fellblatt, J: Abb): void {
  for (const [x, y, h, n, w] of [[140, 90, 62, 8, 14], [54, 104, 98, -10, 18], [-16, 112, 46, -4, 12]]) {
    b.form(kurve(F([[x + w, y + 8, 1], [x + w - n * 0.2, y - h * 0.5], [x + n, y - h, 1], [x - w * 0.7 + n * 0.4, y - h * 0.45], [x - w, y + 8, 1]], J)), { f: (X, Y) => mix3(ZAHN, hex('#a08c62'), (Math.sin(X * 0.09) * Math.sin(Y * 0.11) + 1) * 0.3), rund: 10, ao: 0.55, glanz: 0.5, win: 1.5 });
    b.form(glied(G([[x - w, y + 10, 9], [x + w, y + 8, 9]], J)), { f: mix3(HAUT_D, NASE, 0.4), rund: 8, ao: 0.4, aoR: 6 });
  }
}

/** Oberkopf mit Brauen, Augenhöhlen, Nase und Falten. */
function oberkopf(b: Fellblatt, K: Abb, r: () => number): void {
  const m = K(0, 0), haut = rauh(m, HAUT, HAUT_D, 60), form = (p: Pt[], f: typeof haut | typeof HOHL, rund: number, ao: number, lk = 1) => b.form(kurve(F(p, K)), { f, rund, ao, lk, win: 0.4 });
  const linie = (p: Gl[], k: number) => falte(b, G(p, K), k);
  form([[-124, -90], [-76, -154], [-10, -168], [64, -148], [114, -108], [140, -78, 1], [122, -46], [138, 0], [160, 50], [138, 72], [70, 76], [-2, 80], [-70, 106], [-118, 60], [-136, -20]], haut, 50, 0.6);
  aufrauen(b, m);
  hautstellen(b, r, { n: 13, ort: (u, v) => K(-104 + u * 120, -130 + v * 180), quer: 0.7, lk: 1 });
  b.haar(G([[162, 72, 5], [100, 78, 8], [22, 84, 9], [-40, 106, 8], [-76, 138, 4]], K), HOHL, HOHL, { lk: 0.4, nk: 0.2 });
  form([[112, -60], [70, -74], [30, -58], [46, -22], [94, -20]], HOHL, 10, 0.3, 0.45);
  form([[128, -58], [150, -52], [150, -28], [132, -24]], HOHL, 8, 0.2, 0.45);
  form([[158, -82], [100, -116], [22, -110], [-26, -72], [0, -50], [62, -66], [118, -50], [160, -58]], haut, 17, 0.7);
  linie([[8, -128, 4], [-34, -110, 6], [-72, -78, 3]], 0.8);
  linie([[46, -4, 4], [-2, 10, 7], [-40, 52, 4]], 0.9);
  linie([[24, -32, 3], [-22, -26, 6], [-58, -4, 3]], 0.7);
  form([[104, -40], [150, -30], [192, 4], [214, 52], [198, 92], [166, 94], [146, 64], [104, 32], [88, -14]], rauh(m, mix3(HAUT_H, HAUT, 0.2), NASE, 40), 24, 0.6);
  form([[174, 70], [154, 58], [144, 70], [160, 84]], HOHL, 5, 0);
}

/** Augen im Kopfkreuz, nah und fern: schmale Schlitze unter der Braue. `l` halbe Länge, `b` halbe Dicke, `hof` Radius des Scheins. */
const AUGEN = [{ u: 74, v: -43, l: 23, b: 6.5, hof: 50 }, { u: 141, v: -44, l: 10, b: 4, hof: 26 }];
export function augen(l: Glut, K: Abb, wach: number): void {
  if (wach > 0.01) for (const a of AUGEN) {
    const p = (t: number): P2 => K(a.u + t * a.l, a.v + 5 * t * t - 3 * t);
    l.schein(K(a.u, a.v), a.hof, MAGENTA, 0.5 * wach);
    l.zug([[...p(-1), a.b * 0.4], [...p(-0.2), a.b], [...p(0.5), a.b * 0.9], [...p(1), a.b * 0.3]], (_t, rand) => [mix3([1.15, 0.86, 1.1], MAGENTA, rand * 0.7), wach]);
  }
}

/** `weh` lässt den Moosbart nachschwingen. */
export function kopf(b: Fellblatt, K: Abb, maul: number, weh: number): void {
  const r = zufall(65), g = kreuz(GELENK, maul * 24), J: Abb = (x, y) => K(...g(x - GELENK[0], y - GELENK[1]));
  // Dunkler Rachen mit kleinen oberen Zähnen
  b.form(kurve([...F([[-80, 60], [40, 60], [150, 56]], K), ...F([[172, 80], [60, 90], [-70, 80]], J)]), { f: hex('#2a0f16'), rund: 14, ao: 0, lk: 0.45 });
  kiefer(b, J, r, weh);
  oberkopf(b, K, r);
  for (const x of [28, 92, 122]) b.haar(G([[x, 74, 9], [x + 2, 74 + 22 * Math.min(1, maul * 2 + 0.3), 1]], K), ZAHN, ZAHN, { fein: 0.6 });
  hauer(b, J);
  for (const [x, y, s] of [[168, 2, 10], [138, 26, 7], [-64, -14, 10], [48, -142, 9], [-44, 66, 8]]) warze(b, K(x, y), s);
  // Moosschopf im Nacken
  for (let i = 0; i < 22; i++) zottel(b, { ort: K(-130 + r() * 90, -140 + r() * 50), w: -60 + r() * 50, l: 34 + r() * 46, b: 11, f: r() < 0.3 ? MOOS_D : moos(r), lk: 0.95 });
}
