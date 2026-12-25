// Stufe 1 der Burg: Bauernhof hinter einer Bambuspalisade mit Balkentor, großem Strohdachhaus, Nebenhütten und Feuerwache auf hohen Stelzen.
import { kurve, zufall, type Ebenen } from '../../core';
import { fussgras } from '../shared/build/greenery';
import { DUNKEL, KUPFER, stimme } from '../shared/build/materials';
import { Bau } from '../shared/build/sheet';
import { balken, seilbund } from '../shared/build/timber';
import { baum, lampion, rohr, standarte } from './goods';
import { dach, fachwand, papier } from './parts';
import { ART, BAMBUS, BAMBUS_ALT, ZEDER } from './stuffs';

/** Bauernhaus mit steilem Strohdach, halb hinter der Palisade. */
function bauernhaus(b: Bau, x: number, w: number, traufe: number, first: number, seed: number): void {
  fachwand(b, 1, { x0: x - w, x1: x + w, oben: traufe, unten: -50, n: Math.round(w / 14), seed, bretter: 40 });
  for (const u of [-0.5, 0.5]) papier(b, 1, x + u * w, traufe + 44, w * 0.24, 20);
  dach(b, 1, { x, y: traufe + 6, h: traufe + 6 - first, first: w * 0.5, traufe: w + 24, wand: w, seed });
}

/** Feuerwache: vier Stämme mit Kreuzstreben, Brüstung, Glocke und Strohdach. */
function wache(b: Bau, x: number): void {
  for (const u of [-28, 28]) balken(b, [x + u * 1.25, -80], [x + u * 0.8, -322], 4, 11 + u, { ton: ZEDER });
  for (const [a, e] of [[-120, -190], [-190, -254]]) for (const q of [-1, 1]) balken(b, [x - q * 32, a], [x + q * 27, e], 2.2, 15 + q + a, { ton: ZEDER });
  for (let i = -5; i <= 5; i++) rohr(b, x + i * 6.4, -254, x + i * 6.4, -286, 2.7, 20 + i, i % 3 ? BAMBUS_ALT : BAMBUS);
  for (const y of [-255, -280]) balken(b, [x - 40, y], [x + 40, y], 2.8, 20 + y, { ton: ZEDER });
  b.strich([[x, -318, 0.8], [x, -308, 0.8]], ZEDER.d);
  b.form(kurve([[x - 6, -293, 1], [x - 5, -303], [x, -309], [x + 5, -303], [x + 6, -293, 1]], true, 5), { f: stimme(KUPFER, -0.2), rund: 3, glanz: 0.5, ao: 0.5, aoR: 3 });
  dach(b, 1, { x, y: -318, h: 50, first: 12, traufe: 50, wand: 24, seed: 24 });
}

/** Tor aus zwei Stämmen mit weit überstehendem Querbalken und kleinem Dach. */
function tor(b: Bau): void {
  b.form([[-50, 4], [-50, -150], [50, -150], [50, 4]], { f: DUNKEL, rund: 5, lk: 0.3 }).leuchte((x, y) => { const v = 0.36 * Math.exp(-((x / 32) ** 2) - ((y + 50) / 52) ** 2); return [v, v * 0.6, v * 0.27]; });
  for (const q of [-1, 1]) {
    for (let i = 0; i < 4; i++) rohr(b, q * (47 - i * 7), 3, q * (47 - i * 7), -132 + i * 2, 3.3, 40 + i + q, i % 2 ? BAMBUS : BAMBUS_ALT);
    for (const y of [-30, -112]) balken(b, [q * 21, y], [q * 50, y], 2.4, 44 + y + q, { ton: ZEDER });
    balken(b, [q * 56, 6], [q * 55, -186], 7, 46 + q, { ton: ZEDER });
    b.strich([[q * 56 - 7.4, -16, 3], [q * 56 + 7.4, -16, 3]], stimme(ART[3].stoff.zier, -0.3), { glanz: 0.4 });
  }
  balken(b, [-92, -158], [92, -160], 6.4, 50, { ton: ZEDER, ao: 0.7 });
  balken(b, [-74, -138], [74, -138], 4, 51, { ton: ZEDER, ao: 0.6 });
  for (const q of [-1, 1]) seilbund(b, q * 55, -158, 9, 52 + q);
  dach(b, 1, { x: 0, y: -182, h: 40, first: 66, traufe: 104, wand: 62, seed: 55 });
  lampion(b, 0, -118, undefined, 1.6, 74, 0.5);
}

export function huettenhof(): Ebenen {
  const b = new Bau(620, 404, 10), r = zufall(2);
  wache(b, 206);
  baum(b, -262, -40, 210, 61, 'kiefer', 0.12);
  bauernhaus(b, -186, 54, -170, -262, 5);
  bauernhaus(b, -50, 86, -214, -344, 6);
  bauernhaus(b, 108, 46, -166, -244, 7);
  for (const q of [-1, 1]) {
    const x0 = q > 0 ? 66 : -300, n = 33;
    for (let i = 0; i < n; i++) { const x = x0 + 4 + i * 7.1; rohr(b, x, 5, x + (r() - 0.5) * 2, -118 - r() * 16, 3.5, 70 + i, r() < 0.4 ? BAMBUS : BAMBUS_ALT); }
    for (const y of [-34, -92]) { rohr(b, x0, y, x0 + 234, y - 1, 3, 90 + y, BAMBUS_ALT); for (let i = 0; i < 6; i++) seilbund(b, x0 + 18 + i * 40, y, 4.6, 95 + i + y); }
  }
  tor(b);
  for (const x of [-232, -140, 132, 226]) standarte(b, x, 4, 176 + (Math.abs(x) % 7) * 2, 92, 10, Math.abs(x));
  fussgras(b, -304, -58, 100, 11);
  fussgras(b, 58, 304, 100, 12);
  return b.fertig();
}
