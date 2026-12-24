// Pinsel des Feuers: Farben, gebogener Borstenzug und Striche, die in der Strömung mitschwimmen. Lagen von grob nach fein.
import { glatt, hash2, hex, klemme, mix, reihe, type Bild, type RGB } from '../../core';
import type { Messwert, Strom } from './fireFlow';

const GLUT = ['#1c0b0a', '#5a150b', '#a92c0e', '#e25a14', '#ff932a', '#ffcb5e', '#fff1c0'].map(hex);
export const RAUCH = ['#0f1721', '#1c2630', '#33404b', '#5d6a72', '#8fa0a4'].map(hex);

/** Farbe der Hitze: verkohlt bei 0, weißgelb und überhell ab 1. */
export function glut(v: number): RGB {
  const c = reihe(GLUT, v), k = 1 + 0.4 * glatt(0.72, 1.15, v);
  return [c[0] * k, c[1] * k, c[2] * k];
}

const BORSTEN = Float32Array.from({ length: 4096 }, (_v, i) => hash2(i, 7, 77));
/** Dicke des Zugs entlang seiner Länge, je nach Spitze vorgerechnet. */
const PROFIL = new Float32Array(66);

export interface Zugart { trocken?: number; spitz?: number; kante?: number }

/** Gebogener Borstenzug durch `n` Punkte (x, y im Wechsel): läuft spitz aus, die Borsten werden zum Ende trocken. */
export function borstenzug(z: Bild, p: Float32Array, n: number, br: number, von: RGB, nach: RGB, a: number, seed: number, o: Zugart = {}): void {
  const spitz = o.spitz ?? 0.7;
  for (let i = 0; i < 66; i++) {
    const u = Math.min(1, i / 64);
    PROFIL[i] = (0.22 + 0.78 * Math.sin(Math.min(1, u * 2.7) * 1.5708)) * (1 - u * u) ** spitz + 0.05;
  }
  const borsten = Math.max(2, Math.min(18, br * 1.7));
  for (let i = 0; i < n - 1; i++) zugstueck(z, p, i, n - 1, br, [von, nach], a, { trocken: o.trocken ?? 0.5, kante: o.kante ?? 0, borsten, so: (seed * 131) & 4095 });
}

interface Stueckart { trocken: number; kante: number; borsten: number; so: number }

function zugstueck(z: Bild, p: Float32Array, i: number, N: number, br: number, [f0, f1]: [RGB, RGB], a: number, o: Stueckart): void {
  const ax = p[i * 2], ay = p[i * 2 + 1], dx = p[i * 2 + 2] - ax, dy = p[i * 2 + 3] - ay, L = Math.sqrt(dx * dx + dy * dy);
  if (L < 0.01) return;
  const c = dx / L, s = dy / L, vor = i ? 0 : (-br * 0.6) / L, m = br + 1, d = z.d;
  const x0 = Math.max(0, Math.floor(Math.min(ax, ax + dx) - m)), x1 = Math.min(z.w - 1, Math.max(ax, ax + dx) + m), y0 = Math.max(0, Math.floor(Math.min(ay, ay + dy) - m)), y1 = Math.min(z.h - 1, Math.max(ay, ay + dy) + m);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const qx = x + 0.5 - ax, qy = y + 0.5 - ay, t = (qx * c + qy * s) / L;
    if (t < vor || t >= 1) continue;
    // Vor dem ersten Punkt liegt eine runde Kappe
    const u = t < 0 ? 0 : (i + t) / N, kappe = t < 0 ? (t * L) / (br * 0.6) : 0, dick = PROFIL[(u * 64) | 0] * br * Math.sqrt(Math.max(0, 1 - kappe * kappe)), ab = -qx * s + qy * c, abstand = Math.abs(ab);
    if (abstand >= dick + 0.5) continue;
    const v = abstand >= dick ? Math.sign(ab) * 0.999 : ab / dick, q = (v * 0.5 + 0.5) * o.borsten, qi = q | 0, qf = q - qi;
    const b = BORSTEN[(o.so + qi) & 4095] * (1 - qf) + BORSTEN[(o.so + qi + 1) & 4095] * qf, ende = 1 - u - b * 0.32;
    let al = Math.min(1, dick - abstand + 0.5) * Math.min(1, dick * 1.9) * (1 - o.trocken * b * (0.25 + 0.75 * u)) * a * (1 + kappe);
    if (o.kante > 0) al *= glatt(0, 1, (1 - Math.abs(v) + 0.25 / dick) / o.kante);
    if (ende < 0.08) al *= Math.max(0, ende * 12.5);
    if (al <= 0.004) continue;
    const k = (0.88 + 0.24 * b) * al, r = 1 - al, j = (y * z.w + x) * 4;
    for (let e = 0; e < 3; e++) d[j + e] = (f0[e] + (f1[e] - f0[e]) * u) * k + d[j + e] * r;
    d[j + 3] = al + d[j + 3] * r;
  }
}

/** Eine Lage Striche: Raster, Maße, Deckung, Hitzeschwelle `ab`, Lebensdauer in Sekunden. */
export interface Lage {
  abstand: number; br: number; lang: number; deck: number; ab: number; leben: number; streck: number; trocken: number; ton: number;
  /** Lichter: heller als die Hitze an ihrem Ort. */
  heller?: number;
  /** Feine Fransen, die aus der Flamme hinausziehen. */
  franse?: boolean;
}

/** Wie gemalt wird: Farbe und Deckung aus Hitze und Ruß, dazu ein Zug, der die Striche ausrichtet. */
export interface Malart {
  hell: number; mass: number;
  zug: (x: number, y: number) => [number, number];
  farbe: (hitze: number, russ: number, x: number, y: number, zufall: number) => RGB;
  deck: (hitze: number, russ: number) => number;
}

interface Schwimmer { x: number; y: number; alter: number; leben: number; seed: number }
const PUNKTE = 6;

export class Schwarm {
  private alle: Schwimmer[] = [];
  private takt = 0;
  private readonly m: Messwert = [0, 0, 0, 0];

  /** `umlauf` in Schritten: In einer Schleife entstehen nach einem Umlauf wieder dieselben Striche. */
  constructor(readonly o: Lage, private readonly umlauf = 0) {}

  schritt(st: Strom, dt: number): void {
    const { abstand: A, ab } = this.o, { lage } = st, m = this.m, gw = Math.ceil((st.w * st.c) / A), gh = Math.ceil((st.h * st.c) / A), belegt = new Uint8Array(gw * gh), neu: Schwimmer[] = [];
    for (const s of this.alle) {
      s.alter += dt;
      if (s.alter >= s.leben) continue;
      st.lies(s.x, s.y, m);
      st.lies(s.x + m[2] * dt * 0.5, s.y + m[3] * dt * 0.5, m);
      s.x += m[2] * dt;
      s.y += m[3] * dt;
      st.lies(s.x, s.y, m);
      if (Math.max(m[0], m[1] * 0.8) < ab * 0.45) s.alter += dt * 2;
      const gx = Math.floor((s.x - lage.x) / A), gy = Math.floor((s.y - lage.y) / A);
      if (gx < 0 || gy < 0 || gx >= gw || gy >= gh) continue;
      if (belegt[gy * gw + gx]++ >= 3) s.alter += dt * 3;
      neu.push(s);
    }
    for (let i = 0; i < gw * gh; i++) if (!belegt[i]) this.saee(st, i, gw, gw * gh, neu);
    this.alle = neu;
    this.takt++;
  }

  /** Neuer Strich in einer leeren Zelle, wenn es dort brennt oder raucht. */
  private saee(st: Strom, i: number, gw: number, zellen: number, neu: Schwimmer[]): void {
    const { abstand: A, ab, leben } = this.o, seed = 1 + i + zellen * (this.umlauf ? this.takt % this.umlauf : this.takt);
    const x = st.lage.x + ((i % gw) + hash2(seed, 1, 3)) * A, y = st.lage.y + (Math.floor(i / gw) + hash2(seed, 2, 3)) * A, m = st.lies(x, y, this.m);
    if (Math.max(m[0], m[1] * 0.8) < ab) return;
    neu.push({ x, y, alter: hash2(seed, 5, 3) * 0.02, leben: leben * (0.6 + 0.8 * hash2(seed, 3, 3)) * (m[0] > 0.3 ? 1 : 1.9), seed });
  }

  /** Malt die Lage, Kaltes zuerst, damit die Lichter obenauf liegen. */
  male(z: Bild, st: Strom, m: Malart): void {
    const alle = this.alle.map((s) => ({ s, q: st.lies(s.x, s.y, [0, 0, 0, 0]) })).sort((a, b) => a.q[0] - b.q[0] || a.s.seed - b.s.seed);
    for (const { s, q } of alle) this.strich(z, st, m, s, q);
  }

  private strich(z: Bild, st: Strom, m: Malart, s: Schwimmer, [T, russ, u, v]: Messwert): void {
    const o = this.o, hz = T * m.hell, kalt = 1 - glatt(0.12, 0.35, hz), tempo = Math.hypot(u, v);
    if (Math.max(hz, russ * 0.8) < o.ab * 0.5 || (kalt > 0.6 && o.heller)) return;
    // Fransen nur an der oberen Kante der Flamme
    if (o.franse && (tempo > 620 || hz < 0.14 || st.lies(s.x, s.y - 9 * m.mass, this.m)[0] * m.hell > hz * 0.72)) return;
    const z1 = hash2(s.seed, 11, 1) ** 2.6, z2 = hash2(s.seed, 12, 1), z3 = hash2(s.seed, 13, 1), warm = glatt(0.9, 0.35, hz);
    const lang = o.lang * (0.42 + 1.75 * z1) * mix(1, klemme(0.5 + tempo / 260, 0.7, o.franse ? 1.15 : 2.2), o.streck), br = o.br * (0.42 + 1.5 * z1) * mix(1, 1.45, kalt);
    const auf = Math.min(1, s.alter / 0.03 + 0.4) * Math.min(1, (s.leben - s.alter) / 0.07), al = o.deck * auf * klemme(m.deck(hz, russ) * 1.15) * mix(1, 0.8, warm);
    if (al <= 0.02) return;
    const zug = m.zug(s.x, s.y), zk = 1 - 0.6 * kalt, p = bahn(st, [s.x, s.y], lang, z3, [zug[0] * zk, zug[1] * zk], o.franse);
    const ton = hz + (z2 - 0.5) * 2 * o.ton + (o.heller ?? 0), von = m.farbe(ton + 0.05, russ, s.x, s.y, z3), nach = m.farbe(ton - (o.franse ? 0.34 : mix(0.12, 0.26, warm)), russ, s.x, s.y, z3);
    for (let i = 0; i < PUNKTE; i++) {
      p[i * 2] -= st.lage.x;
      p[i * 2 + 1] -= st.lage.y;
    }
    borstenzug(z, p, PUNKTE, br, von, nach, al, s.seed, { trocken: o.trocken, spitz: o.franse ? 1.1 : mix(0.8, 0.35, kalt), kante: o.heller ? 0 : mix(0.12, 0.75, warm) });
  }
}

const WEG = new Float32Array(PUNKTE * 2), MESS: Messwert = [0, 0, 0, 0];

/** Richtung des Strichs: mit der Strömung; wo sie steht, entlang der Ränder von Hitze und Ruß. */
function richtung(st: Strom, x: number, y: number, vor: [number, number]): [number, number] {
  const e = 3 * st.c, dichte = (X: number, Y: number) => st.lies(X, Y, MESS)[0] + MESS[1];
  st.lies(x, y, MESS);
  const u = MESS[2] + vor[0], v = MESS[3] + vor[1], s = Math.hypot(u, v) + 1e-3, k = glatt(14, 90, s);
  let dx = (u / s) * k, dy = (v / s) * k;
  if (k < 1) {
    const gx = dichte(x + e, y) - dichte(x - e, y), gy = dichte(x, y + e) - dichte(x, y - e), l = Math.hypot(gx, gy) + 1e-3, seite = -gy * u + gx * v < 0 ? -1 : 1;
    dx += ((seite * -gy) / l) * (1 - k);
    dy += ((seite * gx) / l) * (1 - k);
  }
  const l = Math.hypot(dx, dy) || 1;
  return [dx / l, dy / l];
}

/** Dreht (dx, dy) zur Strömung hin, je Schritt höchstens 30 Grad: Der Pinsel macht keine Knicke. */
function schwenke([dx, dy]: [number, number], [rx, ry]: [number, number]): [number, number] {
  const s = rx * dx + ry * dy < 0 ? -0.75 : 0.75, nx = dx * 0.25 + rx * s, ny = dy * 0.25 + ry * s, l = Math.hypot(nx, ny) || 1;
  if ((nx * dx + ny * dy) / l >= 0.866) return [nx / l, ny / l];
  const g = dx * ny - dy * nx < 0 ? -0.5 : 0.5;
  return [dx * 0.866 - dy * g, dx * g + dy * 0.866];
}

/** Punkte entlang der Strömung durch (x, y); mit `hinaus` beginnt der Strich dort. */
function bahn(st: Strom, [x, y]: [number, number], lang: number, z: number, vor: [number, number], hinaus = false): Float32Array {
  const h = lang / (PUNKTE - 1), k = hinaus ? 0 : Math.round((PUNKTE - 1) * (0.4 + 0.25 * z)), start = richtung(st, x, y, vor);
  WEG[k * 2] = x;
  WEG[k * 2 + 1] = y;
  for (const w of [1, -1]) {
    let X = x, Y = y, d = start;
    for (let i = k + w; i >= 0 && i < PUNKTE; i += w) {
      X += d[0] * h * w;
      Y += d[1] * h * w;
      WEG[i * 2] = X;
      WEG[i * 2 + 1] = Y;
      d = schwenke(d, richtung(st, X, Y, vor));
    }
  }
  return WEG;
}

/** Lagen von grob nach fein; `g` = Strichgröße (1 Feuerball, 2 Meteor), `dicht` füllt große Flammen mit einer weiteren Lage. */
export function lagen(g: number, dicht = false, umlauf = 0): Schwarm[] {
  const o: Lage[] = [
    { abstand: 10 * g, br: 6.2 * g, lang: 30 * g, deck: 0.92, ab: 0.1, leben: 0.3, streck: 0.8, trocken: 0.45, ton: 0.07 },
    { abstand: 6 * g, br: 2.9 * g, lang: 19 * g, deck: 0.88, ab: 0.13, leben: 0.24, streck: 1, trocken: 0.6, ton: 0.11 },
    ...(dicht ? [{ abstand: 9, br: 3.2, lang: 22, deck: 0.82, ab: 0.16, leben: 0.2, streck: 0.9, trocken: 0.65, ton: 0.2 }] : []),
    { abstand: 7 * g, br: 1.2 * g, lang: 16 * g, deck: 0.92, ab: 0.34, leben: 0.2, streck: 1.2, trocken: 0.35, ton: 0.13, heller: 0.12 },
    { abstand: 5.5 * g, br: 1.5 * g, lang: 30 * g, deck: 0.85, ab: 0.15, leben: 0.22, streck: 0.9, trocken: 0.7, ton: 0.1, franse: true },
  ];
  return o.map((l) => new Schwarm(l, umlauf));
}
