// Das Standardpferd ohne Reiter: Es bleibt im Gatter stehen, wenn der König dort ein anderes Tier nimmt (B-1579). Formen und Farben wie unter dem König.
import { zufall } from '../../core';
import { schabracke } from '../king/cloak';
import { maehne, pferdekopf, rumpf, schweif, zaumzeug } from '../king/horse';
import { ferneBeine, hinterbein, vorderbein } from '../king/horseLegs';
import { standbeinAbb } from '../king/pose';
import type { Stall } from './mount';

export const pferd: Stall = (h) => {
  const steht = standbeinAbb(h);
  return {
    zuegel: h,
    male: (b, bei) => {
      const r = zufall(11);
      ferneBeine(b, h);
      schweif(b, h, r);
      rumpf(b, h);
      pferdekopf(b, h);
      hinterbein(b, h.hn, false);
      vorderbein(b, h.vn, false);
      maehne(b, h, r, bei.flug ?? 0, bei.wellen ?? 1);
      zaumzeug(b, h);
      schabracke(b, h);
    },
    abb: {
      schweif: h.W, rumpf: h.N, pferdekopf: h.K, hinterbeinFern: h.hf?.kette.stelle ?? steht, vorderbeinFern: h.vf?.kette.stelle ?? steht, hinterbein: h.hn.kette.stelle,
      vorderbein: h.vn.kette.stelle, maehne: h.N, schabracke: h.D, sattel: h.R,
    },
  };
};
