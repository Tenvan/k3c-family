// Hafen in Sengoku: Kai aus großen Steinen, Holzsteg, Lichtmast mit Papierlaterne, Kran mit Tretrolle, Netze und ein Fischerboot; Deckhöhe und Merkpunkte wie `houses/harbor.ts`.
import { fbm, glied, kurve, type Gl } from '../../core';
import { SEIL, stimme, type Ton } from '../shared/build/materials';
import { seilrolle } from '../houses/goods';
import { Haus } from '../houses/sheet';
import { balken, seilbund, stange } from '../houses/timber';
import { maser } from '../houses/tones';
import { lampion, reisballen, rohr, sakefass, standarte, steinlampe } from './goods';
import { dach, steinwall } from './parts';
import { ART, BAMBUS_ALT, ZEDER, ZINNOBER } from './stuffs';

const DECK = -30;

/** Holzsteg auf Pfählen; Holz und Metall sind wählbar, damit andere Welten ihn nutzen können. */
export function steg(h: Haus, holz: Ton = ZEDER, zier: Ton = ART[3].stoff.zier): void {
  const pf = [-70, -22, 28, 78, 128];
  h.dunkle([[-80, DECK], [140, DECK], [140, 2], [-80, 2]], 0.3, 8);
  for (const x of [-46, 4, 54, 104]) stange(h, [[x, 4, 3.4], [x, DECK, 3.2]], x, holz, { lk: 0.55 });
  for (let i = 0; i < pf.length - 1; i++) stange(h, [[pf[i], i % 2 ? 0 : DECK + 6, 1.9], [pf[i + 1], i % 2 ? DECK + 6 : 0, 1.9]], 20 + i, holz);
  for (const [i, x] of pf.entries()) { h.form(glied([[x, 8, 4.6], [x + 0.6, DECK - 15, 4.2]]), { f: maser(30 + i, holz, 1.57, 0.1), rund: 4, ao: 0.5, aoR: 4 }); h.strich([[x - 4, DECK - 15, 2], [x + 5, DECK - 15, 2]], stimme(zier, 0.2), { glanz: 0.5 }); h.dunkle([[x - 5, -9], [x + 5, -9], [x + 5, 8], [x - 5, 8]], 0.42, 3); seilbund(h, x, DECK + 6, 6, 60 + x, 0.3); }
  balken(h, [-82, DECK + 6, 136, DECK + 6], 3.4, 40, holz);
  for (let i = 0; i < 16; i++) { const x = -80 + i * 13.8; h.form([[x, DECK - 3.4], [x + 12.8, DECK - 3.2], [x + 12.8, DECK + 3.6], [x, DECK + 3.4]], { f: maser(50 + i, holz, 1.57, 0.55), rund: 1.6, ao: 0.4, aoR: 2 }).neige(0, -0.15); }
}

/** Fischerboot, das umgedreht auf Böcken trocknet. */
function boot(h: Haus, x: number, y: number): void {
  for (const q of [-24, 24]) balken(h, [x + q, y, x + q, y - 11], 2.2, 70 + q, ZEDER);
  h.form(kurve([[x - 44, y - 11, 1], [x - 40, y - 20], [x - 16, y - 29], [x + 16, y - 29], [x + 44, y - 18], [x + 52, y - 12, 1]], true, 6), { f: (X, Y) => stimme(ZEDER, 0.3 + (fbm(X / 16, Y / 2, 2, 4) - 0.5) * 1.3 + (Math.abs((((Y - y) / 6) % 1) + 0.5) < 0.1 ? -0.8 : 0)), rund: 9, ao: 0.6, aoR: 6 });
  h.strich([[x - 45, y - 11.6, 1.8], [x + 52, y - 12.6, 1.8]], stimme(ZINNOBER, 0.1), { ao: 0.4, aoR: 2 });
}

function netz(h: Haus): void {
  for (const x of [-50, -4]) rohr(h, x, DECK - 2, x, DECK - 66, 1.8, 90 + x, BAMBUS_ALT);
  rohr(h, -56, DECK - 63, 2, DECK - 63, 1.6, 92, BAMBUS_ALT);
  for (let i = 0; i <= 11; i++) { const a = -50 + i * 4.1; h.strich([[a, DECK - 62, 0.5], [a + 7, DECK - 46, 0.5], [a + 3, DECK - 33 - Math.sin(i) * 3, 0.5]], SEIL, { ao: 0.2, aoR: 1 }).strich([[a + 5, DECK - 62, 0.5], [a - 3, DECK - 46, 0.5], [a + 1, DECK - 34, 0.5]], SEIL, { ao: 0.2, aoR: 1 }); }
}

/** Kran: Holzturm mit kleinem Dach, Ausleger und Reisballen am Haken. */
function kran(h: Haus): void {
  for (const q of [-13, 13]) balken(h, [94 + q, DECK - 2, 94 + q * 0.7, -146], 3, 80 + q, ZEDER);
  for (const [a, e] of [[-36, -74], [-74, -112]]) for (const q of [-1, 1]) balken(h, [94 + q * 12, a, 94 - q * 11, e], 1.7, 82 + a + q, ZEDER);
  stange(h, [[62, -128, 2.6], [94, -140, 3], [142, -164, 2]], 85, ZEDER);
  h.form(Array.from({ length: 18 }, (_v, i): [number, number] => [94 + Math.cos(i * 0.349) * 13, -96 + Math.sin(i * 0.349) * 13]), { f: maser(86, ZEDER, 0, 0.3), rund: 3, ao: 0.6, aoR: 4 });
  for (let i = 0; i < 4; i++) h.strich([[94 - Math.cos(i * 0.785) * 12, -96 - Math.sin(i * 0.785) * 12, 1.2], [94 + Math.cos(i * 0.785) * 12, -96 + Math.sin(i * 0.785) * 12, 1.2]], stimme(ZEDER, 0.7));
  h.strich([[94, -109, 0.8], [140, -163, 0.8]] as Gl[], SEIL).strich([[140, -163, 1], [140, -96, 1]], SEIL);
  reisballen(h, 140, -76, 1, 1, 10, 87);
  h.strich([[140, -96, 0.8], [131, -86, 0.8]], SEIL).strich([[140, -96, 0.8], [149, -86, 0.8]], SEIL);
  dach(h, 3, { x: 94, y: -144, h: 26, first: 9, traufe: 30, wand: 11, seed: 88, ecke: 7 });
}

export function hafen(): Haus {
  const h = new Haus(318, 206, 14);
  steg(h);
  steinwall(h, { x0: -146, x1: -84, oben: DECK - 5, unten: 9, anlauf: 6, ton: ART[3].stein, seed: 3, lage: 12, moos: 0.6 });
  h.form(glied([[-150, DECK - 6, 3], [-80, DECK - 6, 3]]), { f: (X, Y) => stimme(ART[3].stein, 0.4 + (fbm(X / 9, Y / 2, 2, 5) - 0.5)), rund: 2.4, ao: 0.6, aoR: 4, win: 0 });
  // Lichtmast in Zinnober
  balken(h, [-114, DECK - 8, -114, -168], 4.4, 70, ZINNOBER);
  balken(h, [-124, -160, -80, -162], 2.6, 71, ZINNOBER);
  balken(h, [-112, -140, -96, -160], 1.8, 72, ZINNOBER);
  h.strich([[-118.6, -46, 3], [-109.4, -46, 3]], stimme(ART[3].stoff.zier, 0.1), { glanz: 0.5 });
  dach(h, 3, { x: -114, y: -168, h: 14, first: 4, traufe: 17, wand: 5, seed: 73, ecke: 4 });
  lampion(h, -89, -134, 'licht', 2.1, 150, 0.6);
  netz(h);
  boot(h, 16, DECK - 4);
  kran(h);
  lampion(h, 72, -118, 'licht2', 1.2, 96, 0.5);
  standarte(h, -138, DECK - 8, 110, 58, 7, 75);
  steinlampe(h, -98, DECK - 8, 34, 76);
  sakefass(h, 118, DECK - 3, 11, 21, 77);
  sakefass(h, 72, DECK - 3, 10, 19, 78);
  seilrolle(h, -66, DECK - 9, 9, 107);
  return h;
}
