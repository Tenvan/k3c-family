// Inseln der Welt Britannien: Kreideklippen mit Steinkreis, Camelot am See, Hochland mit Heide und Rundturm.
import { fbm, glatt, hex } from '../../core';
import { burg, dachstoff, GOLDSTOFF, haus, leuchtturm, mauerstoff, STROHDACH } from './buildings';
import type { Plan } from './isle';
import { rundturm, steinkreis } from './shrines';
import { erdstoff, gelaende, weg, type Erde, type Kueste } from './terrain';
import { block, busch, laubbaum, streue, tanne } from './trees';

const WEIDE: Erde = { gras: ['#3f6330', '#5a8038', '#7f9c44', '#a9b45c'].map(hex), fels: ['#8f8c88', '#cfc9bd', '#f3eee2'].map(hex), sand: hex('#d8c8a4'), schicht: 6, steil: 0.8 };
const HEIDE: Erde = { gras: ['#4c5236', '#6f6a46', '#8a5f72', '#a9788c'].map(hex), fels: ['#3f424c', '#63676f', '#96969a'].map(hex), sand: hex('#b9aa8c'), schnee: 118, steil: 0.72 };
const FELDSTEIN = mauerstoff('#b9b2a4', '#6f6a64', 2.6), KRONSTEIN = mauerstoff('#e6e0d2', '#9c9488'), KRONDACH = dachstoff('#3f7f8c', '#1c4350');
const fern = (x: number, z: number, a: number, b: number, r: number) => glatt(r, r * 1.3, Math.hypot(x - a, z - b));

export function kreideklippen(): Plan {
  const k: Kueste = { rx: 190, rz: 165, wild: 0.32, kante: 44, keim: 105, buchten: [[128, 116, 56]] };
  const h = gelaende(k, [[-60, -70, 90, 26, 0], [90, -60, 80, 22, 0]], 12, [[-20, 4, 50, 66]]);
  const pfad = weg([[10, 40], [46, 56], [76, 20], [110, -8]], 4.5);
  return {
    rx: 220, rz: 190, oben: 226, keim: 105, hoehe: h, erde: erdstoff(WEIDE, 105, pfad),
    stelle: (s) => {
      steinkreis(s, -20, h(-20, 4), 4, 36, 14);
      leuchtturm(s, 142, h(142, 20), 20, 0.95);
      for (const [x, z, w] of [[96, -14, 0.3], [116, -34, -0.4], [84, -40, 0.7]]) haus(s, x, h(x, z), z, w, 1.05, FELDSTEIN, STROHDACH);
      streue(s, h, [188, 164], 1500, 121, (x, z, y, st) => (st < 0.6 && y > 40 ? fern(x, z, -20, 4, 58) * fern(x, z, 104, -18, 40) * (1 - pfad(x, z)) * glatt(0.46, 0.56, fbm(x / 36, z / 36, 2, 5) + (z < -40 ? 0.1 : 0)) : 0), (r) => (r < 0.85 ? laubbaum : busch));
      streue(s, h, [200, 176], 200, 122, (_x, _z, y) => (y < 20 ? 0.8 : 0.02), () => block, [0.7, 1.7]);
    },
  };
}

export function camelot(): Plan {
  const k: Kueste = { rx: 205, rz: 185, wild: 0.32, kante: 8, keim: 118, buchten: [[66, 66, 40], [20, 78, 20], [104, 120, 30]] };
  const h = gelaende(k, [[-26, -34, 118, 66, 0.3], [116, -70, 82, 72, 0.8], [-140, -40, 56, 44, 0.8]], 10, [[-26, -34, 52, 76]]);
  const pfad = weg([[-24, 0], [-52, 34], [-30, 72], [-66, 112]], 5.5);
  return {
    rx: 232, rz: 210, oben: 282, keim: 118, hoehe: h, erde: erdstoff({ ...WEIDE, fels: ['#5a5658', '#8a857f', '#b9b1a4'].map(hex), schicht: undefined }, 118, pfad),
    stelle: (s) => {
      burg(s, -26, h(-26, -34), -34, 1.42, KRONSTEIN, KRONDACH, GOLDSTOFF);
      for (const [x, z, w, g] of [[-92, 76, 0.3, 1], [-74, 94, -0.3, 1.05], [-44, 104, 0.6, 1], [-100, 98, 0.1, 0.95], [-20, 118, -0.2, 1]]) haus(s, x, h(x, z), z, w, g, FELDSTEIN, STROHDACH);
      streue(s, h, [203, 184], 2500, 131, (x, z, y, st) => (st < 0.85 && y > 5 ? fern(x, z, -26, -32, 62) * fern(x, z, -66, 96, 46) * (1 - pfad(x, z)) * glatt(0.42, 0.54, fbm(x / 48, z / 48, 2, 3)) : 0), (r) => (r < 0.8 ? laubbaum : tanne), [0.85, 1.35]);
      streue(s, h, [203, 184], 240, 132, (_x, _z, y) => (y < 10 ? 0.45 : 0.03), (r) => (r < 0.6 ? block : busch), [0.5, 1.2]);
    },
  };
}

export function hochland(): Plan {
  const k: Kueste = { rx: 195, rz: 180, wild: 0.44, kante: 13, keim: 131, buchten: [[-96, 124, 46], [30, 168, 34]] };
  const h = gelaende(k, [[-52, -58, 118, 132, 0.95], [66, -76, 100, 104, 0.95], [138, 14, 60, 46, 0.8], [-140, 4, 54, 44, 0.9]], 14, [[52, 56, 28, 34]]);
  const pfad = weg([[52, 80], [20, 96], [-20, 84], [-46, 60]], 4.5);
  return {
    rx: 222, rz: 205, oben: 232, keim: 131, hoehe: h, erde: erdstoff(HEIDE, 131, pfad),
    stelle: (s) => {
      rundturm(s, 52, h(52, 56), 56, 1.3);
      for (const [x, z, w] of [[0, 104, 0.2], [-16, 72, -0.4], [98, 74, 0.5]]) haus(s, x, h(x, z), z, w, 1, FELDSTEIN, STROHDACH);
      streue(s, h, [194, 180], 1700, 141, (x, z, y, st) => (st < 0.9 && y > 8 && y < 70 ? fern(x, z, 52, 60, 32) * fern(x, z, -8, 88, 26) * glatt(0.5, 0.6, fbm(x / 40, z / 40, 2, 11)) : 0), (r) => (r < 0.85 ? tanne : busch));
      streue(s, h, [194, 180], 420, 142, (_x, _z, y) => (y < 16 ? 0.5 : 0.09), () => block, [0.5, 1.7]);
    },
  };
}
