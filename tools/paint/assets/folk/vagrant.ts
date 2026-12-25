// Landstreicher: grauer Kapuzenmantel mit zerrissenem Saum, Bündel auf dem Rücken, gebückt und frierend. Farben wie der Wanderer am Feuer.
import { type Blatt, glied, hex, kurve, mix3, zufall, type Pt, type Stueck } from '../../core';
import { falten, HAAR, HAUT, LEDER, type Paar, stoff } from './cloth';
import { bewegung, freiesBild, gangart, jeUnit, MENSCH, type Feld, type Zeichner } from './figure';
import { gang, type Schrittmass, welle } from './gait';
import { arm, bein, hand } from './limbs';
import { F, G, griff, kreuz, mitHand, plus, STAND, strecke, type Gerippe, type Haltung, type P2 } from './pose';
import { wanderer } from './vagrantSitting';

export const MANTEL: Paar = [hex('#66727b'), hex('#2f363d')];
export const KAPUZE: Paar = [hex('#808c95'), hex('#363e46')];
const UNTEN: Paar = [hex('#6b5138'), hex('#3a2a20')];
const LAPPEN = hex('#9a8a6c');
const BEINE = { hose: UNTEN, stulpe: hex('#7d6a50'), schaft: 0.62, dick: 0.94 };

/** Bündel mit Schnur auf dem Rücken. */
function buendel(b: Blatt, g: Gerippe): void {
  const m = g.rumpf(300, 418), K = kreuz([m[0], m[1] + g.h.weh * 0.8], g.h.neig + g.h.rund * 0.5 + g.h.weh * 0.5);
  b.form(kurve(F([[-84, 16], [-74, -48], [-18, -84], [50, -66], [78, -4], [62, 60], [2, 86], [-60, 70]], K)), { f: stoff([hex('#86754f'), hex('#4c4030')], 38, 5, m), rund: 44, ao: 0.5, win: 0.6 });
  b.wulst(glied(G([[-30, -60, 8], [-44, 0, 10], [-28, 66, 8]], K)), -0.6, 11, -0.2).wulst(glied(G([[24, -58, 8], [26, 10, 10], [8, 70, 8]], K)), 0.6, 11, 0.12);
  b.strich(G([[-86, 10, 7], [0, -6, 8], [78, 4, 7]], K), LEDER, { ao: 0.35, aoR: 6 }).strich(G([[-14, -86, 7], [-2, 0, 8], [2, 86, 7]], K), LEDER, { ao: 0.35, aoR: 6 });
}

/** Zerrissener Saum: Zacken ungleicher Länge von vorn nach hinten. */
function saum(von: number, bis: number, y: number, n: number, seed: number): Pt[] {
  const r = zufall(seed), p: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const x = von + ((bis - von) * i) / n;
    p.push([x, y + r() * 26, 1], [x + ((bis - von) / n) * (0.4 + 0.2 * r()), y - 14 - r() * 34, 1]);
  }
  return p.slice(0, -1);
}

/** Mantel bis zu den Waden, vorn offen: darunter der braune Kittel. */
function mantel(b: Blatt, g: Gerippe): void {
  const S = g.schoss, o = g.rumpf(420, 460), f = stoff(MANTEL, 60, 5, o);
  b.form(kurve(F([[420, 300], [506, 320], [518, 440], [514, 560], [534, 700], [500, 742], [430, 744], [400, 560]], S)), { f: stoff(UNTEN, 46, 21, o), rund: 40, lk: 0.8, win: 1.5 });
  falten(b, [[[470, 560, 8], [480, 730, 13]], [[500, 560, 6], [516, 716, 9]]], S, 0.8, 10);
  b.strich(G([[404, 540, 9], [470, 552, 9], [520, 536, 9]], S), hex('#a08c64'), { ao: 0.35, aoR: 6 });
  b.form(kurve(F([[372, 250], [470, 250], [522, 300], [516, 372], [482, 470], [474, 580], [488, 720], ...saum(486, 236, 852, 6, 7), [252, 700], [276, 540], [298, 400], [326, 296]], S)), { f, rund: 74, ao: 0.5, win: (x, y) => 1.65 - (x - o[0]) / 900 + (y - o[1]) / 4000 });
  falten(b, [[[452, 400, 8], [450, 600, 14], [462, 836, 15]], [[420, 400, 8], [412, 620, 15], [410, 846, 17]], [[384, 410, 8], [366, 620, 16], [350, 850, 18]], [[350, 420, 8], [326, 620, 14], [300, 850, 16]], [[320, 420, 7], [290, 640, 12], [262, 840, 12]]], S, 0.85, 14);
  b.strich(G([[486, 470, 5], [476, 580, 8], [488, 720, 9], [482, 836, 7]], S), hex('#3a434b'), { lk: 0.55 });
  // Flicken
  b.form(kurve(F([[330, 600, 1], [390, 592, 1], [396, 664, 1], [334, 670, 1]], S)), { f: stoff([LAPPEN, hex('#5c5140')], 20, 3, o), rund: 10, ao: 0.3, a: 0.9, win: 0.3 });
  b.strich(G([[332, 602, 3], [334, 668, 3]], S), hex('#cbbd9a')).strich(G([[336, 670, 3], [394, 664, 3]], S), hex('#cbbd9a'));
}

/** Gesicht tief in der Kapuze, grauer Bart; Kapuze und Kragen wie im Vorbild. */
export function kapuzenkopf(b: Blatt, g: Gerippe): void {
  const K = g.kopf, R = g.rumpf, m = K(440, 150), bart = mix3(HAAR, hex('#a59a8c'), 0.45);
  b.form(kurve(F([[336, 262], [410, 236], [506, 246], [548, 318], [520, 366], [440, 392], [350, 380], [300, 344], [306, 296]], R)), { f: stoff(KAPUZE, 40, 9, R(420, 310)), rund: 42, ao: 0.5, win: 0.5 });
  falten(b, [[[380, 270, 8], [350, 370, 12]], [[420, 270, 8], [410, 384, 11]], [[466, 270, 8], [470, 376, 12]]], R, 0.7, 11);
  b.form(kurve(F([[466, 92], [512, 96], [524, 130], [520, 226], [484, 256], [440, 240], [436, 150]], K)), { f: hex('#20181a'), rund: 22, ao: 0.3, lk: 0.6 });
  b.form(kurve(F([[486, 108], [514, 114], [518, 132], [528, 148], [541, 166, 1], [524, 176], [520, 200], [502, 222], [474, 214], [470, 150]], K)), { f: mix3(HAUT, hex('#9a6a50'), 0.25), rund: 18, lk: 0.85, ao: 0.2 });
  b.strich(G([[500, 146, 7], [516, 146, 5]], K), hex('#1d1416'), { lk: 0.7 });
  b.form(kurve(F([[482, 186], [508, 184], [526, 190], [528, 220], [510, 262], [490, 280, 1], [474, 246], [470, 210]], K)), { f: stoff([bart, mix3(bart, [0, 0, 0], 0.45)], 13, 5, m), rund: 15, ao: 0.3, win: 1.5 });
  const z = g.h.weh * 1.5;
  b.form(kurve(F([[392, 104], [440, 50], [498, 44], [540, 80], [528, 104], [500, 118], [486, 168], [490, 226], [500, 258], [430, 280], [370, 262], [312, 268 - z, 1], [282, 226 - z * 1.4, 1], [346, 196 - z * 0.4]], K)), { f: stoff(KAPUZE, 40, 11, m), rund: 44, ao: 0.45, win: 1.9 });
  b.wulst(glied(G([[526, 86, 10], [494, 122, 11], [480, 180, 11], [490, 246, 8]], K)), 0.8, 9, 0.16).wulst(glied(G([[470, 70, 9], [424, 130, 12], [408, 220, 10]], K)), -0.6, 12, -0.18);
}

const AERMEL = { oben: MANTEL, dick: 1.06 };
const FERN = { oben: [MANTEL[1], hex('#23292f')] as Paar };

const zeichne: Zeichner = (b, g) => {
  const nah = g.nahArm.hand, fern = g.h.reibt ? griff(g.fernArm.schulter, plus(nah, [14 - g.h.reib * 0.8, 8 + g.h.reib * 0.3])) : g.fernArm;
  bein(b, g.fernBein, BEINE, 0.5, 12);
  arm(b, fern, FERN, 0.6, 3, g.h.reibt ? 'keine' : 'faust');
  bein(b, g.nahBein, BEINE, 1, 16);
  mantel(b, g);
  buendel(b, g);
  kapuzenkopf(b, g);
  if (g.h.reibt) hand(b, fern.hand, strecke(fern.ellbogen, fern.hand) - 0.4, 0.8, 'faust');
  arm(b, g.nahArm, AERMEL, 1, 4);
};

const GEBUECKT: Haltung = { ...STAND, hx: -8, hy: 26, becken: 3, neig: 9, rund: 24, kopf: 16, vor: 12, heb: 14, nx: -52, fx: 44, reibt: 0, reib: 0 } as Haltung;

/** Steht frierend: reibt die Hände vor dem Kinn, zieht die Schultern hoch, zittert in Schüben. */
function friert(t: number): Haltung {
  const a = welle(t, 1, 0.3), reib = 15 * welle(t, 4), schub = Math.max(0, welle(t, 1, 0.7)) ** 2, zitter = 2.4 * schub * welle(t, 12);
  const h = { ...GEBUECKT, hx: -8 + zitter, hy: 30 - 2 * a + 5 * schub, rund: 24 + 3 * schub - a, kopf: 15 + 4 * schub, heb: 16 + 9 * schub + a, dreh: reib * 0.25, weh: 3 * welle(t, 1, 0.55) + zitter, schw: 1.5 * welle(t, 1, 0.4), reibt: 1, reib };
  const ziel = (g: Gerippe): P2 => plus(g.rumpf(566, 366), [reib * 0.8, -reib * 0.3]);
  return mitHand(h, ziel);
}

/** Schlurft: kleine Schritte, die Füße kaum vom Boden; eine Hand hält den Mantel zu. Er wandert mit 0,75 Units je Sekunde (halbes Tempo aus `data/troops.json`). */
const GANG: Schrittmass = { weg: 1.1 * jeUnit(MENSCH), stand: 0.66, vorn: 138, hub: 20, ab: 38, auf: 10 };
function geht(t: number): Haltung {
  const h = { ...gang(t, GANG, { tief: 24, wippe: 4 }), neig: 11 + 1.5 * welle(t, 2, 0.05), rund: 24 + welle(t, 2, 0.1), kopf: 15 + 2.5 * welle(t, 2, 0.12), vor: 12, heb: 12, becken: 4, fo: 4 + 13 * welle(t, 1, 0.04), fu: 26 + 6 * welle(t, 1, 0.04), reibt: 0, reib: 0, weh: -5 + 6 * welle(t, 2, 0.26), schw: -2 + 3 * welle(t, 2, 0.22) } as Haltung;
  return mitHand(h, (g) => g.rumpf(516 + 3 * welle(t, 1, 0.1), 408 + 4 * welle(t, 2, 0.12)));
}

const WEITE: Feld = [-72, -122, 72, 16];
export const landstreicher: Stueck = {
  id: 'truppen/landstreicher',
  bewegungen: {
    idle: bewegung({ frames: 24, fps: 8, haltung: friert, zeichne, art: { faktor: MENSCH, feld: WEITE } }),
    sitzt: { frames: 20, fps: 7, male: (i, n) => freiesBild((b) => wanderer(b, i / n), { faktor: MENSCH, feld: [-52, -86, 52, 14] }), punkte: () => ({ hand: [0.86, -0.82] }) },
    lauf: gangart({ mass: GANG, tempo: 0.75, haltung: geht, zeichne, art: { faktor: MENSCH, feld: WEITE } }),
  },
};
