// Hirsch: König der Wälder im Trab des Standardpferds, der König sitzt im Moos zwischen Laub und Eicheln.
import type { Stall } from '../mounts-worlds/mount';
import { standbeinAbb } from '../king/pose';
import { feld } from './fields';
import { ferneBeine, hinterbein, kehlbart, maehne, rumpf, vorderbein, wedel } from './stagBody';
import { geweihe, geweihNah, kopf, MAUL } from './stagHead';
import { brustkranz, girlanden, satteldecke, zaum } from './stagTack';

/** Gebiss des Pferds in Ruhelage. */
const GEBISS = [1006, 408] as const;

export const hirsch: Stall = (h) => {
  const steht = standbeinAbb(h);
  return {
    zuegel: { ...h, K: (x, y) => h.K(x - GEBISS[0] + MAUL[0], y - GEBISS[1] + MAUL[1]) },
    male: (b) => {
      ferneBeine(b, h);
      wedel(b, h);
      geweihe(b, h);
      rumpf(b, h);
      hinterbein(b, h.hn, false);
      vorderbein(b, h.vn, false);
      girlanden(b, h);
      maehne(b, h);
      kopf(b, h);
      kehlbart(b, h);
      zaum(b, h);
      geweihNah(b, h);
      brustkranz(b, h);
      satteldecke(b, h);
    },
    abb: {
      schweif: h.R, rumpf: h.N, pferdekopf: feld(h.K, 'pferdekopf', [820, -230, 1105, 370]), hinterbeinFern: h.hf?.kette.stelle ?? steht, vorderbeinFern: h.vf?.kette.stelle ?? steht,
      hinterbein: h.hn.kette.stelle, vorderbein: h.vn.kette.stelle, maehne: feld(h.N, 'maehne', [690, 210, 980, 740]), schabracke: h.D, sattel: h.R,
    },
  };
};
