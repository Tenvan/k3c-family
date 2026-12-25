// Gemeinsames der Rohstoffe unter Tage: dunkles Wirtsgestein, Erzgänge, die darin sitzen, und Kristalle mit Licht im Innern.
// Einheit = ein Bildpunkt des Vorbilds (45,3 je Unit), Gehlinie y = 0, nach oben negativ.
import { fbm, glied, hash2, hex, klemme, mix3, zufall, type Bild, type Blatt, type Ebenen, type Gl, type RGB } from '../../core';
import { kippe, lage, stein, type Farbe, type P2 } from '../things/common';
import { Glut } from '../things/glow';
import { brocken, type Brocken } from '../things/rock';

/** Drei Töne eines Stoffs: Grund, Schatten, Licht. */
export type Toene = readonly [grund: RGB, dunkel: RGB, hell: RGB];
export const toene = (g: string, d: string, h: string): Toene => [hex(g), hex(d), hex(h)];

/** Wirtsgestein, dunkler und kühler als die Findlinge daneben: Der Rohstoff darin soll leuchten, nicht der Stein. */
export const FELS = toene('#6b6a70', '#3c3c45', '#96949a');
export const gestein = (seed: number, [g, d, h]: Toene = FELS): Farbe => stein(seed, 0, g, d, h);

/** Brocken in Reihe malen, hinten zuerst: x, y, Breite, Höhe, Flächen, Seed. */
export type Klotz = readonly [x: number, y: number, b: number, h: number, n: number, seed: number];
export function haufen(b: Blatt, liste: readonly Klotz[], f: Toene = FELS, o: Partial<Brocken> = {}): void {
  for (const [x, y, br, h, n, seed] of liste) brocken(b, { x, y, b: br, h, n, seed, f: gestein(seed, f), ...o });
}

/** Abgeschlagene Stücke am Fuß; jedes dritte zeigt den Stoff selbst. */
export function splitter(b: Blatt, n: number, weit: number, seed: number, stoff: Toene, f: Toene = FELS): void {
  for (let i = 0; i < n; i++) {
    const s = hash2(i, seed), x = (hash2(i, seed + 1) * 2 - 1) * weit, erz = i % 3 === 0;
    brocken(b, { x, y: 3.4 + 2.4 * hash2(i, seed + 2), b: 5 + 9 * s, h: 3.6 + 5 * s, n: 10, seed: seed + i, f: gestein(seed + i, erz ? stoff : f), glanz: erz ? 0.6 : 0 });
  }
}

/** Fleckige Farbe eines Stoffs mit hellen Körnern. */
export const korn = ([g, d, h]: Toene, seed: number, weite = 5): Farbe => (x, y) => {
  const n = fbm(x / weite + seed, y / (weite * 0.7), 3, seed) - 0.5, k = klemme((fbm(x / 1.8, y / 1.8, 2, seed + 4) - 0.56) * 5);
  return mix3(mix3(g, n > 0 ? h : d, klemme(Math.abs(n) * 2.8)), h, k * 0.6);
};

/** Gang im Fels: erst die dunkle Kluft, darin der Stoff mit unruhigem Rand und heller Oberkante. */
export function gang(b: Blatt, p: readonly Gl[], stoff: Toene, seed: number, glanz: number): void {
  const r = zufall(seed), dicht: Gl[] = [];
  for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < 4; k++) {
    const t = k / 4, [a, c] = [p[i], p[i + 1]], w = a[2] + (c[2] - a[2]) * t;
    dicht.push([a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t + (r() - 0.5) * w * 0.7, w * (0.68 + 0.62 * r())]);
  }
  dicht.push(p[p.length - 1]);
  const w = Math.atan2(p[p.length - 1][1] - p[0][1], p[p.length - 1][0] - p[0][0]);
  b.strich(dicht.map(([x, y, d]): Gl => [x, y + 0.8, d + 1.6]), hex('#17161b'), { nur: true, lk: 0.35, rund: 3 });
  b.form(glied(dicht, 4), { f: korn(stoff, seed), nur: true, rund: Math.max(...p.map((q) => q[2])) * 0.7, ao: 0, win: w, glanz });
  b.strich(dicht.map(([x, y, d]): Gl => [x, y - d * 0.62, 0.55 + d * 0.06]), stoff[2], { nur: true, a: 0.8, glanz });
}

/** Klumpen, der aus dem Gang ragt. */
export function klumpen(b: Blatt, x: number, y: number, s: number, stoff: Toene, seed: number, glanz: number): void {
  brocken(b, { x, y: y + s * 0.5, b: s * 1.25, h: s, n: 11, seed, f: korn(stoff, seed, 4), glanz, tief: 0.5, ao: 0.7, aoR: 3, grat: 1.4 });
}

/** Kristall: Fuß (x, y), Länge, Breite, Neigung (+ = nach rechts), Seed. */
export type Kristall = readonly [x: number, y: number, l: number, b: number, w: number, seed: number];
/** Farben eines Kristalls: Töne und das Licht im Innern. */
export interface Edelstein { toene: Toene; licht: RGB }

/** Lage eines Kristalls: u quer (−1 … 1), v längs (0 Fuß … 1 Spitze). */
export function kristallform([x, y, l, br, w, seed]: Kristall) {
  const q = lage(x, y, w), e = -0.15 + 0.4 * hash2(seed, 3), zu = 0.86, s1 = 0.72 + 0.1 * hash2(seed, 5), s2 = 0.64 + 0.12 * hash2(seed, 7), sp = (hash2(seed, 9) - 0.5) * 0.5;
  const p = (u: number, v: number): P2 => q.p((u * br) / 2, -v * l);
  return { p, e, zu, s1, s2, sm: Math.min(s1, s2) - 0.05, sp };
}

/** Malt einen Kristall aus zwei Längsflächen und zwei Spitzenflächen, danach das Licht auf seinen Kanten. */
export function kristall(b: Blatt, k: Kristall, { toene: [g, d, h] }: Edelstein): void {
  const { p, e, zu, s1, s2, sm, sp } = kristallform(k), [x, y, l, br, w, seed] = k, spitze = p(sp * zu, 1);
  const c = Math.cos(w), s = Math.sin(w), hoch = (X: number, Y: number) => klemme(((X - x) * s - (Y - y) * c) / l);
  const ton = (a: number): Farbe => (X, Y) => {
    const v = hoch(X, Y), n = fbm(((X - x) * c + (Y - y) * s) / (br * 0.14) + seed, v * 3, 3, seed) - 0.5, wolke = fbm(X / (br * 0.5) + seed, Y / (br * 0.6), 2, seed + 2) - 0.5, t = a + n * 0.4 + wolke * 0.5 + (v - 0.45) * 0.5;
    return mix3(g, t > 0 ? h : d, klemme(Math.abs(t) * 1.5));
  };
  b.form([p(-1, 0), p(-zu, s1), spitze, p(zu, s2), p(1, 0)], { f: ton(0), rund: br * 0.25, ao: 0.6, aoR: br * 0.3, win: w - Math.PI / 2, glanz: 0.7 });
  const seiten: [P2[], number, P2][] = [[[p(-1, 0), p(e, 0), p(e * zu, sm), p(-zu, s1)], -0.25, [-0.75, -0.1]], [[p(e, 0), p(1, 0), p(zu, s2), p(e * zu, sm)], 0.12, [0.7, -0.05]], [[p(-zu, s1), p(e * zu, sm), spitze], 0.35, [-0.45, -0.6]], [[p(e * zu, sm), p(zu, s2), spitze], 0.6, [0.5, -0.55]]];
  for (const [q, a, n] of seiten) {
    b.form(q, { f: ton(a), rund: 1, flach: 0.2, ao: 0, nur: true, win: w - Math.PI / 2, glanz: 0.75 });
    kippe(b, n[0] * c - n[1] * s, n[0] * s + n[1] * c, 0.9);
  }
  const zug = (a: P2, z: P2, dick: number, deck: number) => b.strich([[...a, dick * 0.4], [(a[0] + z[0]) / 2, (a[1] + z[1]) / 2, dick], [...z, dick * 0.4]], h, { nur: true, a: deck, lk: 1.2 });
  const f = Math.min(1, br / 14);
  zug(p(e, 0.05), p(e * zu, sm), 0.6 * f, 0.7);
  zug(p(e * zu, sm), spitze, 0.8 * f, 0.95);
  zug(p(-zu, s1), p(e * zu, sm), 0.55 * f, 0.7);
  zug(p(e * zu, sm), p(zu, s2), 0.55 * f, 0.7);
}

/** Licht im Innern, am hellsten in der Höhe `hoch` (0 Fuß … 1 Spitze). */
export function innenlicht(g: Glut, k: Kristall, { licht }: Edelstein, staerke: number, hoch = 0.34): void {
  const { p, sp } = kristallform(k), br = k[3], a = p(0.05, 0.02), m = p(0.1, 0.42), z = p(sp * 0.6, 0.9);
  g.zug([[...a, br * 0.4], [...m, br * 0.36], [...z, br * 0.1]], (t, rand) => [licht, staerke * (1 - rand) ** 1.2 * Math.exp(-(((t - hoch) / 0.34) ** 2))]);
}

/** Dämpft die Glut überall dort, wo seit `vorher` (Farben des Blatts) etwas darüber gemalt wurde: Fels verdeckt das Licht dahinter. */
export function verdecke(g: Glut, e: Ebenen, b: Blatt, vorher: Float32Array): void {
  const z = g.bild;
  for (let y = 0, i = 0; y < z.h; y++) for (let x = 0; x < z.w; x++, i += 4) {
    const X = Math.floor((x + 0.5 - e.fx - b.ox) * b.S), Y = Math.floor((y + 0.5 - e.fy - b.oy) * b.S), j = (Y * b.w + X) * 3;
    if (X < 0 || Y < 0 || X >= b.w || Y >= b.h) continue;
    const d = Math.abs(b.alb[j] - vorher[j]) + Math.abs(b.alb[j + 1] - vorher[j + 1]) + Math.abs(b.alb[j + 2] - vorher[j + 2]), k = klemme(1.15 - d * 7);
    for (let c = 0; c < 3; c++) z.d[i + c] *= k;
  }
}

/** Legt die Glut `von` auf `g`; so bekommt jede Tiefe ihre eigene Verdeckung. */
export function addiere(g: Glut, von: Bild): void {
  for (let i = 0; i < von.d.length; i++) g.bild.d[i] += von.d[i];
}

/** Lichtpunkte eines Rohstoffs: kleine, ruhige Sterne (x, y, Halbmesser). */
export function glanzpunkte(g: Glut, liste: readonly (readonly [number, number, number])[], c: RGB, k: number): void {
  for (const [x, y, r] of liste) {
    g.schein(x, y, r * 1.5, c, k * 0.45);
    g.zug([[x - r, y, 0.1], [x, y, r * 0.1], [x + r, y, 0.1]], () => [c, k]).zug([[x, y - r * 1.2, 0.1], [x, y, r * 0.1], [x, y + r * 1.2, 0.1]], () => [c, k]);
  }
}

export { Glut };
