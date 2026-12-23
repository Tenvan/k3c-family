// Pinsel: Borstenstriche, Blätter, Halme und das Übermalen einer Vorlage mit Strichen.
import { klemme, mix, reihe, type RGB } from './color';
import type { Bild } from './image';
import { fbm, rausch, zufall } from './noise';

const BORSTEN = new Float32Array(4096);
{
  const z = zufall(77);
  for (let i = 0; i < 4096; i++) BORSTEN[i] = z();
}

/** form 0 Pinsel, 1 Blatt (spitz an beiden Enden), 2 Tropfen; `sperre` malt nur auf Vorhandenem, `plus` addiert Licht. */
export interface Strichart { var?: number; trocken?: number; kr?: number; sperre?: boolean; form?: 0 | 1 | 2; plus?: boolean }

interface Deckung { al: number; t: number }
type Form = (u: number, v: number, aus: Deckung) => void;

function pinselform(l: number, br: number, seed: number, trocken: number): Form {
  const n = Math.max(2, Math.min(28, br * 1.4)), so = (seed * 131) & 4095;
  return (u, v, aus) => {
    const av = Math.abs(v);
    aus.al = 0;
    if (av >= 1) return;
    const q = (v * 0.5 + 0.5) * n, qi = q | 0, qf = q - qi;
    const t = BORSTEN[(so + qi) & 4095] * (1 - qf) + BORSTEN[(so + qi + 1) & 4095] * qf;
    const al = Math.min(1, (1 - Math.abs(u) - t * 0.38) * l * 0.35 + 0.15);
    if (al <= 0) return;
    aus.al = al * Math.min(1, (1 - av) * br * 0.9 + 0.12) * (1 - trocken * t * (u * 0.5 + 0.5));
    aus.t = t;
  };
}

function blattform(br: number, tropfen: boolean): Form {
  return (u, v, aus) => {
    const p = tropfen ? Math.sqrt(Math.max(0, 1 - u * u)) * (0.62 - 0.38 * u) : 1 - u * u;
    aus.al = klemme((p - Math.abs(v)) * br + 0.5);
    aus.t = 0.5 + v * 0.5;
  };
}

/** Trägt einen Punkt auf: `k` ist der Farbfaktor der Borste. */
function trage(d: Float32Array, i: number, f: RGB, al: number, k: number, o: Strichart): void {
  const r = 1 - al;
  if (o.plus) {
    for (let c = 0; c < 3; c++) d[i + c] += f[c] * al;
    return;
  }
  const deck = o.sperre ? d[i + 3] : 1;
  if (deck <= 0) return;
  for (let c = 0; c < 3; c++) d[i + c] = f[c] * k * al * deck + d[i + c] * r;
  if (!o.sperre) d[i + 3] = al + d[i + 3] * r;
}

/** Ein Borstenstrich: Mitte, Winkel, halbe Länge, halbe Breite, Farbe, Deckkraft. */
export function strich(m: Bild, x: number, y: number, win: number, l: number, br: number, f: RGB, a: number, seed: number, o: Strichart = {}): void {
  const c = Math.cos(win), s = Math.sin(win), kr = o.kr ?? 0, va = (o.var ?? 0.16) * 2;
  const bb = br * (1 + Math.abs(kr)), ex = Math.abs(c) * l + Math.abs(s) * bb + 1, ey = Math.abs(s) * l + Math.abs(c) * bb + 1;
  const x0 = Math.max(0, Math.floor(x - ex)), x1 = Math.min(m.w - 1, Math.ceil(x + ex));
  const y0 = Math.max(0, Math.floor(y - ey)), y1 = Math.min(m.h - 1, Math.ceil(y + ey));
  const form = o.form ? blattform(br, o.form === 2) : pinselform(l, br, seed, o.trocken ?? 0.5);
  const aus: Deckung = { al: 0, t: 0.5 };
  for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) {
    const dx = px + 0.5 - x, dy = py + 0.5 - y, u = (dx * c + dy * s) / l;
    if (u > 1 || u < -1) continue;
    form(u, (-dx * s + dy * c) / br - kr * (u * u - 0.33) * 2, aus);
    if (aus.al > 0) trage(m.d, (py * m.w + px) * 4, f, aus.al * a, 1 + (aus.t - 0.5) * va, o);
  }
}

type Knoten = [number, number, number];

/** Ein Teilstück eines Zugs. `t0`, `dt` sind Anfang und Länge des Stücks auf dem ganzen Zug (0..1). */
function stueck(m: Bild, p: Knoten, q: Knoten, f: (t: number) => RGB, [a, t0, dt]: Knoten, o: Strichart): void {
  const mw = Math.max(p[2], q[2]) + 1, dx = q[0] - p[0], dy = q[1] - p[1], L = dx * dx + dy * dy || 1e-6;
  const x0 = Math.max(0, Math.floor(Math.min(p[0], q[0]) - mw)), x1 = Math.min(m.w - 1, Math.max(p[0], q[0]) + mw);
  const y0 = Math.max(0, Math.floor(Math.min(p[1], q[1]) - mw)), y1 = Math.min(m.h - 1, Math.max(p[1], q[1]) + mw);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const qx = x + 0.5 - p[0], qy = y + 0.5 - p[1], roh = (qx * dx + qy * dy) / L;
    if (roh < 0 && t0 > 0) continue;
    const t = klemme(roh), w = mix(p[2], q[2], t), al = klemme(w - Math.hypot(qx - t * dx, qy - t * dy) + 0.5);
    if (al > 0) trage(m.d, (y * m.w + x) * 4, f(t0 + t * dt), al * Math.min(1, w * 2) * a, 1, o);
  }
}

/** Spitz zulaufender Zug durch Punkte [x, y, halbe Breite]; Farbe je Lage t. */
export function zug(m: Bild, p: Knoten[], f: (t: number) => RGB, a = 1, sperre = false): void {
  const n = p.length - 1;
  for (let i = 0; i < n; i++) stueck(m, p[i], p[i + 1], f, [a, i / n, 1 / n], { sperre });
}

/** Halm: gebogene Linie vom Fuß zur Spitze. */
export function halm(m: Bild, x: number, y: number, h: number, neig: number, w: number, f: (t: number) => RGB, a = 1): void {
  const p: Knoten[] = [], n = h > 40 ? 9 : 6, bogen = 0.18 * Math.min(1.6, Math.abs(neig) / (Math.abs(h) + 1));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    p.push([x + neig * t * t, y - h * (t - bogen * t * t), w * (1 - t) ** 0.7 + 0.12]);
  }
  zug(m, p, f, a);
}

export interface Uebermal {
  abstand: number; l: number; b: number; winkel: (x: number, y: number) => number;
  var?: number; ton?: number; dreh?: number; seed?: number; deck?: number; sperre?: boolean; trocken?: number; kr?: number;
  x0?: number; y0?: number; x1?: number; y1?: number;
}

function mischfolge(n: number, r: () => number): Uint32Array {
  const folge = new Uint32Array(n);
  for (let i = 0; i < n; i++) folge[i] = i;
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1)), t = folge[i];
    folge[i] = folge[j];
    folge[j] = t;
  }
  return folge;
}

/** Farbe der Vorlage bei (x, y), leicht verstimmt; null, wo die Vorlage kaum deckt. */
function vorlage(q: Bild, x: number, y: number, ton: number, r1: number, r2: number): RGB | null {
  const k = ((y | 0) * q.w + (x | 0)) * 4, al = q.d[k + 3];
  if (al < 0.45) return null;
  const g = 1 + (r1 - 0.5) * 2 * ton, w = (r2 - 0.5) * ton;
  return [(q.d[k] / al) * (g + w), (q.d[k + 1] / al) * g, (q.d[k + 2] / al) * (g - w)];
}

/** Legt Pinselstriche über ein Bild, Farbe aus der Vorlage an der Strichmitte. Gleicher Seed, gleiche Striche. */
export function uebermale(q: Bild, eingabe: Uebermal): Bild {
  const o = { seed: 1, ton: 0.05, dreh: 0.35, deck: 0.8, kr: 0.5, var: 0.12, trocken: 0.6, x0: 0, y0: 0, x1: q.w, y1: q.h, ...eingabe };
  const z = q.kopie(), r = zufall(o.seed), nx = Math.ceil((o.x1 - o.x0) / o.abstand), folge = mischfolge(nx * Math.ceil((o.y1 - o.y0) / o.abstand), r);
  const art = { var: o.var, sperre: o.sperre, trocken: o.trocken };
  for (let i = 0; i < folge.length; i++) {
    const x = o.x0 + ((folge[i] % nx) + r()) * o.abstand, y = o.y0 + (Math.floor(folge[i] / nx) + r()) * o.abstand;
    const [r1, r2, r3, r4] = [r(), r(), r(), r()], f = x < q.w && y < q.h ? vorlage(q, x, y, o.ton, r1, r2) : null;
    if (!f) continue;
    strich(z, x, y, o.winkel(x, y) + (r3 - 0.5) * o.dreh, o.l * (0.6 + r4 * 0.8), o.b * (0.65 + r1 * 0.7), f, o.deck, i, { ...art, kr: (r2 - 0.5) * o.kr });
  }
  return z;
}

/** Ein Blattstrich eines Laubballens: Lage im Ballen (-1..1), Grundton ohne Licht, Reihenfolge t (0 unten, 1 oben), Kern oder Rand. */
export interface Blattstrich { x: number; y: number; ux: number; uy: number; grund: number; t: number; kern: boolean; win: number; l: number; b: number; seed: number; rest: number }

/** Verteilt die Striche eines Laubballens (Mitte, Halbmesser); wer malt, bestimmt den Ton aus Grundton und Licht. */
export function blattstriche([cx, cy, rx, ry]: [number, number, number, number], n: number, gr: number, seed: number, haengt = 0.5): Blattstrich[] {
  const r = zufall(seed), o: Blattstrich[] = [];
  for (let i = 0; i < n; i++) {
    const t = i / n, w = r() * 6.283, q = Math.sqrt(r()) * (0.72 + 0.5 * rausch(Math.cos(w) * 2.2 + seed, Math.sin(w) * 2.2, seed));
    const ux = Math.cos(w) * q, uy = Math.sin(w) * q, x = cx + ux * rx, y = cy + uy * ry, kern = gr > 3.4 && q < 0.68;
    if (kern && t > 0.3 && i % 3) continue;
    const G = kern ? gr * (2.7 - 1.2 * t) : gr, grund = 0.34 + (fbm(x / (gr * 8), y / (gr * 6), 2, seed + 5) - 0.5) * 1.1, rest = (r() - 0.5) * (kern ? 0.05 : 0.15);
    const win = Math.atan2(uy + haengt, ux + (r() - 0.5)) + (r() - 0.5) * 1.3;
    o.push({ x, y, ux, uy, grund, t, kern, win, l: G * (0.7 + r() * 0.7), b: G * (0.26 + r() * 0.2), seed: i + seed, rest });
  }
  return o;
}

/** Laubballen in fertiger Farbe: zum Licht (lx, ly) hell, abgewandt dunkel, Rand franst aus. */
export function laub(m: Bild, lage: [number, number, number, number], n: number, gr: number, [lx, ly]: [number, number], f: RGB[], seed: number,
  o: { hell?: number; haengt?: number; deck?: number } = {}): void {
  for (const s of blattstriche(lage, n, gr, seed, o.haengt)) {
    const li = s.grund + (s.ux * lx + s.uy * ly) * 0.55;
    if (s.t > 0.45 && li < s.t * 0.62 - 0.12) continue;
    const ton = klemme((s.kern ? li * 0.82 : li) * (0.12 + s.t * 0.88) * (o.hell ?? 1) + s.rest);
    strich(m, s.x, s.y, s.win, s.l, s.b, reihe(f, ton), o.deck ?? 0.95, s.seed, { form: s.kern ? 0 : 1, var: s.kern ? 0.12 : 0.2, trocken: 0.35 });
  }
}
