// Inseln der Welt Nil: Pyramiden in der Wüste, Tempel mit Obelisken, Oase mit Lehmdorf und Katarakt.
import { fbm, glatt, hex } from '../../core';
import { glatterStoff, haus } from './buildings';
import type { Plan } from './isle';
import { obelisk, pyramide, tempel } from './shrines';
import { erdstoff, gelaende, weg, type Erde, type Kueste } from './terrain';
import { block, busch, palme, streue } from './trees';

const LEHM = glatterStoff('#c99c66', 0.2), LEHMDACH = glatterStoff('#a87a4a', 0.25);
const WUESTE: Erde = { gras: ['#c08f52', '#d8aa66', '#e8c383', '#f0d39a'].map(hex), fels: ['#8a5a3c', '#b57c50', '#d9a873'].map(hex), sand: hex('#e6c58c'), schicht: 5, steil: 0.7 };
const GRUEN = (f: [number, number, number], g: number, x: number, z: number): [number, number, number] => { const t = fbm(x / 12, z / 12, 2, 5), h: [number, number, number] = [0.33 + t * 0.2, 0.44 + t * 0.16, 0.18]; return [0, 1, 2].map((c) => f[c] + (h[c] - f[c]) * g) as [number, number, number]; };
const fern = (x: number, z: number, a: number, b: number, r: number) => glatt(r, r * 1.3, Math.hypot(x - a, z - b));
/** Grüner Uferstreifen: dort wachsen Palmen und Felder. */
const ufer = (y: number, x: number, z: number) => glatt(15, 8, y + (fbm(x / 30, z / 30, 2, 6) - 0.5) * 12);

export function pyramiden(): Plan {
  const k: Kueste = { rx: 210, rz: 180, wild: 0.3, kante: 5, keim: 74, buchten: [[-60, 176, 46]] };
  const h = gelaende(k, [[0, -30, 150, 20, 0], [-150, 20, 40, 24, 0.9], [150, 44, 44, 22, 0.8]], 7, [[-46, -38, 66, 23], [58, -50, 54, 23], [112, 18, 30, 19]]);
  const pfad = weg([[-46, 20], [-30, 60], [20, 78], [40, 128]], 6);
  return {
    rx: 238, rz: 205, oben: 218, keim: 74, hoehe: h, erde: erdstoff(WUESTE, 74, pfad, ([x, y, z], f) => GRUEN(f, ufer(y, x, z) * 0.85 * glatt(2, 5, y), x, z)),
    stelle: (s) => {
      pyramide(s, -46, h(-46, -38), -38, 108, 116);
      pyramide(s, 60, h(60, -50), -50, 84, 88);
      pyramide(s, 114, h(114, 18), 18, 44, 44);
      for (const [x, z, o] of [[-52, 34, 26], [-22, 38, 26]]) obelisk(s, x, h(x, z), z, o);
      for (const [x, z, w] of [[30, 98, 0.2], [52, 88, -0.3], [58, 112, 0.5], [8, 104, 0.1]]) haus(s, x, h(x, z), z, w, 0.95, LEHM, LEHMDACH);
      streue(s, h, [208, 178], 900, 91, (x, z, y) => ufer(y, x, z) * 0.75 * fern(x, z, 36, 100, 34) * (1 - pfad(x, z)), (r) => (r < 0.74 ? palme : busch), [0.8, 1.3]);
      streue(s, h, [208, 178], 200, 92, (_x, _z, y) => (y > 12 ? 0.12 : 0.2), () => block, [0.4, 1.1]);
    },
  };
}

export function tempelinsel(): Plan {
  const k: Kueste = { rx: 185, rz: 170, wild: 0.34, kante: 7, keim: 82, buchten: [[12, 178, 40]] };
  const h = gelaende(k, [[-70, -88, 108, 86, 0.95], [60, -96, 96, 74, 0.95], [140, -10, 50, 30, 0.9]], 6, [[0, 6, 62, 16]]);
  const pfad = weg([[0, 26], [0, 70], [8, 134]], 9);
  return {
    rx: 212, rz: 194, oben: 220, keim: 82, hoehe: h, erde: erdstoff(WUESTE, 82, pfad, ([x, y, z], f) => GRUEN(f, ufer(y, x, z) * 0.85 * glatt(2, 5, y), x, z)),
    stelle: (s) => {
      tempel(s, 0, h(0, 6), 6, 1.62);
      for (const q of [-1, 1]) { obelisk(s, q * 26, h(q * 26, 44), 44, 38); for (let i = 0; i < 4; i++) { const x = 4 + q * 15, z = 66 + i * 16, y = h(x, z); s.stoff(LEHM, i).kasten(x, z, 5, 10, y - 4, y + 3).ballen(x, y + 6, z + 4, 2.6, 3, i + 3, 0.05, 7); } }
      for (const [x, z, w] of [[-84, 62, 0.2], [-104, 44, -0.3], [-78, 86, 0.4], [92, 66, 0.1], [104, 48, 0.5]]) haus(s, x, h(x, z), z, w, 0.95, LEHM, LEHMDACH);
      streue(s, h, [184, 170], 900, 101, (x, z, y) => (ufer(y, x, z) * 0.7 + 0.06) * (y < 30 ? 1 : 0) * fern(x, z, 0, 8, 62) * fern(x, z, -88, 62, 32) * (1 - pfad(x, z)), (r) => (r < 0.76 ? palme : busch), [0.8, 1.3]);
      streue(s, h, [184, 170], 260, 102, (_x, _z, y) => (y < 9 ? 0.4 : 0.06), () => block, [0.5, 1.3]);
    },
  };
}

export function oase(): Plan {
  const k: Kueste = { rx: 195, rz: 168, wild: 0.42, kante: 9, keim: 97, buchten: [[24, 30, 34], [58, 74, 26], [84, 124, 34], [-150, 110, 30]] };
  const h = gelaende(k, [[-92, -52, 90, 66, 0.9], [16, -84, 88, 84, 0.95], [124, -50, 70, 56, 0.9]], 8);
  const pfad = weg([[-24, 92], [-48, 52], [-34, 14], [-8, -12]], 5);
  return {
    rx: 222, rz: 192, oben: 200, keim: 97, hoehe: h, erde: erdstoff(WUESTE, 97, pfad, ([x, y, z], f, n) => GRUEN(f, Math.max(ufer(y, x, z), fern(x, z, 40, 60, 40) < 0.5 ? 0.9 : 0) * glatt(0.75, 0.9, n[1]) * glatt(2, 5, y), x, z)),
    stelle: (s) => {
      for (const [x, z, w, g] of [[-66, 44, 0.2, 1.1], [-84, 62, -0.3, 1], [-54, 74, 0.4, 1.05], [-76, 88, 0.1, 0.95], [-30, 56, -0.2, 1], [-100, 40, 0.6, 1]]) haus(s, x, h(x, z), z, w, g, LEHM, LEHMDACH);
      streue(s, h, [192, 168], 1500, 111, (x, z, y) => (y < 26 ? ufer(y, x, z) * 0.9 : 0) * fern(x, z, -70, 64, 34) * (1 - pfad(x, z)), (r) => (r < 0.7 ? palme : busch), [0.85, 1.4]);
      streue(s, h, [192, 168], 420, 112, (_x, _z, y) => (y < 10 ? 0.4 : 0.08), () => block, [0.6, 1.9]);
    },
  };
}
