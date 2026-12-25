// Kristall-Ader, das Prunkstück unter den Abbauorten: eine aufgebrochene Felswand, aus der große Kristalle wachsen und die Umgebung
// anstrahlen. Ihre Farben (Bernstein, Rubin, Smaragd) hat in der blauen Höhle sonst nichts. Bühne, Leiter, Hacke und Lore zeigen die Arbeit.
import { Bild, hash2, type Ebenen } from '../../core';
import { haufen, toene, type Klotz, type Kristall } from '../depths/common';
import { Bau } from '../shared/build/sheet';
import { ader, buehne, hacke, kerben, kluft, lore, schutt, steige, type Ladung } from '../veins/kit';
import { markierung } from '../veins/mark';
import { glutkristall, RAUCH, stumpf, type Adernstein } from './gem';
import { alsLicht } from './shine';

/** Dunkler, kühler Fels: Er gehört zur Höhle, die Kristalle nicht. */
const WAND = toene('#39415a', '#181c2e', '#6b789c');

/** Hinten die Riesen, davor die kürzeren: Fuß, Länge, Breite, Neigung, Seed. */
const RIESEN: Kristall[] = [[64, -40, 128, 30, 0.86, 12], [-34, -30, 196, 42, -0.36, 13], [48, -34, 176, 38, 0.4, 14], [4, -24, 252, 58, 0.05, 15]];
const VORN: Kristall[] = [[-54, -16, 92, 25, -0.74, 21], [66, -10, 74, 24, 0.98, 22], [-22, -12, 126, 31, -0.16, 23], [34, -10, 108, 28, 0.27, 24], [-46, -2, 54, 19, -0.5, 25], [2, -4, 70, 24, -0.1, 27], [56, 0, 48, 17, 0.6, 26], [-20, 3, 40, 15, -0.34, 28], [22, 3, 44, 16, 0.24, 29]];
/** Kleine Triebe aus Spalten der Wand. */
const TRIEBE: Kristall[] = [[-100, -170, 40, 13, -0.62, 31], [-92, -162, 56, 17, -0.2, 32], [-112, -158, 27, 10, -1.05, 33], [114, -118, 38, 13, 0.7, 34], [104, -122, 50, 15, 0.3, 35], [122, -110, 26, 9, 1.1, 36]];

/** Kristallsplitter als Ladung der Lore und am Boden. */
const splitter = (q: Adernstein): Ladung => (b, x, y, s, seed) => glutkristall(b, [x, y + s * 0.6, s * 1.7, s * 0.66, (hash2(seed, 1) - 0.5) * 2.2, seed], q, 0.5);

/** Die Wand: links hoch, rechts eingestürzt, dazwischen die offene Kluft mit glimmendem Grund. */
function wand(b: Bau, q: Adernstein): void {
  haufen(b, [[-10, 2, 170, 190, 26, 401], [-92, 4, 164, 236, 25, 407], [100, 4, 154, 182, 22, 413], [-142, 6, 74, 124, 16, 419], [148, 6, 68, 96, 16, 423]] as Klotz[], WAND, { rauh: 0.8 });
  kerben(b, [-150, -170, -84, -60], 16, 71, WAND[1]);
  ader(b, [[-158, -66, 1.6], [-136, -96, 4.6], [-112, -150, 6.4], [-92, -204, 3.4]], q.toene, 431, 0.8, 0.28);
  ader(b, [[160, -40, 1.6], [138, -72, 4], [118, -116, 5.6], [92, -150, 2.6]], q.toene, 437, 0.8, 0.28);
  kluft(b, [[-66, -4], [-82, -52], [-66, -96], [-74, -134], [-46, -178], [-26, -160], [-4, -186], [18, -164], [40, -170], [52, -128], [80, -100], [74, -58], [88, -30], [72, -4]], q.licht, [0, -44], 150, 0.62);
}

/** Der ganze Abbauort in einer Farbe. Jeder Strich sitzt unabhängig von der Farbe, darum lässt sich das Licht vom Fels trennen. */
function ort(q: Adernstein): Bau {
  const b = new Bau(368, 292, 14, 3);
  wand(b, q);
  for (const k of TRIEBE) glutkristall(b, k, q, 0.6);
  for (const k of RIESEN) glutkristall(b, k, q, 0.8);
  stumpf(b, [-68, -20, 74, 38, -0.5, 41], q, 0.85);
  for (const k of VORN) glutkristall(b, k, q, 0.9);
  haufen(b, [[-78, 7, 66, 36, 15, 441], [84, 8, 78, 38, 15, 447], [0, 9, 64, 17, 13, 451]] as Klotz[], WAND);
  steige(b, [-176, 7], [-164, -132], 470);
  buehne(b, -154, -100, 116, 460);
  hacke(b, 62, -52, 0.42, 1.15);
  lore(b, 132, 7, 0.86, 480, splitter(q));
  schutt(b, -96, 92, 12, 490, WAND, splitter(q));
  b.licht(0, -70, 190, 0.85, 'licht', q.licht).licht(-104, -170, 70, 0.6, undefined, q.licht).licht(112, -124, 66, 0.6, undefined, q.licht).licht(134, -56, 52, 0.6, undefined, q.licht);
  return b;
}

/** Fels, Gerüst und erloschene Kristalle; Merkpunkte `licht` und `funkeln-1` … an den Spitzen. */
export function kristallader(): { e: Ebenen; punkte: Record<string, [number, number]> } {
  const b = ort(RAUCH), { farbe, normal, fx, fy } = b.fertig();
  FUNKELNDE.forEach(([x, y, l, , w], i) => b.merke(`funkeln-${i + 1}`, x + 0.95 * l * Math.sin(w), y - 0.95 * l * Math.cos(w)));
  return { e: { farbe, normal, fx, fy }, punkte: b.punkte };
}

/** Anteil der Eigenfarbe, den das Licht der Höhle zeigen würde: Er wandert mit in die Lage Licht. */
const EIGEN = 0.62;

let dunkel: Bild | undefined;
/** Was eine Farbe über dem erloschenen Ort leuchtet. */
export function kristalllicht(q: Adernstein): Ebenen {
  const e = ort(q).fertig(), F = (dunkel ??= ort(RAUCH).fertig().farbe).d, l = new Bild(e.farbe.w, e.farbe.h);
  for (let i = 0; i < l.d.length; i++) if (i % 4 < 3) l.d[i] = Math.max(0, (e.glut?.d[i] ?? 0) + EIGEN * (e.farbe.d[i] - F[i]));
  return alsLicht(e, l);
}

/** Kristalle, deren Spitze funkelt. */
const FUNKELNDE: readonly Kristall[] = [...RIESEN, VORN[1], VORN[2], TRIEBE[1], TRIEBE[4]];

/** Zeichen des Auftrags: Mast auf der Bühne, Kreuz an der hohen Wand. */
export const markiert = () => markierung({ mast: [-134, -112], hoch: 156, nach: -1, kreuz: [-64, -194], gross: 36, seil: [[-168, -34], [-60, -34]] }, 400, 296);
