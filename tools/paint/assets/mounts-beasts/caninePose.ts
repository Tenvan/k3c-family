// Haltung der Reithunde (Wölfe, Höllenhund) aus der des Standardpferds: Rumpf, Takt, Hufwege und Reiter bleiben, Kopf und Läufe sind eigene.
// Ein Zehengänger: Handgelenk und Sprunggelenk stehen hoch, getragen wird auf den Ballen; abgerollt wird wie beim Pferd über die Zehe.
import { klemme } from '../../core';
import { Kette, knick, um, winkel, type Abb, type P2 } from '../king/chain';
import type { Bein } from '../king/legs';
import type { Haltung } from '../king/pose';
import { feld, PFERD } from './beast';

/** Ein Lauf: Gelenkkette, Ballenmitte am Boden, Neigung der Pfote. */
export interface Lauf { kette: Kette; ballen: P2; w: number }
export interface Hund {
  h: Haltung;
  /** Rumpf, Hals, Kopf, Rute. */
  R: Abb; N: Abb; K: Abb; W: Abb;
  /** Rückweg in die Ruhelage, für das Fellmuster: Hals und Rumpf, Kopf. */
  rN: Abb; rK: Abb;
  vn: Lauf; vf: Lauf; hn: Lauf; hf: Lauf;
}

/** Genick in Ruhe: Darum dreht der Kopf. */
export const GENICK: P2 = [932, 338];
/** Bug, Ellbogen, Handgelenk, Ballen. */
const VORN: P2[] = [[822, 560], [764, 694], [786, 868], [802, 972]];
/** Hüfte, Knie, Sprunggelenk, Ballen. */
const HINTEN: P2[] = [[322, 520], [404, 680], [256, 816], [286, 972]];
const lang = (p: P2[], i: number) => Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]);

/** Stand eines Laufs: Lage und Höhe des Ballens über dem Boden, Winkel, Versatz zur Ruhelage. */
interface Tritt { x: number; boden: number; hoch: number; w: number; rel: number }
/** Das Pferd hebt den Huf höher, als ein Hund die Pfote hebt; das Abrollen am Boden bleibt unangetastet. */
const hub = (y: number) => (y < 16 ? y : 16 + (y - 16) * 0.72);
/** Ruhender Lauf im Stand, um `rel` versetzt. */
const ruht = (x: number, boden: number, rel = 0): Tritt => ({ x: x + rel, boden, hoch: 0, w: 0, rel });
/** Lauf im Gang; `null0` = Boden des Pferdehufs. */
const geht = (b: Bein, x: number, boden: number, null0: number): Tritt => ({ x: x + b.rel, boden, hoch: hub(Math.max(0, null0 - b.huf[1])), w: b.hw * 0.86, rel: b.rel });

/** Punkt über dem Ballen, mit dem Winkel `w` gedreht. */
const ueber = ([x, y]: P2, w: number, [u, v]: P2): P2 => [x + u * Math.cos(w) - v * Math.sin(w), y + u * Math.sin(w) + v * Math.cos(w)];

function vorderlauf(R: Abb, t: Tritt, dx: number): Lauf {
  const ballen: P2 = [t.x, t.boden - t.hoch], b = ueber(ballen, t.w * 0.7, [0, -28]), hand = ueber(b, t.w, [-16, -104]), s = R(...VORN[0]), heb = klemme(t.hoch / 60);
  const bug: P2 = [s[0] + dx + t.rel * 0.24, s[1] - 10 * heb];
  return { kette: new Kette(VORN, [bug, knick(bug, hand, lang(VORN, 0), lang(VORN, 1), 1), hand, b]), ballen, w: t.w * 0.7 };
}
function hinterlauf(R: Abb, t: Tritt, dx: number): Lauf {
  const ballen: P2 = [t.x, t.boden - t.hoch], b = ueber(ballen, t.w * 0.7, [0, -28]), a = t.w * 0.95 - klemme(t.rel / 520, -0.3, 0.3), sprung = ueber(b, a, [-30, -156]), h = R(...HINTEN[0]);
  const huefte: P2 = [h[0] + dx + t.rel * 0.05, h[1]];
  return { kette: new Kette(HINTEN, [huefte, knick(huefte, sprung, lang(HINTEN, 0), lang(HINTEN, 1), -1), sprung, b]), ballen, w: t.w * 0.7 };
}

/** Drehung einer Abbildung an der Strecke a → b. */
const wendung = (m: Abb, a: P2, b: P2) => {
  const w = winkel(m(...a), m(...b)) - winkel(a, b);
  return Math.atan2(Math.sin(w), Math.cos(w));
};

/** `senk` neigt den Kopf (+ = tiefer), `rute` dreht die Rute um ihren Ansatz (+ = höher). */
export function hund(h: Haltung, senk = 0, rute = 0): Hund {
  const { R } = h, wK = wendung(h.K, [915, 240], [1050, 400]) * 0.8 + senk, g = h.N(...GENICK), a = h.W(256, 462);
  const laeufe = h.vf && h.hf ? {
    vn: vorderlauf(R, geht(h.vn, 800, 1000, 1001), 0), vf: vorderlauf(R, geht(h.vf, 806, 991, 994), 4),
    hn: hinterlauf(R, geht(h.hn, 282, 1000, 1001), 0), hf: hinterlauf(R, geht(h.hf, 300, 991, 994), 24),
  } : {
    vn: vorderlauf(R, ruht(796, 1000), 0), vf: vorderlauf(R, ruht(806, 991, 62), 14), hn: hinterlauf(R, ruht(270, 1000, -14), 0), hf: hinterlauf(R, ruht(300, 991, 86), 28),
  };
  return {
    h, R, N: h.N, K: (x, y) => um(x, y, GENICK, g, wK), W: (x, y) => um(...h.W(x, y), a, a, rute), rN: h.rN, rK: (x, y) => um(x, y, g, GENICK, -wK), ...laeufe,
  };
}

/** Abbildungen je Körperteil für die haftenden Striche. */
export const abbildungen = (k: Hund) => ({
  schweif: k.W, rumpf: feld(k.N, PFERD.rumpf, [215, 225, 1010, 780]), pferdekopf: feld(k.K, PFERD.kopf, [850, 170, 1180, 450]), hinterbeinFern: k.hf.kette.stelle, vorderbeinFern: k.vf.kette.stelle,
  hinterbein: k.hn.kette.stelle, vorderbein: k.vn.kette.stelle, schabracke: k.h.D, sattel: k.h.R,
});
