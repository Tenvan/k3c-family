// Vom Formenblatt zum Bild: Licht rechnen oder Werte für den Shader ablegen, danach zwei Lagen Borstenstriche, die an der Kante ihrer Form
// anhalten. Fernes am Ofen bekommt fertiges Licht (Art „farbe“), alles andere beleuchtet das Spiel.
import { Bild, glatt, helligkeit, klemme, mix, rausch, zufall, type Ebenen, type RGB } from '../../core';
import type { Blech } from './sheet';

const BORSTE = new Float32Array(1024);
{
  const r = zufall(77);
  for (let i = 0; i < 1024; i++) BORSTE[i] = r();
}

interface Zug { abstand: number; l: number; b: number; dreh: number; deck: number; ton: number; seed: number }
/** Ein Strich: Mitte, Richtung, halbe Länge und Breite, Form, zu der er gehört, Werte je Bild. */
interface Lage { x: number; y: number; c: number; s: number; L: number; B: number; id: number; nr: number; f: RGB[] }

/** Deckung einer Borste an der Stelle (u, v) des Strichs. */
const borste = (u: number, v: number, m: number, q: Lage) => klemme((1 - u - m * 0.35) * q.L * 0.35 + 0.1) * klemme((1 - Math.abs(v)) * q.B + 0.15) * (1 - 0.5 * m * u);

function setze(z: Bild[], a: Float32Array, b: Blech, q: Lage, deck: number): void {
  const { w, h } = b, ex = Math.abs(q.c) * q.L + Math.abs(q.s) * q.B + 1, ey = Math.abs(q.s) * q.L + Math.abs(q.c) * q.B + 1, n = Math.max(2, q.B * 1.6), so = (q.nr * 37) & 1023;
  for (let py = Math.max(0, Math.floor(q.y - ey)); py <= Math.min(h - 1, q.y + ey); py++) for (let px = Math.floor(q.x - ex); px <= q.x + ex; px++) {
    const X = b.spalte(px), j = py * w + X;
    if (X < 0 || b.id[j] !== q.id || a[j] <= 0) continue;
    const dx = px + 0.5 - q.x, dy = py + 0.5 - q.y, u = Math.abs(dx * q.c + dy * q.s) / q.L, v = (-dx * q.s + dy * q.c) / q.B;
    if (u > 1 || v > 1 || v < -1) continue;
    const m = BORSTE[(so + (((v * 0.5 + 0.5) * n) | 0)) & 1023], k = borste(u, v, m, q) * deck;
    if (k > 0) trage(z, j * 4, q.f, k, 1 + (m - 0.5) * 0.2, a[j]);
  }
}

/** Mischt die Werte eines Strichs in alle Bilder; nur im ersten wirkt die Borste. */
function trage(z: Bild[], i: number, f: RGB[], k: number, borst: number, a: number): void {
  for (let n = 0; n < z.length; n++) for (let p = 0; p < 3; p++) z[n].d[i + p] = f[n][p] * (n ? 1 : borst) * k * a + z[n].d[i + p] * (1 - k);
}

/** Übermalt alle Bilder mit denselben Strichen; nur das erste trägt Verstimmung (`warm` kippt sie zwischen Rot und Blau). */
function streiche(q: Bild[], b: Blech, o: Zug, warm: boolean): Bild[] {
  const z = q.map((k) => k.kopie()), r = zufall(o.seed), N = Math.ceil((b.w * b.h) / (o.abstand * o.abstand));
  for (let i = 0; i < N; i++) {
    const x = r() * b.w, y = r() * b.h, [R1, R2, R3, R4] = [r(), r(), r(), r()], k = (y | 0) * b.w + (x | 0), al = b.a[k];
    if (al < 0.45) continue;
    const g = 1 + (R1 - 0.5) * 2 * o.ton, t = warm ? (R2 - 0.5) * o.ton : 0, w = b.dir[k] + (R3 - 0.5) * o.dreh, stufen = [[g + t, g, g - t], [1, 1, 1]];
    const f = q.map((bild, n): RGB => [0, 1, 2].map((p) => (bild.d[k * 4 + p] * stufen[Math.min(n, 1)][p]) / al) as RGB);
    setze(z, b.a, b, { x, y, c: Math.cos(w), s: Math.sin(w), L: o.l * (0.6 + R4 * 0.8), B: Math.max(0.5, o.b * (0.65 + R1 * 0.7)), id: b.id[k], nr: i, f }, o.deck);
  }
  return z;
}

export interface Pinsel { l?: number; b?: number; abstand?: number; deck?: number; seed?: number; dreh?: number }

/** Zwei Lagen Striche, danach ein Teil zurück zur Vorlage, damit die Form nicht verschmiert. */
function bemale(q: Bild[], b: Blech, eingabe: Pinsel, warm: boolean): Bild[] {
  const o = { l: 10, b: 2, abstand: 4, deck: 0.75, seed: 1, dreh: 0.24, ...eingabe };
  let m = streiche(q, b, { ...o, deck: 0.66, ton: 0.08 }, warm);
  m = streiche(m, b, { abstand: o.abstand * 0.85, l: o.l * 0.6, b: o.b * 0.5, dreh: 0.3, seed: o.seed + 1, deck: 0.55, ton: 0.13 }, warm);
  for (const [n, bild] of m.entries()) for (let i = 0; i < bild.d.length; i++) bild.d[i] = mix(q[n].d[i], bild.d[i], o.deck);
  return m;
}

/** Feines Relief der Oberfläche in x- und y-Richtung; auf dem Ring läuft es um. */
function unruhe(b: Blech, x: number, y: number): [number, number] {
  const p6 = b.ring ? Math.round(b.w / 6) : 0, p17 = b.ring ? Math.round(b.w / 17) : 0, k6 = p6 ? p6 / b.w : 1 / 6, k17 = p17 ? p17 / b.w : 1 / 17;
  const fein = (u: number, v: number) => rausch(u * k6, v / 6, 9, p6), grob = (u: number, v: number) => rausch(u * k17, v / 23, 11, p17), f = fein(x, y), g = grob(x, y);
  return [(f - fein(x + 2, y)) * 0.9 + (g - grob(x + 4, y)) * 1.2, (f - fein(x, y + 2)) * 0.9 + (g - grob(x, y + 4)) * 1.2];
}

/** Normale einer Stelle mit Unruhe, z zum Betrachter. */
function normale(b: Blech, x: number, y: number, rau: number): RGB {
  const i = y * b.w + x, [ux, uy] = unruhe(b, x, y);
  let nx = b.nx[i] + ux * rau, ny = b.ny[i] + uy * rau;
  const L = Math.hypot(nx, ny);
  if (L > 1) [nx, ny] = [nx / L, ny / L];
  return [nx, ny, Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny))];
}

/** Ruft `f` für jeden bemalten Punkt: Stelle, Ort in Punkten, Normale. */
function jede(b: Blech, rau: number, f: (i: number, X: number, Y: number, n: RGB) => void): void {
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
    const i = y * b.w + x;
    if (b.a[i] > 0.003) f(i, x / b.S + b.ox, y / b.S + b.oy, normale(b, x, y, rau));
  }
}

/** Licht im Raum: Punkt oder waagerechtes Band (x bis x1). z < 0 = hinter der Form, r = Reichweite. */
export interface Quelle { x: number; x1?: number; y: number; z: number; f: RGB; k: number; r: number }
export interface Stimmung { amb: (x: number, y: number) => RGB; unten: RGB; quellen: Quelle[] }
export interface Auftrag extends Pinsel { dunst?: (x: number, y: number) => [RGB, number]; rau?: number; saum?: number }

/** Beitrag einer Quelle: matter Anteil und Glanz. */
function strahle(q: Quelle, x: number, y: number, n: RGB, lk: number): [number, number] {
  const lx = q.x1 === undefined ? q.x : klemme(x, q.x, q.x1), dx = lx - x, dy = q.y - y, d2 = dx * dx + dy * dy, d = Math.sqrt(d2 + q.z * q.z) || 1;
  const v = klemme((n[0] * dx + n[1] * dy + n[2] * q.z) / d), t = (q.k * (0.35 + 0.65 * lk)) / (1 + d2 / (q.r * q.r));
  return [v * t, v ** 5 * t];
}

/** Rechnet Licht auf das Blatt, mischt Dunst dazu und übermalt es: Art „farbe“. */
export function leuchte(b: Blech, S: Stimmung, o: Auftrag = {}): Bild {
  const z = new Bild(b.w, b.h), saum = (o.saum ?? 0) * 0.2;
  jede(b, o.rau ?? 0.35, (i, X, Y, n) => {
    const a = b.a[i], lk = klemme(b.lk[i]), A = S.amb(X, Y), ob = klemme(0.5 - 0.6 * n[1]), ao = 0.3 + 0.7 * lk, blank = b.gl[i] * 0.55 + saum;
    const licht = S.quellen.map((q) => strahle(q, X, Y, n, lk)), [df, dk] = o.dunst ? o.dunst(X, Y) : [[0, 0, 0], 0];
    for (let k = 0; k < 3; k++) {
      let c = mix(S.unten[k], A[k], ob) * ao, s = 0;
      for (const [nr, q] of S.quellen.entries()) {
        c += q.f[k] * licht[nr][0];
        s += q.f[k] * licht[nr][1] * blank;
      }
      z.d[i * 4 + k] = (((b.alb[i * 3 + k] / a) * c * 1.5 + s) * (1 - dk) + df[k] * dk) * a;
    }
    z.d[i * 4 + 3] = a;
  });
  return bemale([z], b, o, true)[0];
}

/** Stelle des Blatts für die Tonarten: Ort, Helligkeit der Eigenfarbe, Normale, Lichtanteil. */
export interface Stelle { x: number; y: number; hell: number; nx: number; ny: number; lk: number }

/** Legt je Punkt drei Kanäle ab. Rot (und mit `zuwachs` Grün) sind Helligkeiten und tragen Borsten, der Rest bleibt im Strich gleich. */
export function alsTon(b: Blech, werte: (q: Stelle) => RGB, o: Pinsel & { rau?: number; zuwachs?: boolean } = {}): Bild {
  const ton = new Bild(b.w, b.h), rest = new Bild(b.w, b.h), g = o.zuwachs ? ton : rest;
  jede(b, o.rau ?? 0.45, (i, x, y, [nx, ny]) => {
    const a = b.a[i], k = i * 3, w = werte({ x, y, hell: helligkeit(b.alb[k], b.alb[k + 1], b.alb[k + 2]) / a, nx, ny, lk: klemme(b.lk[i]) });
    ton.d[i * 4] = klemme(w[0]) * a;
    g.d[i * 4 + 1] = klemme(w[1]) * a;
    rest.d[i * 4 + 2] = klemme(w[2]) * a;
    ton.d[i * 4 + 3] = rest.d[i * 4 + 3] = a;
  });
  const [t, r] = bemale([ton, rest], b, o, false);
  for (let i = 0; i < t.d.length; i += 4) {
    if (!o.zuwachs) t.d[i + 1] = r.d[i + 1];
    t.d[i + 2] = r.d[i + 2];
  }
  return t;
}

/** Art „fern“: Rot Ton, Grün Seite zum Licht, Blau Dunst. Unterseiten sind hell, denn der Lavasee leuchtet von unten. */
export const alsFern = (dunst: (x: number, y: number) => number, o: { grund?: number; unten?: number; seite?: number } = {}) => (q: Stelle): RGB => {
  const li = (o.grund ?? 0.2) + (q.hell - 0.36) * 0.75 + (o.unten ?? 0.5) * glatt(0.12, 0.95, q.ny) + 0.05 * Math.max(0, -q.ny);
  return [li * (0.25 + 0.75 * q.lk), 0.5 + 0.5 * klemme(q.nx * (o.seite ?? 0.8), -1, 1), klemme(dunst(q.x, q.y))];
};

/** Art „körper“: Eigenfarbe und Normalen, Licht und Dunst rechnet das Spiel. (fx, fy) = Fußpunkt in Punkten des Vorbilds. */
export function alsKoerper(b: Blech, [fx, fy]: [number, number], o: Pinsel & { rau?: number } = {}): Ebenen {
  const farbe = new Bild(b.w, b.h), normal = new Bild(b.w, b.h);
  jede(b, o.rau ?? 0.45, (i, _x, _y, [nx, ny]) => {
    const a = b.a[i];
    for (let c = 0; c < 3; c++) farbe.d[i * 4 + c] = b.alb[i * 3 + c];
    normal.d.set([(0.5 + nx / 2) * a, (0.5 + ny / 2) * a, Math.min(1, (klemme(b.lk[i]) * (1 + b.gl[i])) / 2) * a], i * 4);
    farbe.d[i * 4 + 3] = normal.d[i * 4 + 3] = a;
  });
  const [f, n] = bemale([farbe, normal], b, o, true);
  return { farbe: f, normal: n, fx: (fx - b.ox) * b.S, fy: (fy - b.oy) * b.S };
}
