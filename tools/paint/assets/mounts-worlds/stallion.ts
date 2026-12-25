// Rappe (Sengoku): Körperbau und Gang des Standardpferds, das Fell schwarz mit blauem Glanz, dazu eigenes Zeug, Mähne und Schweif.
import { hex, klemme, mix3, zufall, type RGB } from '../../core';
import { pferdekopf, rumpf } from '../king/horse';
import { ferneBeine, hinterbein, vorderbein } from '../king/horseLegs';
import { standbeinAbb } from '../king/pose';
import type { Stall } from './mount';
import { geschirr, kopfzeug, maehne, schabracke, schweif } from './stallionTack';

const TIEF = hex('#0b0b11');
const FELL = hex('#1b1b24');
const GLANZ = hex('#495372');
/** Braunes Fell zu Schwarz: Aus der Helligkeit des Vorbilds wird der blaue Glanz, helle Lichter (Auge) bleiben. */
function schwarz(f: RGB): RGB {
  const h = 0.3 * f[0] + 0.59 * f[1] + 0.11 * f[2];
  if (h > 0.72) return f;
  return h < 0.2 ? mix3(TIEF, FELL, klemme(h / 0.2)) : mix3(FELL, GLANZ, klemme((h - 0.2) / 0.34) ** 1.5);
}

export const rappe: Stall = (h) => {
  const steht = standbeinAbb(h);
  return {
    zuegel: h,
    male: (b, bei) => {
      b.gefaerbt(schwarz, (s) => ferneBeine(s, h));
      schweif(b, h, zufall(31));
      b.gefaerbt(schwarz, (s) => {
        rumpf(s, h);
        pferdekopf(s, h);
        hinterbein(s, h.hn, false);
        vorderbein(s, h.vn, false);
      });
      // Stern auf der Stirn
      b.teil('pferdekopf').zug([[976, 236, 3], [984, 250, 5], [992, 268, 1]], h.K, hex('#e8e6ee'));
      geschirr(b, h);
      maehne(b, h, bei.flug ?? 0);
      kopfzeug(b, h);
      schabracke(b, h);
    },
    abb: {
      schweif: h.W, rumpf: h.N, pferdekopf: h.K, hinterbeinFern: h.hf?.kette.stelle ?? steht, vorderbeinFern: h.vf?.kette.stelle ?? steht, hinterbein: h.hn.kette.stelle,
      vorderbein: h.vn.kette.stelle, maehne: h.N, schabracke: h.D, sattel: h.R,
    },
  };
};
