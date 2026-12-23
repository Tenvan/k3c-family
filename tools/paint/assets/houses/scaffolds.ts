// Baugerüste: Stangen, Riegel, Streben und Bohlen in Feldern und Lagen, dazu Leiter, Seilzug, Seile und angefangenes Mauerwerk.
import { kurve, zufall } from '../../core';
import { HOLZ, HOLZ_FRISCH, SEIL, STUFEN, stimme, type Ton } from '../shared/build/materials';
import { eimer, holzstoss, kiste, seilrolle, streu } from './goods';
import { Haus } from './sheet';
import { balken, leiter, seilbund, stange } from './timber';
import { maser } from './tones';
import { mauer } from './walls';

/** Maße: halbe Breite, Höhe der Lagen (Bohlenbelag), Stangen über x. */
interface Geruest { x: number[]; lagen: number[]; oben: number; seed: number; dick: number }

/** Stangen, Riegel und Streben. */
function gestell(h: Haus, g: Geruest): void {
  const r = zufall(g.seed), d = g.dick, l = g.x[0], e = g.x[g.x.length - 1], ton = (): Ton => (r() < 0.45 ? HOLZ : HOLZ_FRISCH);
  for (let i = 0; i < g.x.length - 1; i++) for (const [k, y] of g.lagen.entries()) {
    if ((i + k) % 2) continue;
    const u = k ? g.lagen[k - 1] : 0, q = i % 2 ? 1 : -1, a = q > 0 ? g.x[i] : g.x[i + 1], b = q > 0 ? g.x[i + 1] : g.x[i];
    stange(h, [[a, u - 3, d * 0.62], [b, y + 4, d * 0.56]], g.seed + i * 5 + k, ton());
  }
  for (const [i, x] of g.x.entries()) stange(h, [[x + (r() - 0.5) * 2, 4, d], [x + (r() - 0.5) * 2, g.oben / 2, d * 0.95], [x + (r() - 0.5) * 3, g.oben - r() * 9, d * 0.82]], g.seed + 30 + i, ton(), { ao: 0.5 });
  for (const [k, y] of g.lagen.entries()) {
    bohlen(h, l - 7, e + 7, y, g.seed + 40 + k, d);
    if (k || g.lagen.length < 3) stange(h, [[l - 5, y - 24, d * 0.55], [e + 5, y - 24 + (r() - 0.5) * 3, d * 0.55]], g.seed + 50 + k, ton());
    for (const [i, x] of g.x.entries()) seilbund(h, x, y + d * 1.2, d * 1.5, g.seed + 60 + k * 9 + i, 0.5 * (i % 2 ? 1 : -1));
  }
}

/** Belag aus einzelnen Bohlen, die ungleich weit überstehen. */
function bohlen(h: Haus, x0: number, x1: number, y: number, s: number, d: number): void {
  const r = zufall(s), n = Math.max(2, Math.round((x1 - x0) / 95));
  stange(h, [[x0 - 2, y + d * 1.3, d * 0.85], [x1 + 2, y + d * 1.3, d * 0.85]], s + 1, HOLZ);
  for (let i = 0; i < n; i++) {
    const a = x0 + ((x1 - x0) * i) / n - r() * 6, b = x0 + ((x1 - x0) * (i + 1)) / n + r() * 6;
    balken(h, [a, y - (i % 2) * 1.6, b, y - (i % 2) * 1.6 + (r() - 0.5) * 2], d * 0.75, s + 5 + i, HOLZ_FRISCH, { ao: 0.6, aoR: 5 });
  }
  h.waehle([[x0, y - 3], [x1, y - 3], [x1, y], [x0, y]]).neige(0, -0.3);
}

/** Seilzug am Ausleger: Rolle, Seil, Last. */
function seilzug(h: Haus, x: number, y: number, tief: number, s: number, seite = 1): void {
  balken(h, [x - seite * 26, y, x + seite * 7, y - 2], 2.6, s, HOLZ);
  h.form(kurve([[x - 4.6, y + 8], [x, y + 3.4], [x + 4.6, y + 8], [x, y + 12.6]], true, 6), { f: maser(s + 1, HOLZ), rund: 2, ao: 0.5, aoR: 2 });
  h.strich([[x + 4, y + 8, 0.8], [x + 4, y + tief - 16, 0.8]], SEIL).strich([[x - 4, y + 8, 0.8], [x - seite * 9, y + tief * 0.66, 0.8], [x - seite * 7, y + tief, 0.7]], SEIL);
  eimer(h, x + 4, y + tief, 17, s + 2, stimme(STUFEN[2].mauer, 0));
}

/** Angefangene Mauer hinter dem Gerüst, oben treppig. */
function rohbau(h: Haus, x0: number, x1: number, hoch: number, s: number): void {
  const st = { ...STUFEN[2], moosig: 0.1 }, b = x1 - x0;
  mauer(h, [[x0, 2, 1], [x0, -hoch * 0.7, 1], [x0 + b * 0.22, -hoch * 0.7, 1], [x0 + b * 0.22, -hoch, 1], [x0 + b * 0.55, -hoch, 1], [x0 + b * 0.55, -hoch * 0.55, 1], [x1, -hoch * 0.55, 1], [x1, 2, 1]], { x0, x1, y0: -hoch, y1: 2 }, st, s);
  h.dunkle([[x0, -hoch], [x1, -hoch], [x1, 2], [x0, 2]], 0.08, 12);
}

/** Kleines Gerüst für Baumschule und Treppen. */
export function geruest4(): Haus {
  const h = new Haus(200, 152);
  rohbau(h, -76, 70, 38, 3);
  gestell(h, { x: [-82, -28, 27, 82], lagen: [-50, -100], oben: -133, seed: 5, dick: 3 });
  leiter(h, [6, 4, -13, -104], 7.5, 90, HOLZ_FRISCH);
  seilzug(h, 78, -125, 70, 95);
  holzstoss(h, -55, 4, 4, 2, 6, 100, HOLZ_FRISCH);
  kiste(h, 52, 5, 25, 19, 110);
  seilrolle(h, -84, -34, 9, 115);
  streu(h, -80, 84, 40, 116, HOLZ_FRISCH);
  return h;
}

/** Großes Gerüst für die Häuser der Siedlung. */
export function geruest6(): Haus {
  const h = new Haus(296, 198);
  rohbau(h, -122, 112, 52, 8);
  gestell(h, { x: [-130, -67, 0, 66, 130], lagen: [-62, -128], oben: -179, seed: 11, dick: 3.4 });
  leiter(h, [-22, 4, -42, -68], 8, 130, HOLZ_FRISCH);
  leiter(h, [44, -62, 25, -134], 8, 140, HOLZ_FRISCH);
  seilzug(h, 124, -168, 100, 145);
  holzstoss(h, -96, 4, 5, 3, 6.5, 150, HOLZ_FRISCH);
  kiste(h, 74, 5, 32, 25, 160);
  eimer(h, 44, 5, 16, 165, [0.5, 0.47, 0.42]);
  seilrolle(h, -132, -40, 10, 166);
  kiste(h, -16, -132, 22, 16, 167, HOLZ_FRISCH);
  streu(h, -130, 130, 70, 168, HOLZ_FRISCH);
  return h;
}

/** Werftgerüst: vier Lagen hoch, in der Mitte offen für den Rumpf, zwei Seilzüge. */
export function geruestSchiff(): Haus {
  const h = new Haus(634, 474);
  gestell(h, { x: [-296, -200, -100, 0, 100, 200, 296], lagen: [-86, -190, -294, -392], oben: -452, seed: 21, dick: 4.4 });
  leiter(h, [-128, 5, -156, -92], 9.5, 230, HOLZ_FRISCH);
  leiter(h, [60, -86, 36, -196], 9.5, 240, HOLZ_FRISCH);
  leiter(h, [-60, -190, -36, -300], 9.5, 250, HOLZ_FRISCH);
  leiter(h, [150, -294, 128, -398], 9.5, 260, HOLZ_FRISCH);
  seilzug(h, 292, -436, 190, 265);
  seilzug(h, -290, -340, 200, 270, -1);
  holzstoss(h, -244, 5, 6, 4, 9, 280, HOLZ_FRISCH);
  holzstoss(h, 236, 5, 5, 3, 9, 310, HOLZ);
  kiste(h, 30, 6, 44, 34, 330);
  kiste(h, 74, 6, 34, 27, 335, HOLZ_FRISCH);
  kiste(h, 178, -198, 32, 24, 340, HOLZ_FRISCH);
  seilrolle(h, -204, -60, 13, 345);
  seilrolle(h, 98, -260, 12, 346);
  streu(h, -290, 290, 150, 347, HOLZ_FRISCH);
  return h;
}
