// Hufeisen: Marke für das eigene Tier, auf der Tafel und am Schild des Gatters.
import { glied, hex, type Gl } from '../../core';
import { fleck, ton, type Schildblatt } from './kit';

/** Hufeisen mit Halbmesser `r`, Öffnung nach unten; `licht` lässt es selbst leuchten. */
export function hufeisen(b: Schildblatt, x: number, y: number, r: number, licht = 0): void {
  const bogen = (w: number): Gl[] => Array.from({ length: 17 }, (_v, i) => { const a = Math.PI * (0.83 + (i / 16) * 1.34); return [x + Math.cos(a) * r, y + Math.sin(a) * r * 1.08, w * (0.8 + 0.3 * Math.sin((i / 16) * Math.PI))]; });
  b.form(glied(bogen(r * 0.4)), { f: hex('#0b0a0a'), rund: 2, ao: 0.6, aoR: r * 0.4 });
  b.form(glied(bogen(r * 0.27)), { f: fleck(ton('#aeb6bf', '#5a626e', '#eef3f6'), 3, 5), rund: r * 0.24, glanz: 1, ao: 0 });
  if (licht > 0) b.leuchte([licht, licht * 0.95, licht * 0.8]);
  for (const i of [3, 6, 10, 13]) { const [u, v] = bogen(1)[i]; b.strich([[u, v, r * 0.075], [u + 0.2, v, r * 0.075]], hex('#1d1c20')); }
}
