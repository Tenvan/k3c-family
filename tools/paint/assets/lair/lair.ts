// Bau des Endbosses: Felshügel mit schwarzem Schlund, aus dem ein Kristallnest bricht. Der Schlund ist breiter als der Wächter davor,
// sein kaltes Restlicht hebt dessen Umriss ab. Daneben zwei Wächtersteine.
import { Blatt, fbm, hex, klemme, kurve, mix3, type Ebenen, type Pt, type Stueck } from '../../core';
import { fertig, still, stueck } from '../things/common';
import { riss } from '../things/rock';
import { addiere, glanzpunkte, Glut, haufen, innenlicht, kristall, splitter, toene, verdecke, type Edelstein, type Klotz, type Kristall } from '../depths/common';

const NESTFELS = toene('#47485a', '#23232f', '#73778c');
/** Dunkler und blauer als die Ader: hier gibt es nichts zu holen. */
const NEST: Edelstein = { toene: toene('#3f77ad', '#122a5c', '#b7e2f4'), licht: hex('#3c8fd8') };
const FAHL: Edelstein = { toene: toene('#6b68a6', '#2b2858', '#cfcaee'), licht: hex('#6b66c8') };

const KRANZ: Kristall[] = [[-160, -36, 128, 38, -0.56, 21], [164, -36, 118, 36, 0.6, 22], [-128, -50, 232, 56, -0.42, 23], [120, -50, 214, 54, 0.46, 24], [58, -120, 190, 50, 0.2, 25], [-46, -130, 206, 58, -0.12, 26]];
const HUEGEL: Klotz[] = [[-158, 4, 150, 128, 20, 331], [162, 4, 150, 118, 20, 334], [-104, 2, 150, 206, 24, 337], [112, 2, 144, 196, 24, 341], [4, -108, 214, 122, 24, 343], [-62, -110, 110, 96, 18, 347], [72, -104, 104, 90, 18, 349]];
const SCHLUND: Pt[] = [[-86, 6, 1], [-92, -50], [-78, -112], [-40, -152], [4, -164], [50, -148], [82, -106], [90, -46], [86, 6, 1]];
/** Zähne: Kristalle vom Rand in den Schlund hinein und am Fuß davor. */
const ZAEHNE: Kristall[] = [[-34, -150, 46, 17, 2.94, 41], [-6, -162, 62, 22, 3.2, 42], [26, -156, 42, 16, 3.36, 43], [52, -140, 32, 13, 3.62, 44], [-62, -128, 34, 14, 2.6, 45], [-88, -70, 30, 13, 1.9, 46], [88, -78, 34, 14, -1.86, 47]];
const FUSS: Kristall[] = [[-116, 0, 78, 24, -0.36, 51], [-92, 2, 56, 18, 0.16, 52], [-140, 3, 44, 15, -0.7, 53], [108, 0, 88, 26, 0.32, 54], [86, 2, 46, 16, -0.2, 55], [138, 3, 50, 16, 0.66, 56]];
/** Felsrand über den Wurzeln der Zähne. */
const RAND: Klotz[] = [[-66, -118, 40, 30, 13, 411], [-34, -142, 42, 28, 13, 413], [-4, -152, 48, 28, 14, 415], [28, -147, 40, 27, 13, 417], [56, -130, 38, 28, 13, 419], [-97, -56, 24, 34, 12, 421], [98, -62, 26, 36, 12, 423]];
const VORN: Klotz[] = [[-188, 7, 74, 48, 15, 361], [192, 7, 72, 44, 15, 364], [-124, 8, 62, 24, 13, 367], [118, 8, 66, 26, 13, 369], [-68, 9, 34, 14, 12, 371], [70, 9, 30, 13, 12, 373]];

function bau(): Ebenen {
  const b = new Blatt(500, 372, 4, -250, -352);
  KRANZ.forEach((k, i) => kristall(b, k, i === 1 || i === 4 ? FAHL : NEST));
  const ohneFels = b.alb.slice();
  haufen(b, HUEGEL, NESTFELS);
  riss(b, [[-120, -168], [-112, -140], [-124, -116], [-110, -84], [-118, -60]], 2.6);
  riss(b, [[116, -160], [124, -130], [112, -104], [128, -72]], 2.4);
  b.form(kurve(SCHLUND), { f: (x, y) => mix3(hex('#05060d'), hex('#10203c'), klemme((fbm(x / 26, y / 30, 3, 8) - 0.35) * 0.9 * klemme(1 - Math.hypot(x / 80, (y + 60) / 100)))), rund: 14, flach: -0.8, lk: 0.18, ao: 0.75, aoR: 12 });
  ZAEHNE.forEach((k) => kristall(b, k, NEST));
  haufen(b, RAND, NESTFELS);
  FUSS.forEach((k, i) => kristall(b, k, i === 1 || i === 5 ? FAHL : NEST));
  const vorFuss = b.alb.slice();
  haufen(b, VORN, NESTFELS);
  splitter(b, 18, 200, 63, NEST.toene, NESTFELS);
  const e = fertig(b), g = new Glut(e);
  KRANZ.forEach((k, i) => innenlicht(g, k, i === 1 || i === 4 ? FAHL : NEST, 0.75, 0.62));
  verdecke(g, e, b, ohneFels);
  const vorn: Ebenen = { ...e, glut: undefined }, nah = new Glut(vorn);
  for (const k of ZAEHNE) innenlicht(nah, k, NEST, 0.5, 0.72);
  FUSS.forEach((k, i) => innenlicht(nah, k, i === 1 || i === 5 ? FAHL : NEST, 0.6));
  nah.schein(0, -52, 92, NEST.licht, 0.2, 1.5, 0.9);
  verdecke(nah, e, b, vorFuss);
  addiere(g, nah.bild);
  glanzpunkte(g, [[-71, -334, 7], [-223, -262, 5.5], [96, -306, 5.5]], [0.85, 0.96, 1], 0.7);
  return e;
}

/** Stehender Wächterstein links, liegender mit Deckplatte rechts. */
function waechter(stehend: boolean): Ebenen {
  const b = stehend ? new Blatt(112, 136, 5, -56, -124) : new Blatt(136, 84, 5, -68, -72);
  const [steine, kristalle]: [Klotz[], Kristall[]] = stehend
    ? [[[18, 2, 48, 56, 14, 381], [-6, 3, 62, 112, 17, 384], [-24, 5, 36, 30, 13, 386]], [[26, 2, 40, 14, 0.42, 61], [36, 4, 24, 10, 0.8, 62]]]
    : [[[-18, 2, 74, 40, 16, 391], [30, 3, 62, 34, 15, 394], [4, -30, 72, 28, 14, 397]], [[-46, 3, 34, 12, -0.5, 63], [-36, 4, 22, 9, 0.1, 64]]];
  haufen(b, steine, NESTFELS);
  for (const k of kristalle) kristall(b, k, NEST);
  splitter(b, 7, stehend ? 40 : 54, stehend ? 73 : 83, NEST.toene, NESTFELS);
  const e = fertig(b), g = new Glut(e);
  for (const k of kristalle) innenlicht(g, k, NEST, 0.5);
  return e;
}

export const bossbau: Stueck[] = [stueck('objekte/bau', { idle: still(bau) }), stueck('objekte/felsen-b', { idle: still(() => waechter(true)) }), stueck('objekte/felsen-c', { idle: still(() => waechter(false)) })];
