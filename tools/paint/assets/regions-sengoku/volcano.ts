// Vor dem Vulkan: ein einzelner, weiter Kegel mit Schneekappe über dem Meer; vorn eine Reihe roter Tore, die einen Hügel hinaufsteigt.
// Die Kronen am Weg tragen hier rotes Ahornlaub (Stimmung der Gegend).
import { fbm, glatt, zufall, type Ebenen, type Stueck } from '../../core';
import { fernbaum } from '../landscape/farTrees';
import { bauernhaus, fernpagode, ferntorii, segelboot } from '../landscape-sengoku/farBuildings';
import { schnee, kette } from '../shared/region/mountains';
import { fertig, hoeheAuf, kante, panorama, S, stuecke, WEIT, zeile } from '../shared/region/panorama';
import { fern as dunstig } from '../shared/region/trees';
import { wasser } from '../shared/region/water';

const gegend = stuecke('gegend-sengoku');
const VULKAN = 1440;

/** Kegel mit eingezogenen Flanken und flachem Krater. */
const kegel = (x: number) => {
  const d = Math.abs(x - VULKAN);
  return 556 - (d < 62 ? 396 + 5 * Math.sin(x / 8) : d < 1300 ? 396 * (1 - (d - 62) / 1238) ** 2.5 : 0) + (fbm(x / 30, 2, 3, 7401) - 0.5) * 8;
};

function vulkan(): Ebenen {
  const ufer = kante(560, [[300, 340, -34], [2600, 320, -40]], 10, 7402);
  const b = panorama({
    seed: 7403, boden: ufer, tiefe: 0.5, ruhe: 0.9, strich: 0.42, bruch: 0.1, dunst: (x, y) => (y > hoeheAuf(ufer, x) ? 0.36 : 0.1) + 0.5 * glatt(250, 560, y),
    mehr: (R) => { kette(R, kegel, { z: 0, seed: 7404, amp: 12, fac: 0.6, rund: 50 }); for (let y = zeile(556); y < R.hoch; y++) R.a.fill(0, y * R.w, (y + 1) * R.w); },
  });
  schnee(b, (x) => 268 + 26 * Math.sin(x / 17) + 16 * Math.sin(x / 7.3), 0.7);
  wasser(b, 554, 7405, 1.4, (y) => 0.6 - 0.3 * glatt(554, 640, y));
  const r = zufall(7406);
  for (const x of [900, 1120, 1760, 2020]) segelboot(b, x * S, zeile(572 + 14 * r()), 9 + 5 * r(), dunstig(0.3, 1));
  return fertig(b);
}

function tore(): Ebenen {
  const boden = kante(602, [[760, 330, -116], [2150, 380, -70], [1450, 200, 12]], 12, 7431), r = zufall(7432);
  const b = panorama({ seed: 7433, boden, tiefe: 0.8, ruhe: 0.6, moos: 0.7, strich: 0.5, bruch: 0.1, dunst: (_x, y) => 0.12 + 0.24 * glatt(420, 620, y) });
  for (let i = 0; i < 120; i++) { const x = r() * WEIT; if (fbm(x / 130, 5, 2, 7434) > 0.47) fernbaum(b, x * S, zeile(hoeheAuf(boden, x) + 6 + r() * 26), 26 + 24 * r(), dunstig(0.16, 0.8, 0.04), 7440 + i); }
  for (let i = 0; i < 9; i++) { const x = 380 + i * 54; ferntorii(b, x * S, zeile(hoeheAuf(boden, x) + 5), 25 + i * 0.6, 0.5, dunstig(0.05, 1)); }
  ferntorii(b, 1450 * S, zeile(616), 62, 0.5, dunstig(0.05, 1));
  fernpagode(b, 800 * S + 60, zeile(hoeheAuf(boden, 920) + 6), 96, dunstig(0.08, 1));
  for (const x of [2000, 2110, 2260, 2350]) bauernhaus(b, x * S, zeile(hoeheAuf(boden, x) + 8), 17, dunstig(0.1, 1));
  return fertig(b);
}

export const ahorn: Stueck[] = [gegend('vulkan-fern', vulkan), gegend('vulkan-nah', tore)];
