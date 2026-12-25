// Eingeritzte und aufgemalte Zeichen: Spiralen Britanniens, Bildzeichen am Nil. Mulde unten, Farbe darin, auf Wunsch mit eigenem Licht.
import { glied, type Blatt, type Gl, type RGB } from '../../core';
import { Bau } from '../shared/build/sheet';

/** Spirale mit Mitte (x, y); `d` halbe Strichbreite, `licht` lässt sie glimmen, `dreh` > 0 läuft im Uhrzeigersinn. */
export function spirale(b: Blatt, o: { x: number; y: number; r: number; f: RGB; d: number; licht?: number; dreh?: number; n?: number }): void {
  zeichen(b, [spiralzug(o)], o.f, o.licht ?? 0);
}

/** Der Zug einer Spirale von innen nach außen. */
export function spiralzug(o: { x: number; y: number; r: number; d: number; dreh?: number; n?: number }): Gl[] {
  const n = 22, w = (o.n ?? 2) * Math.PI * 2, q = o.dreh ?? 1;
  return Array.from({ length: n + 1 }, (_v, i): Gl => { const t = i / n, a = q * t * w - 0.6; return [o.x + Math.cos(a) * o.r * (0.08 + 0.92 * t), o.y + Math.sin(a) * o.r * (0.08 + 0.92 * t), o.d * (0.7 + 0.4 * t)]; });
}

/** Züge als farbig ausgelegte Kerben. */
export function zeichen(b: Blatt, zuege: Gl[][], f: RGB, licht = 0): void {
  for (const p of zuege) {
    b.strich(p.map(([x, y, d]): Gl => [x - 0.35, y - 0.45, d * 1.35]), [f[0] * 0.22, f[1] * 0.22, f[2] * 0.25], { a: 0.75 });
    if (licht > 0 && b instanceof Bau) b.form(glied(p), { f, rund: 0.6, ao: 0 }).leuchte([f[0] * licht, f[1] * licht, f[2] * licht]);
    else b.strich(p, f);
  }
}
