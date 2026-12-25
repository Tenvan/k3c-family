// Malt eine Szene von schräg oben: Tiefe, Schlagschatten der Abendsonne, Schatten in Winkeln, Himmelslicht. Ergebnis ist fertige Farbe, danach kommen die Pinselstriche.
import { Bild, glatt, kasten, klemme, type RGB } from '../../core';
import { norm, punkt, type Stoff, type Szene, type V3 } from './mesh';

/** Blickhöhe der Karte über dem Wasser. */
export const BLICK = (39 * Math.PI) / 180;
export const SIN = Math.sin(BLICK), COS = Math.cos(BLICK);
/** Richtung zum Betrachter. */
const AUGE: V3 = [0, SIN, COS];
/** Richtung zur Abendsonne: links oben, leicht von vorn, damit die Schauseiten Licht behalten. */
export const SONNE: V3 = norm([-0.82, 0.43, 0.26]);

export interface Licht { sonne: RGB; himmel: RGB; boden: RGB; dunst?: RGB }
export const ABEND: Licht = { sonne: [2.75, 1.66, 0.78], himmel: [0.27, 0.38, 0.62], boden: [0.26, 0.2, 0.2] };

/** Ausschnitt der Karte in Einheiten und Dichte (Bildpunkte je Einheit). (x0, y0) = linke obere Ecke ab Fußpunkt. */
export interface Fenster { x0: number; y0: number; b: number; h: number; S: number }

interface Sicht { w: number; h: number; x: V3; y: V3; t: V3; S: number; ox: number; oy: number }

/** Bildlage → Punkt auf dem Wasser (y = 0). */
export const wasserpunkt = (f: Fenster, px: number, py: number): V3 => [px / f.S + f.x0, 0, (py / f.S + f.y0) / SIN];

function dreiecke(s: Szene, v: Sicht, treffer: (i: number, t: number, k: number, g: [number, number, number]) => void): void {
  const { p } = s, lies = (o: number): V3 => [p[o], p[o + 1], p[o + 2]];
  for (let k = 0; k < s.m.length; k++) {
    const q = [lies(k * 9), lies(k * 9 + 3), lies(k * 9 + 6)].map((a): V3 => [punkt(a, v.x) * v.S - v.ox, punkt(a, v.y) * v.S - v.oy, punkt(a, v.t)]);
    const [a, b, c] = q, F = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (Math.abs(F) < 1e-9) continue;
    const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]) - 0.5)), x1 = Math.min(v.w - 1, Math.ceil(Math.max(a[0], b[0], c[0]) - 0.5));
    const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]) - 0.5)), y1 = Math.min(v.h - 1, Math.ceil(Math.max(a[1], b[1], c[1]) - 0.5));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const X = x + 0.5, Y = y + 0.5, g1 = ((X - a[0]) * (c[1] - a[1]) - (Y - a[1]) * (c[0] - a[0])) / F, g2 = ((b[0] - a[0]) * (Y - a[1]) - (b[1] - a[1]) * (X - a[0])) / F, g0 = 1 - g1 - g2;
      if (g0 < -1e-6 || g1 < -1e-6 || g2 < -1e-6) continue;
      treffer(y * v.w + x, a[2] * g0 + b[2] * g1 + c[2] * g2, k, [g0, g1, g2]);
    }
  }
}

/** Schattenkarte aus Sicht der Sonne; liefert den Lichtanteil 0..1 an einem Punkt. */
export function schattenkarte(s: Szene, weite: number, S = 1.6): (p: V3, n: V3) => number {
  const x = norm([SONNE[2], 0, -SONNE[0]]), y: V3 = [SONNE[1] * x[2] - SONNE[2] * x[1], SONNE[2] * x[0] - SONNE[0] * x[2], SONNE[0] * x[1] - SONNE[1] * x[0]];
  const w = Math.ceil(weite * 2 * S), tiefe = new Float32Array(w * w).fill(-1e9), v: Sicht = { w, h: w, x, y, t: SONNE, S, ox: -w / 2, oy: -w / 2 };
  dreiecke(s, v, (i, t) => { if (t > tiefe[i]) tiefe[i] = t; });
  return (p, n) => {
    const q: V3 = [p[0] + n[0] * 1.4, p[1] + n[1] * 1.4, p[2] + n[2] * 1.4], X = punkt(q, x) * S + w / 2, Y = punkt(q, y) * S + w / 2, t = punkt(q, SONNE) + 0.9;
    let hell = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const a = Math.floor(X + i * 1.3), b = Math.floor(Y + j * 1.3);
      hell += a < 0 || b < 0 || a >= w || b >= w || tiefe[b * w + a] < t ? 1 : 0;
    }
    return hell / 9;
  };
}

/** Weichzeichner für ein einzelnes Feld. */
export function weichfeld(q: Float32Array, w: number, h: number, r: number): Float32Array {
  let a: Float32Array = q.slice(), b: Float32Array = new Float32Array(q.length);
  for (let k = 0; k < 2; k++) {
    for (let y = 0; y < h; y++) kasten(a, b, r, [w, 1], y * w, 'halt');
    [a, b] = [b, a];
    for (let x = 0; x < w; x++) kasten(a, b, r, [h, w], x, 'halt');
    [a, b] = [b, a];
  }
  return a;
}

/** Schatten in Winkeln und Mulden: Wo die Umgebung näher liegt als der Punkt, kommt weniger Himmel an. */
function winkelschatten(tiefe: Float32Array, w: number, h: number, S: number): Float32Array {
  const o = new Float32Array(tiefe.length).fill(1);
  for (const [r, k] of [[2.2, 0.32], [7, 0.34], [20, 0.3]]) {
    const m = weichfeld(tiefe, w, h, Math.max(1, Math.round(r * S)));
    for (let i = 0; i < o.length; i++) o[i] *= 1 - k * klemme((m[i] - tiefe[i]) / (r * 0.8));
  }
  return o;
}

/** Fertig gerechnete Sicht: Farbe (linear), Form und Strichrichtung je Punkt. */
export interface Sichtbild { w: number; h: number; farbe: Float32Array; form: Uint8Array; winkel: Float32Array; lage: Float32Array; licht: (p: V3, n: V3) => number }

/** Strichrichtung: am Hang bergab, auf Flachem quer. */
function strichrichtung([nx, ny, nz]: V3): number {
  const l = Math.hypot(nx, nz);
  if (l < 0.25) return 0;
  const t: V3 = [nx * ny, -l * l, nz * ny];
  return Math.atan2(-t[1] * COS + t[2] * SIN, t[0]);
}

function beleuchte(st: Stoff, p: V3, n: V3, keim: number, [sch, ao]: [number, number], L: Licht): RGB {
  const { f, glut = 0 } = st(p, n, keim), nl = Math.max(0, punkt(n, SONNE)), hoch = n[1] * 0.5 + 0.5, wider = klemme(0.6 * n[0] + 0.3 * n[2] - 0.2 * n[1]) * 0.24;
  const rand = (1 - klemme(punkt(n, AUGE))) ** 3 * 0.35 * klemme(0.4 - n[0]) * sch, o: RGB = [0, 0, 0];
  for (let c = 0; c < 3; c++) {
    const licht = L.sonne[c] * (nl * sch + rand) + (L.boden[c] * (1 - hoch) + L.himmel[c] * hoch) * ao + wider * L.sonne[c] * ao * 0.6;
    o[c] = f[c] * f[c] * licht * (1 - glut) + f[c] * f[c] * glut * 2.4;
  }
  return o;
}

/** Rechnet die Sicht auf die Szene im Fenster `f`; `weite` = Halbmesser, den die Schatten abdecken. */
export function sicht(s: Szene, f: Fenster, weite: number, L: Licht = ABEND): Sichtbild {
  const w = Math.round(f.b * f.S), h = Math.round(f.h * f.S), n = w * h, tiefe = new Float32Array(n), wer = new Int32Array(n).fill(-1), gew = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) tiefe[i] = wasserpunkt(f, 0, Math.floor(i / w) + 0.5)[2] * COS;
  const v: Sicht = { w, h, x: [1, 0, 0], y: [0, -COS, SIN], t: AUGE, S: f.S, ox: f.x0 * f.S, oy: f.y0 * f.S };
  dreiecke(s, v, (i, t, k, g) => {
    if (t <= tiefe[i]) return;
    tiefe[i] = t;
    wer[i] = k;
    gew[i * 2] = g[1];
    gew[i * 2 + 1] = g[2];
  });
  const ao = winkelschatten(tiefe, w, h, f.S), licht = schattenkarte(s, weite), farbe = new Float32Array(n * 3), form = new Uint8Array(n), winkel = new Float32Array(n), lage = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const k = wer[i];
    if (k < 0) continue;
    const g1 = gew[i * 2], g2 = gew[i * 2 + 1], g0 = 1 - g1 - g2, misch = (q: number[]): V3 => [0, 1, 2].map((c) => q[k * 9 + c] * g0 + q[k * 9 + 3 + c] * g1 + q[k * 9 + 6 + c] * g2) as V3;
    const p = misch(s.p), roh = norm(misch(s.n)), nor: V3 = punkt(roh, AUGE) < 0 ? [-roh[0], -roh[1], -roh[2]] : roh;
    farbe.set(beleuchte(s.stoffe[s.m[k]], p, nor, s.keime[k], [licht(p, nor), ao[i]], L), i * 3);
    form[i] = 1;
    winkel[i] = strichrichtung(nor);
    lage.set(p, i * 3);
  }
  return { w, h, farbe, form, winkel, lage, licht };
}

/** Lineares Licht zu Bildfarbe, helle Stellen laufen weich aus. */
export const entwickle = (v: number) => Math.sqrt(klemme(v < 0.6 ? v : 0.6 + 0.4 * (1 - Math.exp(-(v - 0.6) / 0.4))));

/** Farbbild der Sicht, Wasser bleibt leer. */
export function farbbild(q: Sichtbild): Bild {
  return new Bild(q.w, q.h).fuelle((x, y) => {
    const i = y * q.w + x;
    return q.form[i] ? [entwickle(q.farbe[i * 3]), entwickle(q.farbe[i * 3 + 1]), entwickle(q.farbe[i * 3 + 2]), 1] : null;
  });
}

/** Weicher Übergang 0..1, umgedreht wenn a > b. */
export const rampe = (a: number, b: number, x: number) => (a < b ? glatt(a, b, x) : 1 - glatt(b, a, x));
