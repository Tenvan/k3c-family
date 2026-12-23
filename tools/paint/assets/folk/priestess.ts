// Priesterin des Einsiedlers: weißes Gewand mit weiten Ärmeln, rote Hakama, langer gebundener Zopf und Stab mit weißen Papierbändern (Gohei).
import { type Blatt, glied, hex, kurve, mix, mix3, type Gl, type Pt, type RGB, type Stueck } from '../../core';
import { falten, GOLD, HOLZ_D, maserung, type Paar, riemen, stoff } from './cloth';
import { bewegung, MENSCH, type Zeichner } from './figure';
import { welle } from './gait';
import { gesicht } from './head';
import { arm, bein, hand } from './limbs';
import { F, G, griff, kreuz, mitHand, STAND, strecke, type Armlage, type Gerippe, type Haltung, type P2 } from './pose';

const WEISS: Paar = [hex('#efe8d8'), hex('#b3a996')];
const WEISS_D: Paar = [hex('#b9b1a2'), hex('#7d7568')];
const ROT: Paar = [hex('#c03a34'), hex('#661d22')];
const SCHNUR: RGB = hex('#b8322e');
const SCHWARZ: Paar = [hex('#3a2a2a'), hex('#171113')];
const HAUT: RGB = hex('#edbf9b');
const SCHUH = { hose: ROT, stiefel: hex('#d8cfbd'), stulpe: hex('#a83430'), schaft: 0.7 };

/** Zopf auf dem Rücken: glänzendes schwarzes Haar, mit weißem Papier und roter Schnur gebunden. */
function zopf(b: Blatt, g: Gerippe): void {
  const w = g.h.weh, k = kreuz(g.kopf(392, 196), g.h.neig * 0.5 + w * 0.7), A = (x: number, y: number): P2 => k(x - 392 - w * 0.012 * Math.max(0, y - 300), y - 196);
  b.form(kurve(F([[418, 146], [416, 220], [380, 320], [366, 440], [344, 566, 1], [312, 540], [292, 420], [300, 310], [330, 214], [372, 150]], A)), { f: stoff(SCHWARZ, 14, 5, A(380, 300)), rund: 26, ao: 0.5, win: 1.55, glanz: 0.35 });
  falten(b, [[[372, 240, 5], [346, 390, 7], [338, 530, 4]], [[346, 250, 5], [316, 390, 7], [322, 520, 4]]], A, 0.7, 8);
  b.strich(G([[298, 316, 16], [336, 330, 18], [380, 326, 16]], A), hex('#f3ecdc'), { ao: 0.4, aoR: 6 }).strich(G([[296, 342, 7], [334, 356, 7], [374, 350, 7]], A), SCHNUR);
}

/** Hakama: weiter roter Hosenrock bis auf die Knöchel, mit tiefen Kellerfalten. */
function hakama(b: Blatt, g: Gerippe): void {
  const S = g.schoss, o = g.rumpf(430, 700);
  b.form(kurve(F([[342, 486], [430, 494], [518, 482], [544, 640], [566, 820], [578, 948, 1], [500, 962], [420, 958], [300, 950, 1], [306, 800], [322, 620]], S)), { f: stoff(ROT, 60, 7, o), rund: 72, ao: 0.4, win: 1.5 });
  falten(b, [[[380, 520, 8], [350, 740, 14], [334, 940, 15]], [[410, 520, 8], [398, 740, 14], [388, 950, 14]], [[442, 520, 8], [446, 740, 15], [444, 950, 16]], [[472, 520, 8], [492, 740, 13], [500, 950, 14]], [[498, 520, 7], [528, 740, 12], [546, 940, 13]]], S, 0.9, 12);
}

/** Weißes Obergewand, übereinandergeschlagen, mit roter Schnur und Gürtelschleife. */
function gewand(b: Blatt, g: Gerippe): void {
  const S = g.schoss, R = g.rumpf, o = R(430, 400);
  b.form(kurve(F([[374, 246], [470, 240], [516, 310], [520, 410], [516, 508], [430, 520], [342, 506], [338, 400], [344, 300]], S)), { f: stoff(WEISS, 60, 5, o), rund: 66, win: 1.4 });
  falten(b, [[[380, 330, 11], [390, 480, 12]], [[430, 350, 9], [420, 490, 10]], [[494, 340, 8], [486, 480, 10]]], S, 0.7, 13);
  b.strich(G([[450, 236, 13], [492, 300, 14], [506, 372, 12]], R), hex('#fbf6ea'), { ao: 0.35, aoR: 7 }).strich(G([[462, 236, 6], [502, 296, 6], [514, 360, 5]], R), SCHNUR);
  riemen(b, [[338, 498, 17], [430, 512, 18], [520, 494, 17]], S, ROT[0]);
  b.strich(G([[486, 504, 9], [508, 570, 8], [512, 640, 7]], S), ROT[0], { ao: 0.4 }).strich(G([[492, 504, 9], [534, 560, 8], [546, 616, 7]], S), ROT[0], { ao: 0.4 });
}

/** Weiter Ärmel: fällt vom Unterarm bis auf Hüfthöhe und schwingt nach. */
function aermel(b: Blatt, l: Armlage, p: Paar, lk: number, schwung: number): void {
  const [sx, sy] = l.schulter, [ex, ey] = l.ellbogen, [hx, hy] = l.hand, s = schwung;
  const form: Pt[] = [[sx - 52, sy + 26], [sx - 30, sy - 40], [sx + 22, sy - 38], [mix(sx, ex, 0.7) + 44, mix(sy, ey, 0.6) - 8], [mix(ex, hx, 0.6), mix(ey, hy, 0.6) - 40], [hx - 6, hy - 36, 1], [hx + 4 + s * 0.5, hy + 50], [hx + s, hy + 156, 1], [hx - 62 + s * 0.9, hy + 176], [ex - 8 + s * 0.6, ey + 128], [ex - 44, ey + 40]];
  b.form(kurve(form), { f: stoff(p, 50, 12, l.ellbogen), rund: 40, lk, ao: 0.6, win: 1.3 });
  b.wulst(glied([[ex + 6, ey, 9], [ex + 20 + s * 0.4, ey + 60, 12], [ex + 26 + s * 0.7, ey + 130, 9]]), -0.7, 12, -0.2).wulst(glied([[mix(ex, hx, 0.5), mix(ey, hy, 0.5) + 6, 8], [mix(ex, hx, 0.62) + s * 0.7, hy + 140, 11]]), 0.7, 12, 0.12);
  b.strich([[hx - 6, hy - 34, 5], [hx + 4 + s * 0.5, hy + 50, 5], [hx + s, hy + 154, 5]], SCHNUR, { lk });
  b.strich([[sx - 40, sy + 40, 5], [sx - 8, sy + 54, 5], [sx + 26, sy + 40, 5]], SCHNUR, { lk });
}

/** Stab mit zwei gezackten Papierbändern; `band` = Ausschlag der Bänder in Grad. */
function gohei(b: Blatt, fuss: P2, w: number, band: number): void {
  const A = kreuz(fuss, w);
  b.form(glied(G([[0, 0, 9], [0, -500, 10], [0, -960, 9]], A)), { f: maserung([hex('#8a5a3c'), HOLZ_D], Math.PI / 2, fuss, 5), rund: 8, ao: 0.4, win: 1.57 });
  b.form(glied(G([[-3, -968, 17], [3, -968, 17]], A)), { f: GOLD, rund: 12, glanz: 0.9 });
  for (const [x, v, lk] of [[-26, 0.7, 0.86], [28, 1, 1]] as const) {
    let p = A(x, -930), a = band * 0.5 * v + (x > 0 ? -5 : 5);
    for (let i = 0; i < 4; i++) {
      const K = kreuz(p, a), q = (i % 2 ? -1 : 1) * Math.sign(x) * 24;
      b.form(kurve(F([[-19, 0, 1], [19, 0, 1], [19 + q, 50, 1], [-19 + q, 50, 1]], K)), { f: mix3(hex('#fffaf0'), hex('#a79f90'), i % 2 ? 0.8 : 0), rund: 5, lk, ao: 0.45, win: 1.4 });
      p = K(q, 50);
      a += band * 0.3 * v;
    }
  }
  b.strich(G([[-40, -930, 6], [0, -938, 8], [42, -930, 6]], A), SCHNUR, { ao: 0.4 });
}

function kopf(b: Blatt, g: Gerippe): void {
  const K = g.kopf, f = stoff(SCHWARZ, 14, 8, K(440, 120));
  gesicht(b, K, { bart: 0, haar: SCHWARZ[0], haut: HAUT });
  b.strich(G([[500, 199, 4], [516, 198, 3]], K), hex('#a8433c'));
  // Haar: Scheitel, Pony und eine lange Strähne vor dem Ohr
  b.form(kurve(F([[514, 84], [516, 122, 1], [488, 126], [474, 134], [478, 190], [476, 252, 1], [454, 244], [446, 196], [426, 214], [392, 214], [374, 160], [384, 92], [428, 50], [480, 48]], K)), { f, rund: 30, ao: 0.45, win: 1.7, glanz: 0.35 });
  const zug: Gl[] = [[470, 62, 6], [410, 96, 9], [388, 160, 8]];
  b.wulst(glied(G(zug, K)), 0.7, 12, 0.14);
  b.strich(G([[492, 60, 5], [500, 90, 5]], K), GOLD, { glanz: 0.9 }).form(glied(G([[494, 74, 11], [500, 76, 11]], K)), { f: SCHNUR, rund: 8, ao: 0.3 });
}

const zeichne: Zeichner = (b, g) => {
  const h = g.h, fuss: P2 = [h.sx, -2], stab = kreuz(fuss, h.sw), fern = griff(g.fernArm.schulter, stab(-4, -420)), nah = griff(g.nahArm.schulter, stab(-4, -560));
  bein(b, g.fernBein, SCHUH, 0.55, 12);
  bein(b, g.nahBein, SCHUH, 1, 16);
  aermel(b, fern, WEISS_D, 0.7, h.aer * 0.8);
  hakama(b, g);
  gewand(b, g);
  zopf(b, g);
  kopf(b, g);
  gohei(b, fuss, h.sw, h.band);
  hand(b, fern.hand, strecke(fern.ellbogen, fern.hand), 0.85, 'faust', HAUT);
  arm(b, nah, { oben: WEISS, hand: HAUT }, 1, 4, 'faust');
  aermel(b, { ...nah, hand: [nah.hand[0] - 26, nah.hand[1] + 6] }, WEISS, 1, h.aer);
};

/** Ruhig: sie atmet, der Stab wiegt sich, Bänder, Ärmel und Zopf folgen verzögert. */
function ruht(t: number): Haltung {
  const a = welle(t, 1, 0.3), s = welle(t, 1, 0.1);
  return mitHand({ ...STAND, nx: -34, fx: 34, hx: 3 * welle(t, 1, 0.8), hy: 4 - 2 * a, dehn: 1 + 0.008 * a, neig: 1 + 0.4 * a, kopf: 4 + 2.5 * welle(t, 1, 0.62), heb: 2 * a, weh: 3.5 * welle(t, 1, 0.45), schw: 1.2 * welle(t, 1, 0.4), sx: 165, sw: 3 + 1.2 * s, band: 11 * welle(t, 1, 0.32) + 4 * welle(t, 2, 0.1), aer: 9 * welle(t, 1, 0.38) } as Haltung, [170, -556]);
}

export const priesterin: Stueck = {
  id: 'figuren/priesterin',
  bewegungen: { idle: bewegung({ frames: 24, fps: 8, haltung: ruht, zeichne, art: { faktor: MENSCH, feld: [-52, -124, 56, 14] } }) },
};
