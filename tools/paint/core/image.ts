// Bild mit vier Kanälen (float, Farbe vormultipliziert) und die Grundschritte darauf: legen, skalieren, weichzeichnen.
import type { RGB, RGBA } from './color';

export class Bild {
  readonly d: Float32Array;
  constructor(readonly w: number, readonly h: number, d?: Float32Array) {
    this.d = d ?? new Float32Array(w * h * 4);
  }

  kopie(): Bild {
    return new Bild(this.w, this.h, this.d.slice());
  }

  /** Jeden Punkt neu setzen: `f(x, y)` liefert gerade Farbe oder null. */
  fuelle(f: (x: number, y: number) => RGBA | null): this {
    for (let y = 0, i = 0; y < this.h; y++) for (let x = 0; x < this.w; x++, i += 4) {
      const c = f(x, y);
      if (!c) continue;
      for (let k = 0; k < 3; k++) this.d[i + k] = c[k] * c[3];
      this.d[i + 3] = c[3];
    }
    return this;
  }

  /** Ein Punkt gerader Farbe darüber. */
  punkt(x: number, y: number, c: RGB, a = 1): void {
    x |= 0;
    y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4, r = 1 - a, d = this.d;
    for (let k = 0; k < 3; k++) d[i + k] = c[k] * a + d[i + k] * r;
    d[i + 3] = a + d[i + 3] * r;
  }

  /** Bilinear lesen (vormultipliziert), außerhalb durchsichtig. */
  lies(x: number, y: number): RGBA {
    const x0 = Math.floor(x - 0.5), y0 = Math.floor(y - 0.5), fx = x - 0.5 - x0, fy = y - 0.5 - y0;
    const o: RGBA = [0, 0, 0, 0];
    for (let e = 0; e < 4; e++) {
      const i = e & 1, j = e >> 1, xx = x0 + i, yy = y0 + j;
      if (xx < 0 || yy < 0 || xx >= this.w || yy >= this.h) continue;
      const g = (i ? fx : 1 - fx) * (j ? fy : 1 - fy), k = (yy * this.w + xx) * 4;
      for (let c = 0; c < 4; c++) o[c] += this.d[k + c] * g;
    }
    return o;
  }
}

/** Legt `q` an (x, y) über `ziel`. */
export function lege(ziel: Bild, q: Bild, x: number, y: number, deck = 1): void {
  x = Math.round(x);
  y = Math.round(y);
  const x0 = Math.max(0, -x), x1 = Math.min(q.w, ziel.w - x);
  for (let j = Math.max(0, -y); j < Math.min(q.h, ziel.h - y); j++) for (let i = x0; i < x1; i++) {
    const k = (j * q.w + i) * 4, a = q.d[k + 3] * deck;
    if (a <= 0) continue;
    const z = ((y + j) * ziel.w + x + i) * 4, r = 1 - a;
    for (let c = 0; c < 3; c++) ziel.d[z + c] = q.d[k + c] * deck + ziel.d[z + c] * r;
    ziel.d[z + 3] = a + ziel.d[z + 3] * r;
  }
}

/** Flächenmittel eines Rechtecks der Vorlage in den Zielpunkt `i`. */
function mittel(q: Bild, z: Bild, i: number, [x0, y0, x1, y1]: number[]): void {
  let n = 0;
  for (let yy = Math.floor(y0); yy < Math.min(q.h, Math.ceil(y1)); yy++) for (let xx = Math.floor(x0); xx < Math.min(q.w, Math.ceil(x1)); xx++) {
    const g = (Math.min(xx + 1, x1) - Math.max(xx, x0)) * (Math.min(yy + 1, y1) - Math.max(yy, y0)), k = (yy * q.w + xx) * 4;
    for (let c = 0; c < 4; c++) z.d[i + c] += q.d[k + c] * g;
    n += g;
  }
  if (n > 0) for (let c = 0; c < 4; c++) z.d[i + c] /= n;
}

/** Größe ändern: Flächenmittel beim Verkleinern, sonst bilinear. */
export function skaliere(q: Bild, w: number, h: number): Bild {
  const z = new Bild(Math.max(1, Math.round(w)), Math.max(1, Math.round(h))), kx = q.w / z.w, ky = q.h / z.h;
  for (let y = 0; y < z.h; y++) for (let x = 0; x < z.w; x++) {
    const i = (y * z.w + x) * 4;
    if (kx <= 1 && ky <= 1) z.d.set(q.lies((x + 0.5) * kx, (y + 0.5) * ky), i);
    else mittel(q, z, i, [x * kx, y * ky, (x + 1) * kx, (y + 1) * ky]);
  }
  return z;
}

/** Ein Kastenlauf entlang einer Achse; `rand` 'halt' hält den Randwert, 'leer' rechnet außerhalb mit 0. */
export function kasten(von: Float32Array, nach: Float32Array, r: number, [n, sn]: [number, number], start: number, rand: 'halt' | 'leer'): void {
  const teiler = 2 * r + 1, erster = rand === 'halt' ? von[start] : 0, letzter = rand === 'halt' ? von[start + (n - 1) * sn] : 0;
  const lies = (i: number) => (i < 0 ? erster : i >= n ? letzter : von[start + i * sn]);
  let s = 0;
  for (let i = -r; i <= r; i++) s += lies(i);
  // Ohne Funktionsaufruf je Punkt: Diese Schleife ist die teuerste der ganzen Malbibliothek
  for (let i = 0, k = start, vor = start + (r + 1) * sn, nachher = start - r * sn; i < n; i++, k += sn, vor += sn, nachher += sn) {
    nach[k] = s / teiler;
    s += (i + r + 1 < n ? von[vor] : letzter) - (i >= r ? von[nachher] : erster);
  }
}

/** Weichzeichner (drei Kastenläufe, nahe Gauß). */
export function weich(q: Bild, radius: number): Bild {
  const r = Math.max(1, Math.round(radius)), { w, h } = q;
  let a: Float32Array = q.d.slice(), b: Float32Array = new Float32Array(a.length);
  for (let k = 0; k < 3; k++) {
    for (let y = 0; y < h; y++) for (let c = 0; c < 4; c++) kasten(a, b, r, [w, 4], y * w * 4 + c, 'halt');
    [a, b] = [b, a];
    for (let x = 0; x < w; x++) for (let c = 0; c < 4; c++) kasten(a, b, r, [h, w * 4], x * 4 + c, 'halt');
    [a, b] = [b, a];
  }
  return new Bild(w, h, a);
}
