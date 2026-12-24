// Felsblöcke des Gruben-Fürsten: Jeder Stein wird einmal in seinem eigenen Achsenkreuz gemeißelt (Vielflächner aus wenigen großen Bruchstücken,
// tiefe Fugen, Staub und Erzflecken) und dann starr aufgesetzt. So wandert die Maserung mit dem Stein, auch wenn er kippt oder fällt.
import { fbm, glatt, hex, klemme, mix, mix3, weichmaske, zufall, type Maske, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import type { P2 } from '../foes/rig';

export const STEIN = hex('#737c88');
export const STEIN_D = hex('#262a34');
export const STEIN_H = hex('#aeb7bd');
const STAUB = hex('#a5967c');
const STAUB_D = hex('#5b5148');
const ROST = hex('#8a5a3c');
const GRUENSPAN = hex('#4f8577');
const SPALT = hex('#0d0f15');

/** Halbe Breite und Höhe in Einheiten, Seed der Form, Gesteinsstaub auf der Oberseite 0..1, `warm` mischt Rost bei, `platt` glättet die Flächen, `lage` = Neigung der Schieferlagen in Grad, `bloecke` = Zahl der großen Bruchstücke (Vorgabe 3, kleine Steine 1 = ungeteilt). */
export interface Steinart { rx: number; ry: number; seed: number; staub?: number; warm?: number; platt?: number; lage?: number; bloecke?: number }

interface Steinbild { w: number; h: number; S: number; alb: Float32Array; a: Float32Array; nx: Float32Array; ny: Float32Array; lk: Float32Array; dir: Float32Array }
type Ebene = [number, number, number, number];
/** Halbe Breite der Fugen zwischen den Blöcken in Einheiten. */
const FUGE = 13;

/** Schnittebenen des Vielflächners: steile Seiten geben den Umriss, flachere die Flächen der Schauseite. */
function ebenen(seed: number): { seiten: Ebene[]; flaechen: Ebene[] } {
  const r = zufall(seed * 71 + 5), w0 = r() * 6.28, seiten: Ebene[] = [], flaechen: Ebene[] = [];
  for (let i = 0; i < 8; i++) {
    const a = w0 + ((i + (r() - 0.5) * 0.8) / 8) * 6.283;
    seiten.push([Math.cos(a), Math.sin(a), 0.16, 0.86 + 0.16 * r()]);
  }
  for (let i = 0; i < 9; i++) {
    const a = w0 + i * 2.4 + r() * 0.9, z = mix(0.42, 0.96, (i + r()) / 9), q = Math.sqrt(1 - z * z);
    flaechen.push([Math.cos(a) * q, Math.sin(a) * q, z, 0.72 + 0.16 * r()]);
  }
  return { seiten, flaechen };
}

/** Ein Bruchstück des Steins: Abstand zur Fuge in Einheiten, Nummer, Neigung seiner Schauseite. */
interface Bruchstueck { fuge: number; nr: number; kx: number; ky: number }
/** Teilt den Stein in zwei bis vier große Blöcke: Die Kerne liegen verstreut auf dem Rund, die Fuge läuft gezackt dort, wo zwei gleich nah sind. */
function teile(o: Steinart): (X: number, Y: number) => Bruchstueck {
  const r = zufall(o.seed * 53 + 7), m = Math.min(o.rx, o.ry), n = o.bloecke ?? (m < 80 ? 1 : 3), w0 = r() * 6.28, kerne = Array.from({ length: n }, (_v, i) => {
    const a = w0 + ((i + 0.35 * (r() - 0.5)) / n) * 6.28, q = 0.42 + 0.2 * r();
    return [Math.cos(a) * q * o.rx, Math.sin(a) * q * o.ry, (r() - 0.5) * 0.5, (r() - 0.5) * 0.5];
  });
  return (X, Y) => {
    const x = X + (fbm(X / 40 + 9, Y / 40 + o.seed, 3, o.seed + 3) - 0.5) * 0.34 * m, y = Y + (fbm(X / 40 + o.seed, Y / 40 + 9, 3, o.seed + 4) - 0.5) * 0.34 * m;
    let a = 1e9, b = 1e9, nr = 0;
    kerne.forEach(([u, v], i) => {
      const d = Math.hypot(x - u, y - v);
      if (d < a) [b, a, nr] = [a, d, i];
      else if (d < b) b = d;
    });
    return { fuge: n > 1 ? (b - a) / 2 : 1e9, nr, kx: kerne[nr][2], ky: kerne[nr][3] };
  };
}

/** Weichgezeichnetes Feld der Größe w × h. */
const weichfeld = (d: Float32Array, w: number, h: number, r: number) => weichmaske({ x0: 0, y0: 0, w, h, d }, r);

/** Schieferlagen: dünne Bänder quer durch den Block. */
function schiefer(o: Steinart, X: number, Y: number): number {
  const w = ((o.lage ?? 14) * Math.PI) / 180, u = X * Math.cos(w) + Y * Math.sin(w), v = Y * Math.cos(w) - X * Math.sin(w);
  return fbm(u / 190 + o.seed * 3, v / 17 + 11, 2, o.seed + 21) - 0.5;
}

/** Höhen und Deckung des nackten Steins. */
function meissle(o: Steinart, S: number, w: number, h: number): { hoehe: Float32Array; a: Float32Array } {
  const { seiten, flaechen } = ebenen(o.seed), m = Math.min(o.rx, o.ry), hoehe = new Float32Array(w * h), a = new Float32Array(w * h), grob = 1 - 0.6 * (o.platt ?? 0), teil = teile(o);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = (x + 0.5 - w / 2) / S, Y = (y + 0.5 - h / 2) / S, q = o.seed * 13;
    const u = X / o.rx + (fbm(X / 74 + q, Y / 74 + 9, 3, o.seed) - 0.5) * 0.2, v = Y / o.ry + (fbm(X / 74 + 31, Y / 74 + q, 3, o.seed + 1) - 0.5) * 0.2;
    let rand = 9, z = 9;
    for (const [c, s, n, d] of seiten) {
      const t = d - u * c - v * s;
      rand = Math.min(rand, t);
      z = Math.min(z, t / n);
    }
    rand = Math.min(rand, 1.04 - Math.hypot(u, v));
    for (const [c, s, n, d] of flaechen) z = Math.min(z, (d - u * c - v * s) / n);
    const i = y * w + x, { fuge, kx, ky } = teil(X, Y), tief = glatt(FUGE * 1.7, 0, fuge);
    a[i] = klemme(rand * m * S + 0.5);
    // Jedes Bruchstück kippt ein wenig für sich, die Fuge dazwischen ist tief; Schieferlagen bleiben nur als Hauch
    hoehe[i] = Math.max(-0.2, Math.min(z, rand * 3)) * m * 0.92 + (X * kx + Y * ky) * 0.55 + grob * ((fbm(X / 46 + q, Y / 40 + 2, 3, o.seed + 2) - 0.5) * 16 + schiefer(o, X, Y) * 9) - tief * 52;
  }
  return { hoehe, a };
}

/** Staub je Punkt: liegt auf allem, was nach oben zeigt, ausgefranst durch Rauschen. */
function bewuchs(o: Steinart, S: number, w: number, h: number, ny: Float32Array): Float32Array {
  const g = new Float32Array(w * h), k = o.staub ?? 0.3;
  if (k > 0) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = (x + 0.5 - w / 2) / S, Y = (y + 0.5 - h / 2) / S, n = fbm(X / 58 + 20, Y / 44 + o.seed, 3, o.seed + 6), i = y * w + x;
    g[i] = glatt(0.42, 0.62, k * 0.62 - ny[i] * 0.42 - (Y / o.ry) * 0.34 + (n - 0.5) * 1.35 - 0.08);
  }
  return g;
}

/** Normalen aus Höhen; `k` = Steilheit. */
function neigung(H: Float32Array, w: number, h: number, S: number, k: number): { nx: Float32Array; ny: Float32Array } {
  const nx = new Float32Array(w * h), ny = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x, gx = ((H[i - 1] - H[i + 1]) / 2) * S * k, gy = ((H[i - w] - H[i + w]) / 2) * S * k, l = Math.sqrt(1 + gx * gx + gy * gy);
    nx[i] = gx / l;
    ny[i] = gy / l;
  }
  return { nx, ny };
}

/** Steinfarbe: ruhiger Grundton je Bruchstück, helle Oberkanten, schwarze Fugen, etwas Rost und Grünspan; `kante` > 0 auf Graten. */
function steinton(o: Steinart, X: number, Y: number, kante: number, t: Bruchstueck): RGB {
  const q = o.seed * 5, n = fbm(X / 150 + q, Y / 120 + 7, 3, o.seed + 8), f = fbm(X / 17 + 3, Y / 21 + q, 2, o.seed + 9), fl = fbm(X / 44 + 60, Y / 36 + q, 3, o.seed + 10), lage = schiefer(o, X, Y), eigen = ((t.nr * 0.37 + o.seed * 0.21) % 1) - 0.5;
  let c = mix3(STEIN_D, STEIN, klemme(0.5 + (n - 0.5) * 0.9 + eigen * 0.3 + (f - 0.5) * 0.26 + lage * 0.26));
  c = mix3(c, ROST, (o.warm ?? 0) * klemme(fbm(X / 80 + q, Y / 60 + 40, 3, o.seed + 11) * 2 - 0.7));
  c = mix3(c, GRUENSPAN, 0.45 * glatt(0.68, 0.77, fl));
  c = kante > 0 ? mix3(c, STEIN_H, klemme(kante * 0.7)) : mix3(c, SPALT, klemme(-kante * 0.6));
  return mix3(c, SPALT, 0.94 * glatt(FUGE, FUGE * 0.35, t.fuge));
}

const lager = new Map<string, Steinbild>();
function backeStein(o: Steinart, S: number): Steinbild {
  const w = Math.ceil(o.rx * 2.5 * S) + 6, h = Math.ceil(o.ry * 2.5 * S) + 6, { hoehe, a } = meissle(o, S, w, h);
  const grund = weichfeld(hoehe, w, h, 9 * S), grau = bewuchs(o, S, w, h, neigung(grund, w, h, S, 1).ny);
  for (let i = 0; i < hoehe.length; i++) if (grau[i] > 0) {
    const X = (i % w) / S, Y = Math.floor(i / w) / S;
    hoehe[i] = mix(hoehe[i], grund[i], 0.4 * grau[i]) + grau[i] * (4 + 8 * (fbm(X / 15, Y / 21, 2, o.seed + 12) - 0.5));
  }
  const teil = teile(o), { nx, ny } = neigung(hoehe, w, h, S, 1), fern = weichfeld(hoehe, w, h, 13 * S), nah = weichfeld(hoehe, w, h, 1), alb = new Float32Array(w * h * 3), lk = new Float32Array(w * h), dir = new Float32Array(w * h);
  for (let i = 0; i < a.length; i++) {
    const X = ((i % w) + 0.5 - w / 2) / S, Y = (Math.floor(i / w) + 0.5 - h / 2) / S, kante = klemme((nah[i] - fern[i]) / 9, -1, 1), n = fbm(X / 13 + 80, Y / 19 + 80, 2, o.seed + 13);
    // Licht sammelt sich auf der Kante, die nach oben zur Fuge oder zum Rand weist
    const t = teil(X, Y), oben = glatt(0.25, 0.75, -ny[i]) * glatt(FUGE * 3.4, FUGE * 1.2, t.fuge);
    const sand = mix3(STAUB_D, STAUB, klemme(n * 1.6 - 0.2)), c = mix3(steinton(o, X, Y, Math.max(kante, 0.75 * oben), t), sand, grau[i] * 0.75 * glatt(FUGE * 0.6, FUGE * 1.5, t.fuge));
    for (let k = 0; k < 3; k++) alb[i * 3 + k] = c[k];
    lk[i] = klemme((1 - 0.4 * glatt(-0.1, 1, Y / o.ry)) * (1 + 0.5 * Math.min(0, kante)) * mix(0.35, 1, glatt(FUGE * 0.3, FUGE * 1.2, t.fuge)));
    // Pinselstriche laufen quer zum Gefälle
    dir[i] = Math.atan2(nx[i], -ny[i]);
  }
  return { w, h, S, alb, a, nx, ny, lk, dir };
}
function hole(o: Steinart, S: number): Steinbild {
  const k = `${S.toFixed(4)}|${JSON.stringify(o)}`;
  let s = lager.get(k);
  if (!s) lager.set(k, (s = backeStein(o, S)));
  return s;
}

/** Dunkelt ab, was unter der Maske liegt: Schatten der Form auf ihre Nachbarn. */
export function schatte(b: Fellblatt, m: Maske, k: number, r: number): void {
  const B = weichmaske(m, r * b.S);
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const j = y * m.w + x, i = (y + m.y0) * b.w + x + m.x0;
    if (B[j] < 0.01 || b.a[i] <= 0) continue;
    const f = 1 - k * Math.min(1, B[j] * 1.7) * (1 - m.d[j]);
    for (let c = 0; c < 3; c++) b.alb[i * 3 + c] *= f;
    b.lk[i] *= f;
  }
}

/** Lage eines Steins: Mitte, Drehung in Grad im Uhrzeigersinn, Lichtanteil (ferne Glieder dunkler), Schatten auf Nachbarn. */
export interface Lage { ort: P2; w: number; lk?: number; ao?: number }

/** Setzt einen Stein auf das Blatt. */
export function setzeStein(b: Fellblatt, o: Steinart, l: Lage): void {
  const s = hole(o, b.S), rad = (l.w * Math.PI) / 180, c = Math.cos(rad), t = Math.sin(rad), cx = (l.ort[0] - b.ox) * b.S, cy = (l.ort[1] - b.oy) * b.S;
  const R = Math.hypot(s.w, s.h) / 2, rand = 34 * b.S * 3, x0 = Math.max(0, Math.floor(cx - R - rand)), y0 = Math.max(0, Math.floor(cy - R - rand)), x1 = Math.min(b.w, Math.ceil(cx + R + rand)), y1 = Math.min(b.h, Math.ceil(cy + R + rand));
  if (x1 <= x0 || y1 <= y0) return;
  const m: Maske = { x0, y0, w: x1 - x0, h: y1 - y0, d: new Float32Array((x1 - x0) * (y1 - y0)) }, quelle = new Int32Array(m.d.length);
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const dx = x + x0 + 0.5 - cx, dy = y + y0 + 0.5 - cy, u = Math.floor(dx * c + dy * t + s.w / 2), v = Math.floor(-dx * t + dy * c + s.h / 2);
    if (u < 0 || v < 0 || u >= s.w || v >= s.h) continue;
    m.d[y * m.w + x] = s.a[(quelle[y * m.w + x] = v * s.w + u)];
  }
  schatte(b, m, l.ao ?? 0.62, 26);
  for (let j = 0; j < m.d.length; j++) {
    const a = m.d[j], q = quelle[j], i = (Math.floor(j / m.w) + y0) * b.w + (j % m.w) + x0, r = 1 - a;
    if (a <= 0) continue;
    for (let k = 0; k < 3; k++) b.alb[i * 3 + k] = s.alb[q * 3 + k] * a + b.alb[i * 3 + k] * r;
    b.nx[i] = (s.nx[q] * c - s.ny[q] * t) * a + b.nx[i] * r;
    b.ny[i] = (s.nx[q] * t + s.ny[q] * c) * a + b.ny[i] * r;
    b.lk[i] = s.lk[q] * (l.lk ?? 1) * a + b.lk[i] * r;
    b.gl[i] *= r;
    b.fein[i] = 0.35 * a + b.fein[i] * r;
    b.a[i] = a + b.a[i] * r;
    if (a > 0.5) b.dir[i] = s.dir[q] + rad;
  }
  b.letzte = m;
}
