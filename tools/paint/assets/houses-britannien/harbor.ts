// Hafen in Britannien: Kai aus Bruchstein mit Leuchtpfeiler, Holzsteg, Tretkran, Ruderboot, Lederboote und Hummerkörbe; Deckhöhe und Merkpunkte wie `houses/harbor.ts`.
import { fbm, glied, kurve, type Gl } from '../../core';
import { wand } from '../shared/build/masonry';
import { EISEN, SEIL, stimme } from '../shared/build/materials';
import { fass, kiste, sack, seilrolle } from '../houses/goods';
import { steg } from '../houses-sengoku/harbor';
import { Haus } from '../houses/sheet';
import { balken, stange } from '../houses/timber';
import { LEDER, maser } from '../houses/tones';
import { fahne, lampe } from './home';
import { fiale, rundschild } from './parts';
import { ART, EICHE, EICHE_ALT, WAID } from './stuffs';
import { KOENIG } from './troops';

const DECK = -30, S3 = ART[3].stoff;

/** Tretkran: Rad, Mast und Ausleger mit einem Fass am Haken. */
function kran(h: Haus): void {
  for (const q of [-15, 15]) balken(h, [98 + q, DECK - 2, 98 + q * 0.4, -148], 3.2, 80 + q, EICHE);
  const ring = (r: number): Gl[] => Array.from({ length: 25 }, (_v, i) => [98 + Math.cos(i * 0.2618) * r * 0.8, -76 + Math.sin(i * 0.2618) * r, 2.4]);
  for (let i = 0; i < 6; i++) h.strich([[98 - Math.cos(i * 0.5236) * 20, -76 - Math.sin(i * 0.5236) * 25, 1.4], [98 + Math.cos(i * 0.5236) * 20, -76 + Math.sin(i * 0.5236) * 25, 1.4]], stimme(EICHE_ALT, 0.2), { rund: 1, ao: 0.4, aoR: 2 });
  h.form(glied(ring(27), 3), { f: maser(85, EICHE_ALT, 0, 0.3), rund: 2, ao: 0.6, aoR: 4 });
  for (let i = 0; i < 16; i++) h.strich([[98 + Math.cos(i * 0.3927) * 19.6, -76 + Math.sin(i * 0.3927) * 24.6, 1], [98 + Math.cos(i * 0.3927) * 23, -76 + Math.sin(i * 0.3927) * 29, 1]], stimme(EICHE, 0.4));
  stange(h, [[68, -134, 2.8], [98, -146, 3.4], [144, -170, 2.2]], 86, EICHE);
  balken(h, [99, -118, 130, -160], 2, 87, EICHE);
  h.strich([[98, -104, 0.8], [142, -169, 0.8]], SEIL).strich([[142, -169, 1], [142, -100, 1]], SEIL);
  fass(h, 142, -70, 19, 24, 88);
  h.strich([[142, -101, 0.8], [133, -92, 0.8]], SEIL).strich([[142, -101, 0.8], [151, -92, 0.8]], SEIL);
}

/** Lederboot der Flussfischer, wie ein Schild an den Pfahl gelehnt. */
function lederboot(h: Haus, x: number, y: number, r: number): void {
  h.form(kurve([[x - r, y, 1], [x - r * 0.94, y - r * 0.5], [x - r * 0.4, y - r * 0.86], [x + r * 0.4, y - r * 0.86], [x + r * 0.96, y - r * 0.5], [x + r, y, 1]], true, 7), { f: (X, Y) => stimme(LEDER, (fbm(X / 6, Y / 6, 3, x) - 0.5) * 1.6 - 0.2 + (Math.abs((((X - x) / 7) % 1) + 0.5) < 0.09 ? -0.8 : 0)), rund: r * 0.5, ao: 0.6, aoR: 6 });
  h.strich([[x - r - 1, y - 0.6, 1.8], [x + r + 1, y - 0.6, 1.8]], stimme(EICHE_ALT, 0.4), { ao: 0.4, aoR: 2 });
}

/** Ruderboot, das kieloben auf Böcken trocknet. */
function boot(h: Haus, x: number, y: number): void {
  for (const q of [-20, 20]) balken(h, [x + q, y, x + q, y - 11], 2.2, 70 + q, EICHE);
  h.form(kurve([[x - 40, y - 11, 1], [x - 34, y - 22], [x - 12, y - 28], [x + 14, y - 28], [x + 34, y - 21], [x + 42, y - 11, 1]], true, 6), { f: (X, Y) => { const v = (((Y - y) / 5) % 1) + 1; return Y > y - 15.5 ? [WAID[0] * 0.8, WAID[1] * 0.8, WAID[2] * 0.8] : stimme(EICHE_ALT, 0.35 + (fbm(X / 16, Y / 2, 2, 4) - 0.5) * 1.3 - (v < 0.2 ? 0.8 : 0)); }, rund: 9, ao: 0.6, aoR: 6 });
}

/** Hummerkorb aus Weidenruten. */
function korb(h: Haus, x: number, y: number, seed: number): void {
  h.form(kurve([[x - 10, y, 1], [x - 10, y - 9], [x, y - 15], [x + 10, y - 9], [x + 10, y, 1]], true, 6), { f: (X, Y) => stimme(SEILKORB, Math.sin(X * 1.7 + seed) * Math.sin(Y * 1.7) > 0 ? 0.5 : -0.9), rund: 6, ao: 0.6, aoR: 4 });
  h.strich([[x - 10, y - 1, 1.2], [x + 10, y - 1, 1.2]], stimme(SEILKORB, 0.6));
}
const SEILKORB = { g: [0.52, 0.4, 0.25] as [number, number, number], d: [0.22, 0.16, 0.11] as [number, number, number], h: [0.76, 0.62, 0.42] as [number, number, number] };

export function hafen(): Haus {
  const h = new Haus(318, 206, 14);
  steg(h, EICHE_ALT, EISEN);
  wand(h, { x0: -150, x1: -84, oben: DECK - 5, unten: 9, stoff: { ...S3, moosig: 0.8 }, seed: 3, anlauf: 5, dicht: 1 });
  h.form(glied([[-153, DECK - 7, 3], [-80, DECK - 7, 3]]), { f: (X, Y) => stimme(S3.mauer, 0.5 + (fbm(X / 9, Y / 2, 2, 5) - 0.5)), rund: 2.4, ao: 0.6, aoR: 4, win: 0 });
  // Leuchtpfeiler mit Ausleger
  wand(h, { x0: -126, x1: -106, oben: -142, unten: DECK - 8, stoff: S3, seed: 6, dicht: 0.95, anlauf: 2 });
  h.form([[-129, -140], [-129, -147], [-103, -147], [-103, -140]], { f: stimme(S3.mauer, 0.5), rund: 2, ao: 0.6, aoR: 4 });
  fiale(h, S3, -116, -146, 38, 6);
  balken(h, [-120, -157, -80, -157], 2.4, 71, EICHE);
  balken(h, [-107, -140, -90, -156], 1.7, 72, EICHE);
  lampe(h, 3, -89, -134, 'licht', 1.7, 150, 0.7);
  rundschild(h, -116, -112, 9, KOENIG);
  fahne(h, -140, -96, 12, 46, 75);
  balken(h, [-140, DECK - 8, -140, -106], 2, 76, EICHE);
  boot(h, 20, DECK - 4);
  lederboot(h, -52, DECK - 4, 17);
  kran(h);
  lampe(h, 3, 73, -121, 'licht2', 1.1, 96, 0.55);
  for (const [i, [x, y]] of ([[60, 0], [74, 0], [67, -13]] as const).entries()) korb(h, x, DECK - 3 + y, i);
  kiste(h, 124, DECK - 3, 19, 16, 77);
  sack(h, -100, DECK - 9, 18, 18, 78, 0.1);
  seilrolle(h, -78, DECK - 11, 8, 107);
  h.strich([[-14, DECK - 3, 1.4], [-14, DECK - 46, 1.4]], stimme(EICHE_ALT, 0.4), { ao: 0.4, aoR: 2 }).strich([[-14, DECK - 40, 3], [-14, DECK - 54, 3.2]], stimme(EICHE_ALT, 0.6), { ao: 0.4, aoR: 2 });
  return h;
}
