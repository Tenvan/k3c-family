// Feuer aus Pinselstrichen fürs Glutbild: feste Zungen als Körper, darüber aufsteigende Striche, abreißende Flämmchen und Funken.
// Alles hängt nur von t = 0..1 ab und läuft ohne Naht im Kreis; Maße in Bildpunkten des Zielbilds `g`, y zeigt nach unten.
import { Bild, glatt, hash2, klemme, mix, reihe, strich, weich, zug, type RGB } from '../../../core';

const TAU = Math.PI * 2;
/** Schwingung mit ganzer Umlaufzahl `n`, damit die Schleife schließt. */
export const kreis = (t: number, n: number, phase: number) => Math.sin(TAU * (t * n + phase));

/** Farben des Feuers von der Asche bis zum weißen Kern. */
export const FEUER: RGB[] = [[0.2, 0.03, 0.01], [0.62, 0.13, 0.03], [0.98, 0.34, 0.07], [1, 0.58, 0.14], [1, 0.82, 0.34], [1, 0.96, 0.74]];
export const feuerton = (hitze: number): RGB => reihe(FEUER, klemme(hitze));

/** Lage und Maß einer Flamme: Fußpunkt, Höhe, halbe Breite; `zungen` je Lage, `unruhe` 0..1. */
export interface Feuer { x: number; y: number; h: number; b: number; seed: number; zungen?: number; unruhe?: number }

/** Lagen vom roten Rand zum hellen Kern: Hitze unten und oben, Höhe und Breite gegen das Ganze. */
const LAGEN = [[0.36, 0.2, 1, 1], [0.52, 0.36, 0.84, 0.82], [0.7, 0.52, 0.62, 0.62], [0.92, 0.72, 0.4, 0.42]] as const;

/** Seitliche Welle, die in der Flamme nach oben läuft; u = Höhe 0 (Fuß) bis 1 (Spitze). */
function schwung(f: Feuer, t: number, u: number, phase: number): number {
  const k = (f.unruhe ?? 1) * f.h * 0.085 * u;
  return (kreis(t, 2, phase - u * 0.55) + 0.6 * kreis(t, 3, phase * 2 + 0.3 - u * 0.9)) * k;
}

/** Umriss der Flamme: unten schmal, bei einem Viertel der Höhe am breitesten, oben offen. */
const bauch = (u: number) => (0.7 + 0.42 * glatt(0, 0.26, u)) * (1 - 0.44 * glatt(0.2, 1, u));

/** Eine Zunge: spitz zulaufender Zug, der sich reckt und duckt. */
function zunge(g: Bild, f: Feuer, t: number, i: number, lage: (typeof LAGEN)[number]): void {
  const n = f.zungen ?? 7, id = f.seed * 97 + i, s = klemme(((i % n) + 0.5) / n + (hash2(id, 1) - 0.5) * 0.2) * 2 - 1, [unten, oben, hoch, breit] = lage;
  const puls = 0.5 + 0.5 * kreis(t, 2 + Math.floor(hash2(i % n, 2, f.seed) * 3), hash2(i % n, 3, f.seed)), h = f.h * hoch * (1 - Math.abs(s) ** 1.4 * 0.5) * (0.5 + 0.5 * puls);
  const X = s * f.b * breit, w = f.b * breit * (1.7 / n + 0.06 - 0.1 * Math.abs(s)), phase = hash2(i % n, 4, f.seed) * 0.5, fuss = f.y - s * s * f.h * 0.07, knoten: [number, number, number][] = [];
  for (let k = 0; k <= 8; k++) {
    const u = k / 8;
    knoten.push([f.x + X * bauch(u) + schwung(f, t, u, phase), fuss - h * u, w * (1 - u) ** 0.8 * (0.62 + 1.5 * u * (1 - u)) + 0.15]);
  }
  zug(g, knoten, (u) => feuerton(mix(unten, oben, u)), 0.8);
}

/** Aufsteigende Striche: laufen in der Flamme hoch, werden kühler und dünner. */
function lauf(g: Bild, f: Feuer, t: number, n: number): void {
  for (let i = 0; i < n; i++) {
    const id = f.seed * 131 + i, u = hash2(id, 5) * 2 - 1, p = (t * (1 + Math.floor(hash2(id, 6) * 2)) + hash2(id, 7)) % 1, h = f.h * (1 - Math.abs(u) ** 1.7 * 0.55) * (0.72 + 0.42 * hash2(id, 8));
    const x = f.x + u * f.b * 0.84 * bauch(p) + schwung(f, t, p, 0.15), y = f.y - u * u * f.h * 0.07 - h * (0.03 + 0.97 * p), hitze = 0.98 - p * 0.62 - Math.abs(u) * 0.24, a = glatt(0, 0.1, p) * (1 - p) ** 0.7;
    const dx = schwung(f, t, p + 0.1, 0.15) - schwung(f, t, p, 0.15) - u * f.b * 0.09;
    strich(g, x, y, Math.atan2(-h * 0.1, dx), f.h * (0.13 + 0.07 * hash2(id, 9)) * (1 - 0.4 * p), (f.b / (f.zungen ?? 7)) * (0.85 + 0.5 * hash2(id, 10)) * (1 - 0.55 * p) + 0.3, feuerton(hitze), a * 0.9, id, { form: 1, var: 0.2, kr: (hash2(id, 11) - 0.5) * 0.7 });
  }
}

/** Flämmchen, die oben abreißen: schmale Züge, die mit der Welle steigen und vergehen. */
function fetzen(g: Bild, f: Feuer, t: number, n: number): void {
  for (let i = 0; i < n; i++) {
    const id = f.seed * 173 + i, p = (t + (i + 0.5 * hash2(id, 12)) / n) % 1, seite = (hash2(id, 13) - 0.5) * f.b * 0.8, lang = f.h * 0.2 * (1 - 0.55 * p), a = glatt(0, 0.2, p) * glatt(0.9, 0.35, p);
    const ort = (u: number): [number, number] => [f.x + seite + schwung(f, t, 0.8 + 0.5 * p + u * 0.2, 0.1), f.y - f.h * (0.66 + 0.55 * p) - lang * u];
    const knoten = [0, 0.33, 0.66, 1].map((u): [number, number, number] => [...ort(u), f.b * 0.085 * (1 - 0.5 * p) * Math.sin(Math.PI * (0.12 + 0.86 * u)) + 0.1]);
    zug(g, knoten, (u) => feuerton(0.6 - 0.28 * p - 0.12 * u), a * 0.8);
  }
}

/** Ganze Flamme. */
export function flamme(g: Bild, f: Feuer, t: number): void {
  const n = f.zungen ?? 7;
  LAGEN.forEach((lage, l) => {
    for (let i = 0; i < n; i++) zunge(g, f, t, l * n + i, lage);
  });
  lauf(g, f, t, n * 5);
  fetzen(g, f, t, 3);
}

/** Funken über dem Feuer: steigen, treiben mit dem Wind nach rechts, flackern und verlöschen. `h` Steighöhe, `b` Streuung. */
export function funken(g: Bild, o: { x: number; y: number; h: number; b: number; n: number; seed: number; dick?: number }, t: number): void {
  for (let i = 0; i < o.n; i++) {
    const id = o.seed * 211 + i, p = (t + hash2(id, 21)) % 1, hoch = o.h * (0.35 + 0.65 * hash2(id, 22)), s = (o.dick ?? 1) * (0.55 + 0.6 * hash2(id, 23)) * (1 - 0.55 * p);
    const wind = (q: number) => (hash2(id, 24) - 0.42) * o.b * (0.3 + q) + q * q * o.b * 0.5 + Math.sin(q * (5 + 4 * hash2(id, 25)) + id) * o.b * 0.14 * q;
    const x = o.x + wind(p), y = o.y - hoch * p ** 0.86, dx = wind(p + 0.03) - wind(p), dy = -hoch * ((p + 0.03) ** 0.86 - p ** 0.86), flackern = 0.7 + 0.3 * kreis(t, 4 + (i % 3), hash2(id, 26));
    strich(g, x, y, Math.atan2(dy, dx), s * 2.3, s, feuerton(0.86 - 0.42 * p), glatt(0, 0.06, p) * (1 - p) ** 0.75 * flackern, id, { form: 2, var: 0 });
  }
}

/** Glühende Kohlen: kleine Striche, die in ihrem Platz atmen. */
export function kohlenglut(g: Bild, o: { x: number; y: number; b: number; h: number; n: number; seed: number; k?: number }, t: number): void {
  for (let i = 0; i < o.n; i++) {
    const id = o.seed * 251 + i, u = hash2(id, 31) + hash2(id, 32) - 1, v = hash2(id, 33) - 0.5, atem = 0.72 + 0.28 * kreis(t, 1 + (i % 3), hash2(id, 34));
    const hitze = (0.78 - 0.42 * Math.abs(u) - 0.25 * Math.abs(v)) * atem;
    strich(g, o.x + u * o.b, o.y + v * o.h, (hash2(id, 35) - 0.5) * 1.4, o.b * (0.05 + 0.07 * hash2(id, 36)), o.h * (0.07 + 0.09 * hash2(id, 37)), feuerton(hitze), (o.k ?? 1) * atem, id, { trocken: 0.8 });
  }
}

/** Weicher Lichthof einer Flamme, vom Pinsel leicht zerfasert; wird addiert. */
export function lichthof(g: Bild, x: number, y: number, r: number, f: RGB, k: number): void {
  for (let j = Math.max(0, Math.floor(y - r)); j < Math.min(g.h, y + r); j++) for (let i = Math.max(0, Math.floor(x - r)); i < Math.min(g.w, x + r); i++) {
    const d = Math.hypot(i + 0.5 - x, j + 0.5 - y) / r;
    if (d >= 1) continue;
    const a = (1 - d) ** 2.6 * k * (0.86 + 0.28 * hash2(i >> 1, j >> 1, 7)), z = (j * g.w + i) * 4;
    for (let c = 0; c < 3; c++) g.d[z + c] += f[c] * a;
  }
}

/** Ruß hinter der Flamme fürs Farbbild: weicher, dunkler Umriss, damit das Feuer auch am hellen Tag satt steht. */
export function russ(glut: Bild, breite: number, deck = 0.72): Bild {
  const z = new Bild(glut.w, glut.h);
  for (let i = 0; i < z.d.length; i += 4) z.d[i + 3] = klemme(Math.max(glut.d[i], glut.d[i + 1]) * 1.25);
  const w = weich(z, breite);
  for (let i = 0; i < w.d.length; i += 4) {
    const a = klemme(w.d[i + 3] * 1.15) * deck;
    [w.d[i], w.d[i + 1], w.d[i + 2], w.d[i + 3]] = [0.12 * a, 0.055 * a, 0.035 * a, a];
  }
  return w;
}
