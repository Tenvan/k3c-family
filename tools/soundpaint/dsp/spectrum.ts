// Klangfarbe in Zahlen: Schwerpunkt des Spektrums und Anteil der Höhen, nach Energie gewichtet.
import { SR, fft, mono } from './field';

export interface Farbe { /** Schwerpunkt in Hz */ mitte: number; /** Anteil der Energie über 5 kHz, 0 bis 1 */ hoch: number }

export function farbe(s: { l: ArrayLike<number>; r: ArrayLike<number> }): Farbe {
  let g = 8192; while (g < s.l.length) g <<= 1;
  const re = mono(g), im = mono(g);
  for (let i = 0; i < s.l.length; i++) re[i] = (s.l[i] + s.r[i]) / 2;
  fft(re, im);
  let e = 1e-20, m = 0, h = 0;
  for (let i = 1; i < g / 2; i++) { const f = (i * SR) / g, p = re[i] ** 2 + im[i] ** 2; e += p; m += f * p; if (f > 5000) h += p; }
  return { mitte: m / e, hoch: h / e };
}
