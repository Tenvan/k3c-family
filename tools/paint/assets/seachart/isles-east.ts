// Inseln der Welt Sengoku: Pagode im Kirschhain, Fürstenburg, Feuerberg mit Torii und Reisterrassen.
import { fbm, glatt, hex } from '../../core';
import { glatterStoff, haus, STROHDACH } from './buildings';
import type { Plan } from './isle';
import { fuerstenburg, pagode, torii } from './shrines';
import { erdstoff, gelaende, weg, type Erde, type Kueste } from './terrain';
import { block, busch, kiefer, kirschbaum, laubbaum, streue, tanne, type Pflanze } from './trees';

const PUTZWAND = glatterStoff('#e9dfc9', 0.12);
const LAND: Erde = { gras: ['#4a6432', '#6b8640', '#93a04e', '#bdb767'].map(hex), fels: ['#45434c', '#6f6d74', '#a19b95'].map(hex), sand: hex('#dcc598') };
const fern = (x: number, z: number, a: number, b: number, r: number) => glatt(r, r * 1.3, Math.hypot(x - a, z - b));
const mischung = (kirsche: number, kief: number): ((r: number) => Pflanze) => (r) => (r < kirsche ? kirschbaum : r < kirsche + kief ? kiefer : r < 0.92 ? laubbaum : tanne);

export function kirschpagode(): Plan {
  const k: Kueste = { rx: 185, rz: 175, wild: 0.36, kante: 11, keim: 45, buchten: [[-30, 178, 44], [176, 40, 34]] };
  const h = gelaende(k, [[18, -26, 104, 48, 0.25], [-104, -64, 74, 84, 1], [112, -92, 58, 58, 1]], 9, [[20, -26, 32, 54]]);
  const pfad = weg([[20, -4], [6, 30], [30, 62], [-8, 92], [-24, 124]], 5);
  return {
    rx: 214, rz: 200, oben: 296, keim: 45, hoehe: h, erde: erdstoff(LAND, 45, pfad),
    stelle: (s) => {
      pagode(s, 20, h(20, -26), -26, 5, 1.3);
      torii(s, -20, h(-20, 112), 112, 1);
      for (const [x, z, w] of [[66, 62, 0.2], [88, 78, -0.4], [64, 90, 0.4]]) haus(s, x, h(x, z), z, w, 1.05, PUTZWAND, STROHDACH);
      const frei = (x: number, z: number) => fern(x, z, 20, -24, 36) * fern(x, z, 72, 78, 30) * fern(x, z, -20, 112, 18) * (1 - pfad(x, z));
      streue(s, h, [185, 178], 2300, 61, (x, z, y, st) => (st < 0.9 && y > 6 ? frei(x, z) * glatt(0.36, 0.5, fbm(x / 46, z / 46, 2, 5)) : 0), mischung(0.5, 0.3), [0.85, 1.25]);
      streue(s, h, [185, 178], 260, 62, (_x, _z, y) => (y < 13 ? 0.45 : 0.03), () => block, [0.5, 1.4]);
    },
  };
}

export function fuerstenland(): Plan {
  const k: Kueste = { rx: 200, rz: 172, wild: 0.32, kante: 8, keim: 52, buchten: [[120, 150, 50]] };
  const h = gelaende(k, [[-8, -34, 120, 40, 0.2], [-136, -56, 62, 60, 1], [130, -70, 66, 70, 1]], 8, [[-8, -34, 58, 46]]);
  const pfad = weg([[-8, 8], [-14, 44], [40, 66], [78, 96]], 6);
  return {
    rx: 228, rz: 198, oben: 268, keim: 52, hoehe: h, erde: erdstoff(LAND, 52, pfad),
    stelle: (s) => {
      fuerstenburg(s, -8, h(-8, -34), -34, 1.22);
      for (let i = 0; i < 12; i++) { const x = -92 + (i % 6) * 27 + (i > 5 ? 12 : 0), z = 62 + (i > 5 ? 28 : 0) + Math.sin(i * 2.3) * 5; if (h(x, z) > 5 && pfad(x, z) < 0.3) haus(s, x, h(x, z), z, Math.sin(i * 1.9) * 0.3, 0.98, PUTZWAND, i % 3 ? undefined : STROHDACH); }
      streue(s, h, [198, 172], 2300, 71, (x, z, y, st) => (st < 0.9 && y > 5 ? fern(x, z, -8, -30, 66) * fern(x, z, -26, 76, 74) * (1 - pfad(x, z)) * glatt(0.38, 0.5, fbm(x / 44, z / 44, 2, 9)) : 0), mischung(0.22, 0.5));
      streue(s, h, [198, 172], 220, 72, (_x, _z, y) => (y < 10 ? 0.4 : 0.03), (r) => (r < 0.7 ? block : busch), [0.5, 1.2]);
    },
  };
}

/** Reisterrassen: wasserhelle Stufen am Hang vor dem Berg. */
export function feuerberg(): Plan {
  const k: Kueste = { rx: 190, rz: 178, wild: 0.3, kante: 7, keim: 63, buchten: [[-140, 128, 46]] };
  const grund = gelaende(k, [[-2, -50, 158, 178, 0.35], [104, 10, 60, 30, 0.3]], 7), feld = (x: number, z: number) => glatt(70, 52, Math.hypot((x - 46) * 0.8, z - 92));
  const h = (x: number, z: number) => { const y = grund(x, z), f = feld(x, z); return f > 0 && y > 7 ? y * (1 - f) + (Math.floor(y / 5) * 5 + 2) * f : y; };
  const pfad = weg([[-52, 118], [-34, 84], [-50, 50], [-20, 20]], 4.5);
  return {
    rx: 218, rz: 203, oben: 236, keim: 63, hoehe: h,
    erde: erdstoff({ ...LAND, schnee: 118, steil: 0.62, fels: ['#4b4654', '#6f6876', '#948a92'].map(hex) }, 63, pfad, ([x, y, z], f, n) => (feld(x, z) > 0.6 && y > 7 && n[1] > 0.9 ? [0.5 + fbm(x / 9, z / 9, 2, 4) * 0.35, 0.66, 0.52] : f)),
    stelle: (s) => {
      torii(s, -52, h(-52, 122) - 1, 122, 1.35);
      pagode(s, 122, h(122, 20), 20, 3, 0.8);
      for (const [x, z, w] of [[-14, 96, 0.3], [-28, 116, -0.3], [104, 82, 0.6]]) haus(s, x, h(x, z), z, w, 1, PUTZWAND, STROHDACH);
      streue(s, h, [188, 178], 2400, 81, (x, z, y, st) => (st < 0.95 && y > 5 && y < 84 ? (1 - feld(x, z)) * fern(x, z, -20, 106, 20) * fern(x, z, 122, 22, 20) * (1 - pfad(x, z)) * glatt(0.38, 0.52, fbm(x / 42, z / 42, 2, 7) - y / 700) : 0), mischung(0.24, 0.42));
      streue(s, h, [188, 178], 220, 82, (_x, _z, y) => (y < 9 ? 0.45 : 0.02), () => block, [0.5, 1.3]);
    },
  };
}
