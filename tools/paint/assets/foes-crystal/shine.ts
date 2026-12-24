// Licht aus dem Kristall: glühende Herzsteine mit Facetten, haarfeine Risse und ihr Widerschein auf den Flächen ringsum.
import { fbm, hash2, hex, klemme, mix, mix3, zufall, type Bild, type Gl, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import type { Glut } from '../foes/glow';
import { TAU, type P2 } from '../foes/rig';
import { MAGENTA, VIOLETT, WEISSGLUT } from '../foes/tones';

const KERBE: RGB = [0.05, 0.03, 0.09];
const FASSUNG = hex('#1a1030');
const STEIN = hex('#b0418f');

/** Herzstein: Umriss in Umlauf und die Spitze, auf die seine Schliffe zulaufen. */
export interface Herz { rand: P2[]; mitte: P2 }
/** Raute mit halber Breite und Höhe um `ort`, in der Lage w (Bogenmaß) des Körpers. */
export function raute([x, y]: P2, b: number, h: number, w: number): Herz {
  const c = Math.cos(w), s = Math.sin(w), an = (u: number, v: number): P2 => [x + u * c - v * s, y + u * s + v * c];
  return { rand: [an(0, -h), an(b * 0.9, -h * 0.18), an(b * 0.55, h * 0.5), an(-b * 0.08, h), an(-b, h * 0.1), an(-b * 0.62, -h * 0.45)], mitte: an(-b * 0.12, -h * 0.12) };
}

/** Grund des Herzsteins auf dem Blatt: dunkle Fassung, darin der Stein ohne Licht. */
export function fassung(b: Fellblatt, h: Herz, lk = 1): void {
  const gross = (k: number) => h.rand.map(([x, y]): P2 => [h.mitte[0] + (x - h.mitte[0]) * k, h.mitte[1] + (y - h.mitte[1]) * k]);
  b.feinform(gross(1.28), { f: FASSUNG, rund: 8, ao: 0.5, aoR: 10, lk: 0.6 * lk }, 0.9);
  b.feinform(gross(1), { f: STEIN, rund: 16, ao: 0, lk, glanz: 0.9 }, 0.9);
}

/** Füllt ein Dreieck auf dem Glutbild. */
function dreieck(l: Glut, p: P2[], f: RGB, k: number): void {
  const z = l.e.glut as Bild, q = p.map(([x, y]): P2 => [l.e.fx + x * l.f, l.e.fy + y * l.f]), F = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]), s = Math.sign(F);
  if (Math.abs(F) < 0.05) return;
  const xs = q.map((v) => v[0]), ys = q.map((v) => v[1]);
  for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(z.h - 1, Math.max(...ys)); y++) for (let x = Math.max(0, Math.floor(Math.min(...xs))); x <= Math.min(z.w - 1, Math.max(...xs)); x++) {
    let m = 1;
    for (let i = 0; i < 3; i++) {
      const a = q[i], c = q[(i + 1) % 3], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
      m = Math.min(m, (((c[0] - a[0]) * (y + 0.5 - a[1]) - (c[1] - a[1]) * (x + 0.5 - a[0])) / L) * s + 0.5);
    }
    if (m > 0) for (let c = 0; c < 3; c++) z.d[(y * z.w + x) * 4 + c] += f[c] * k * m;
  }
}

/** Augenschlitz mit knappem Hof: Auf dem kleinen Kristallkopf sollen die Schliffe daneben zu sehen bleiben. Länge und Dicke sind halbe Maße. */
export function schlitz(l: Glut, a: { ort: P2; win: number; l: number; b: number; k: number }): void {
  const z = l.e.glut as Bild, c = Math.cos(a.win), s = Math.sin(a.win), L = Math.max(1.35, a.l * l.f), B = Math.max(0.75, a.b * l.f), cx = l.e.fx + a.ort[0] * l.f, cy = l.e.fy + a.ort[1] * l.f, R = L * 2.1 + 1.5;
  if (a.k < 0.01) return;
  for (let y = Math.max(0, Math.floor(cy - R)); y < Math.min(z.h, cy + R); y++) for (let x = Math.max(0, Math.floor(cx - R)); x < Math.min(z.w, cx + R); x++) {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, u = (dx * c + dy * s) / L, v = (-dx * s + dy * c) / B, i = (y * z.w + x) * 4;
    const kern = Math.abs(u) < 1 ? klemme((Math.sqrt(1 - u * u) - Math.abs(v)) * B + 0.5) : 0, hof = 0.5 * Math.exp(-((u / 1.25) ** 2 + (v / 2) ** 2)) + 0.16 * klemme(1 - Math.hypot(dx, dy) / R) ** 2;
    for (let q = 0; q < 3; q++) z.d[i + q] += (MAGENTA[q] * hof + [1.2, 0.86, 1.1][q] * kern) * a.k;
  }
}

/** Der Herzstein glüht: Jeder Schliff hat seine eigene Helligkeit, die mit der Phase wandert. */
export function herzglut(l: Glut, h: Herz, k: number, ph: number, seed = 3): void {
  if (k < 0.01) return;
  const hoch = Math.max(...h.rand.map((p) => Math.hypot(p[0] - h.mitte[0], p[1] - h.mitte[1])));
  h.rand.forEach((a, i) => {
    const hell = klemme(0.2 + 0.7 * hash2(i, seed, 8) + 0.18 * Math.sin(TAU * (ph + i / h.rand.length)));
    dreieck(l, [a, h.rand[(i + 1) % h.rand.length], h.mitte], mix3(mix3(VIOLETT, MAGENTA, 0.75), WEISSGLUT, hell), k * mix(0.62, 0.95, hell));
  });
  l.schein(h.mitte, hoch * 3.4, MAGENTA, 0.3 * k, 2.6);
}

/** Bricht einen groben Zug in Zacken: von haarfein bis klaffend. `w` = größte halbe Breite. */
export function bruch(zug: P2[], w: number, seed: number): Gl[] {
  const r = zufall(seed * 37 + 3);
  let p = zug;
  for (let n = 0; n < 2; n++) {
    const q: P2[] = [p[0]];
    for (let i = 1; i < p.length; i++) {
      const [a, b] = p[i - 1], [c, d] = p[i], j = (r() - 0.5) * 0.4;
      q.push([(a + c) / 2 - (d - b) * j, (b + d) / 2 + (c - a) * j], [c, d]);
    }
    p = q;
  }
  return p.map(([x, y], i) => [x, y, w * (1 - 0.9 * (i / (p.length - 1))) * (0.5 + 0.8 * r())]);
}
export function kerbe(b: Fellblatt, p: Gl[]): void {
  b.haar(p.map(([x, y, w]) => [x, y, w * 1.4 + 5]), KERBE, KERBE, { deck: 0.8, lk: 0.6, nk: 0.2, fein: 0.9 });
}
/** Glut im Riss: außen violett, innen Magenta, weiß nur an der breiten Wurzel. */
export function rissglut(l: Glut, p: Gl[], k: number): void {
  if (k < 0.01) return;
  l.zug(p.map(([x, y, w]) => [x, y, w * 1.1 + 2]), (t, rand) => [mix3(mix3(WEISSGLUT, MAGENTA, klemme(0.25 + t * 1.6 + 0.5 * rand)), VIOLETT, klemme(t * 1.1 - 0.35)), k * (0.95 - 0.55 * t)]);
}

/** Eine Lichtquelle am Körper: Ort, Reichweite in Einheiten, Stärke. */
export interface Quelle { ort: P2; r: number; k: number; f?: RGB }
/** Widerschein: Facetten, die der Quelle zugewandt sind, fangen ihr Licht; ein Rest scheint durch den Stein. */
export function widerschein(l: Glut, quellen: Quelle[]): void {
  const { farbe, normal, fx, fy } = l.e, glut = l.e.glut as Bild;
  for (const q of quellen) {
    const cx = fx + q.ort[0] * l.f, cy = fy + q.ort[1] * l.f, R = q.r * l.f, f = q.f ?? MAGENTA;
    if (q.k < 0.01) continue;
    for (let y = Math.max(0, Math.floor(cy - R)); y < Math.min(farbe.h, cy + R); y++) for (let x = Math.max(0, Math.floor(cx - R)); x < Math.min(farbe.w, cx + R); x++) {
      const dx = cx - x - 0.5, dy = cy - y - 0.5, d = Math.hypot(dx, dy), i = (y * farbe.w + x) * 4, a = farbe.d[i + 3];
      if (d >= R || a < 0.05) continue;
      const nx = normal ? (normal.d[i] / a) * 2 - 1 : 0, ny = normal ? (normal.d[i + 1] / a) * 2 - 1 : 0, zu = klemme(0.32 + (nx * dx + ny * dy) / Math.max(d, 2)), s = q.k * (1 - d / R) ** 1.7 * zu;
      for (let c = 0; c < 3; c++) glut.d[i + c] += s * f[c] * mix(0.16 * a, farbe.d[i + c] * 1.8, 0.75);
    }
  }
}

/** Schimmern im Innern: blasse Lichtwolken, die mit der Phase durch den Stein ziehen. */
export function schimmer(l: Glut, ort: P2, r: number, k: number, ph: number, f: RGB): void {
  const { farbe, fx, fy } = l.e, glut = l.e.glut as Bild, cx = fx + ort[0] * l.f, cy = fy + ort[1] * l.f, R = r * l.f, c1 = Math.cos(TAU * ph), s1 = Math.sin(TAU * ph);
  for (let y = Math.max(0, Math.floor(cy - R)); y < Math.min(farbe.h, cy + R); y++) for (let x = Math.max(0, Math.floor(cx - R)); x < Math.min(farbe.w, cx + R); x++) {
    const dx = (x + 0.5 - cx) / R, dy = (y + 0.5 - cy) / R, d = Math.hypot(dx, dy), i = (y * farbe.w + x) * 4;
    if (d >= 1) continue;
    const n = klemme(fbm(dx * 2.6 + 9 + c1 * 0.5, dy * 2.6 + 9 + s1 * 0.5, 3, 41) * 2.6 - 1.15);
    for (let c = 0; c < 3; c++) glut.d[i + c] += f[c] * k * n * (1 - d) ** 1.2 * farbe.d[i + 3];
  }
}
