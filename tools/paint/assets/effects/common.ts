// Gemeinsames der Effekte: leeres Blatt, Lage, Staubballen aus Pinselstrichen, Krumen. Einheit = ein Punkt des Vorbilds (45,3 je Unit),
// Gehlinie y = 0, nach oben negativ. `f` = Bildpunkte je Einheit.
import { Bild, fbm, glatt, glutbild, hex, klemme, MASSSTAB, mix3, strich, zufall, type Bewegung, type Ebenen, type RGB, type Strichart, type Stueck } from '../../core';

export type P2 = [number, number];
export const TAU = Math.PI * 2;

/** Erdfarben des Staubs, dunkel nach hell; Licht und Nacht kommen erst im Spiel dazu. */
export const ERDE = hex('#3d2f25'), LEHM = hex('#80694f'), STAUB = hex('#b89f7d'), STAUB_H = hex('#eadbbd');

/** Leeres Bild von x0 … x1 und y0 … 0 (samt Rand `unten`) mit Farbe, Normalen und Glut. */
export function leer([x0, x1]: P2, y0: number, f: number, unten = 6): Ebenen {
  const w = Math.ceil((x1 - x0) * f), h = Math.ceil((unten - y0) * f), e: Ebenen = { farbe: new Bild(w, h), normal: new Bild(w, h), fx: -x0 * f, fy: -y0 * f };
  return e;
}

/** Nur Licht: Farbe bleibt leer, Normalen entfallen. */
export function dunkel(rx: number, ry: number, f: number): Ebenen {
  const w = Math.ceil(rx * 2 * f), h = Math.ceil(ry * 2 * f), e: Ebenen = { farbe: new Bild(w, h), fx: (rx * f), fy: ry * f };
  glutbild(e);
  return e;
}

/** Ein Punkt über Farbe und Normalen: gerade Farbe, Normale −1 … 1. */
function deck(e: Ebenen, i: number, c: RGB, [nx, ny]: P2, a: number): void {
  const n = [0.5 + nx / 2, 0.5 + ny / 2, 0.47], r = 1 - a, { farbe, normal } = e;
  for (let q = 0; q < 3; q++) farbe.d[i + q] = c[q] * a + farbe.d[i + q] * r;
  farbe.d[i + 3] = a + farbe.d[i + 3] * r;
  if (!normal) return;
  for (let q = 0; q < 3; q++) normal.d[i + q] = n[q] * a + normal.d[i + q] * r;
  normal.d[i + 3] = a + normal.d[i + 3] * r;
}

/** Ein Tupfer auf Farbe und Normalen zugleich, damit das Licht der Szene ihn mitnimmt. */
export function tupfer(e: Ebenen, f: number, [X, Y]: P2, win: number, [l, b]: P2, c: RGB, a: number, seed: number, n: P2 = [0, -0.4], o: Strichart = { form: 2 }): void {
  if (a < 0.01) return;
  const x = e.fx + X * f, y = e.fy + Y * f, L = Math.max(0.8, l * f), B = Math.max(0.6, b * f);
  strich(e.farbe, x, y, win, L, B, c, a, seed, { var: 0.1, ...o });
  if (e.normal) strich(e.normal, x, y, win, L, B, [0.5 + n[0] / 2, 0.5 + n[1] / 2, 0.47], a, seed, { ...o, var: 0 });
}

/** Staubballen: Mitte, Halbmesser, Deckkraft; `dreh` rollt ihn, `platt` drückt ihn an den Boden. */
export interface Ballen { x: number; y: number; r: number; a: number; seed: number; dreh?: number; platt?: number; hell?: number }

const tonwert = (dy: number, n: number, hell: number): RGB => {
  const t = klemme(0.48 - dy * 0.6 + (n - 0.5) * 1.5 + hell);
  return t < 0.5 ? mix3(LEHM, STAUB, t * 2) : mix3(STAUB, STAUB_H, t * 2 - 1);
};

/** Weicher, ausgefranster Grund des Ballens. */
function grund(e: Ebenen, f: number, o: Ballen): void {
  const p = o.platt ?? 1, R = Math.max(1.5, o.r * f), cx = e.fx + o.x * f, cy = e.fy + o.y * f, { w, h } = e.farbe, seed = o.seed;
  for (let y = Math.max(0, Math.floor(cy - R * p)); y < Math.min(h, cy + R * p); y++) for (let x = Math.max(0, Math.floor(cx - R)); x < Math.min(w, cx + R); x++) {
    const dx = (x + 0.5 - cx) / R, dy = (y + 0.5 - cy) / (R * p), d = Math.hypot(dx, dy);
    if (d >= 1) continue;
    const v = (o.dreh ?? 0) + (1 - d) * 1.3, c = Math.cos(v), s = Math.sin(v), n = fbm((dx * c - dy * s) * 2.1 + seed * 7.1 + 60, (dx * s + dy * c) * 2.1 + seed * 3.7 + 60, 3, 23);
    const a = o.a * 0.92 * glatt(0, 0.46, (1 - d) * 1.6 - (1 - n) * 0.86);
    if (a > 0.004) deck(e, (y * w + x) * 4, tonwert(dy, n, o.hell ?? 0), [dx * 0.75, dy * 0.75 - 0.1], a);
  }
}

/** Staubballen: weicher Grund, darüber gerollte Borstenstriche in den Tönen des Ballens. */
export function ballen(e: Ebenen, f: number, o: Ballen): void {
  if (o.a < 0.012) return;
  grund(e, f, o);
  const z = zufall(o.seed * 97 + 11), n = Math.round(klemme(o.r * 0.9, 5, 16)), p = o.platt ?? 1;
  for (let i = 0; i < n; i++) {
    const w = z() * TAU + (o.dreh ?? 0), q = 0.25 + 0.55 * Math.sqrt(z()), k = z(), ux = Math.cos(w) * q, uy = Math.sin(w) * q;
    const x = o.x + ux * o.r, y = o.y + uy * o.r * p, win = Math.atan2(Math.cos(w) * p, -Math.sin(w)) + (k - 0.5) * 0.7;
    tupfer(e, f, [x, y], win, [o.r * (0.24 + 0.2 * k), o.r * (0.07 + 0.06 * z())], tonwert(uy * 1.2, 0.35 + 0.4 * k, o.hell ?? 0), o.a * 0.42 * (1 - q * 0.55), i + o.seed, [ux * 0.8, uy * 0.8 - 0.1], { form: 0, trocken: 0.7, var: 0.16, kr: 0.5 });
  }
}

/** Krume oder Span in einer Wurfbahn: Start, Geschwindigkeit in Einheiten je Sekunde, Größe. */
export interface Krume { x: number; y: number; vx: number; vy: number; g: number; c: RGB; lang?: number }

/** Schwerkraft in Einheiten je Sekunde². */
const FALL = 620;

/** Setzt Krumen zur Zeit s; was auf dem Boden liegt, verblasst dort bis `ende`. */
export function krumen(e: Ebenen, f: number, alle: Krume[], s: number, ende: number): void {
  alle.forEach((k, i) => {
    const boden = (-k.vy + Math.sqrt(Math.max(0, k.vy * k.vy - 2 * FALL * k.y))) / FALL, t = Math.min(s, boden), x = k.x + k.vx * t, y = Math.min(-0.6, k.y + k.vy * t + (FALL / 2) * t * t);
    const dreh = i * 1.7 + (t * k.vx) / 9, a = klemme((ende - s) / (ende * 0.35));
    tupfer(e, f, [x, y], dreh, [k.g * (k.lang ?? 1.3), k.g * 0.7], k.c, a, i + 3);
  });
}

export const bild = (id: string, bewegungen: Record<string, Bewegung>, dichte = 1): Stueck => ({ id: `effekte/${id}`, masstab: MASSSTAB * dichte, bewegungen });
