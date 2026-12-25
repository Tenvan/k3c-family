// Gelände der Inseln: Küstenlinie, Höhen und Bodenfarben. Unter 0 liegt Meeresgrund, daraus rechnet water.ts Untiefen und Brandung.
import { fbm, glatt, hex, klemme, mix, mix3, type RGB } from '../../core';
import type { Stoff, Szene, V3 } from './mesh';

export type Hoehe = (x: number, z: number) => number;

/** Küste: Halbmesser, Zerklüftung `wild`, Höhe der Uferkante `kante` und Auslauf nach unten. */
export interface Kueste { rx: number; rz: number; wild?: number; kante?: number; keim: number; buchten?: [number, number, number][] }

/** Anteil bis zur Inselmitte: 0 an der Küste, 1 in der Mitte, negativ im Wasser. Buchten [x, z, Halbmesser] schneiden Wasser hinein. */
export function landmass(k: Kueste): Hoehe {
  const wild = k.wild ?? 0.3;
  return (x, z) => {
    const w = Math.atan2(z / k.rz, x / k.rx), r = Math.hypot(x / k.rx, z / k.rz), grob = fbm(Math.cos(w) * 1.5 + 7, Math.sin(w) * 1.5 + k.keim, 3, k.keim) - 0.5;
    let m = 1 - r / (1 + grob * wild * 2) + (fbm(x / 26, z / 26, 3, k.keim + 3) - 0.5) * 0.14 * wild * 3 * glatt(0, 0.4, r);
    for (const [bx, bz, br] of k.buchten ?? []) {
      const b = (Math.hypot((x - bx) * 0.86, z - bz) - br * (0.35 + 1.3 * fbm(x / 30, z / 30, 3, k.keim + 9))) / k.rx;
      m = m < 0 && b < 0 ? -Math.hypot(m, b) : Math.min(m, b);
    }
    return m;
  };
}

/** Berg: [x, z, Halbmesser, Höhe, Schroffheit]. */
export type Berg = [number, number, number, number, number];

/** Grat-Rauschen für Felsflanken. */
const grat = (x: number, z: number, keim: number) => 1 - Math.abs(fbm(x, z, 4, keim) * 2 - 1) * 1.7;

export function gelaende(k: Kueste, berge: Berg[], huegel = 9, eben: [number, number, number, number][] = []): Hoehe {
  const m = landmass(k), kante = k.kante ?? 7;
  return (x, z) => {
    const l = m(x, z);
    if (l < 0) return l * 130;
    let h = kante * glatt(0, 0.045, l) * (0.7 + 0.6 * fbm(x / 40, z / 40, 2, k.keim + 21)) + huegel * glatt(0.03, 0.5, l) * (0.4 + fbm(x / 46, z / 46, 3, k.keim + 5)) + l * 10;
    let hoch = 0;
    for (const [bx, bz, br, bh, sch] of berge) {
      const d = Math.hypot(x - bx, z - bz) / br, t = klemme(1 - d);
      if (t <= 0) continue;
      const w = Math.atan2(z - bz, x - bx), rippe = grat(Math.cos(w) * 1.9 + bx, Math.sin(w) * 1.9 + d * 0.8, k.keim + 31), fein = grat(x / 24 + bx, z / 24, k.keim + 37);
      const form = mix(t * t * (3 - 2 * t), t ** 1.55, sch), b = bh * form * (1 + sch * (0.62 * (rippe - 0.35) * glatt(0, 0.35, d) + 0.24 * (fein - 0.4)) * (1 - t * 0.6));
      hoch = Math.max(hoch, b) + Math.min(hoch, b) * 0.25 * (1 - sch * 0.8);
    }
    h += hoch * glatt(0, 0.12, l);
    // ebene Plätze für Bauten: [x, z, Halbmesser, Höhe]
    for (const [ex, ez, er, eh] of eben) h = mix(h, eh, 1 - glatt(er * 0.75, er * 1.25, Math.hypot(x - ex, z - ez)));
    return h;
  };
}

/** Legt das Höhenfeld als feines Netz in die Szene. */
export function boden(s: Szene, h: Hoehe, rx: number, rz: number, st: Stoff, schritt = 1.25): void {
  const nx = Math.ceil((rx * 2) / schritt), nz = Math.ceil((rz * 2) / schritt), X = (i: number) => -rx + i * schritt, Z = (j: number) => -rz + j * schritt;
  const y = Float32Array.from({ length: (nx + 1) * (nz + 1) }, (_v, i) => h(X(i % (nx + 1)), Z(Math.floor(i / (nx + 1))))), hole = (i: number, j: number) => y[Math.min(nz, Math.max(0, j)) * (nx + 1) + Math.min(nx, Math.max(0, i))];
  const n = (i: number, j: number): V3 => {
    const a = hole(i - 1, j) - hole(i + 1, j), c = hole(i, j - 1) - hole(i, j + 1), l = Math.hypot(a, 2 * schritt, c);
    return [a / l, (2 * schritt) / l, c / l];
  };
  const p = (i: number, j: number): V3 => [X(i), hole(i, j), Z(j)];
  s.stoff(st);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    if (Math.max(hole(i, j), hole(i + 1, j), hole(i, j + 1), hole(i + 1, j + 1)) <= 0) continue;
    s.vier(p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), [n(i, j), n(i, j + 1), n(i + 1, j + 1), n(i + 1, j)]);
  }
}

/** Bodenfarben einer Landschaft. */
export interface Erde { gras: RGB[]; fels: RGB[]; sand: RGB; schnee?: number; schicht?: number; steil?: number; strand?: number }

export const WALDLAND: Erde = { gras: ['#3f5a2c', '#5d7a35', '#86973f', '#b3ab55'].map(hex), fels: ['#4b4853', '#777178', '#aaa19c'].map(hex), sand: hex('#d3b88a'), schnee: 96 };

const aus = (f: RGB[], t: number): RGB => {
  const l = klemme(t) * (f.length - 1), i = Math.min(f.length - 2, Math.floor(l));
  return mix3(f[i], f[i + 1], l - i);
};

/** Stoff des Bodens: Strand, Wiese, Fels nach Steilheit, Schnee ab `schnee` Höhe; `pfad` 0..1 legt helle Wege darüber. */
export function erdstoff(e: Erde, keim: number, pfad?: (x: number, z: number) => number, extra?: (p: V3, f: RGB, n: V3) => RGB): Stoff {
  const steil = e.steil ?? 0.74;
  return (p, n) => {
    const [x, y, z] = p, r = fbm(x / 34, z / 34, 3, keim), r2 = fbm(x / 7, z / 7, 2, keim + 4), r3 = e.schicht ? fbm(x / 40 + 3, y / e.schicht + fbm(x / 20, z / 20, 2, keim), 3, keim + 8) : fbm(x / 8, z / 8 + y / 18, 4, keim + 8);
    let f = aus(e.gras, 0.1 + r * 0.75 + (r2 - 0.5) * 0.5);
    f = mix3(f, aus(e.fels, r3 * 1.5 - 0.25 + (n[1] - 0.4) * 0.3), 1 - glatt(steil - 0.1, steil + 0.06, n[1] + (r2 - 0.5) * 0.14));
    f = mix3(f, e.sand, (1 - glatt(1.4, e.strand ?? 5.5, y + (r2 - 0.5) * 3)) * glatt(0.55, 0.8, n[1]));
    if (e.schnee) f = mix3(f, [0.93, 0.95, 1], glatt(0, 14, y - e.schnee + (r2 - 0.5) * 26 + (r3 - 0.5) * 14) * glatt(0.32, 0.6, n[1]));
    if (pfad) f = mix3(f, [0.76, 0.64, 0.46], pfad(x, z) * 0.85);
    // nasser Saum an der Wasserkante
    f = mix3(f, [f[0] * 0.55, f[1] * 0.55, f[2] * 0.55], 1 - glatt(0.4, 2.6, y));
    return { f: extra ? extra(p, f, n) : f };
  };
}

/** Weg durch Punkte: 1 auf dem Weg, 0 daneben. */
export function weg(punkte: [number, number][], breite: number): (x: number, z: number) => number {
  return (x, z) => {
    let d = 1e9;
    for (let i = 0; i < punkte.length - 1; i++) {
      const [ax, az] = punkte[i], [bx, bz] = punkte[i + 1], dx = bx - ax, dz = bz - az, t = klemme(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz));
      d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t));
    }
    return 1 - glatt(breite * 0.5, breite, d + (fbm(x / 8, z / 8, 2, 5) - 0.5) * breite);
  };
}
