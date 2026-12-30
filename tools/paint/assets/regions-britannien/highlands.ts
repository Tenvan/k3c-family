// Hochland: breite, kahle Berge um einen langen See, auf einer Landzunge eine Burgruine; vorn Heidehänge mit Kiefern und einem Viadukt.
import { fbm, glatt, zufall, type Ebenen, type Stueck } from '../../core';
import { ferntanne } from '../landscape/farTrees';
import { klosterruine, rundturm } from '../landscape-britannien/farBuildings';
import { kamm, kette } from '../shared/region/mountains';
import { fertig, form, hoeheAuf, kante, panorama, S, stuecke, WEIT, zeile } from '../shared/region/panorama';
import { bei, bogen, kasten, ohne } from '../shared/region/shapes';
import { fern as dunstig } from '../shared/region/trees';
import { wasser } from '../shared/region/water';

const gegend = stuecke('gegend-britannien');

function see(): Ebenen {
  const hinten = kamm(556, [[260, 260, 620, 0.8], [980, 200, 470, 0.75], [1640, 330, 640, 0.8], [2360, 280, 560, 0.75]], 44, 8301), zunge = kante(590, [[1180, 210, -44], [2700, 260, -34]], 8, 8302);
  const b = panorama({
    seed: 8303, tiefe: 0.9, ruhe: 1, strich: 0.45, moos: 0.3, dunst: (_x, y) => 0.12 + 0.46 * glatt(290, 556, y),
    mehr: (R) => {
      kette(R, hinten, { z: 0, seed: 8304, amp: 26, fac: 0.5, rund: 40 });
      for (let y = zeile(552); y < R.hoch; y++) R.a.fill(0, y * R.w, (y + 1) * R.w);
      R.masse((x, y) => Math.min(y - zeile(hoeheAuf(zunge, x / S)), zeile(574) - y), { rund: 8, amp: 8, sx: 20, sy: 10, fac: 0.4, z: 30, k: 1, seed: 8305 });
    },
  });
  wasser(b, 550, 8306, 1.6, (y) => 0.5 - 0.26 * glatt(550, 640, y));
  const y = zeile(hoeheAuf(zunge, 1180)) + 4, f = dunstig(0.14, 1);
  rundturm(b, 1160 * S, y, 11, 56, 0, 1.2, f);
  rundturm(b, 1215 * S, y, 8, 34, 0, 1, f);
  klosterruine(b, 1120 * S - 22, y + 1, 0.7, f);
  return fertig(b);
}

/** Steinviadukt: hohe, schmale Bögen über einem Tal. */
function heide(): Ebenen {
  const boden = kante(596, [[300, 360, -110], [700, 150, -34], [1000, 200, 6], [1310, 150, -40], [1800, 420, -90], [2560, 260, -20]], 14, 8331), r = zufall(8332);
  const b = panorama({
    seed: 8333, boden, tiefe: 0.8, ruhe: 0.8, strich: 0.5, moos: 0.55, dunst: (_x, y) => 0.1 + 0.26 * glatt(420, 620, y),
    mehr: (R) => {
      const boegen = Array.from({ length: 7 }, (_v, i) => bei((i - 3) * 84, 90, bogen(31, 150)));
      // Beide Enden sind eingestürzt: Die Oberkante fällt in Brocken auf den Hang, darunter liegt der Schutt
      const bruch = (u: number) => -90 + (u < 0 ? 180 * glatt(60, 250, -u + (fbm(u / 14, 4, 3, 8336) - 0.5) * 150) : 150 * glatt(190, 306, u + (fbm(u / 12, 6, 3, 8337) - 0.5) * 120)) + 12 * glatt(0.45, 0.6, fbm(u / 9, 8, 2, 8338));
      const steht = ohne(kasten(316, 90), ...boegen);
      form(R, { x: 1000, y: 526, b: 320, h: 92, z: -8, rund: 5, amp: 4, sx: 10, sy: 8, fac: 0.5, k: 1, seed: 8334, d: (u, v) => Math.min(steht(u, v), v - bruch(u)) });
    },
  });
  for (let i = 0; i < 150; i++) { const x = r() * WEIT, h = 34 + 40 * r(); if (fbm(x / 170, 8, 2, 8335) > 0.5) ferntanne(b, x * S, zeile(hoeheAuf(boden, x) + 5 + r() * 26), h, h * 0.27, dunstig(0.14, 0.8), 8340 + i); }
  return fertig(b);
}

export const hochland: Stueck[] = [gegend('hochland-fern', see), gegend('hochland-nah', heide)];
