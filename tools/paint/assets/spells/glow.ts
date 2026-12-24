// Malmittel für Lichtzauber (Tank, Gewitter, Eis): Lichtflecken, trockene Lichtzüge, Bögen; am Ende wird jede Ebene als Pinselstriche aufgetragen.
// Orte in Bildpunkten des Entwurfs ab Fußpunkt (45,3 je Unit, y nach unten). Farben von Ralf abgenommen, nicht verschieben.
import { Bild, glatt, hash2, hex, klemme, mix, rausch, strich, type RGB } from '../../core';
import type { Rahmen } from './sheet';

export const STIL = {
  licht: hex('#7fb0ff'), kern: hex('#f2f6ff'), gold: hex('#ffcf6a'), tief: hex('#2a5bd0'), kupfer: hex('#c8681e'),
  staub: ['#2b3f49', '#546c74', '#8fa6aa', '#d6e4e4'].map(hex), erde: ['#171f21', '#2f3b3b', '#5a6660', '#93a098'].map(hex),
};

/** Punkt eines Zugs mit halber Breite. */
export type P3 = [number, number, number];

/** Ausschnitt des Entwurfs, in den gemalt wird; nimmt Orte ab Fußpunkt an. */
export class Ebene {
  readonly b: Bild;

  constructor(readonly r: Rahmen) {
    this.b = new Bild(r.breit, r.hoch);
  }
}

const mix3n = (a: RGB, b: RGB, t: number): RGB => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

/** Lichtfleck mit Pinselstruktur: innen heiß, der Rand franst in Strahlenrichtung aus. `unruhe` verschiebt das Muster. */
export function lichtfleck(e: Ebene, [X, Y]: [number, number], [rx, ry]: [number, number], f: RGB, k: number, o: { unruhe?: number; seed?: number; faser?: number; kern?: RGB } = {}): void {
  if (k <= 0.003) return;
  const { b, r } = e, x = X - r.x, y = Y - r.y, s = o.unruhe ?? 0, sd = o.seed ?? 1, faser = o.faser ?? 0.6;
  for (let j = Math.max(0, Math.floor(y - ry)); j < Math.min(b.h, y + ry); j++) for (let i = Math.max(0, Math.floor(x - rx)); i < Math.min(b.w, x + rx); i++) {
    const u = (i - x) / rx, v = (j - y) / ry, d = Math.hypot(u, v);
    if (d >= 1) continue;
    const c = d > 0 ? u / d : 1, w = d > 0 ? v / d : 0, n = rausch(c * 5 + sd, w * 5 + d * 1.6 - s * 2.4, sd) * 0.6 + rausch(c * 13 + sd, w * 13 + d * 2 - s * 3, sd + 3) * 0.4;
    const a = (1 - d) ** 2.3 * mix(1, 0.35 + n * 1.3, faser * glatt(0.02, 0.35, d)) * k, ton = o.kern ? mix3n(f, o.kern, glatt(0.45, 0, d)) : f, q = (j * b.w + i) * 4;
    for (let m = 0; m < 3; m++) b.d[q + m] += ton[m] * a;
  }
}

export interface Zugart {
  seed?: number; trocken?: number;
  /** Verschiebt die Borstenflecken entlang des Zugs. */
  lauf?: number;
  borsten?: number; hart?: number;
  /** Deckende Farbe statt Licht. */
  deck?: boolean;
}

/** Je Punkt des Zugs: Abstand zur Mitte (1 = Rand), Lage in Punkten, Seite. */
interface Zuglage { x0: number; y0: number; w: number; h: number; rand: Float32Array; lage: Float32Array; seite: Float32Array; lang: number }

function vermesse(p: P3[], b: Bild, r: Rahmen): Zuglage | null {
  const q = p.map(([x, y, w]): P3 => [x - r.x, y - r.y, w]), laenge = [0];
  for (let i = 1; i < q.length; i++) laenge.push(laenge[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
  const x0 = Math.max(0, Math.floor(Math.min(...q.map((v) => v[0] - v[2])) - 1)), y0 = Math.max(0, Math.floor(Math.min(...q.map((v) => v[1] - v[2])) - 1));
  const w = Math.min(b.w, Math.ceil(Math.max(...q.map((v) => v[0] + v[2])) + 2)) - x0, h = Math.min(b.h, Math.ceil(Math.max(...q.map((v) => v[1] + v[2])) + 2)) - y0;
  if (w <= 0 || h <= 0 || q.length < 2) return null;
  const l: Zuglage = { x0, y0, w, h, rand: new Float32Array(w * h).fill(9), lage: new Float32Array(w * h), seite: new Float32Array(w * h), lang: laenge[q.length - 1] || 1 };
  for (let i = 0; i < q.length - 1; i++) vermesseStueck(l, q[i], q[i + 1], laenge[i]);
  return l;
}

function vermesseStueck(l: Zuglage, [ax, ay, aw]: P3, [bx, by, bw]: P3, ab: number): void {
  const m = Math.max(aw, bw) + 1, dx = bx - ax, dy = by - ay, q = dx * dx + dy * dy || 1e-6, lang = Math.sqrt(q);
  for (let y = Math.max(l.y0, Math.floor(Math.min(ay, by) - m)); y < Math.min(l.y0 + l.h, Math.max(ay, by) + m); y++) for (let x = Math.max(l.x0, Math.floor(Math.min(ax, bx) - m)); x < Math.min(l.x0 + l.w, Math.max(ax, bx) + m); x++) {
    const qx = x + 0.5 - ax, qy = y + 0.5 - ay, t = klemme((qx * dx + qy * dy) / q), v = Math.hypot(qx - t * dx, qy - t * dy) / Math.max(0.3, mix(aw, bw, t)), j = (y - l.y0) * l.w + x - l.x0;
    if (v >= l.rand[j]) continue;
    l.rand[j] = v;
    l.lage[j] = ab + t * lang;
    l.seite[j] = (dx * qy - dy * qx > 0 ? 1 : -1) * v;
  }
}

/** Trockener Zug durch Punkte: Borsten laufen mit; `f(t, v)` = Farbe, `k(t)` = Stärke, t 0..1 längs, v −1..1 quer. */
export function lichtzug(e: Ebene, p: P3[], f: (t: number, v: number) => RGB, k: (t: number) => number, o: Zugart = {}): void {
  const l = vermesse(p, e.b, e.r);
  if (!l) return;
  const { b } = e, sd = o.seed ?? 1, nb = o.borsten ?? 5, lauf = o.lauf ?? 0;
  for (let j = 0; j < l.rand.length; j++) {
    const v = l.rand[j], t = l.lage[j] / l.lang, stark = v < 1 ? k(t) : 0;
    if (stark <= 0) continue;
    const n = rausch(l.seite[j] * nb + sd * 7, l.lage[j] * 0.018 - lauf, sd) * 0.7 + rausch(l.seite[j] * nb * 2.4, l.lage[j] * 0.06 - lauf * 2, sd + 5) * 0.3;
    const a = (1 - v) ** (o.hart ?? 0.8) * mix(1, klemme((n - 0.24) * 2.1), o.trocken ?? 0.6) * stark, c = f(t, l.seite[j]), q = ((l.y0 + Math.floor(j / l.w)) * b.w + l.x0 + (j % l.w)) * 4;
    const al = o.deck ? Math.min(1, a) : a, rest = o.deck ? 1 - al : 1;
    for (let m = 0; m < 3; m++) b.d[q + m] = c[m] * al + b.d[q + m] * rest;
    if (o.deck) b.d[q + 3] = al + b.d[q + 3] * rest;
  }
}

/** Bogen aus Borstenzügen um (x, y): Radius, Richtung, halbe Öffnung; dick in der Mitte, am Ende reißt er auf. */
export function bogenzug(e: Ebene, [x, y]: [number, number], r: number, [richtung, weite]: [number, number], dick: number, f: (t: number, v: number) => RGB, k: number, o: Zugart = {}): void {
  if (k <= 0.01 || r < 2) return;
  const p = Array.from({ length: 23 }, (_v, i): P3 => {
    const t = i / 22, a = richtung + (t * 2 - 1) * weite;
    return [x + Math.cos(a) * r, y + Math.sin(a) * r, dick * Math.sin(Math.PI * t) ** 0.8 + 0.4];
  });
  lichtzug(e, p, f, (t) => k * Math.sin(Math.PI * klemme(t)) ** 0.5, { trocken: 0.75, hart: 0.55, ...o });
}

export interface Auftrag { abstand: number; l: number; b: number; rest: number; winkel?: (x: number, y: number) => number }
/** Auftrag des Lichts: Abstand, halbe Länge, halbe Breite der Striche und glatter Anteil. */
export const LICHTSTRICH: Auftrag = { abstand: 3, l: 5.5, b: 1.4, rest: 0.6 };
export const DECKSTRICH: Auftrag = { abstand: 3.6, l: 7.5, b: 2.3, rest: 0.45 };

/** Zerlegt eine Ebene in Pinselstriche: Farbe von der Strichmitte, Richtung aus dem Rauschen oder vorgegeben. */
function striche(e: Ebene, plus: boolean, o: Auftrag): Bild {
  const q = e.b, m = new Bild(q.w, q.h), dichte = (4 * o.l * o.b * 0.62) / (o.abstand * o.abstand);
  for (let j = 0, n = 0; j * o.abstand < q.h; j++) for (let i = 0; i * o.abstand < q.w; i++, n++) {
    const x = (i + hash2(i, j, 5)) * o.abstand, y = (j + hash2(i, j, 6)) * o.abstand;
    if (x >= q.w || y >= q.h) continue;
    const p = ((y | 0) * q.w + (x | 0)) * 4, al = plus ? Math.max(q.d[p], q.d[p + 1], q.d[p + 2]) : q.d[p + 3];
    if (al < 0.012) continue;
    const X = x + e.r.x, Y = y + e.r.y, z = hash2(i, j, 7), w = (o.winkel ? o.winkel(X, Y) : rausch(X / 46 + 90, Y / 34 + 90, 5) * 5 - 2.5) + (z - 0.5) * 0.5, g = (0.86 + 0.28 * hash2(i, j, 8)) / (plus ? 1 : al), f: RGB = [q.d[p] * g, q.d[p + 1] * g, q.d[p + 2] * g];
    const deck = plus ? 1 / dichte : 1 - (1 - Math.min(0.97, al)) ** (1.5 / dichte);
    strich(m, x, y, w, o.l * (0.6 + 0.8 * z), o.b * (0.65 + 0.7 * hash2(i, j, 9)), f, deck, n, { plus, trocken: 0.5, var: 0.1 });
  }
  return m;
}

/** Trägt Licht auf die Glut auf; Helles läuft weich gegen Weiß, statt auszubrennen. */
export function trageLichtAuf(ziel: Bild, e: Ebene, o: Auftrag = LICHTSTRICH): void {
  const m = striche(e, true, o), q = e.b, z = ziel.d;
  for (let i = 0; i < z.length; i += 4) {
    const c = [0, 1, 2].map((k) => q.d[i + k] * o.rest + m.d[i + k] * (1 - o.rest)), M = Math.max(...c);
    if (M <= 0.002) continue;
    const f = (1.06 * (1 - Math.exp(-M * 1.15))) / M;
    for (let k = 0; k < 3; k++) z[i + k] += c[k] * f;
  }
}

/** Trägt Deckendes auf die Farbe auf. */
export function trageAuf(ziel: Bild, e: Ebene, o: Auftrag = DECKSTRICH): void {
  const m = striche(e, false, o), q = e.b, z = ziel.d;
  for (let i = 0; i < z.length; i += 4) {
    const al = q.d[i + 3] * o.rest + m.d[i + 3] * (1 - o.rest);
    if (al <= 0) continue;
    for (let k = 0; k < 4; k++) z[i + k] = q.d[i + k] * o.rest + m.d[i + k] * (1 - o.rest) + z[i + k] * (1 - al);
  }
}
