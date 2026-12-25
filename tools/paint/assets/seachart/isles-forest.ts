// Inseln der Waldwelt: Burg im Wald, Alpenquelle mit Schneegipfel, Hansestadt mit Leuchtturm.
import { fbm, glatt, hex } from '../../core';
import { burg, fahne, haus, leuchtturm, mauer, muehle, ROT, STROHDACH, turm } from './buildings';
import type { Plan } from './isle';
import { erdstoff, gelaende, WALDLAND, weg, type Kueste } from './terrain';
import { block, busch, herbstbaum, laubbaum, streue, tanne } from './trees';

const fern = (x: number, z: number, a: number, b: number, r: number) => glatt(r, r * 1.3, Math.hypot(x - a, z - b));

export function waldburg(): Plan {
  const k: Kueste = { rx: 205, rz: 190, wild: 0.34, kante: 9, keim: 4, buchten: [[70, 196, 46]] };
  const h = gelaende(k, [[-10, -20, 118, 52, 0.3], [-112, -78, 92, 104, 1], [112, -84, 78, 78, 1], [-40, -130, 70, 62, 0.9]], 10, [[-10, -30, 48, 64]]);
  const pfad = weg([[-9, 0], [4, 28], [-22, 58], [4, 90], [40, 112], [52, 148]], 5);
  return {
    rx: 232, rz: 215, oben: 262, keim: 4, hoehe: h, erde: erdstoff(WALDLAND, 4, pfad),
    stelle: (s) => {
      burg(s, -10, h(-10, -30), -30, 1.3);
      for (const [x, z, w, g] of [[20, 104, 0.3, 1], [44, 92, -0.4, 1.05], [66, 116, 0.8, 0.95], [18, 128, -0.2, 0.9], [78, 92, 0.2, 0.9]]) haus(s, x, h(x, z), z, w, g);
      const frei = (x: number, z: number) => fern(x, z, -10, -30, 54) * fern(x, z, 46, 108, 36) * (1 - pfad(x, z));
      streue(s, h, [200, 190], 2600, 11, (x, z, y, st) => (st < 0.9 && y > 5 ? frei(x, z) * glatt(0.42, 0.56, fbm(x / 52, z / 52, 2, 8) + (x < -20 ? 0.13 : 0)) : 0), (r) => (r < 0.72 ? tanne : r < 0.97 ? laubbaum : herbstbaum));
      streue(s, h, [200, 190], 260, 12, (_x, _z, y, st) => (y < 12 || st > 0.7 ? 0.5 : 0.06), (r) => (r < 0.6 ? block : busch), [0.5, 1.3]);
    },
  };
}

export function alpenquelle(): Plan {
  const k: Kueste = { rx: 195, rz: 180, wild: 0.3, kante: 8, keim: 9, buchten: [[-96, 150, 40]] };
  const h = gelaende(k, [[-4, -44, 150, 205, 1], [-92, -40, 92, 112, 1], [84, -62, 100, 138, 1], [40, 20, 60, 40, 0.8], [-44, 14, 54, 46, 0.9]], 9);
  const pfad = weg([[-74, 118], [-40, 92], [0, 96], [44, 84]], 4.5);
  return {
    rx: 222, rz: 205, oben: 268, keim: 9, hoehe: h, erde: erdstoff({ ...WALDLAND, schnee: 82 }, 9, pfad),
    stelle: (s) => {
      for (const [x, z, w, g] of [[-34, 108, 0.3, 1], [-8, 84, -0.3, 1.1], [18, 108, 0.5, 0.95], [52, 98, -0.2, 1], [-62, 92, 0.9, 0.9]]) haus(s, x, h(x, z), z, w, g, undefined, STROHDACH);
      streue(s, h, [190, 180], 2600, 21, (x, z, y, st) => (st < 1.05 && y > 5 && y < 82 ? fern(x, z, -2, 98, 46) * glatt(0.36, 0.5, fbm(x / 44, z / 44, 2, 6)) : 0), (r) => (r < 0.88 ? tanne : laubbaum));
      streue(s, h, [190, 180], 300, 22, (_x, _z, y, st) => (y < 12 || st > 0.8 ? 0.4 : 0.05), (r) => (r < 0.75 ? block : busch), [0.5, 1.4]);
    },
  };
}

export function hansestadt(): Plan {
  const k: Kueste = { rx: 190, rz: 170, wild: 0.3, kante: 6, keim: 17, buchten: [[-10, 150, 58]] };
  const h = gelaende(k, [[-60, -70, 84, 38, 0.8], [30, -96, 66, 30, 0.7], [136, 38, 36, 20, 0.7]], 7);
  const pfad = weg([[-86, 40], [-40, 56], [10, 60], [70, 52], [130, 40]], 6);
  return {
    rx: 216, rz: 195, oben: 200, keim: 17, hoehe: h, erde: erdstoff(WALDLAND, 17, pfad),
    stelle: (s) => {
      leuchtturm(s, 138, h(138, 42), 42, 1.25);
      let n = 0;
      for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) {
        const x = -104 + i * 25 + (j % 2) * 11, z = -26 + j * 23 + Math.sin(i * 2.1 + j) * 6, y = h(x, z);
        if (y < 5 || Math.hypot(x - 138, z - 42) < 26 || fbm(i * 1.7, j * 2.3, 1, 3) < 0.28) continue;
        haus(s, x, y, z, Math.sin(++n * 2.4) * 0.35 + (n % 3 ? 0 : 1.57), 1 + (n % 4) * 0.09, undefined, n % 5 === 0 ? STROHDACH : undefined);
      }
      streue(s, h, [185, 170], 1800, 31, (x, z, y, st) => (st < 0.9 && y > 5 && (z < -44 || x < -120 || z > 86) ? glatt(0.4, 0.52, fbm(x / 40, z / 40, 2, 4)) : 0), (r) => (r < 0.5 ? tanne : r < 0.95 ? laubbaum : herbstbaum));
      streue(s, h, [185, 170], 240, 32, (_x, _z, y) => (y < 10 ? 0.4 : 0.02), () => block, [0.5, 1.2]);
    },
  };
}

/** Schroffer Schieferfels am Strom, oben die alte Warte. */
export function loreley(): Plan {
  const k: Kueste = { rx: 170, rz: 165, wild: 0.36, kante: 16, keim: 23, buchten: [[-168, 60, 74], [60, 178, 44]] };
  const h = gelaende(k, [[-34, 6, 86, 96, 0.55], [52, -58, 100, 70, 0.8], [96, 30, 60, 34, 0.7]], 12, [[-30, 4, 21, 98]]);
  const pfad = weg([[-14, 14], [18, 30], [44, 62], [74, 96]], 4.5);
  return {
    rx: 200, rz: 190, oben: 236, keim: 23, hoehe: h, erde: erdstoff({ ...WALDLAND, schnee: undefined, steil: 0.8, fels: ['#3b3c48', '#646572', '#9a9690'].map(hex) }, 23, pfad),
    stelle: (s) => {
      turm(s, -32, h(-32, 2), 2, 7.5, 34, 20);
      turm(s, -18, h(-18, 10), 10, 5, 18, 0);
      mauer(s, [-46, h(-46, 14), 14], [-20, h(-20, 20), 18], 9);
      fahne(s, -32, h(-32, 2) + 57, 2, 9, ROT, 11);
      for (const [x, z, w] of [[72, 88, 0.3], [94, 74, -0.4], [98, 96, 0.8]]) haus(s, x, h(x, z), z, w, 1);
      streue(s, h, [170, 165], 2200, 41, (x, z, y, st) => (st < 0.95 && y > 6 ? fern(x, z, -28, 4, 30) * fern(x, z, 88, 86, 26) * glatt(0.4, 0.52, fbm(x / 40, z / 40, 2, 12)) : 0), (r) => (r < 0.6 ? tanne : r < 0.95 ? laubbaum : herbstbaum));
      streue(s, h, [175, 170], 420, 42, (_x, _z, y) => (y < 14 ? 0.6 : 0.02), () => block, [0.7, 1.9]);
    },
  };
}

/** Flache Sandinseln im Watt: Dünen, Priele, ein Dorf auf der Warft und eine Mühle. */
export function wattenmeer(): Plan {
  const k: Kueste = { rx: 200, rz: 165, wild: 0.5, kante: 4, keim: 36, buchten: [[70, 128, 62], [16, 176, 30], [-60, -168, 44], [214, 20, 40]] };
  const h = gelaende(k, [[-36, -4, 74, 22, 0], [-126, 20, 60, 18, 0.2], [126, -48, 66, 22, 0.2], [40, -60, 60, 14, 0]], 6, [[-36, -4, 34, 24]]);
  const pfad = weg([[-34, 0], [-30, 40], [-6, 66], [-20, 104]], 4);
  return {
    rx: 232, rz: 195, oben: 150, keim: 33, hoehe: h, erde: erdstoff({ gras: ['#5f6f38', '#83873f', '#a99b52', '#cdb978'].map(hex), fels: ['#8c7a5e', '#b39d78', '#d8c49c'].map(hex), sand: hex('#e3cb9c'), strand: 12, steil: 0.55 }, 33, pfad),
    stelle: (s) => {
      for (const [x, z, w, g] of [[-54, -12, 0.2, 1.1], [-20, -18, -0.3, 1.1], [-46, 14, 0.5, 1], [-14, 10, -0.2, 1.05], [-66, 6, 1.2, 0.95]]) haus(s, x, h(x, z), z, w, g, undefined, STROHDACH);
      muehle(s, 134, h(134, -52), -52, 1.2);
      streue(s, h, [200, 165], 1100, 51, (x, z, y) => (y > 7 ? 0.55 * fern(x, z, -36, 0, 36) * glatt(0.4, 0.55, fbm(x / 34, z / 34, 2, 5)) : 0), (r) => (r < 0.5 ? busch : laubbaum), [0.6, 1.1]);
      streue(s, h, [200, 165], 90, 52, (_x, _z, y) => (y < 8 ? 0.5 : 0), () => block, [0.4, 0.9]);
    },
  };
}
