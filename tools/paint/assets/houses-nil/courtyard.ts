// Stufe 1 der Burg: Lehmhof mit Tor aus Palmstämmen, Schilfhütten und einem Ausguck auf Stelzen.
import { glied, kurve, zufall, type Ebenen } from '../../core';
import { banner, wimpel } from '../shared/build/cloth';
import { DUNKEL, HOLZ_FRISCH, LEINEN, SEIL, stimme } from '../shared/build/materials';
import { tuer } from '../shared/build/openings';
import { Bau } from '../shared/build/sheet';
import { balken, seilbund } from '../shared/build/timber';
import { balkenkoepfe, boeschung, durchgang, rundzinnen, sandfuss } from './parts';
import { palmdach } from './roofs';
import { PALMHOLZ, SCHILFROHR, STUFEN_NIL } from './stuffs';

const S = STUFEN_NIL[1];

/** Rundhütte aus Lehm mit gewölbtem Palmdach, halb hinter der Mauer. */
function huette(b: Bau, x: number, y: number, halb: number, traufe: number, first: number, seed: number): void {
  boeschung(b, { x0: x - halb, x1: x + halb, oben: traufe, unten: y, stoff: S, seed, anlauf: 4, dunkel: 0.1 });
  balkenkoepfe(b, x - halb + 5, x + halb - 5, traufe + 9, seed);
  palmdach(b, { x0: x - halb - 12, x1: x + halb + 12, first, traufe: traufe + 5, schmal: halb * 0.42, seed });
}

/** Ausguck: vier Stämme, geflochtene Brüstung, kleines Dach. */
function ausguck(b: Bau, x: number): void {
  for (const u of [-28, 28]) balken(b, [x + u * 1.25, -80], [x + u * 0.8, -318], 4, 11 + u, { ton: PALMHOLZ });
  for (const [a, e] of [[-120, -190], [-190, -250]]) for (const q of [-1, 1]) balken(b, [x - q * 32, a], [x + q * 27, e], 2.2, 15 + q + a, { ton: PALMHOLZ });
  b.form([[x - 36, -252], [x - 34, -284], [x + 34, -284], [x + 36, -252]], { f: (X, Y) => stimme(SCHILFROHR, Math.sin(X * 1.1 + Math.floor(Y / 5) * 1.6) * 0.55 - 0.15), rund: 2.4, ao: 0.6, aoR: 5 });
  for (const y of [-253, -283]) balken(b, [x - 39, y], [x + 39, y], 2.6, 20 + y, { ton: PALMHOLZ });
  palmdach(b, { x0: x - 48, x1: x + 48, first: -372, traufe: -316, schmal: 8, seed: 24 });
  wimpel(b, { x, y: -370, h: 32, l: 32, seed: 3 });
}

/** Tor: zwei dicke Bündel aus Palmstämmen, darüber ein Querbau mit Balkenköpfen. */
function tor(b: Bau): void {
  durchgang(b, 0, 50, 152, 0.8);
  for (const q of [-1, 1]) tuer(b, { x: q * 26, y: 3, w: 22, h: 136, art: 'eckig', stoff: { ...S, zier: STUFEN_NIL[3].zier, zierGlanz: 0.3 }, seed: 40 + q, rahmen: PALMHOLZ, holz: HOLZ_FRISCH });
  for (const q of [-1, 1]) {
    boeschung(b, { x0: q * 78 - 27, x1: q * 78 + 27, oben: -212, stoff: S, seed: 44 + q, anlauf: 8 });
    balkenkoepfe(b, q * 78 - 20, q * 78 + 20, -190, 45 + q);
    balkenkoepfe(b, q * 78 - 22, q * 78 + 22, -120, 47 + q);
    rundzinnen(b, { x0: q * 78 - 30, x1: q * 78 + 30, y: -211, n: 3, h: 15, stoff: S, seed: 48 + q });
    for (const u of [-6, 6]) balken(b, [q * 52 + u * 0.5, 5], [q * 52 + u * 0.4, -166], 4.4, 50 + q * 3 + u, { ton: PALMHOLZ });
    for (const y of [-40, -90, -140]) seilbund(b, q * 52, y, 7.4, 60 + y + q);
  }
  boeschung(b, { x0: -58, x1: 58, oben: -186, unten: -150, stoff: S, seed: 53 });
  balkenkoepfe(b, -44, 44, -172, 54, 3.4);
  balken(b, [-62, -150], [62, -151], 5.4, 55, { ton: PALMHOLZ, ao: 0.7 });
  rundzinnen(b, { x0: -50, x1: 50, y: -185, n: 5, h: 12, stoff: S, seed: 56 });
}

/** Gespanntes Leinen zwischen Pfosten: Schatten für den Hof. */
function sonnensegel(b: Bau, x0: number, x1: number, y: number): void {
  for (const x of [x0, x1]) balken(b, [x, -100], [x, y - 12], 2.4, 70 + x, { ton: PALMHOLZ });
  const m = (x0 + x1) / 2;
  b.form(kurve([[x0, y - 8, 1], [m, y + 8], [x1, y - 6, 1], [x1 - 4, y + 9, 1], [m, y + 22], [x0 + 4, y + 7, 1]], true, 7), { f: (X) => stimme(LEINEN, Math.sin(X * 0.32) * 0.35), rund: 5, ao: 0.5, aoR: 5, win: 0.1 });
  b.strich([[x0, y - 8, 0.8], [m, y + 8, 0.7], [x1, y - 6, 0.8]], SEIL);
}

export function lehmhof(): Ebenen {
  const b = new Bau(620, 404, 10), r = zufall(2);
  ausguck(b, 206);
  huette(b, -196, -60, 62, -196, -276, 5);
  huette(b, -66, -60, 82, -238, -334, 6);
  huette(b, 98, -60, 48, -186, -252, 7);
  sonnensegel(b, -290, -246, -190);
  b.form([[-150, -100], [-150, -160], [150, -160], [150, -100]], { f: DUNKEL, rund: 4, lk: 0.3 });
  for (const q of [-1, 1]) {
    const x0 = q > 0 ? 100 : -300, x1 = q > 0 ? 300 : -100;
    boeschung(b, { x0, x1, oben: -134, stoff: S, seed: 30 + q, anlauf: 4 });
    balkenkoepfe(b, x0 + 10, x1 - 10, -104, 32 + q);
    rundzinnen(b, { x0, x1, y: -133, n: 10, h: 16, stoff: S, seed: 34 + q });
    for (let i = 0; i < 3; i++) balken(b, [x0 + 40 + i * 60 + r() * 9, 5], [x0 + 46 + i * 60, -128 - r() * 12], 3.8, 36 + i + q * 5, { ton: PALMHOLZ });
  }
  tor(b);
  for (const q of [-1, 1]) banner(b, { x: q * 82, y: -180, w: 13, h: 70, seed: 5 + q });
  b.form(glied([[-9, -160, 3], [9, -160, 3]]), { f: stimme(PALMHOLZ, 0.3), rund: 2 });
  sandfuss(b, -304, -58, 11);
  sandfuss(b, 58, 304, 12);
  return b.fertig();
}
