// Körper der Seekarte: eine Szene aus Dreiecken mit Stoffen. Achsen: x nach rechts, y nach oben, z zum Betrachter; eine Einheit = ein Bildpunkt.
import { zufall, type RGB } from '../../core';

export type V3 = [number, number, number];
/** Was ein Stoff an einer Stelle zeigt: Farbe und Glut (Fenster, Feuer) als Anteil, der nicht vom Licht abhängt. */
export interface Fleck { f: RGB; glut?: number }
export type Stoff = (p: V3, n: V3, keim: number) => Fleck;
/** Wohin ein Teil gestellt wird: Fuß, Drehung um die Hochachse, Größe, Neigung (Rollen um z). */
export interface Lage { x?: number; y?: number; z?: number; dreh?: number; s?: number; kipp?: number }

const minus = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const kreuz = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (v: V3): V3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
export const punkt = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

type Wandler = (p: V3, richtung: boolean) => V3;

function wandler(l: Lage, davor: Wandler): Wandler {
  const s = l.s ?? 1, c = Math.cos(l.dreh ?? 0), q = Math.sin(l.dreh ?? 0), k = Math.cos(l.kipp ?? 0), j = Math.sin(l.kipp ?? 0);
  return (p, richtung) => {
    const g = richtung ? 1 : s, a = p[0] * g, b = p[1] * g, x = a * k - b * j, y = a * j + b * k, z = p[2] * g;
    const o: V3 = [x * c + z * q, y, -x * q + z * c];
    return davor(richtung ? o : [o[0] + (l.x ?? 0), o[1] + (l.y ?? 0), o[2] + (l.z ?? 0)], richtung);
  };
}

/** Sammelt Dreiecke; `mit` stellt Teile an ihren Platz, `stoff` wählt den Stoff für alles Weitere. */
export class Szene {
  /** Je Dreieck 9 Lagen und 9 Normalen. */
  readonly p: number[] = [];
  readonly n: number[] = [];
  readonly m: number[] = [];
  readonly keime: number[] = [];
  readonly stoffe: Stoff[] = [];
  keim = 0;
  private nr = 0;
  private w: Wandler = (p) => p;

  stoff(s: Stoff, keim = 0): this {
    const i = this.stoffe.indexOf(s);
    this.nr = i < 0 ? this.stoffe.push(s) - 1 : i;
    this.keim = keim;
    return this;
  }

  mit(l: Lage, f: () => void): this {
    const alt = this.w;
    this.w = wandler(l, alt);
    f();
    this.w = alt;
    return this;
  }

  /** Wo ein Punkt der laufenden Lage in der Szene liegt. */
  ort(p: V3): V3 {
    return this.w(p, false);
  }

  tri(a: V3, b: V3, c: V3, na?: V3, nb?: V3, nc?: V3): void {
    const flach = na ?? norm(kreuz(minus(b, a), minus(c, a)));
    for (const q of [a, b, c]) this.p.push(...this.w(q, false));
    for (const q of [flach, nb ?? flach, nc ?? flach]) this.n.push(...this.w(q, true));
    this.m.push(this.nr);
    this.keime.push(this.keim);
  }

  /** Viereck, Ecken der Reihe nach. */
  vier(a: V3, b: V3, c: V3, d: V3, n?: [V3, V3, V3, V3]): void {
    this.tri(a, b, c, n?.[0], n?.[1], n?.[2]);
    this.tri(a, c, d, n?.[0], n?.[2], n?.[3]);
  }

  /** Fläche aus einem Raster von Punkten mit weichen Normalen. */
  flaeche(nu: number, nv: number, f: (u: number, v: number) => V3): this {
    const p: V3[][] = [];
    for (let j = 0; j <= nv; j++) p.push(Array.from({ length: nu + 1 }, (_v, i) => f(i / nu, j / nv)));
    const hole = (i: number, j: number) => p[Math.max(0, Math.min(nv, j))][Math.max(0, Math.min(nu, i))];
    const n = p.map((r, j) => r.map((_q, i) => norm(kreuz(minus(hole(i + 1, j), hole(i - 1, j)), minus(hole(i, j + 1), hole(i, j - 1))))));
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) this.vier(p[j][i], p[j][i + 1], p[j + 1][i + 1], p[j + 1][i], [n[j][i], n[j][i + 1], n[j + 1][i + 1], n[j + 1][i]]);
    return this;
  }

  /** Kasten um (x, z), Grundfläche b × t, von y0 bis y1; `ein` zieht die Oberkante ein (Schräge). */
  kasten(x: number, z: number, b: number, t: number, y0: number, y1: number, ein = 0): this {
    const e = (y: number, k: number): V3[] => [[x - b / 2 + k, y, z - t / 2 + k], [x + b / 2 - k, y, z - t / 2 + k], [x + b / 2 - k, y, z + t / 2 - k], [x - b / 2 + k, y, z + t / 2 - k]];
    const u = e(y0, 0), o = e(y1, ein);
    this.vier(o[3], o[2], o[1], o[0]);
    for (let i = 0; i < 4; i++) this.vier(u[i], u[(i + 1) % 4], o[(i + 1) % 4], o[i]);
    return this;
  }

  /** Runder Körper aus Ringen [Höhe, Halbmesser]; `zacken` lässt die Ringe unregelmäßig werden. */
  rund(x: number, z: number, ringe: [number, number][], n = 12, zacken = 0, keim = 1): this {
    const r = zufall(keim), streu = ringe.map(() => Array.from({ length: n }, () => 1 + (r() - 0.5) * 2 * zacken));
    const p = (j: number, i: number): V3 => {
      const w = ((i % n) / n) * Math.PI * 2, h = ringe[j][1] * streu[j][i % n];
      return [x + Math.cos(w) * h, ringe[j][0], z + Math.sin(w) * h];
    };
    const nor = (j: number, i: number): V3 => {
      const w = ((i % n) / n) * Math.PI * 2, a = ringe[Math.max(0, j - 1)], b = ringe[Math.min(ringe.length - 1, j + 1)], steil = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [(Math.cos(w) * (b[0] - a[0])) / steil, (a[1] - b[1]) / steil, (Math.sin(w) * (b[0] - a[0])) / steil];
    };
    for (let j = 0; j < ringe.length - 1; j++) for (let i = 0; i < n; i++) this.vier(p(j, i), p(j, i + 1), p(j + 1, i + 1), p(j + 1, i), [nor(j, i), nor(j, i + 1), nor(j + 1, i + 1), nor(j + 1, i)]);
    return this;
  }

  /** Buckliger Ballen (Laub, Felsblock). */
  ballen(x: number, y: number, z: number, rx: number, ry: number, keim: number, wild = 0.18, n = 9): this {
    const r = zufall(keim), dell = Array.from({ length: (n + 1) * 8 }, () => 1 + (r() - 0.5) * 2 * wild);
    return this.flaeche(n, 6, (u, v) => {
      const w = u * Math.PI * 2, t = v * Math.PI, k = v === 0 || v === 1 ? 1 : dell[(Math.round(u * n) % n) + Math.round(v * 6) * n];
      return [x + Math.cos(w) * Math.sin(t) * rx * k, y + Math.cos(t) * ry * k, z - Math.sin(w) * Math.sin(t) * rx * k];
    });
  }

  /** Satteldach über der Grundfläche b × t, First entlang x; `ueber` = Überstand. */
  giebel(x: number, z: number, b: number, t: number, y0: number, h: number, ueber = 2): this {
    const u = b / 2 + ueber, v = t / 2 + ueber, y = y0 - (ueber * h) / (t / 2), a: V3 = [x - u, y0 + h, z], c: V3 = [x + u, y0 + h, z];
    this.vier([x - u, y, z + v], [x + u, y, z + v], c, a);
    this.vier([x + u, y, z - v], [x - u, y, z - v], a, c);
    this.tri([x - u, y, z - v], [x - u, y, z + v], a);
    this.tri([x + u, y, z + v], [x + u, y, z - v], c);
    return this;
  }

  /** Walmdach, geschweift wenn `schwung` > 0 (Pagode). */
  walm(x: number, z: number, b: number, t: number, y0: number, h: number, oben = 0.2, schwung = 0): this {
    const ring = (v: number): V3[] => {
      const k = 1 - (1 - oben) * (schwung ? 1 - (1 - v) ** (1 + schwung) : v), y = y0 + h * v;
      const ecke = schwung * 3.2 * (1 - v) ** 3;
      return [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]].map(([a, c]): V3 => [x + ((a * b) / 2) * k, y + (a && c ? ecke : 0), z + ((c * t) / 2) * k]);
    };
    const n = schwung ? 5 : 1;
    for (let j = 0; j < n; j++) {
      const u = ring(j / n), o = ring((j + 1) / n);
      for (let i = 0; i < 8; i++) this.vier(u[i], u[(i + 1) % 8], o[(i + 1) % 8], o[i]);
    }
    const o = ring(1);
    for (let i = 1; i < 7; i++) this.tri(o[0], o[i], o[i + 1]);
    return this;
  }

  /** Dünner Stab von a nach b mit Halbmesser r (Mast, Seil, Balken). */
  stab(a: V3, b: V3, r: number, r1 = r): this {
    const d = norm(minus(b, a)), q = norm(kreuz(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), s = kreuz(d, q);
    const p = (m: V3, k: number, w: number): V3 => [m[0] + (q[0] * Math.cos(w) + s[0] * Math.sin(w)) * k, m[1] + (q[1] * Math.cos(w) + s[1] * Math.sin(w)) * k, m[2] + (q[2] * Math.cos(w) + s[2] * Math.sin(w)) * k];
    const nn = (w: number): V3 => [q[0] * Math.cos(w) + s[0] * Math.sin(w), q[1] * Math.cos(w) + s[1] * Math.sin(w), q[2] * Math.cos(w) + s[2] * Math.sin(w)];
    for (let i = 0; i < 6; i++) {
      const u = (i / 6) * Math.PI * 2, v = ((i + 1) / 6) * Math.PI * 2;
      this.vier(p(a, r, u), p(a, r, v), p(b, r1, v), p(b, r1, u), [nn(u), nn(v), nn(v), nn(u)]);
    }
    return this;
  }
}
