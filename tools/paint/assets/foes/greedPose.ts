// Gierling: Haltung und Gerippe. Einheiten: Boden y = 0, x = 0 unter dem Becken, geduckt rund 660 hoch.
import { klemme, kurve, mix, type Pt } from '../../core';
import type { P2 } from './rig';

/** b Becken, c Brust, k Kopf, n nahe und f ferne Hand, l naher und r ferner Fuß; Winkel im Bogenmaß. */
export interface Haltung extends Record<string, number> {
  bx: number; by: number; cx: number; cy: number; kx: number; ky: number; kw: number; maul: number; auge: number;
  /** Buckel, gesträubtes Fell, Schulterdrehung (nahe Schulter vor). */
  bogen: number; straeub: number; dreh: number;
  /** Hand: Ziel, Winkel, Spreizung, Krümmung der Krallen, Knickrichtung des Ellbogens (1 = hinten unten). */
  nx: number; ny: number; nw: number; ns: number; nk: number; ne: number;
  fx: number; fy: number; fw: number; fs: number; fk: number; fe: number;
  lx: number; ly: number; lw: number; rx: number; ry: number; rw: number;
  /** Zug auf Fell und Fetzen. */
  zx: number; zy: number;
}

/** Lauernder Stand: Anfang und Ende aller Bewegungen. */
export const LAUER: Haltung = {
  bx: -84, by: -336, cx: 100, cy: -492, kx: 288, ky: -462, kw: 0.12, maul: 0.22, auge: 1, bogen: 8, straeub: 0.15, dreh: 0,
  nx: 236, ny: -128, nw: 1.25, ns: 1, nk: 0.5, ne: 1, fx: 424, fy: -232, fw: 0.75, fs: 1.15, fk: 0.5, fe: 1,
  lx: -170, ly: 0, lw: 0.95, rx: 84, ry: 0, rw: 0.84, zx: 0, zy: 0,
};

/** Weiches Glied mit eigenen Breiten je Seite: u = 0..1 entlang, v = -1 (Rücken) .. 1 (Bauch) quer. */
export interface Bahn { p: (u: number, v: number) => P2; n: (u: number, v: number) => P2; r: (u: number) => P2; kontur: () => P2[] }
export function bahn(m: P2[], breit: (u: number) => P2): Bahn {
  const k = kurve(m as Pt[], false, 10), N = k.length - 1;
  const roh = (u: number): P2 => {
    const q = klemme(u) * N, i = Math.min(N - 1, Math.floor(q)), t = q - i;
    return [mix(k[i][0], k[i + 1][0], t), mix(k[i][1], k[i + 1][1], t)];
  };
  const r = (u: number): P2 => {
    const a = roh(u - 0.06), c = roh(u + 0.06), l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
    return [(c[0] - a[0]) / l, (c[1] - a[1]) / l];
  };
  const p = (u: number, v: number): P2 => {
    const q = roh(u), d = r(u), b = breit(klemme(u)), s = v * (v < 0 ? b[0] : b[1]);
    return [q[0] - d[1] * s, q[1] + d[0] * s];
  };
  const seite = (v: number) => Array.from({ length: 27 }, (_q, i) => p(i / 26, v));
  return { p, r, n: (u, v) => [-r(u)[1] * v, r(u)[0] * v], kontur: () => [...seite(-1), ...seite(1).reverse()] };
}

/** Weicher Verlauf durch gleich verteilte Werte. */
export function stufen(a: number[], u: number): number {
  const q = klemme(u) * (a.length - 1), i = Math.min(a.length - 2, Math.floor(q)), t = q - i;
  return mix(a[i], a[i + 1], t * t * (3 - 2 * t));
}

const OBER = 262, UNTER = 272;
/** Zwei Knochen auf ein Ziel; was zu weit ist, holt die Hand heran. */
export function gelenk(a: P2, ziel: P2, [l1, l2]: P2, seite: number): [P2, P2] {
  const mx = (l1 + l2) * 0.985, roh = Math.hypot(ziel[0] - a[0], ziel[1] - a[1]) || 1, k = Math.min(1, mx / roh), z: P2 = [a[0] + (ziel[0] - a[0]) * k, a[1] + (ziel[1] - a[1]) * k];
  const d = Math.max(roh * k, Math.abs(l1 - l2) + 6), c = klemme((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), w = Math.atan2(z[1] - a[1], z[0] - a[0]) + seite * Math.acos(c);
  return [[a[0] + Math.cos(w) * l1, a[1] + Math.sin(w) * l1], z];
}

export interface Arm { schulter: P2; ellbogen: P2; hand: P2; w: number; spreiz: number; krumm: number }
export interface Bein { huefte: P2; ballen: P2; w: number }
export interface Gerippe { h: Haltung; rumpf: Bahn; armN: Arm; armF: Arm; beinN: Bein; beinF: Bein; kopf: (u: number, v: number) => P2; wehen: P2 }

const KOPF = 1.02, DICK = 0.95;

export function gerippe(h: Haltung): Gerippe {
  const a = Math.atan2(h.cy - h.by, h.cx - h.bx), ca = Math.cos(a), sa = Math.sin(a), d = Math.hypot(h.cx - h.bx, h.cy - h.by), kc = Math.cos(h.kw), ks = Math.sin(h.kw);
  const aus = (u: number, v: number): P2 => [h.bx + ca * u * d - sa * v, h.by + sa * u * d + ca * v], hals: P2 = [mix(h.cx, h.kx, 0.62), mix(h.cy, h.ky, 0.62) - 6];
  const rumpf = bahn([aus(-0.3, 26), aus(0, 0), aus(0.52, -34 - h.bogen), [h.cx, h.cy], hals], (u) => [stufen([24, 74, 104, 128, 60], u) * DICK, stufen([30, 66, 78, 92, 50], u) * DICK]);
  const arm = (schulter: P2, ziel: P2, seite: number, w: number, spreiz: number, krumm: number): Arm => {
    const [ellbogen, hand] = gelenk(schulter, ziel, [OBER, UNTER], seite);
    return { schulter, ellbogen, hand, w, spreiz, krumm };
  };
  return {
    h, rumpf, wehen: [h.zx, h.zy],
    armN: arm([h.cx + 6 + h.dreh, h.cy + 22], [h.nx, h.ny], h.ne, h.nw, h.ns, h.nk),
    armF: arm([h.cx + 56 - h.dreh, h.cy + 14], [h.fx, h.fy], h.fe, h.fw, h.fs, h.fk),
    beinN: { huefte: [h.bx - 6 - h.dreh * 0.5, h.by + 22], ballen: [h.lx, Math.min(0, h.ly) - 13], w: h.lw },
    beinF: { huefte: [h.bx + 40 + h.dreh * 0.5, h.by + 12], ballen: [h.rx, Math.min(0, h.ry) - 13], w: h.rw },
    kopf: (u, v) => [h.kx + (u * kc - v * ks) * KOPF, h.ky + (u * ks + v * kc) * KOPF],
  };
}

/** Lage der mittleren Krallenspitze ab Handwurzel, gleiche Rechnung wie beim Malen der Hand. */
export function kralle(w: number, spreiz: number, krumm: number): P2 {
  const l = 80, q = (-9 / 26) * spreiz * 0.46, teile: P2[] = [[0.52, q], [0.44, q + krumm * 0.75], [0.72, q + krumm * 1.45]], c = Math.cos(w), s = Math.sin(w);
  const u = 12 + teile.reduce((z, [k, r]) => z + l * k * Math.cos(r), 0), v = -5 + teile.reduce((z, [k, r]) => z + l * k * Math.sin(r), 0);
  return [u * c - v * s, u * s + v * c];
}
