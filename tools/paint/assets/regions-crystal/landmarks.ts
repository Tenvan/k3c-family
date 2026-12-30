// Wahrzeichen der Kristallhöhle (B-1394): Bogen aus zwei Riesenkristallen, Fächer, Ammonit im Fels, versteinerter Baum.
import { glatt } from '../../core';
import { findlinge, wurzel } from '../regions-forest/landmarks';
import { geroell, wahrzeichen, type Teil, type Wahrzeichen } from '../shared/region/landmark';
import { gedreht } from '../shared/region/shapes';

const mal = wahrzeichen('gegend-kristall');

/** Kristall vom Fuß (x, y) in Richtung `w` (0 = senkrecht, positiv nach rechts), Länge l, halbe Breite b: drei Flächen, schräge Spitze. */
function kristall(x: number, y: number, l: number, b: number, w: number, z = 0): Teil[] {
  const mx = x + (Math.sin(w) * l) / 2, my = y - (Math.cos(w) * l) / 2, B = Math.abs(Math.sin(w)) * l / 2 + b + 26, H = Math.abs(Math.cos(w)) * l / 2 + b + 26;
  const spitz = (u: number, v: number) => Math.min(b * (1 - 0.12 * (0.5 - v / l)) - Math.abs(u), v + l / 2 - Math.abs(u - b * 0.25) * 1.5, (l / 2 - v) * 1.3 + b * 0.25 - Math.abs(u));
  const flaeche = (von: number, bis: number, dz: number, rund: number): Teil => ({ x: mx, y: my, b: B, h: H, z: z + dz, rund, amp: 3, sx: 9, sy: 60, fac: 0.6, k: 0.6, d: gedreht(w, (u, v) => Math.min(spitz(u, v), u - von * b, bis * b - u)) });
  return [flaeche(-1, 1, 0, b * 0.5), flaeche(-0.36, 0.5, b * 0.5, 2.5)];
}
/** Licht je Fläche: Der Kristall glänzt an Kanten, die Drehung wählt die helle Seite. */
const schliff = (x: number, y: number) => 1.12 + 0.16 * Math.sin(x / 13 + y / 47);

const BOGEN: Wahrzeichen[] = [
  { weit: 250, hoch: 330, seed: 8701, moos: 0, muster: schliff, teile: [...kristall(-190, 10, 372, 40, 0.6), ...kristall(196, 10, 330, 32, -0.66, 18), ...kristall(-214, 6, 130, 22, -0.1, 24), ...kristall(214, 6, 110, 18, 0.12, 30), ...kristall(-140, 6, 84, 14, 0.5, 34), ...geroell(230, 9, 1)] },
  { weit: 266, hoch: 250, seed: 8714, moos: 0, muster: schliff, teile: [...kristall(-196, 10, 330, 30, 0.86), ...kristall(170, 10, 250, 36, -0.34, 18), ...kristall(214, 6, 120, 20, 0.2, 24), ...kristall(-206, 6, 90, 17, -0.14, 26), ...geroell(220, 9, 2)] },
];
const FAECHER: Wahrzeichen[] = [
  { weit: 220, hoch: 320, seed: 8731, moos: 0, muster: schliff, teile: [[-1.05, 170, 18], [-0.66, 236, 25], [-0.32, 290, 30], [0.02, 306, 36], [0.36, 262, 28], [0.7, 210, 23], [1.08, 150, 17]].flatMap(([w, l, b], i) => kristall(w * 40, 8, l, b, w, 40 - Math.abs(i - 3) * 9 + i)).concat(geroell(150, 10, 3, 18)) },
  { weit: 200, hoch: 230, seed: 8744, moos: 0, muster: schliff, teile: [[-0.8, 190, 22], [-0.42, 160, 20], [-0.1, 218, 30], [0.3, 196, 24], [0.62, 140, 18], [0.98, 170, 16]].flatMap(([w, l, b], i) => kristall(w * 46, 8, l, b, w, 10 + (i % 3) * 14)).concat(geroell(150, 10, 4, 18)) },
];

/** Ammonit: Windungen mit Rippen; `muster` zeichnet die Spirale. */
const ammonit = (x: number, y: number, r: number): Teil[] => Array.from({ length: 44 }, (_v, i): Teil => {
  const t = i / 43, w = t * Math.PI * 5.2, R = r * 0.86 * Math.exp(-0.165 * w) + 2, d = R * 0.36 + 3;
  return { x: x + Math.cos(w + 0.5) * R, y: y - Math.sin(w + 0.5) * R, b: d + 4, h: d + 4, z: 104 + t * 26, rund: d * 0.9, amp: 3, sx: 14, sy: 14, fac: 0.1, k: 2.5, d: (u, v) => d - Math.hypot(u, v) };
});
const AMMONIT: Wahrzeichen[] = [
  { weit: 210, hoch: 290, seed: 8761, moos: 0.1, teile: [...findlinge([[0, -70, 170, 88], [-20, -150, 130, 110], [80, -40, 100, 50]], 61), ...ammonit(-14, -142, 122), ...geroell(190, 10, 5)] },
  { weit: 190, hoch: 226, seed: 8774, moos: 0.1, teile: [...findlinge([[-70, -40, 100, 50], [60, -34, 90, 44]], 71), ...ammonit(10, -104, 104), ...kristall(-120, -30, 110, 16, -0.5, 30), ...geroell(170, 10, 6)] },
];
/** Versteinerter Baum: glatter Stamm, stumpfe Äste, Kristalle an den Enden. */
const BAUM: Wahrzeichen[] = [
  { weit: 220, hoch: 400, seed: 8791, moos: 0, muster: (_x, y) => 1.05 - 0.2 * glatt(-160, 0, y), teile: [wurzel(-20, 0, 20, -290, 44, 20, 0, 1), wurzel(14, -190, 140, -296, 17, 7, -14, 2), wurzel(6, -150, -130, -260, 18, 7, -20, 3), wurzel(20, -280, -40, -350, 15, 6, 0, 4), wurzel(-40, -12, -110, 0, 22, 10, 14, 5, 10), wurzel(10, -12, 96, 0, 22, 9, 14, 6, 10), ...kristall(136, -286, 74, 11, 0.5, 20), ...kristall(150, -290, 50, 8, 1, 24), ...kristall(-128, -250, 80, 12, -0.5, 20), ...kristall(-36, -340, 56, 9, -0.2, 20), ...geroell(150, 8, 7)] },
  { weit: 250, hoch: 270, seed: 8804, moos: 0, teile: [wurzel(-40, 0, -10, -170, 50, 34, 0, 1), wurzel(-10, -150, 60, -216, 20, 8, 0, 2), wurzel(60, -26, 206, -22, 32, 26, 6, 3, 14), wurzel(-60, -12, -130, 0, 22, 9, 12, 4, 10), ...kristall(-20, -160, 88, 14, -0.3, 30), ...kristall(56, -206, 48, 8, 0.4, 24), ...kristall(120, -40, 70, 12, 0.3, 40), ...geroell(190, 9, 8)] },
];

export const kristallzeichen = [...mal('kristallbogen', BOGEN), ...mal('faecher', FAECHER), ...mal('ammonit', AMMONIT), ...mal('steinbaum', BAUM)];
