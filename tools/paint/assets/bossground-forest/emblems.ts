// Zeichen auf dem großen Tipi: Schädelmaske mit Geweih, Hände, Sonne, Mond und die Jagd. Gemalt mit Erdfarben, die der Krümmung folgen.
import { glied, hex, kurve, type Gl, type Pt, type RGB } from '../../core';
import type { Bau } from '../shared/build/sheet';
import { bemalt, haeute, halbe, ort, type Kegel, type Lage } from './cone';

const ROT = hex('#8e2f22'), SCHWARZ = hex('#241a18'), CREME = hex('#dfcda4'), OCKER = hex('#c98a3a');

/** Zeichenfläche auf der Haut: Punkte um `m`, x nach rechts, y nach unten, in Bildpunkten. */
function flaeche(b: Bau, k: Kegel, m: Lage, s: number, neig = 0) {
  const grund = haeute(k), c = Math.cos(neig) * s, q = Math.sin(neig) * s;
  const p = (x: number, y: number): [number, number] => ort(k, [m[0] + (x * c - y * q) / (halbe(k, m[1]) * Math.max(0.35, Math.cos(m[0]))), m[1] - (x * q + y * c) / k.hoch]);
  const male = (l: [number, number][], f: RGB, a: number) => b.platte(l, { f: bemalt(grund, f, a, k.seed + 3), hoch: 0, fuge: 0, r: 0.4 });
  return {
    form: (pts: Pt[], f: RGB, a = 0.9) => male(kurve(pts.map(([x, y, e]): Pt => [...p(x, y), e])), f, a),
    zug: (pts: Gl[], f: RGB, a = 0.9) => male(glied(pts.map(([x, y, d]): Gl => [...p(x, y), d * s])), f, a),
  };
}

/** Die große Pranke im Strahlenkranz, das Zeichen des Häuptlings. */
export function pranke(b: Bau, k: Kegel, m: Lage, s: number): void {
  const z = flaeche(b, k, m, s, 0.08);
  for (let i = 0; i < 20; i++) {
    const w = (i / 20) * Math.PI * 2, c = Math.cos(w), q = Math.sin(w);
    z.zug([[c * 66, q * 66 - 4, 3.4], [c * (i % 2 ? 78 : 88), q * (i % 2 ? 78 : 88) - 4, 0.8]], i % 2 ? SCHWARZ : OCKER);
  }
  const kreis = (r: number): Pt[] => Array.from({ length: 16 }, (_v, i): Pt => [Math.cos(i * 0.3927) * r, Math.sin(i * 0.3927) * r - 4]);
  z.form(kreis(62), SCHWARZ);
  z.form(kreis(57), CREME, 0.92);
  z.form([[-25, 22], [-21, 2], [0, -8], [21, 2], [26, 22], [13, 36], [0, 30], [-13, 36]], ROT, 0.95);
  for (const [x, y, d, w] of [[-31, -8, 7.4, -0.5], [-15, -24, 8.4, -0.2], [5, -28, 8.6, 0.08], [24, -19, 8, 0.35], [36, 1, 6.6, 0.7]]) {
    z.zug([[x, y, d], [x + Math.sin(w) * 5, y - 5, d * 0.9]], ROT, 0.95);
    z.zug([[x + Math.sin(w) * 11, y - 13, 2.6], [x + Math.sin(w) * 19, y - 25, 0.7]], SCHWARZ);
  }
}

function hand(z: ReturnType<typeof flaeche>, x: number, y: number, f: RGB): void {
  z.form([[x - 6, y + 7], [x - 7, y - 3], [x + 6, y - 4], [x + 7, y + 6], [x, y + 11]], f, 0.8);
  for (let i = 0; i < 4; i++) z.zug([[x - 5 + i * 3.6, y - 2, 1.7], [x - 7.5 + i * 5, y - 14 - (i % 3 ? 3 : 0), 1.4]], f, 0.8);
  z.zug([[x + 6, y + 3, 1.8], [x + 14, y - 3, 1.4]], f, 0.8);
}

/** Läufer mit Speer hinter einem Hirsch, als Strichfiguren. */
function jagd(z: ReturnType<typeof flaeche>, f: RGB): void {
  z.zug([[8, 0, 4.4], [24, 0, 5], [38, -2, 4]], f);
  for (const x of [9, 14, 31, 36]) z.zug([[x, 2, 1.8], [x + (x < 20 ? -4 : 5), 11, 1.4], [x + (x < 20 ? -7 : 4), 19, 0.9]], f);
  z.zug([[37, -3, 3], [44, -13, 2.4], [52, -14, 1.8]], f);
  z.zug([[44, -15, 1], [40, -26, 0.9], [46, -34, 0.5]], f);
  z.zug([[46, -15, 1], [51, -25, 0.9], [59, -28, 0.5]], f);
  z.zug([[-26, -9, 2.8], [-29, 3, 2.4]], f);
  z.zug([[-25, -15, 3], [-24.6, -14.6, 3]], f);
  z.zug([[-29, 3, 1.7], [-20, 9, 1.4], [-22, 18, 0.9]], f);
  z.zug([[-29, 3, 1.7], [-38, 10, 1.4], [-44, 13, 0.9]], f);
  z.zug([[-26, -8, 1.4], [-15, -7, 1]], f);
  z.zug([[-40, -2, 0.7], [-2, -11, 0.7]], f);
}

/** Sonne, Mond, Hände und Jagd auf der übrigen Haut. */
export function tierkreis(b: Bau, k: Kegel): void {
  const hoch = flaeche(b, k, [-0.42, 0.6], 1), rechts = flaeche(b, k, [0.98, 0.3], 1.05), links = flaeche(b, k, [-1.1, 0.27], 0.9);
  hoch.form([[-11, 0], [0, -11], [11, 0], [0, 11]], OCKER);
  hoch.form([[-6, 0], [0, -6], [6, 0], [0, 6]], ROT);
  for (let i = 0; i < 10; i++) hoch.zug([[Math.cos(i * 0.628) * 14, Math.sin(i * 0.628) * 14, 1.5], [Math.cos(i * 0.628) * 21, Math.sin(i * 0.628) * 21, 0.7]], OCKER);
  jagd(rechts, SCHWARZ);
  hand(links, -4, 0, ROT);
  hand(links, 20, -26, OCKER);
}
