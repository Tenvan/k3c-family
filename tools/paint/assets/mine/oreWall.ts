// Erzwand: Felspfeiler vom Boden bis unter die Decke, breite Kupferadern mit Patina laufen hindurch und glimmen im Laternenlicht. Art „körper“.
import { Bild, fbm, glatt, hash2, klemme, mix, mix3, reihe, type Ebenen, type RGB, type Stueck } from '../../core';
import { alsStamm, maleFels } from '../cave/limestone';
import { Relief } from '../cave/relief';
import { familie, FELS, GEH, HALB, halbiert, KUPFER, PATINA } from './common';

/** Ader: Mitte [x ab Fuß, y ab Gehlinie], Neigung, halbe Länge, Dicke. */
type Ader = readonly [x: number, y: number, neig: number, lang: number, dick: number];
interface Pfeiler { oben: number; taille: number; unten: number; schief: number; seed: number; adern: readonly Ader[] }
const PFEILER: readonly Pfeiler[] = [
  { oben: 300, taille: 178, unten: 236, schief: 26, seed: 1721, adern: [[-20, -330, 0.62, 220, 26], [30, -190, 0.5, 230, 34], [-60, -96, 0.38, 170, 20], [70, -440, 0.7, 170, 18]] },
  { oben: 250, taille: 150, unten: 262, schief: -30, seed: 1748, adern: [[10, -270, -0.66, 210, 32], [-30, -130, -0.42, 220, 28], [40, -400, -0.8, 170, 20], [90, -70, -0.3, 120, 16]] },
];
const HOCH = GEH + 40, UNTEN = 10;

/** Kupfer an einer Stelle, 0 Fels bis 1 blanker Kern; die Ader franst aus und verzweigt sich in Fäden. */
function kupfer(q: Pfeiler, u: number, v: number): number {
  let a = 0;
  for (const [i, [ax, ay, n, lang, dick]] of q.adern.entries()) {
    const x = u - ax, weg = y0(x, n, q.seed + i * 7, v), d = Math.abs(v - ay - weg), breit = dick * (0.35 + 1.1 * fbm(x / 34, i + 3, 3, q.seed + 20 + i)) * glatt(lang, lang * 0.35, Math.abs(x));
    if (breit > 1) a = Math.max(a, 1 - d / breit);
    const faden = Math.abs(v - ay - weg * 0.4 - x * n * 0.5 - (fbm(x / 18, i, 3, q.seed + 40) - 0.5) * 90);
    a = Math.max(a, (0.7 - faden / 7) * glatt(lang * 0.8, lang * 0.3, Math.abs(x)));
  }
  return klemme(a * 1.15 + (fbm(u / 9, v / 9, 3, q.seed + 60) - 0.5) * 0.7 * glatt(0.02, 0.3, a));
}
const y0 = (x: number, n: number, s: number, v: number): number => x * n + (fbm(x / 46, v / 90, 4, s) - 0.5) * 84;

/** Farbe: Fels, am Rand der Ader Patina, innen Kupfer. */
const farbe = (t: number, a: number): RGB => mix3(mix3(reihe(FELS, 0.14 + t * 1.2), reihe(PATINA, 0.12 + t * 0.95), glatt(0.05, 0.22, a) * 0.85), reihe(KUPFER, 0.2 + t * 1.05), glatt(0.26, 0.5, a));

function erzwand(q: Pfeiler): Ebenen {
  const w = Math.max(q.oben, q.unten) * 2 + 80, m = w / 2, h = HOCH + UNTEN, R = new Relief(w, h, -HOCH);
  R.masse((x, y) => {
    const t = klemme(-y / HOCH), b = t < 0.42 ? mix(q.unten, q.taille, glatt(0, 0.42, t)) : mix(q.taille, q.oben, glatt(0.42, 1, t));
    return Math.min(b - Math.abs(x - m - q.schief * Math.sin(t * 3)) + (fbm(x / 60, y / 54, 4, q.seed) - 0.5) * 92, UNTEN - y);
  }, { rund: 40, amp: 30, sx: 150, sy: 120, seed: q.seed + 1, fac: 0.8, gross: 30, k: 6 });
  const n = w * h, ny = new Float32Array(n), licht = new Float32Array(n), erz = new Float32Array(n);
  const b = maleFels(R, { seed: q.seed + 2, moos: 0, strich: 0.8, form: 0.4, fuge: 0.35, dunkel: (_x, y) => 1.08 - 0.4 * glatt(-HOCH * 0.7, -HOCH, y), werte: (s) => {
    const i = (Math.floor(s.y) + HOCH) * w + Math.floor(s.x);
    [ny[i], licht[i], erz[i]] = [s.ny, klemme(0.62 + 0.38 * s.ao), kupfer(q, s.x - m, s.y)];
    return alsStamm({ ...s, moos: 0 });
  } }).ebene();
  return halbiert({ ...gefaerbt(b, ny, licht, erz), fx: m, fy: HOCH });
}

/** Tonwerte zu voller Farbe mit Normalen; blankes Kupfer glimmt schwach und trägt einzelne Funken. */
function gefaerbt(b: Bild, ny: Float32Array, licht: Float32Array, erz: Float32Array): Pick<Ebenen, 'farbe' | 'normal' | 'glut'> {
  const f = new Bild(b.w, b.h), normal = new Bild(b.w, b.h), glut = new Bild(b.w, b.h);
  for (let i = 0; i < ny.length; i++) {
    const n = i * 4, a = b.d[n + 3];
    if (a <= 0) continue;
    const t = b.d[n] / a, c = farbe(t, erz[i]), q = [b.d[n + 1] / a, 0.5 + 0.5 * ny[i], 0.5 * licht[i]], kern = glatt(0.45, 0.95, erz[i]) * klemme(t * 1.6);
    const g = kern * 0.42 + (hash2(i % b.w >> 1, Math.floor(i / b.w) >> 1, 7) > 0.985 ? kern * 0.8 : 0);
    for (let k = 0; k < 3; k++) [f.d[n + k], normal.d[n + k], glut.d[n + k]] = [c[k] * a, q[k] * a, KUPFER[4][k] * g * a * (k ? 0.75 : 1)];
    f.d[n + 3] = normal.d[n + 3] = a;
    glut.d[n + 3] = g * a;
  }
  return { farbe: f, normal, glut };
}

export const erzwaende: Stueck[] = familie('erzwand', PFEILER, erzwand, { masstab: HALB });
