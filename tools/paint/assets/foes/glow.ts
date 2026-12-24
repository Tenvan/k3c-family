// Glut der Schattenbrut: Augenschlitze, Schein, Leuchtzüge und Funken. Alles in Einheiten ab Fußpunkt; das Spiel addiert dieses Bild.
import { glutbild, klemme, mix, mix3, strich, type Bild, type Ebenen, type Gl, type RGB } from '../../core';
import type { P2 } from './rig';
import { MAGENTA, WEISSGLUT } from './tones';

/** Augenschlitz: Mitte, Neigung (Bogenmaß), halbe Länge und Dicke in Einheiten. */
export interface Auge { ort: P2; win: number; l: number; b: number; k?: number }

export class Glut {
  private readonly z: Bild;

  /** f = Punkte je Einheit. */
  constructor(readonly e: Ebenen, readonly f: number) {
    this.z = glutbild(e);
  }

  private ort([x, y]: P2): P2 {
    return [this.e.fx + x * this.f, this.e.fy + y * this.f];
  }

  /** Ruft `tun` für jeden Punkt im Umkreis R (Punkte) auf: Lage zur Mitte und Stelle im Bild. */
  private umkreis([x, y]: P2, R: number, tun: (dx: number, dy: number, i: number) => void): void {
    const { w, h } = this.z;
    for (let v = Math.max(0, Math.floor(y - R)); v < Math.min(h, y + R); v++) for (let u = Math.max(0, Math.floor(x - R)); u < Math.min(w, x + R); u++) tun(u + 0.5 - x, v + 0.5 - y, (v * w + u) * 4);
  }

  private plus(i: number, f: RGB, k: number): void {
    for (let c = 0; c < 3; c++) this.z.d[i + c] += f[c] * k;
  }

  /** Weicher Lichtschein; `hart` = wie schnell er nach außen abfällt. */
  schein(p: P2, r: number, f: RGB, k: number, hart = 2.4): this {
    const R = Math.max(1.4, r * this.f);
    if (k > 0.004) this.umkreis(this.ort(p), R, (dx, dy, i) => {
      const d = Math.hypot(dx, dy) / R;
      if (d < 1) this.plus(i, f, k * (1 - d) ** hart);
    });
    return this;
  }

  /** Glühender Schlitz mit hellem Kern; bleibt auch in Spielgröße mindestens zwei Punkte lang. */
  auge(a: Auge): this {
    const k = a.k ?? 1, c = Math.cos(a.win), s = Math.sin(a.win), l = Math.max(1.3, a.l * this.f), b = Math.max(0.78, a.b * this.f), R = Math.max(6, a.l * this.f * 4.2);
    if (k > 0.01) this.umkreis(this.ort(a.ort), R, (dx, dy, i) => {
      const d = Math.hypot(dx, dy) / R;
      if (d >= 1) return;
      const u = (dx * c + dy * s) / l, v = (-dx * s + dy * c) / b, kern = Math.abs(u) < 1 ? klemme((Math.sqrt(1 - u * u) - Math.abs(v)) * b + 0.5) : 0;
      const hof = (1 - d) ** 2.4 * 0.42 + Math.exp(-((u / 1.7) ** 2 + (v / 2.6) ** 2)) * 0.6;
      this.plus(i, MAGENTA, hof * k);
      this.plus(i, [1.12, 0.86, 1.08], kern * k);
    });
    return this;
  }

  /** Leuchtender Zug mit wechselnder Breite; `farbe` je Lage t und Randnähe (0 Mitte, 1 Rand). Überlappungen zählen nur einmal. */
  zug(p: Gl[], farbe: (t: number, rand: number) => [RGB, number]): this {
    const { w, h } = this.z, q = p.map(([x, y, b]) => [...this.ort([x, y]), Math.max(0.45, b * this.f)] as Gl), treffer = new Map<number, [number, number, number]>();
    for (let i = 0; i < q.length - 1; i++) {
      const [ax, ay, aw] = q[i], [bx, by, bw] = q[i + 1], dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1e-6, m = Math.max(aw, bw) + 1;
      for (let y = Math.max(0, Math.floor(Math.min(ay, by) - m)); y < Math.min(h, Math.max(ay, by) + m); y++) for (let x = Math.max(0, Math.floor(Math.min(ax, bx) - m)); x < Math.min(w, Math.max(ax, bx) + m); x++) {
        const u = klemme(((x + 0.5 - ax) * dx + (y + 0.5 - ay) * dy) / L), b = mix(aw, bw, u), d = Math.hypot(x + 0.5 - ax - u * dx, y + 0.5 - ay - u * dy), a = klemme(b - d + 0.5) * Math.min(1, b * 1.6), o = y * w + x;
        if (a > (treffer.get(o)?.[0] ?? 0)) treffer.set(o, [a, (i + u) / (q.length - 1), d / (b + 0.5)]);
      }
    }
    for (const [o, [a, t, rand]] of treffer) {
      const [f, k] = farbe(t, rand);
      this.plus(o * 4, f, k * a);
    }
    return this;
  }

  /** Kurzer Glutstrich. */
  tupf(p: P2, win: number, l: number, b: number, f: RGB, k: number, seed: number): this {
    const [x, y] = this.ort(p);
    strich(this.z, x, y, win, Math.max(0.9, l * this.f), Math.max(0.6, b * this.f), f, k, seed, { form: 2, var: 0, plus: true });
    return this;
  }

  /** Funke mit Hof; `kalt` 0 = weißglühend, 1 = violett verlöschend. */
  funke(p: P2, win: number, gross: number, kalt: number, k: number, seed: number): this {
    return this.schein(p, gross * 5, MAGENTA, 0.35 * k).tupf(p, win, gross * 1.6, gross * 0.7, mix3(WEISSGLUT, MAGENTA, kalt), k, seed);
  }
}
