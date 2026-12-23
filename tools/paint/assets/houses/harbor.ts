// Hafen: niedriger Steg auf Pfählen vor einer Kaimauer, hoher Laternenmast, Ladekran mit schwebender Kiste, Netze und Poller.
import { glied, kurve, zufall, type Gl } from '../../core';
import { EISEN, HOLZ, HOLZ_FRISCH, SEIL, SEIL_D, STUFEN, stimme, type Stoff, type Ton } from '../shared/build/materials';
import { fass, kiste, sack, seilrolle } from './goods';
import { laterne } from './openings';
import { Haus } from './sheet';
import { balken, leiter, seilbund, stange } from './timber';
import { ALTHOLZ, maser } from './tones';
import { wimpel } from './trims';
import { mauerfeld } from './walls';

const DECK = -30;
/** Aufgewickeltes Tau. */
const TAU: Ton = { g: SEIL, d: SEIL_D, h: [0.84, 0.73, 0.54] };
const KAI: Stoff = { ...STUFEN[2], moosig: 0.7 };

/** Kaimauer links, davor Stufen. */
function kai(h: Haus): void {
  mauerfeld(h, { x0: -146, x1: -82, y0: DECK - 2, y1: 6 }, KAI, 3);
  mauerfeld(h, { x0: -150, x1: -78, y0: DECK - 7, y1: DECK }, { ...KAI, moosig: 0.2 }, 4);
  h.waehle([[-150, DECK - 7], [-78, DECK - 7], [-78, DECK - 4], [-150, DECK - 4]]).neige(0, -0.35);
}

/** Steg: Pfähle mit nassem Fuß, Riegel, Kreuze und Bohlen; hinten das Geländer aus Tau. */
function steg(h: Haus): void {
  const pf = [-70, -22, 28, 78, 128];
  for (const x of [-46, 4, 54, 104]) stange(h, [[x, 4, 3.4], [x, DECK, 3.2]], x, ALTHOLZ, { lk: 0.55 });
  h.dunkle([[-80, DECK], [140, DECK], [140, 2], [-80, 2]], 0.3, 8);
  for (let i = 0; i < pf.length - 1; i++) stange(h, [[pf[i], i % 2 ? 0 : DECK + 6, 1.9], [pf[i + 1], i % 2 ? DECK + 6 : 0, 1.9]], 20 + i, HOLZ);
  for (const [i, x] of pf.entries()) {
    stange(h, [[x, 8, 4.4], [x + 0.6, DECK - 14, 4]], 30 + i, HOLZ);
    h.dunkle([[x - 5, -9], [x + 5, -9], [x + 5, 8], [x - 5, 8]], 0.42, 3);
  }
  balken(h, [-82, DECK + 6, 136, DECK + 6], 3.4, 40, HOLZ);
  const r = zufall(5);
  for (let i = 0; i < 16; i++) {
    const x = -80 + i * 13.8;
    h.form(kurve([[x, DECK - 3.6 + r(), 1], [x + 12.8, DECK - 3.6 + r(), 1], [x + 12.8, DECK + 3.2 + r() * 1.4, 1], [x, DECK + 3.2 + r() * 1.4, 1]], true, 3), { f: maser(50 + i, r() < 0.4 ? HOLZ_FRISCH : HOLZ, 1.57, 0.55), rund: 1.6, ao: 0.35, aoR: 2.4 }).neige(0, -0.3);
  }
  for (const x of pf.slice(1)) seilbund(h, x, DECK + 6, 6, 60 + x, 0.4);
}

/** Laternenmast: hoch genug, dass man den Hafen nachts von weitem sieht. */
function mast(h: Haus): void {
  const x = -114;
  stange(h, [[x, DECK - 4, 4.6], [x, -100, 4], [x, -172, 3]], 70, HOLZ);
  mauerfeld(h, { x0: x - 11, x1: x + 11, y0: DECK - 19, y1: DECK - 6 }, KAI, 71);
  balken(h, [x - 4, -158, x + 30, -160], 2.6, 72, HOLZ);
  balken(h, [x, -136, x + 20, -157], 2, 73, HOLZ);
  for (const y of [-92, -112]) seilbund(h, x, y, 4.6, 74 + y, 0);
  laterne(h, x + 25, -156, STUFEN[3], 'licht', { gross: 1.7, r: 150, k: 1.15 });
  wimpel(h, x, -163, 23, 26, 76, STUFEN[3]);
}

/** Ladekran: Ständer, Ausleger mit Strebe, Rolle, Seil und Kiste im Netz. */
function kran(h: Haus): void {
  const x = 88, X = 134;
  balken(h, [x, DECK - 2, x, -150], 5, 80, HOLZ);
  balken(h, [x - 26, DECK - 3, x - 2, -78], 3, 81, HOLZ);
  balken(h, [x + 2, -96, x + 34, -144], 3, 82, HOLZ);
  balken(h, [x - 24, -146, X + 8, -152], 4, 83, HOLZ_FRISCH);
  h.strich([[x - 22, -146, 1], [x - 18, DECK - 34, 1]], SEIL);
  h.form(kurve([[X - 6, -142], [X, -148.4], [X + 6, -142], [X, -135.6]], true, 6), { f: maser(84, HOLZ), rund: 2.4, ao: 0.5, aoR: 2 });
  h.strich([[X, -142, 1.4], [X + 0.2, -142, 1.4]], stimme(EISEN, 0.4), { glanz: 0.6 });
  h.strich([[X + 1, -138, 1], [X + 1, -100, 1]], SEIL);
  kiste(h, X + 1, -66, 27, 22, 85, HOLZ_FRISCH);
  for (const q of [-1, 1]) h.strich([[X + 1, -102, 0.9], [X + 1 + q * 13, -88, 0.9], [X + 1 + q * 10, -66, 0.9]], SEIL);
  laterne(h, x - 13, -136, STUFEN[3], 'licht2', { gross: 1, r: 96, k: 0.9 });
  // Winde am Ständer
  h.form(glied([[x - 13, -60, 5.4], [x + 13, -60, 5.4]]), { f: maser(86, TAU, 1.57), rund: 4, ao: 0.6, aoR: 3 });
  h.strich([[x + 13, -60, 1.4], [x + 19, -60, 1.4], [x + 19, -70, 1.4], [x + 23, -70, 1.6]], stimme(EISEN, 0.1), { glanz: 0.5 });
}

/** Netz zum Trocknen über einer Stange, mit Schwimmern. */
function netz(h: Haus, x0: number, x1: number, y: number, tief: number): void {
  stange(h, [[x0 - 4, DECK - 2, 1.8], [x0, y - 3, 1.5]], 90, HOLZ);
  stange(h, [[x1 + 4, DECK - 2, 1.8], [x1, y - 3, 1.5]], 91, HOLZ);
  stange(h, [[x0 - 6, y, 1.6], [x1 + 6, y, 1.6]], 92, HOLZ);
  const n = 9, m = 5, p = (i: number, j: number): Gl => { const u = i / n, v = j / m; return [x0 + (x1 - x0) * u + Math.sin(v * 3 + u * 9) * 1.4, y + v * (tief + Math.sin(u * Math.PI) * 9), 0.55]; };
  for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) {
    if (j < m) h.strich([p(i, j), p(i + 1, j + 1)], SEIL_D, { ao: 0.2, aoR: 1 }).strich([p(i + 1, j), p(i, j + 1)], SEIL, { ao: 0.2, aoR: 1 });
    else h.strich([p(i, j), p(i + 1, j)], SEIL, { ao: 0.3, aoR: 1 });
  }
  for (let i = 0; i <= n; i += 2) { const [a, b] = p(i, m); h.strich([[a - 1, b, 2], [a + 1, b, 2]], [0.62, 0.34, 0.2], { ao: 0.4, aoR: 1.6 }); }
}

/** Poller mit Tau, Fässer, Kisten, Säcke auf dem Steg; Leiter ins Wasser. */
function ladung(h: Haus): void {
  kiste(h, 26, DECK - 3, 32, 26, 100);
  kiste(h, 22, DECK - 29, 22, 17, 101, HOLZ_FRISCH);
  fass(h, 53, DECK - 3, 21, 28, 102, EISEN);
  sack(h, -72, DECK - 7, 22, 22, 103, 1);
  for (const x of [-60, 118]) {
    h.form(kurve([[x - 5, DECK - 2, 1], [x - 5, DECK - 15, 1], [x - 7, DECK - 19], [x, DECK - 22], [x + 7, DECK - 19], [x + 5, DECK - 15, 1], [x + 5, DECK - 2, 1]]), { f: maser(104 + x, ALTHOLZ), rund: 4, ao: 0.5, aoR: 3 });
    for (const y of [-6, -9.5]) h.strich([[x - 6, DECK + y, 1.7], [x, DECK + y + 1.4, 1.7], [x + 6, DECK + y, 1.7]], SEIL, { ao: 0.5, aoR: 1.4 });
  }
  seilrolle(h, 2, DECK - 9, 9, 107);
  leiter(h, [103, 6, 103, DECK - 8], 7, 108, HOLZ);
}

export function hafen(): Haus {
  const h = new Haus(318, 206, 14);
  steg(h);
  kai(h);
  netz(h, -44, 4, DECK - 58, 30);
  mast(h);
  kran(h);
  ladung(h);
  return h;
}
