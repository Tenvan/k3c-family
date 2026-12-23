// Nahtlose Bahnen: `ringschluss` macht ein gemaltes Blatt in x umlaufend, `ringbild` backt es und schneidet genau eine Breite heraus.
// Wer eine Bahn malt, setzt Formen am Rand mit `umlauf` an beiden Enden gleich; den Rest (Rauschen, Striche) blendet der Ringschluss ineinander.
import { Bild, mix, type Ebenen } from '../../../core';
import type { Bau } from './sheet';

/** Ruft `male` mit den Versätzen auf, unter denen eine Form der halben Breite `w` bei x in der Bahn sichtbar ist. */
export function umlauf(x: number, w: number, breite: number, male: (x: number) => void): void {
  for (const d of [-breite, 0, breite]) if (Math.abs(x + d) - w < breite / 2 + 26) male(x + d);
}

/** Blendet die letzten `zone` Einheiten in den Anfang der Bahn über und kopiert den Umlauf in die Ränder. */
export function ringschluss(b: Bau, breite: number, zone = 14): void {
  const B = Math.round(breite * b.S), links = Math.round((-breite / 2 - b.ox) * b.S), rechts = links + B, z = Math.round(zone * b.S), felder: [Float32Array, number][] = [[b.alb, 3], [b.em, 3], [b.a, 1], [b.nx, 1], [b.ny, 1], [b.lk, 1], [b.dir, 1], [b.gl, 1]];
  for (let y = 0; y < b.h; y++) for (const [f, n] of felder) {
    const o = y * b.w * n, k = (x: number) => o + x * n;
    for (let x = rechts - z; x < rechts; x++) for (let c = 0; c < n; c++) f[k(x) + c] = mix(f[k(x) + c], f[k(x - B) + c], (x - rechts + z + 1) / z);
    for (let x = rechts; x < b.w; x++) for (let c = 0; c < n; c++) f[k(x) + c] = f[k(x - B) + c];
    for (let x = 0; x < links; x++) for (let c = 0; c < n; c++) f[k(x) + c] = f[k(x + B) + c];
  }
}

/** Schneidet eine Bahn von `breite` Punkten um x = 0 heraus; die Pinselstriche der Enden gehen über `zone` Punkte ineinander über. */
function bahn(q: Bild, links: number, breite: number, zone: number): Bild {
  const z = new Bild(breite, q.h);
  for (let y = 0; y < q.h; y++) for (let x = 0; x < breite; x++) {
    const t = Math.max(0, (x - breite + zone + 1) / (zone + 1)), i = (y * q.w + links + x) * 4, j = i - breite * 4, o = (y * breite + x) * 4;
    for (let c = 0; c < 4; c++) z.d[o + c] = t > 0 ? mix(q.d[i + c], q.d[j + c], t) : q.d[i + c];
  }
  return z;
}

export function ringbild(b: Bau, breite: number, zone = 16): Ebenen {
  ringschluss(b, breite);
  const e = b.fertig(), links = Math.round(e.fx - breite / 2), s = (q: Bild) => bahn(q, links, breite, zone);
  return { farbe: s(e.farbe), normal: e.normal && s(e.normal), glut: e.glut && s(e.glut), fx: breite / 2, fy: e.fy };
}
