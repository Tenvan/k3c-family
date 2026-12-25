// Nilhafen: gemauerter Kai mit Treppe, Steg auf Palmstämmen, hoher Lichtmast und Schwenkbaum; Deckhöhe und Merkpunkte wie `houses/harbor.ts`.
import { fbm, glied, kurve } from '../../core';
import { SEIL, stimme } from '../shared/build/materials';
import { sack, seilrolle } from '../houses/goods';
import { laterne } from '../houses/openings';
import { Haus } from '../houses/sheet';
import { balken, seilbund, stange } from '../houses/timber';
import { maser } from '../houses/tones';
import { wimpel } from '../houses/trims';
import { saeule, schrift } from './columns';
import { korb, krug, stoff } from './home';
import { boeschung, hohlkehle } from './parts';
import { LEHM, OCKER, PALMHOLZ, SCHILFROHR, STUFEN_NIL } from './stuffs';

const DECK = -30;

/** Papyrusboot, das umgedreht am Steg trocknet. */
function papyrusboot(h: Haus, x: number, y: number): void {
  h.form(kurve([[x - 46, y - 24, 1], [x - 34, y - 9], [x, y], [x + 34, y - 9], [x + 48, y - 27, 1], [x + 32, y - 17], [x, y - 13], [x - 30, y - 16]], true, 8), { f: (X, Y) => stimme(SCHILFROHR, Math.sin(Y * 1.6 + X * 0.2) * 0.5 + (fbm(X / 9, Y / 3, 2, 4) - 0.5)), rund: 5, ao: 0.6, aoR: 5, win: 0 });
  for (const u of [-30, -14, 2, 18, 33]) h.strich([[x + u, y - 17 - Math.abs(u) * 0.05, 1.1], [x + u + 1, y - 1 - Math.abs(u) * 0.22, 1.1]], SEIL, { ao: 0.5, aoR: 1.4 });
}

/** Steg auf Palmstämmen mit Streben und Bohlen. */
function steg(h: Haus): void {
  const pf = [-70, -22, 28, 78, 128];
  h.dunkle([[-80, DECK], [140, DECK], [140, 2], [-80, 2]], 0.3, 8);
  for (const x of [-46, 4, 54, 104]) stange(h, [[x, 4, 3.4], [x, DECK, 3.2]], x, PALMHOLZ, { lk: 0.55 });
  for (let i = 0; i < pf.length - 1; i++) stange(h, [[pf[i], i % 2 ? 0 : DECK + 6, 1.9], [pf[i + 1], i % 2 ? DECK + 6 : 0, 1.9]], 20 + i, PALMHOLZ);
  for (const [i, x] of pf.entries()) { h.form(glied([[x, 8, 5], [x + 0.6, DECK - 14, 4.4]]), { f: (_X, Y) => stimme(PALMHOLZ, Math.sin(Y * 0.9 + i) * 0.5), rund: 4, ao: 0.5, aoR: 4 }); h.dunkle([[x - 5, -9], [x + 5, -9], [x + 5, 8], [x - 5, 8]], 0.42, 3); seilbund(h, x, DECK + 6, 6, 60 + x, 0.3); }
  balken(h, [-82, DECK + 6, 136, DECK + 6], 3.4, 40, PALMHOLZ);
  for (let i = 0; i < 16; i++) { const x = -80 + i * 13.8; h.form([[x, DECK - 3.4], [x + 12.8, DECK - 3.2], [x + 12.8, DECK + 3.6], [x, DECK + 3.4]], { f: maser(50 + i, PALMHOLZ, 1.57, 0.55), rund: 1.6, ao: 0.4, aoR: 2 }).neige(0, -0.15); }
}

/** Fischernetz zum Trocknen. */
function netz(h: Haus): void {
  for (const x of [-42, 6]) stange(h, [[x, DECK - 2, 1.8], [x, DECK - 62, 1.6]], 90 + x, PALMHOLZ);
  stange(h, [[-47, DECK - 60, 1.6], [11, DECK - 60, 1.6]], 92, PALMHOLZ);
  for (let i = 0; i <= 11; i++) { const a = -42 + i * 4.3; h.strich([[a, DECK - 59, 0.5], [a + 7, DECK - 42, 0.5], [a + 3, DECK - 27 - Math.sin(i) * 3, 0.5]], SEIL, { ao: 0.2, aoR: 1 }).strich([[a + 5, DECK - 59, 0.5], [a - 3, DECK - 42, 0.5], [a + 1, DECK - 28, 0.5]], SEIL, { ao: 0.2, aoR: 1 }); }
}

export function hafen(): Haus {
  const h = new Haus(318, 206, 14), st = STUFEN_NIL[3];
  steg(h);
  // Kai mit Wasserstandsmarken
  boeschung(h, { x0: -143, x1: -82, oben: DECK - 4, unten: 7, stoff: st, seed: 3, anlauf: 4 });
  hohlkehle(h, { x0: -146, x1: -80, y: DECK - 2, h: 7, stoff: st });
  schrift(h, -124, -16, 1, 6, 2);
  for (let i = 0; i < 5; i++) h.strich([[-98, -22 + i * 5.6, 0.9], [-98 + (i % 2 ? 6 : 10), -22 + i * 5.6, 0.9]], stimme(st.mauer, -1));
  // Lichtmast als hohe Papyrussäule
  saeule(h, { x: -114, y0: DECK - 8, y1: -160, d: 6.4, stoff: st, seed: 70, kopf: 'dolde' });
  balken(h, [-118, -164, -84, -166], 2.4, 72, PALMHOLZ);
  h.strich([[-89, -165, 0.9], [-89, -156, 0.9]], SEIL);
  laterne(h, -89, -156, stoff(3), 'licht', { gross: 1.7, r: 150, k: 1.15 });
  wimpel(h, -114, -164, 26, 28, 76, st);
  netz(h);
  papyrusboot(h, -14, DECK - 5);
  // Schwenkbaum mit Lehmgewicht, am Haken ein Krug im Netz
  for (const q of [-5, 5]) balken(h, [88 + q, DECK - 2, 88 + q * 0.6, -146], 3.4, 80 + q, PALMHOLZ);
  stange(h, [[46, -122, 3.4], [88, -146, 3], [140, -178, 1.8]], 83, PALMHOLZ);
  h.form(kurve([[36, -118], [44, -130], [56, -124], [53, -108], [41, -105]], true, 6), { f: (X, Y) => stimme(LEHM, (fbm(X / 4, Y / 4, 2, 6) - 0.5) * 1.6), rund: 7, ao: 0.5, aoR: 4 });
  h.strich([[138, -177, 1], [138, -104, 1]], SEIL);
  krug(h, 138, -66, 11, 32, 85);
  for (const q of [-1, 1]) h.strich([[138, -106, 0.8], [138 + q * 12, -88, 0.8], [138 + q * 5, -66, 0.8]], SEIL);
  laterne(h, 75, -136, stoff(3), 'licht2', { gross: 1, r: 96, k: 0.9 });
  for (const [x, b, hoch] of [[36, 10, 30], [54, 11, 34], [46, 8, 23]] as const) krug(h, x, DECK - 3 + (b === 8 ? 2 : 0), b, hoch, 100 + x, b === 8 ? OCKER : undefined);
  korb(h, 112, DECK - 3, 13, 15, 104, OCKER);
  sack(h, -70, DECK - 8, 22, 22, 103, 1);
  seilrolle(h, 74, DECK - 9, 9, 107);
  return h;
}
