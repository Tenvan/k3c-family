// Rundschild: Bretter, bemalt in zwei Farben über Kreuz, Eisenrand mit Nieten, Buckel aus Messing.
import { fbm, glatt, hex, klemme, mix3, type Blatt, type RGB } from '../../core';
import { bespanne, EISEN, EISEN_D, GOLD, GOLD_D, GOLD_H, holz, kippe, oval, STAHL } from './common';

/** Farben eines Zeichens: Feld und Gegenfeld. */
export interface Wappen { feld: RGB; tief: RGB; gegen: RGB }
const LEINEN = hex('#e4d6b2');

/** Grundfassung (Königreich) und Spieler 1 bis 4: blau, weinrot, violett, kristallblau. */
export const WAPPEN: Record<string, Wappen> = {
  '': { feld: hex('#3f5a3c'), tief: hex('#22331f'), gegen: LEINEN },
  '@spieler1': { feld: hex('#2a55b4'), tief: hex('#142a66'), gegen: LEINEN },
  '@spieler2': { feld: hex('#962338'), tief: hex('#4f0f1e'), gegen: LEINEN },
  '@spieler3': { feld: hex('#7440ad'), tief: hex('#3a1c60'), gegen: LEINEN },
  '@spieler4': { feld: hex('#45b5d2'), tief: hex('#1c6480'), gegen: LEINEN },
};

export function rundschild(b: Blatt, x: number, y: number, r: number, w: Wappen, seed = 3): void {
  b.form(oval(x, y, r, r, 0, 48), { f: EISEN, rund: r * 0.16, ao: 0.5, aoR: r * 0.12, glanz: 0.7 });
  b.form(oval(x, y, r * 0.87, r * 0.87, 0, 48), { f: w.feld, rund: r * 0.7, ao: 0.6, aoR: r * 0.06, win: 1.57 });
  const maser = holz(seed, 1.57, w.gegen, mix3(w.gegen, hex('#6b5638'), 0.7), hex('#fff6dc')), brett = r * 0.29;
  bespanne(b, (u, v) => {
    const dx = u - x, dy = v - y, kreuz = dx * dy > 0, fuge = Math.abs(((((dx / brett) % 1) + 1.5) % 1) - 0.5), schramme = klemme((fbm(u / (r * 0.12), v / (r * 0.4), 3, seed + 8) - 0.62) * 8);
    const farbe = kreuz ? mix3(mix3(w.feld, w.tief, klemme(fbm(u / (r * 0.3), v / (r * 0.5), 3, seed) * 1.5 - 0.5)), maser(u, v), schramme * 0.55) : mix3(maser(u, v), hex('#5d4a32'), schramme * 0.4);
    const kante = Math.min(Math.abs(dx), Math.abs(dy));
    return { f: mix3(mix3(farbe, hex('#1d1612'), 0.62 * glatt(0.09, 0.02, fuge)), GOLD_D, 0.8 * glatt(r * 0.075, r * 0.045, kante)), win: 1.57 };
  });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.26, u = x + Math.cos(a) * r * 0.93, v = y + Math.sin(a) * r * 0.93;
    b.strich([[u, v, r * 0.055], [u + 0.1, v, r * 0.055]], STAHL, { glanz: 1, ao: 0.4, aoR: r * 0.04 });
  }
  b.form(oval(x, y, r * 0.31, r * 0.31), { f: EISEN_D, rund: r * 0.08, ao: 0.6, aoR: r * 0.1, glanz: 0.5 });
  b.form(oval(x, y, r * 0.24, r * 0.24), { f: (u, v) => mix3(GOLD, u + v < x + y ? GOLD_H : GOLD_D, klemme(Math.abs(u + v - x - y) / (r * 0.6))), rund: r * 0.2, ao: 0.4, aoR: r * 0.04, glanz: 1 });
  kippe(b, 0, -0.1, 0.4);
}
