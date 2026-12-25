// Albtraum: Bau und Gang des Standardpferds, aber hager und kohlschwarz; Mähne, Schweif und Hufe sind Geisterfeuer (ghostFire.ts).
import { hex, klemme, mix3, type Pt, type RGB } from '../../core';
import type { P2 } from '../king/chain';
import { pferdekopf, rumpf } from '../king/horse';
import { ferneBeine, hinterbein, vorderbein } from '../king/horseLegs';
import { standbeinAbb, type Haltung } from '../king/pose';
import type { Figurenblatt } from '../king/sheet';
import type { Stall } from './beast';
import { geistblick, geistfeuer, geistLampen } from './ghostFire';
import { decke, riemen, type Zeug } from './tack';

const TIEF = hex('#0d0c0f');
const FELL = hex('#222125');
const GLANZ = hex('#6c6a73');
/** Braunes Fell zu neutralem Schwarz: Blau trägt nur der König. */
function schwarz(f: RGB): RGB {
  const h = 0.3 * f[0] + 0.59 * f[1] + 0.11 * f[2];
  return h < 0.2 ? mix3(TIEF, FELL, klemme(h / 0.2)) : mix3(FELL, GLANZ, klemme((h - 0.2) / 0.36) ** 1.4);
}

const GEISTZEUG: Zeug = {
  tuch: [hex('#8c8791'), hex('#3d3942')], borte: hex('#e6ebee'), metall: hex('#848a92'), metallHell: [1, 1, 1], riemen: hex('#2d2b30'), sattel: hex('#29272c'), stein: hex('#7fe8df'), krone: hex('#dfe8f6'), zerrissen: true,
};

/** Hager: Rippen, eingefallene Flanke, Hüfthöcker, Halssehnen, hohle Wange. */
function hager(b: Figurenblatt, h: Haltung): void {
  const { N, R, K } = h;
  b.teil('rumpf');
  for (let i = 0; i < 6; i++) b.falte([[486 + i * 42, 480, 5], [466 + i * 43, 580, 8], [492 + i * 42, 682, 5]], R, 0.6, 9, 0.12).falte([[506 + i * 42, 480, 4], [486 + i * 43, 580, 7], [512 + i * 42, 682, 4]], R, -0.65, 9, -0.22);
  b.falte([[420, 452, 14], [436, 560, 26], [414, 650, 16]], R, -0.8, 20, -0.28).falte([[352, 430, 20], [322, 480, 28]], R, 0.8, 18, 0.14);
  b.falte([[900, 300, 7], [862, 400, 9], [820, 500, 8]], N, 0.7, 9, 0.14).falte([[880, 290, 6], [836, 390, 8], [796, 480, 7]], N, -0.6, 9, -0.22);
  b.teil('pferdekopf').falte([[956, 296, 9], [992, 344, 8], [1024, 380, 5]], K, -0.9, 10, -0.28).falte([[952, 252, 6], [986, 268, 5]], K, 0.9, 6, 0.16).falte([[974, 230, 5], [1010, 296, 5], [1044, 356, 4]], K, 0.8, 6, 0.12);
}
/** Kopfgestell und Brustriemen: schwarzes Leder mit Silber, ein Mondstein auf der Stirn. */
function geschirr(b: Figurenblatt, h: Haltung): void {
  const { K, N } = h, z = GEISTZEUG;
  b.teil('rumpf');
  riemen(b, N, [[690, 470, 8], [780, 522, 9], [838, 545, 7], [856, 549, 3]], z);
  for (const [x, y] of [[726, 492], [768, 515]]) b.knopf(x, y, 6.5, N, z.metall);
  // Schild ganz auf der Brust, nie über ihren Umriss hinaus: dunkles Metall, schmale helle Kante
  const schild: P2[] = [[790, 510], [812, 502], [835, 511], [837, 544], [814, 575], [790, 546]];
  b.flaeche(schild.map(([x, y], i): Pt => [x, y, i === 4 ? 1 : 0]), N, { f: z.metall, rund: 11, ao: 0.5, aoR: 9, glanz: 0.5 }).zug([[793, 512, 1.6], [812, 505, 2], [832, 513, 1.8], [834, 542, 1.4]], N, z.metallHell, { glanz: 0.6 });
  b.zug([[813, 532, 7], [814, 535, 7]], N, z.stein, { glanz: 1 });
  b.teil('pferdekopf');
  riemen(b, K, [[934, 206, 3.6], [944, 268, 4], [1000, 398, 4]], z);
  riemen(b, K, [[976, 352, 3.6], [1004, 330, 4], [1026, 316, 3.6]], z);
  riemen(b, K, [[898, 262, 3.6], [920, 238, 4], [968, 226, 3.6]], z);
  b.knopf(1005, 405, 7, K, z.metall).knopf(944, 262, 5, K, z.metall).knopf(976, 232, 6, K, z.stein);
}

export const albtraum: Stall = (h) => {
  const steht = standbeinAbb(h);
  return {
    zuegel: h,
    male: (b) => {
      b.gefaerbt((f) => mix3(schwarz(f), TIEF, 0.35), (s) => ferneBeine(s, h));
      b.gefaerbt(schwarz, (s) => {
        rumpf(s, h);
        pferdekopf(s, h);
        hinterbein(s, h.hn, false);
        vorderbein(s, h.vn, false);
      });
      hager(b, h);
      geschirr(b, h);
      decke(b, h, GEISTZEUG);
    },
    abb: {
      rumpf: h.N, pferdekopf: h.K, hinterbeinFern: h.hf?.kette.stelle ?? steht, vorderbeinFern: h.vf?.kette.stelle ?? steht, hinterbein: h.hn.kette.stelle, vorderbein: h.vn.kette.stelle, schabracke: h.D, sattel: h.R,
    },
    umTier: (l) => geistfeuer(l, h), davor: (l) => geistblick(l, h), lampen: geistLampen(h),
  };
};
