// Einhorn: schlank und leicht, hoch getragener Kopf mit gedrehtem Horn, Kinnbart, gespaltene Hufe und ein Schweif mit Quaste. Das Horn leuchtet still, stärker zur Spitze hin.
import { glatt, hex, klemme, mix, mix3, strich, weich, zufall, type Bild, type Gl, type Pt, type RGB } from '../../core';
import type { Abb, P2 } from '../king/chain';
import { GOLD, TAU, type Paar } from '../king/measures';
import { standbeinAbb, type Haltung } from '../king/pose';
import type { Figurenblatt } from '../king/sheet';
import type { Stall } from '../mounts-worlds/mount';
import { kopf, rumpf } from './body';
import { feld, KASTEN, kopfAbb, wolkig, type Bau, type Fell } from './build';
import { maehne, strang, type Haar } from './hair';
import { ferneBeine, hinterbein, vorderbein } from './legs';
import { decke, riemen, sattel, scheibe, zaum } from './tack';

const RUMPF: Pt[] = [
  [920, 212], [880, 204], [832, 232], [784, 302], [728, 376], [640, 418], [545, 430], [455, 416], [372, 402], [300, 418], [252, 464], [232, 532], [242, 604], [300, 668], [410, 652],
  [500, 676], [600, 700], [700, 706], [786, 688], [838, 630], [856, 560], [854, 496], [876, 434], [900, 384], [920, 342], [944, 300], [950, 240],
];
const KOPF: Pt[] = [
  [902, 208], [936, 196], [970, 212], [996, 256], [1022, 310], [1050, 354], [1066, 384], [1069, 407], [1058, 424], [1034, 429], [1014, 423], [1004, 410], [972, 384], [944, 364],
  [916, 346], [898, 314], [890, 262],
];
const PERLE = hex('#a9a3c6');
const grund = wolkig([hex('#fff6f8'), hex('#f3e8f3'), hex('#c2b8da')], 9);
/** Perlweiß, an Hals und Schulter mit einem Hauch Flieder gegen das volle Licht; die Beine bleiben hell. */
const fell: Fell = (x, y) => mix3(grund(x, y), PERLE, 0.35 * glatt(740, 900, y) + 0.45 * glatt(230, 60, Math.hypot(x - 840, (y - 500) * 0.7)));
const HAAR: Haar = [hex('#958cb8'), hex('#d9cfec'), hex('#fff8ff')];
const ELFENBEIN = hex('#f4e6c4');
const RILLE = hex('#a98a5c');
const LICHT: RGB = [1, 0.93, 0.74];

const BAU: Bau = { rumpf: RUMPF, kopf: KOPF, fell, maul: hex('#a98f9c'), ohr: hex('#c79aa6'), auge: hex('#23203a'), bein: 0.86, huf: hex('#b08c55'), geteilt: true, behang: 0.45, haar: [HAAR[1], HAAR[2]], nick: -0.02 };
const KAMM: P2[] = [[930, 202], [890, 200], [846, 216], [812, 254], [776, 306], [742, 354], [712, 386]];

const FUSS_HORN: P2 = [974, 226];
const SPITZE: P2 = [1090, 18];
/** Punkt am Horn: t = 0 an der Stirn bis 1 an der Spitze, v quer von -1 bis 1. */
const amHorn = (t: number, v: number): P2 => {
  const w = mix(15, 1.4, t ** 0.9) * v, dx = SPITZE[0] - FUSS_HORN[0], dy = SPITZE[1] - FUSS_HORN[1], l = Math.hypot(dx, dy);
  return [FUSS_HORN[0] + dx * t - (dy / l) * w, FUSS_HORN[1] + dy * t + (dx / l) * w];
};
/** Das Horn läuft unter `krone`, damit keine Fellstriche des Kopfs seine Rillen verwischen. */
function horn(b: Figurenblatt, K: Abb): void {
  const linie = [0, 0.3, 0.65, 1].map((t): Gl => [...amHorn(t, 0), mix(15, 1.4, t ** 0.9)]);
  b.teil('krone').glied(linie, K, { f: (X, Y) => mix3(ELFENBEIN, hex('#fffaf0'), klemme((K(...FUSS_HORN)[1] - Y) / 230 + (X - K(...FUSS_HORN)[0]) / 900)), rund: 9, ao: 0.4, aoR: 8, glanz: 0.7 });
  // Gedrehte Rillen, zur Spitze enger
  for (let i = 0; i < 11; i++) {
    const t = (i / 11) ** 0.85 * 0.95, s = 0.055 * (1 - 0.55 * t);
    b.zug([[...amHorn(t, 1), 0.8], [...amHorn(t + s * 0.5, 0.1), 2.6 - 1.7 * t], [...amHorn(t + s, -1), 0.8]], K, RILLE, { nur: true });
    b.zug([[...amHorn(t + 0.022, 0.8), 0.6], [...amHorn(t + 0.022 + s * 0.5, 0.1), 1.5 - 0.9 * t], [...amHorn(t + 0.022 + s, -0.8), 0.5]], K, hex('#fffdf4'), { nur: true, glanz: 1 });
  }
}

/** Licht des Horns für das Glutbild; `imBild` rechnet Einheiten in Punkte, `k` = Punkte des Bilds je Spielpunkt. */
export function hornlicht(h: Haltung): { malen: (g: Bild, imBild: Abb, k: number) => void; licht: { x: number; y: number; r: number; k: number; f: RGB } } {
  const K = kopfAbb(h, BAU.nick), puls = 0.92 + 0.08 * Math.sin(TAU * h.phase), [x, y] = K(...amHorn(0.7, 0));
  return {
    licht: { x, y, r: 520, k: 0.8 * puls, f: LICHT },
    malen: (g, imBild, k) => {
      for (let i = 0; i < 22; i++) {
        const t = i / 21, [u, v] = imBild(...K(...amHorn(t, 0))), [u2, v2] = imBild(...K(...amHorn(t + 0.05, 0)));
        strich(g, u, v, Math.atan2(v2 - v, u2 - u), 2.4 * k, mix(1.5, 0.5, t) * k, LICHT, (0.1 + 0.62 * t ** 1.3) * puls, i, { plus: true });
      }
      // Hof: eng und warm, dazu ein weiter, kaum sichtbarer Schimmer
      const eng = weich(g, 3.4 * k), weit = weich(g, 11 * k);
      for (let i = 0; i < g.d.length; i++) if (i % 4 < 3) g.d[i] = g.d[i] * 0.75 + eng.d[i] * 1.5 + weit.d[i] * 3.4;
    },
  };
}

/** Schweif wie beim Löwen: glatte Rute in einem Zug außen um die Spitze des Umhangs herum, am Ende eine volle Quaste. */
function schweif(b: Figurenblatt, h: Haltung): void {
  const rute: Gl[] = [[266, 454, 22], [212, 420, 19], [146, 418, 17], [84, 456, 16], [46, 524, 15], [36, 600, 14]];
  b.teil('schweif').glied(rute, h.W, { f: fell(300, 560), rund: 11, ao: 0.3 });
  b.falte([[214, 432, 6], [150, 432, 6], [94, 468, 6], [58, 532, 5]], h.W, -0.4, 6, -0.12);
  strang(b, h.W, zufall(41), { linie: [[38, 560], [36, 630], [46, 700], [56, 770], [44, 840]], zahl: 52, breit: (s) => 6 + 26 * Math.sin(Math.PI * Math.min(1, s * 0.8 + 0.06)), dick: 4.8, locke: 15, haar: HAAR });
}

const DECKE: Pt[] = [[470, 404], [580, 420], [700, 388], [722, 470], [716, 560], [700, 626], [650, 650], [590, 690, 1], [530, 650], [482, 624], [460, 530]];
const SEIDE: Paar = [hex('#2f6a5a'), hex('#123830')];
const BLATT = hex('#e9d9a0');
/** Ranke mit Blättern aus Goldfaden, in der Mitte ein Mondstein. */
function ranke(b: Figurenblatt, D: Abb): void {
  b.zug([[500, 590, 2.4], [536, 556, 2.6], [586, 574, 2.6], [632, 548, 2.6], [676, 566, 2.2]], D, GOLD, { glanz: 0.7 });
  for (const [x, y, w] of [[512, 578, -2.2], [536, 556, -1.2], [560, 562, 0.9], [612, 562, -1.6], [634, 548, 0.8], [660, 558, -1]]) {
    const c = Math.cos(w), s = Math.sin(w);
    b.zug([[x, y, 1.4], [x + c * 13, y + s * 13, 5.4], [x + c * 27, y + s * 27, 0.8]], D, BLATT, { glanz: 0.6 });
  }
  scheibe(b, D(588, 628), 13, GOLD, hex('#dfe9ff'));
}

export const einhorn: Stall = (h) => {
  const steht = standbeinAbb(h), K = kopfAbb(h, BAU.nick);
  return {
    zuegel: { ...h, K },
    male: (b) => {
      ferneBeine(b, h, BAU);
      schweif(b, h);
      rumpf(b, h, BAU);
      b.teil('pferdekopf');
      // Kinnbart hinter dem Kiefer
      strang(b, K, zufall(42), { linie: [[1006, 392], [1008, 426], [1002, 460], [982, 500]], zahl: 64, breit: (s) => 21 * (1 - s) ** 0.7, dick: 3, locke: 5, haar: HAAR });
      kopf(b, h, BAU);
      hinterbein(b, h.hn, BAU, false);
      vorderbein(b, h.vn, BAU, false);
      b.teil('rumpf');
      riemen(b, h.N, [[700, 474, 5], [780, 520, 6], [852, 536, 6]], hex('#1d5145'));
      scheibe(b, h.N(804, 526), 14, GOLD, hex('#dfe9ff'));
      zaum(b, K, hex('#1d5145'));
      maehne(b, h, zufall(43), { kamm: KAMM, zahl: 74, lang: (t) => 178 - 50 * t + 34 * Math.sin(Math.PI * t), dick: 5.6, fall: (t) => 0.6 - 0.34 * t, locke: 14, haar: HAAR });
      horn(b, K);
      b.teil('maehne');
      strang(b, K, zufall(44), { linie: [[932, 198], [946, 214], [944, 252], [928, 296]], zahl: 18, breit: () => 9, dick: 3.8, locke: 7, haar: HAAR });
      decke(b, h, { form: DECKE, farbe: SEIDE, borte: GOLD, zier: ranke, troddeln: [[590, 686]], quaste: [GOLD, hex('#8a5a1e')] });
      sattel(b, h, hex('#6a4a34'));
    },
    abb: {
      schweif: feld(h.W, KASTEN.schweif, [0, 400, 290, 880]), rumpf: h.N, pferdekopf: K, hinterbeinFern: h.hf?.kette.stelle ?? steht, vorderbeinFern: h.vf?.kette.stelle ?? steht,
      hinterbein: h.hn.kette.stelle, vorderbein: h.vn.kette.stelle, maehne: (x, y) => h.maehne(x, y, glatt(260, 460, y) * 0.8), schabracke: h.D,
    },
    leuchten: (l) => hornlicht(h).malen(l.glut, l.imBild, 1),
  };
};
