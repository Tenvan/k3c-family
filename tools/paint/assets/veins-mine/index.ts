// Kupfer-Ader der Mine: ein Stollenmund mit Türstock, darum dicke blanke Kupfergänge mit Grünspan. Aus dem Stollen führt das Gleis zur vollen Lore.
import { hash2, type Ebenen, type Gl, type RGB, type Stueck } from '../../core';
import { haufen, klumpen, toene, type Klotz, type Toene } from '../depths/common';
import { Bau } from '../shared/build/sheet';
import { stueck } from '../things/common';
import { ader, erz, gleis, hacke, kerben, kluft, lore, ruhig, schutt, tuerstock } from '../veins/kit';
import { markierung } from '../veins/mark';

const FELS = toene('#57493f', '#2a211d', '#8a7462'), KUPFER = toene('#cf6a2c', '#6f2c14', '#ffbd84'), PATINA = toene('#46a08a', '#1f5c50', '#9be8cc'), LICHT: RGB = [1, 0.5, 0.2];

/** Gänge vom Rand zum Stollen: Sie laufen auf ihn zu, dort wird abgebaut. */
const GAENGE: Gl[][] = [
  [[-104, -120, 3], [-76, -138, 8], [-44, -150, 11], [-10, -156, 9], [22, -172, 4]],
  [[-112, -52, 4], [-92, -74, 9], [-70, -92, 12], [-60, -112, 7]],
  [[112, -74, 3], [92, -96, 8], [70, -112, 11], [50, -140, 6]],
  [[-114, -14, 3], [-94, -26, 8], [-74, -34, 10], [-58, -30, 6]],
  [[60, -58, 5], [82, -48, 10], [106, -36, 5]],
];

/** Grünspan, der unter den Gängen den Fels hinunterläuft. */
function laeufe(b: Bau, liste: readonly (readonly [number, number, number])[], [f, , h]: Toene): void {
  for (const [x, y, l] of liste) for (let i = -2; i <= 2; i++) {
    const q = l * (1 - 0.2 * Math.abs(i)) * (0.8 + 0.4 * hash2(i, x));
    b.strich([[x + i * 4, y, 2.8], [x + i * 4.2, y + q * 0.5, 2], [x + i * 4.4, y + q, 0.3]], i % 2 ? f : h, { nur: true, a: 0.5, rund: 2 });
  }
}

function kupferader(): { e: Ebenen; punkte: Record<string, [number, number]> } {
  const b = new Bau(250, 208, 14, 3), last = erz(KUPFER, 0.9);
  haufen(b, [[-10, 2, 186, 204, 26, 501], [-86, 4, 86, 160, 20, 507], [84, 4, 88, 142, 20, 511], [-112, 6, 42, 66, 14, 519]] as Klotz[], FELS, { rauh: 0.8 });
  kerben(b, [-100, -180, 90, -120], 18, 521, FELS[1]);
  laeufe(b, [[-78, -132, 40], [-36, -140, 26], [76, -104, 40], [-88, -66, 34], [94, -40, 26]], PATINA);
  GAENGE.forEach((p, i) => ader(b, p, KUPFER, 531 + i, 0.9, 0.2));
  for (const [x, y, s] of [[-52, -150, 24], [-78, -88, 23], [74, -108, 22], [-6, -160, 15], [-88, -30, 18], [88, -46, 17], [40, -146, 11], [-98, -122, 12]]) klumpen(b, x, y, s, KUPFER, Math.round(x * 3 + s) + 590, 1);
  for (const [x, y, s] of [[-64, -132, 11], [94, -92, 10], [-100, -54, 11]]) klumpen(b, x, y, s, PATINA, Math.round(x + s * 5) + 560, 0.4);
  kluft(b, [[-44, 6], [-42, -72], [-30, -106], [0, -116], [30, -106], [42, -70], [44, 6]], LICHT, [0, -34], 74, 0.5);
  tuerstock(b, 0, 46, 108, 6.6, 541);
  gleis(b, -36, 116, 8, 545);
  hacke(b, -70, -62, -0.3, 1.1);
  lore(b, 66, 7, 1.02, 550, last);
  schutt(b, -112, 20, 9, 560, FELS, last);
  b.licht(-20, -120, 160, 0.7, undefined, LICHT).licht(66, -70, 60, 0.7, undefined, LICHT);
  return { e: b.fertig(), punkte: b.punkte };
}

const markiert = () => markierung({ mast: [-104, 6], hoch: 238, nach: -1, kreuz: [6, -138], gross: 34, seil: [[-66, -34], [26, -34]] }, 320, 250);

export const stuecke: Stueck[] = [stueck('objekte/ader-kupfer', { idle: ruhig(kupferader), 'idle+markiert': ruhig(markiert) })];
