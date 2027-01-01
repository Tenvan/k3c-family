// Pegasus: kräftiges Pferd in warmem Weiß mit sturmgrauer, vom Wind gestellter Mähne und großen Schwingen. Im Stand liegen sie gefaltet an, im Gang öffnen sie sich halb und federn mit dem Tritt; er fliegt nicht.
import { glatt, hex, mix3, zufall, type Pt } from '../../core';
import { um, type Abb, type P2 } from '../king/chain';
import type { Beiwerk } from '../king/figure';
import { GOLD, TAU } from '../king/measures';
import { standbeinAbb, type Haltung } from '../king/pose';
import { bein, rock, zuegel } from '../king/rider';
import type { Stall } from '../mounts-worlds/mount';
import { kopf, rumpf } from './body';
import { feld, KASTEN, kopfAbb, wolkig, type Bau, type Fell } from './build';
import { maehne, strang, type Haar } from './hair';
import { ferneBeine, hinterbein, vorderbein } from './legs';
import { decke, riemen, sattel, scheibe, zaum } from './tack';
import { FERN, fluegel, NAH } from './wings';

const RUMPF: Pt[] = [
  [920, 208], [872, 200], [812, 234], [754, 308], [704, 382], [636, 420], [545, 430], [455, 414], [372, 400], [296, 416], [246, 464], [226, 535], [238, 612], [300, 684], [410, 670],
  [500, 696], [600, 718], [700, 720], [796, 700], [856, 636], [878, 560], [872, 496], [880, 440], [902, 388], [930, 348], [952, 300], [952, 240],
];
const KOPF: Pt[] = [
  [902, 206], [936, 194], [972, 212], [998, 258], [1022, 308], [1050, 350], [1068, 382], [1072, 408], [1060, 428], [1034, 434], [1014, 428], [1006, 414], [974, 394], [944, 376],
  [912, 354], [894, 316], [888, 262],
];
const grund = wolkig([hex('#fff3ea'), hex('#f5e7e0'), hex('#c6b6c0')], 13);
const fell: Fell = (x, y) => mix3(grund(x, y), hex('#8d8790'), 0.5 * glatt(800, 930, y));
const HAAR: Haar = [hex('#3b3f52'), hex('#6d7288'), hex('#aeb3c4')];
const BAU: Bau = { rumpf: RUMPF, kopf: KOPF, fell, maul: hex('#6e6268'), ohr: hex('#8d7a7c'), auge: hex('#1a1520'), bein: 1.03, huf: hex('#4a4038'), behang: 0, haar: [HAAR[1], HAAR[2]], nick: 0.05 };
const KAMM: P2[] = [[936, 198], [896, 194], [852, 206], [810, 236], [774, 280], [740, 328], [708, 374]];
const DECKE: Pt[] = [[474, 404], [580, 420], [700, 388], [722, 470], [716, 560], [700, 640], [600, 652], [490, 636], [462, 520]];
const BRONZE = hex('#c98a3c');

/** Wie weit die Schwingen offen sind: im Stand nur ein Atmen, im Gang halb, mit jedem Tritt etwas weiter. */
const oeffnung = (h: Haltung) => {
  const p = TAU * h.phase;
  if (h.gang === 'stand') return 0.02 + 0.02 * Math.sin(p);
  return 0.82 + (h.gang === 'schritt' ? 0.07 : 0.17) * Math.sin(2 * p - 1.2);
};
/** Ansatz beider Schwingen: am Widerrist hinter dem Bein des Königs. */
export const ANSATZ: P2 = [620, 490];
/** Beide schlagen im selben Takt und gleich weit, die abgewandte einen Hauch später. */
const SCHLAG = 0.09;
/** Der Flügel schlägt weich um seinen Ansatz nach. */
export const sitz = (h: Haltung, spaeter = 0): Abb => {
  const w = h.gang === 'stand' ? 0.006 * Math.sin(TAU * h.phase) : SCHLAG * Math.sin(TAU * 2 * h.phase - 0.6 - spaeter);
  return (x, y) => h.R(...um(x, y, ANSATZ, ANSATZ, w * glatt(0, 420, ANSATZ[0] - x)));
};

export const FERN_SPAETER = 0.35;

/** Die zugewandte Schwinge liegt über dem Umhang, aber hinter Bein und Rock des Königs: Beide malt das Beiwerk darum noch einmal darüber. */
export function schwingen(h: Haltung, los = 0): Beiwerk {
  return {
    hinterArm: (b) => {
      b.teil('sattel');
      fluegel(b, sitz(h), NAH, oeffnung(h), 1);
      bein(b, h);
      rock(b, h);
      zuegel(b, { ...h, K: kopfAbb(h, BAU.nick) }, los);
    },
    geraet: feld(sitz(h, FERN_SPAETER), KASTEN.geraet, [-20, 40, 660, 700]),
  };
}
/** Der Umhang liegt auf dem Rücken und fällt darum flacher; im Stand steckt sein Saum kürzer unter der gefalteten Schwinge. */
const MANTEL: P2 = [575, 200];
function mantel(h: Haltung): Haltung {
  const s = h.U(...MANTEL), steht = h.gang === 'stand', w = steht ? 0.16 : 0.03, U: Abb = (x, y) => {
    const f = Math.hypot(x - MANTEL[0], y - MANTEL[1]), [X, Y] = um(...h.U(x, y), s, s, w * glatt(20, 260, f)), k = steht ? 1 - 0.16 * glatt(120, 420, f) : 1;
    return [s[0] + (X - s[0]) * k, s[1] + (Y - s[1]) * k];
  };
  return { ...h, U, rU: (x, y) => h.rU(...um(x, y, s, s, -w)) };
}

export const pegasus: Stall = (h) => {
  const steht = standbeinAbb(h), K = kopfAbb(h, BAU.nick);
  return {
    zuegel: { ...h, K },
    mantel: mantel(h),
    bei: (los) => schwingen(h, los),
    male: (b, _bei, ohneReiter) => {
      b.teil('geraet');
      fluegel(b, sitz(h, FERN_SPAETER), FERN, oeffnung(h), 0.72);
      ferneBeine(b, h, BAU);
      b.teil('schweif');
      strang(b, h.W, zufall(51), { linie: [[258, 446], [206, 448], [168, 500], [146, 590], [128, 690], [100, 790], [54, 880]], zahl: 64, breit: (s) => 10 + 34 * Math.sin(Math.PI * Math.min(1, s * 0.92)), dick: 6.6, locke: 11, haar: HAAR });
      rumpf(b, h, BAU);
      kopf(b, h, BAU);
      hinterbein(b, h.hn, BAU, false);
      vorderbein(b, h.vn, BAU, false);
      b.teil('rumpf');
      riemen(b, h.N, [[720, 440, 7], [800, 486, 8], [872, 500, 8]], hex('#6b2420'), BRONZE);
      scheibe(b, h.N(836, 494), 19, BRONZE, GOLD);
      zaum(b, K, hex('#6b2420'), BRONZE);
      maehne(b, h, zufall(52), { kamm: KAMM, zahl: 70, lang: (t) => 92 - 18 * t, dick: 6.4, fall: (t) => 1.15 - 0.3 * t, locke: 8, haar: HAAR });
      b.teil('maehne');
      strang(b, K, zufall(53), { linie: [[934, 196], [958, 200], [986, 226], [998, 262]], zahl: 22, breit: (s) => 6 + 9 * s, dick: 3.3, locke: 9, haar: HAAR });
      decke(b, h, { form: DECKE, farbe: [hex('#8c2f2a'), hex('#4c1518')], borte: BRONZE, troddeln: [], quaste: [GOLD, BRONZE] });
      sattel(b, h);
      if (ohneReiter) fluegel(b.teil('sattel'), sitz(h), NAH, oeffnung(h), 1);
    },
    abb: {
      schweif: feld(h.W, KASTEN.schweif, [30, 430, 290, 920]), rumpf: h.N, pferdekopf: K, hinterbeinFern: h.hf?.kette.stelle ?? steht, vorderbeinFern: h.vf?.kette.stelle ?? steht,
      hinterbein: h.hn.kette.stelle, vorderbein: h.vn.kette.stelle, maehne: (x, y) => h.maehne(x, y, 0.4), schabracke: h.D, sattel: feld(sitz(h), KASTEN.sattel, [-20, 150, 670, 720]),
    },
  };
};
