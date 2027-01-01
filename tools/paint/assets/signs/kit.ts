// Werkzeug der Schilder: Malblatt, das sich größer backen lässt, dazu Nieten, eingerolltes Tuch, Flamme, Geröll und Bodenschatten.
import { backe, Bild, fbm, glied, hash2, hex, kurve, mix3, skaliere, weich, zufall, type Ebenen, type RGB } from '../../core';
import { stimme, type Ton } from '../shared/build/materials';
import { Bau } from '../shared/build/sheet';

export type P = [number, number];
/** Blatt eines Schilds; anders als `Bau` auch in anderer Größe zu backen. */
export class Schildblatt extends Bau {
  /** Wie `fertig`, aber `k`-fach groß gebacken (Nahansicht). */
  gross(k: number): Ebenen {
    if (k === 1) return this.fertig();
    const klein = this.fertig(), e = backe(this, k, [0, 0]);
    // Glut: Eigenleuchten scharf, Lichtschein aus dem kleinen Bild
    const g = new Bild(this.w, this.h);
    for (let i = 0; i < this.w * this.h; i++) for (let c = 0; c < 3; c++) g.d[i * 4 + c] = this.em[i * 3 + c];
    const s = skaliere(g, e.farbe.w, e.farbe.h), hof = weich(s, 6 * k), z = klein.glut ? skaliere(klein.glut, e.farbe.w, e.farbe.h) : null;
    for (let i = 0; i < s.d.length; i++) s.d[i] = Math.max(s.d[i] * 0.95 + hof.d[i] * 0.3, z ? z.d[i] * 0.9 : 0);
    e.glut = s;
    return e;
  }
}
export const ton = (g: string, d: string, h: string): Ton => ({ g: hex(g), d: hex(d), h: hex(h) });
/** Farben, die mehrere Welten teilen: Lack und Bronze. */
export const LACK = ton('#a8382a', '#5a1a18', '#dd7050'), BRONZE = ton('#a8713a', '#573318', '#e2ac66');
export const fleck = (t: Ton, s: number, g = 6, k = 2.1) => (x: number, y: number): RGB => stimme(t, (fbm(x / g + s, y / g, 3, s) - 0.5) * k);
export const ring = (b: Bau, x: number, y: number, w: number, d: number, f: RGB, glanz = 0.6): void => { b.form(glied([[x - w, y, d], [x, y + d * 0.6, d * 1.08], [x + w, y, d]]), { f, rund: d, glanz, ao: 0.45, aoR: 1.6, win: 0 }); };
export const niete = (b: Bau, x: number, y: number, r: number, f: RGB, glanz = 0.8): void => { b.strich([[x, y, r], [x + 0.3, y, r]], f, { rund: r, glanz, ao: 0.5, aoR: r }); };

export interface Rolle { x: number; y: number; w: number; r: number; tuch: Ton; vorn?: Ton; borte?: RGB; stab?: RGB; knauf?: RGB; band?: RGB; seed: number; glanz?: number; zipfel?: number; weben?: number }
/** Eingerolltes Tuch: Walze mit Lagen an den Enden, Stab mit Knäufen, zwei Bändern und einem Zipfel mit Borte, der unten herausschaut. */
export function rolle(b: Bau, o: Rolle): void {
  const { x, y, w, r, tuch, seed } = o, stab = o.stab ?? hex('#5a3d28'), kn = o.knauf ?? hex('#e8b44a'), z = o.zipfel ?? r * 0.7;
  if (z > 0) {
    b.form(kurve([[x - w * 0.93, y, 1], [x + w * 0.93, y, 1], [x + w * 0.92, y + r + z, 1], [x, y + r + z * 1.12], [x - w * 0.92, y + r + z, 1]], true, 5), { f: (X, Y) => { const c = fleck(o.vorn ?? tuch, seed + 3, 5)(X, Y); return [c[0] * 0.8, c[1] * 0.8, c[2] * 0.8]; }, rund: 1.4, ao: 0.4, aoR: 2 });
    if (o.borte) b.strich([[x - w * 0.9, y + r + z - 0.9, 0.95], [x, y + r + z * 1.1 - 0.9, 0.95], [x + w * 0.9, y + r + z - 0.9, 0.95]], o.borte, { glanz: 0.6 });
  }
  b.strich([[x - w - r * 0.75, y, r * 0.36], [x + w + r * 0.75, y, r * 0.36]], stab, { rund: r * 0.3, glanz: 0.3 });
  for (const s of [-1, 1]) b.strich([[x + s * (w + r * 0.8), y, r * 0.52], [x + s * (w + r * 0.95), y, r * 0.52]], kn, { rund: r * 0.5, glanz: o.glanz ?? 0.8, ao: 0.4, aoR: 1.4 });
  b.form(glied([[x - w, y, r], [x - w * 0.3, y + 0.25, r * 1.03], [x + w * 0.4, y - 0.1, r * 1.02], [x + w, y, r]]), { f: fleck(tuch, seed, o.weben ?? 4.5, 2.4), rund: r * 0.95, ao: 0.55, aoR: r * 0.8, win: 0, glanz: 0.12 });
  // Lagen der Wicklung
  for (const [v, k] of [[-0.35, -0.5], [0.3, -0.7]] as const) b.wulst(glied([[x - w, y + r * v, 0.4], [x + w, y + r * v + 0.4, 0.4]]), k, 0.7, -0.3);
  for (const s of [-1, 1]) b.strich([[x + s * (w - 0.7), y - r * 0.92, 0.7], [x + s * (w - 0.2), y, 0.9], [x + s * (w - 0.7), y + r * 0.92, 0.7]], o.borte ?? stimme(tuch, 0.7), { glanz: 0.5 });
  if (o.band) for (const s of [-0.46, 0.46]) b.strich([[x + s * w - 0.5, y - r * 1.04, 1], [x + s * w + 0.8, y, 1.25], [x + s * w - 0.5, y + r * 1.04, 1]], o.band, { ao: 0.5, aoR: 1.4 });
}

/** Kleine Flamme als Eigenleuchten. */
export function flamme(b: Bau, x: number, y: number, h: number, k = 1): void {
  for (const [s, f] of [[1, [0.95, 0.36, 0.08]], [0.72, [1, 0.62, 0.18]], [0.42, [1, 0.92, 0.6]]] as [number, RGB][]) b.form(kurve([[x - h * 0.24 * s, y - h * 0.12], [x - h * 0.2 * s, y - h * 0.4 * s], [x + h * 0.04, y - h * s, 1], [x + h * 0.22 * s, y - h * 0.36 * s], [x + h * 0.22 * s, y - h * 0.1], [x, y]], true, 5), { f: [f[0] * 0.9, f[1] * 0.9, f[2] * 0.9], rund: 1, ao: 0 }).leuchte([f[0] * k, f[1] * k, f[2] * k]);
}

/** Geröll am Fuß: unregelmäßige Steine, die über die Bodenlinie greifen, davor Halme oder Moos. So endet kein Fuß in einer Kante. */
export function geroell(b: Bau, steine: [number, number, number][], t: Ton, seed: number, halme?: { von: number; bis: number; n: number; f: [RGB, RGB]; h: number }): void {
  steine.forEach(([x, y, r], i) => {
    const z = (n: number) => 0.82 + 0.36 * hash2(i, n, seed), p = [[-1, 0.5], [-0.86, -0.28], [-0.3, -0.74], [0.36, -0.66], [0.92, -0.16], [1, 0.52], [0.42, 0.86], [-0.5, 0.8]].map(([u, v], n): [number, number] => [x + u * r * z(n), y + v * r * 0.78 * z(n + 9)]);
    b.form(kurve(p, true, 5), { f: fleck(t, seed + i, r * 0.8, 1.7), rund: r * 0.62, ao: 0.6, aoR: r * 0.7 });
  });
  if (!halme) return;
  const q = zufall(seed + 40);
  for (let i = 0; i < halme.n; i++) { const x = halme.von + (halme.bis - halme.von) * ((i + q()) / halme.n), y = 5 + q() * 4, h = halme.h * (0.5 + 0.7 * q()), n = (q() - 0.5) * h * 0.7; b.strich([[x, y, 0.95], [x + n * 0.4, y - h * 0.6, 0.75], [x + n, y - h, 0.15]], mix3(halme.f[0], halme.f[1], q()), { ao: 0.2, aoR: 1 }); }
}
/** Weicher Schatten auf dem Boden unter dem Fuß. */
export function bodenschatten(b: Bau, x: number, w: number, y = 4): void {
  for (const [k, a] of [[1, 0.16], [0.78, 0.2], [0.52, 0.26]]) b.form(kurve([[x - w * k, y], [x - w * k * 0.6, y - 2.6 * k], [x + w * k * 0.6, y - 2.6 * k], [x + w * k, y], [x + w * k * 0.6, y + 3 * k], [x - w * k * 0.6, y + 3 * k]], true, 6), { f: hex('#0b0f0e'), rund: 0.5, ao: 0, a });
}
