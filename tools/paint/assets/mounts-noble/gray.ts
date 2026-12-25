// Schimmel: barockes Paradepferd mit hoch gewölbtem Hals, langer gewellter Silbermähne, Schweif bis fast zum Boden und Apfelung auf Kruppe und Schulter.
import { glatt, hex, klemme, mix3, zufall, type Pt } from '../../core';
import type { P2 } from '../king/chain';
import { GOLD, GOLD_HELL, SCHABRACKE, type Paar } from '../king/measures';
import { standbeinAbb } from '../king/pose';
import type { Figurenblatt } from '../king/sheet';
import type { Stall } from '../mounts-worlds/mount';
import { kopf, rumpf } from './body';
import { feld, KASTEN, kopfAbb, wolkig, type Bau, type Fell } from './build';
import { maehne, strang, type Haar } from './hair';
import { ferneBeine, hinterbein, vorderbein } from './legs';
import { decke, pendel, riemen, sattel, scheibe, troddel, zaum } from './tack';

const RUMPF: Pt[] = [
  [922, 208], [880, 186], [822, 200], [760, 266], [712, 350], [640, 416], [545, 430], [455, 412], [372, 394], [292, 412], [240, 462], [222, 536], [236, 612], [300, 686], [410, 674],
  [500, 700], [600, 722], [700, 724], [796, 704], [858, 640], [882, 566], [880, 496], [890, 440], [912, 390], [940, 350], [960, 302], [956, 238],
];
const KOPF: Pt[] = [
  [902, 206], [936, 192], [974, 210], [1004, 256], [1030, 306], [1056, 348], [1070, 380], [1073, 408], [1060, 428], [1034, 434], [1014, 428], [1004, 414], [972, 394], [940, 376],
  [908, 354], [892, 316], [886, 262],
];
const GRAU = hex('#585a72');
const DUNKEL = hex('#3f404c');
const grund = wolkig([hex('#fff5f6'), hex('#f1e6ec'), hex('#bfb5ca')], 5);

/** Apfelung: helle Tupfen mit grauem Netz dazwischen, auf Kruppe und Schulter am stärksten; Beine und Maul laufen ins Dunkelgraue. */
const fell: Fell = (x, y) => {
  const c = grund(x, y), wo = glatt(230, 60, Math.hypot((x - 340) * 0.8, y - 580)) + 0.9 * glatt(170, 40, Math.hypot(x - 800, (y - 590) * 0.8)) + 0.45 * glatt(120, 40, Math.hypot(x - 560, y - 690));
  let nah = 99;
  const u = x / 34, v = y / 31;
  for (let j = Math.floor(v) - 1; j <= v + 1; j++) for (let i = Math.floor(u) - 1; i <= u + 1; i++) {
    const s = Math.sin(i * 12.9 + j * 78.2) * 43758.5, q = Math.sin(i * 39.3 + j * 11.1) * 24634.6;
    nah = Math.min(nah, Math.hypot(u - i - (s - Math.floor(s)), v - j - (q - Math.floor(q))));
  }
  const netz = mix3(c, GRAU, klemme(wo) * glatt(0.34, 0.66, nah) * 0.85);
  return mix3(netz, DUNKEL, 0.86 * glatt(690, 850, y));
};
const HAAR: Haar = [hex('#77748a'), hex('#d8cfdc'), hex('#fff8fa')];

const BAU: Bau = { rumpf: RUMPF, kopf: KOPF, fell, maul: hex('#4d4a54'), ohr: hex('#6d6670'), auge: hex('#1a1214'), bein: 1.02, huf: hex('#3b3638'), behang: 0.7, haar: [HAAR[0], HAAR[1]], nick: 0.17 };

const KAMM: P2[] = [[930, 200], [890, 184], [846, 190], [804, 214], [766, 256], [736, 306], [710, 358]];
const DECKE: Pt[] = [[468, 402], [580, 420], [702, 388], [730, 470], [732, 570], [748, 668, 1], [640, 654], [540, 660], [440, 690, 1], [462, 540]];
const SAMT: Paar = SCHABRACKE;

/** Krone aus Goldfaden. */
function krone(b: Figurenblatt, D: (x: number, y: number) => P2): void {
  b.flaeche([[540, 606, 1], [530, 540, 1], [556, 568, 1], [576, 524, 1], [596, 568, 1], [622, 540, 1], [612, 606, 1]], D, { f: GOLD, rund: 9, ao: 0.4, aoR: 6, glanz: 0.9 }, 5);
  b.zug([[540, 600, 4.4], [612, 600, 4.4]], D, GOLD_HELL, { glanz: 1 });
  for (const [x, y] of [[530, 536], [576, 519], [622, 536]]) b.knopf(x, y, 5, D, GOLD_HELL);
}

export const schimmel: Stall = (h) => {
  const steht = standbeinAbb(h), K = kopfAbb(h, BAU.nick);
  return {
    zuegel: { ...h, K },
    male: (b) => {
      ferneBeine(b, h, BAU);
      b.teil('schweif');
      strang(b, h.W, zufall(31), { linie: [[258, 446], [214, 444], [176, 494], [158, 580], [146, 680], [126, 780], [86, 880], [40, 930]], zahl: 84, breit: (s) => 12 + 46 * Math.sin(Math.PI * Math.min(1, s * 0.9)) ** 0.9, dick: 7, locke: 16, haar: HAAR });
      rumpf(b, h, BAU);
      kopf(b, h, BAU);
      hinterbein(b, h.hn, BAU, false);
      vorderbein(b, h.vn, BAU, false);
      b.teil('rumpf');
      riemen(b, h.N, [[700, 470, 7], [780, 530, 8], [872, 552, 8]], hex('#5a1622'));
      scheibe(b, h.N(818, 545), 18, GOLD, hex('#b0202c'));
      zaum(b, K, hex('#5a1622'));
      maehne(b, h, zufall(32), { kamm: KAMM, zahl: 92, lang: (t) => 200 - 60 * t + 44 * Math.sin(Math.PI * t), dick: 7, fall: (t) => 0.22 - 0.3 * t, locke: 17, haar: HAAR });
      // Schopf über der Stirn
      b.teil('maehne');
      strang(b, K, zufall(33), { linie: [[930, 196], [964, 202], [996, 238], [1012, 288], [1004, 330]], zahl: 24, breit: (s) => 6 + 9 * s, dick: 3.3, locke: 10, haar: HAAR });
      decke(b, h, { form: DECKE, farbe: SAMT, borte: GOLD, zier: krone, troddeln: [[748, 668]], quaste: [GOLD, hex('#8a5a1e')] });
      sattel(b, h);
      for (const x of [500, 560, 620, 680]) troddel(b, h.D(x, 658), 20, pendel(h, x) * 0.5, [GOLD, hex('#8a5a1e')]);
    },
    abb: {
      schweif: feld(h.W, KASTEN.schweif, [30, 430, 290, 960]), rumpf: h.N, pferdekopf: K, hinterbeinFern: h.hf?.kette.stelle ?? steht, vorderbeinFern: h.vf?.kette.stelle ?? steht,
      hinterbein: h.hn.kette.stelle, vorderbein: h.vn.kette.stelle, maehne: (x, y) => h.maehne(x, y, glatt(260, 460, y) * 0.8), schabracke: h.D,
    },
  };
};
