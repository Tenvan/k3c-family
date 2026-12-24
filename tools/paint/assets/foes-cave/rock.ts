// Felsblöcke: Jeder Block wird einmal in seinem eigenen Achsenkreuz gemeißelt (Vielflächner, Sprünge, Moos auf der Oberseite)
// und dann starr aufgesetzt. So wandern Maserung und Moos mit dem Stein, auch wenn er kippt oder fällt.
import { fbm, glatt, hex, klemme, mix, mix3, weichmaske, zufall, type Maske, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import type { P2 } from '../foes/rig';

export const STEIN = hex('#7b8a85');
export const STEIN_D = hex('#33403f');
export const STEIN_H = hex('#b4bda9');
export const MOOS = hex('#566f3f');
export const MOOS_D = hex('#25352a');
export const MOOS_H = hex('#93a45c');
const FLECHTE = hex('#9fb59a');

/** Halbe Breite und Höhe in Einheiten, Seed der Form, Moos 0..1, `warm` mischt einen Erdton bei, `platt` glättet die Flächen. */
export interface Steinart { rx: number; ry: number; seed: number; moos?: number; warm?: number; platt?: number }

interface Steinbild { w: number; h: number; S: number; alb: Float32Array; a: Float32Array; nx: Float32Array; ny: Float32Array; lk: Float32Array; dir: Float32Array }
type Ebene = [number, number, number, number];

/** Schnittebenen des Vielflächners: steile Seiten geben den Umriss, flachere die Flächen der Schauseite. */
function ebenen(seed: number): { seiten: Ebene[]; flaechen: Ebene[] } {
  const r = zufall(seed * 71 + 5), w0 = r() * 6.28, seiten: Ebene[] = [], flaechen: Ebene[] = [];
  for (let i = 0; i < 8; i++) {
    const a = w0 + ((i + (r() - 0.5) * 0.8) / 8) * 6.283;
    seiten.push([Math.cos(a), Math.sin(a), 0.16, 0.86 + 0.16 * r()]);
  }
  for (let i = 0; i < 15; i++) {
    const a = w0 + i * 2.4 + r() * 0.9, z = mix(0.42, 0.96, (i + r()) / 15), q = Math.sqrt(1 - z * z);
    flaechen.push([Math.cos(a) * q, Math.sin(a) * q, z, 0.72 + 0.16 * r()]);
  }
  return { seiten, flaechen };
}

/** Abstand zu den nächsten beiden Zellkernen: Wo sie gleich weit sind, läuft ein Sprung. */
function sprung(x: number, y: number, seed: number): number {
  const X = Math.floor(x), Y = Math.floor(y);
  let a = 9, b = 9;
  for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) {
    const r = zufall((X + u) * 7919 + (Y + v) * 104729 + seed * 31), d = Math.hypot(X + u + 0.15 + 0.7 * r() - x, Y + v + 0.15 + 0.7 * r() - y);
    if (d < a) [a, b] = [d, a];
    else if (d < b) b = d;
  }
  return b - a;
}

/** Weichgezeichnetes Feld der Größe w × h. */
const weichfeld = (d: Float32Array, w: number, h: number, r: number) => weichmaske({ x0: 0, y0: 0, w, h, d }, r);

/** Höhen und Deckung des nackten Steins. */
function meissle(o: Steinart, S: number, w: number, h: number): { hoehe: Float32Array; a: Float32Array } {
  const { seiten, flaechen } = ebenen(o.seed), m = Math.min(o.rx, o.ry), hoehe = new Float32Array(w * h), a = new Float32Array(w * h), grob = 1 - 0.6 * (o.platt ?? 0);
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
    const i = y * w + x, fuge = glatt(0.13, 0, sprung(X / 105 + q, Y / 88 + 3, o.seed)) * glatt(0.46, 0.6, fbm(X / 90 + 5, Y / 90 + q, 2, o.seed + 4));
    a[i] = klemme(rand * m * S + 0.5);
    hoehe[i] = Math.max(-0.2, Math.min(z, rand * 3)) * m * 1.02 + grob * ((fbm(X / 34 + q, Y / 27 + 2, 3, o.seed + 2) - 0.5) * 23 - fuge * 17);
  }
  return { hoehe, a };
}

/** Moos je Punkt: dicht auf allem, was nach oben zeigt, ausgefranst durch Rauschen. */
function bewuchs(o: Steinart, S: number, w: number, h: number, ny: Float32Array): Float32Array {
  const g = new Float32Array(w * h), k = o.moos ?? 0.6;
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

/** Steinfarbe: fleckiger Grundton, helle Kanten, dunkle Fugen, Flechten; `kante` > 0 auf Graten. */
function steinton(o: Steinart, X: number, Y: number, kante: number): RGB {
  const q = o.seed * 5, n = fbm(X / 120 + q, Y / 96 + 7, 4, o.seed + 8), f = fbm(X / 17 + 3, Y / 21 + q, 2, o.seed + 9), fl = fbm(X / 40 + 60, Y / 40 + q, 3, o.seed + 10);
  let c = mix3(STEIN_D, STEIN, klemme(n * 1.9 - 0.42 + (f - 0.5) * 0.5));
  c = mix3(c, hex('#8a7359'), (o.warm ?? 0) * klemme(fbm(X / 80 + q, Y / 60 + 40, 3, o.seed + 11) * 2 - 0.7));
  c = mix3(c, FLECHTE, 0.6 * glatt(0.64, 0.72, fl));
  return kante > 0 ? mix3(c, STEIN_H, klemme(kante * 0.62)) : mix3(c, hex('#141c1f'), klemme(-kante * 0.72));
}

const lager = new Map<string, Steinbild>();
function backeStein(o: Steinart, S: number): Steinbild {
  const w = Math.ceil(o.rx * 2.5 * S) + 6, h = Math.ceil(o.ry * 2.5 * S) + 6, { hoehe, a } = meissle(o, S, w, h);
  const grund = weichfeld(hoehe, w, h, 9 * S), gruen = bewuchs(o, S, w, h, neigung(grund, w, h, S, 1).ny);
  for (let i = 0; i < hoehe.length; i++) if (gruen[i] > 0) {
    const X = (i % w) / S, Y = Math.floor(i / w) / S;
    hoehe[i] = mix(hoehe[i], grund[i], 0.6 * gruen[i]) + gruen[i] * (7 + 20 * (fbm(X / 15, Y / 21, 2, o.seed + 12) - 0.5));
  }
  const { nx, ny } = neigung(hoehe, w, h, S, 1), fern = weichfeld(hoehe, w, h, 13 * S), nah = weichfeld(hoehe, w, h, 1), alb = new Float32Array(w * h * 3), lk = new Float32Array(w * h), dir = new Float32Array(w * h);
  for (let i = 0; i < a.length; i++) {
    const X = ((i % w) + 0.5 - w / 2) / S, Y = (Math.floor(i / w) + 0.5 - h / 2) / S, kante = klemme((nah[i] - fern[i]) / 9, -1, 1), n = fbm(X / 13 + 80, Y / 19 + 80, 2, o.seed + 13);
    const gras = mix3(mix3(MOOS_D, MOOS, klemme(n * 1.8 - 0.3)), MOOS_H, 0.6 * glatt(0.55, 0.8, n) * klemme(0.6 - ny[i])), c = mix3(steinton(o, X, Y, kante), gras, gruen[i] * 0.92);
    for (let k = 0; k < 3; k++) alb[i * 3 + k] = c[k];
    lk[i] = klemme((1 - 0.4 * glatt(-0.1, 1, Y / o.ry)) * (1 + 0.5 * Math.min(0, kante)));
    // Pinselstriche laufen quer zum Gefälle, im Moos hängen sie
    dir[i] = gruen[i] > 0.5 ? 1.5 : Math.atan2(nx[i], -ny[i]);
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
