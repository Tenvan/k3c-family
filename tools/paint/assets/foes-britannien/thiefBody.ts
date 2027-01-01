// Wegelagerer aus dem Sherwood: Lodenkapuze mit langem Zipfel, Lederwams, Dolch im Gürtel, der pralle Sack auf dem Buckel. Einheiten: geduckt rund 760 hoch.
import { glied, hex, klemme, kurve, mix, mix3, zufall, type Gl, type Pt } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, kreuz, strecke, type Abb, type P2 } from '../foes/rig';
import type { Gerippe } from '../foes/skeleton';
import { stoff } from '../foes/tones';
import { blech, tuch } from '../foes-worlds/tones';
import { aermel, beinkleid, guertel, hand, type Aermel, type Beinkleid, type Handart } from './people';
import type { Diebhaltung } from './thiefMoves';
import { BLASS, BLASS_D, EISEN, EISEN_D, GOLD, GOLD_D, LEDER, LEDER_D, MESSING } from './tones';

export type Diebgerippe = Gerippe<Diebhaltung>;
const LODEN = hex('#4f8a3a'), LODEN_D = hex('#16301e'), LODEN_H = hex('#8cc058');
const SACK = hex('#c9a468'), SACK_D = hex('#654424');
const BEIN: Beinkleid = { hose: [hex('#9a7a50'), hex('#4a3424')], riemen: LEDER_D, schuh: [hex('#6e4528'), hex('#2a1812')], dick: 0.84, knoechel: 42 };
const ARM: Aermel = { ober: [hex('#d0bd94'), hex('#75603f')], unter: [hex('#d0bd94'), hex('#75603f')], stulpe: [LEDER, LEDER_D], riemen: LEDER_D, dick: 0.82 };
const FINGER: Handart = { haut: [BLASS, BLASS_D], gross: 1, lang: 1.35, kralle: hex('#5a4844') };
/** Länge des Dolchs ab der Faust. */
export const DOLCH = 205;

/** Kreuz des Sacks: auf dem Buckel oder frei am Boden. */
export function sackkreuz(g: Diebgerippe): Abb {
  const { h, brust: B } = g, ort: P2 = h.sack > 0.5 ? [h.lx, h.ly] : B(-168, 30), K = kreuz(ort, h.sack > 0.5 ? h.sw : h.bw * 0.55 + h.sw);
  return (x, y) => K(x * 1.2, y * 1.2);
}

/** Praller Sack, oben zugebunden; zwischen den Falten blitzen Münzen heraus. */
function sack(b: Fellblatt, g: Diebgerippe): void {
  const S = sackkreuz(g), m = S(0, 0), r = zufall(17);
  for (const [x, y, w] of [[34, -150, 0.3], [64, -142, 0.8], [10, -146, -0.3]]) b.form(kurve(F([[x - 20, y + 30], [x - 24, y - 6, 1], [x, y - 22], [x + 24, y - 4, 1], [x + 18, y + 30]], kreuzIn(S, w))), { f: tuch(SACK, SACK_D, 5, m), rund: 10, ao: 0.4, aoR: 8 });
  b.form(kurve(F([[8, -122], [70, -120], [98, -62], [134, 10], [120, 84], [50, 122], [-44, 118], [-116, 74], [-124, -4], [-82, -66], [-22, -96]], S)), { f: stoff(SACK, SACK_D, 46, 21, m), rund: 74, ao: 0.5, win: 1.4 });
  for (const p of [[[34, -110, 6], [70, -30, 12], [86, 50, 8]], [[20, -106, 6], [0, -20, 12], [-10, 70, 8]], [[10, -104, 5], [-58, -40, 11], [-84, 40, 7]]] as Gl[][]) b.wulst(glied(G(p, S)), -0.7, 12, -0.16);
  // Münzen beulen das Tuch aus
  for (const [x, y] of [[70, 62], [22, 86], [-38, 78], [94, 8], [-82, 36], [36, 30], [-20, 22]]) b.wulst(glied(G([[x, y, 15], [x + 5, y, 15]], S)), 0.9, 9, 0.12);
  // Flicken
  b.form(kurve(F([[-66, -12, 1], [-18, -24, 1], [-8, 26, 1], [-58, 36, 1]], S)), { f: tuch(hex('#8d4a34'), hex('#4a2420'), 7, m), rund: 6, ao: 0.3, aoR: 5, schnitt: true });
  b.strich(G([[4, -122, 11], [40, -112, 12], [74, -122, 11]], S), LEDER_D, { ao: 0.4, aoR: 7 });
  for (let i = 0; i < 4; i++) muenze(b, S(18 + i * 15 + r() * 6, -142 - r() * 16), 15, i);
}
const kreuzIn = (S: Abb, w: number): Abb => (x, y) => S(x + (y + 120) * -w * 0.3, y);

export function muenze(b: Fellblatt, [x, y]: P2, r: number, n: number): void {
  b.feinform(glied([[x - 1, y, r], [x + 1, y, r * (0.8 + 0.1 * (n % 3))]]), { f: mix3(GOLD, GOLD_D, 0.12 * (n % 3)), rund: 6, ao: 0.5, aoR: 5, glanz: 0.9 }, 0.9);
}

/** Dolch: Griff an der Hand, Klinge in Richtung w (Grad, 90 = nach vorn). */
function dolch(b: Fellblatt, h: P2, w: number): void {
  const K = kreuz(h, 180 - w), win = ((90 - w) * Math.PI) / 180;
  b.feinform(kurve(F([[-15, -36, 1], [-19, -90], [-14, -150], [2, -DOLCH, 1], [15, -148], [17, -90], [14, -36, 1]], K)), { f: blech(EISEN, EISEN_D, 9, h), rund: 9, ao: 0.4, aoR: 7, win, glanz: 1.2 }, 0.9);
  b.strich(G([[-9, -42, 3], [-11, -110, 3], [-2, -180, 1]], K), hex('#f0f4fa'), { glanz: 1.2 });
  b.strich(G([[0, -30, 9], [0, 30, 9]], K), LEDER_D);
  b.strich(G([[-34, -34, 7], [34, -34, 7]], K), MESSING, { glanz: 0.9, ao: 0.4, aoR: 6 });
  b.form(glied(G([[-3, 36, 12], [3, 36, 12]], K)), { f: MESSING, rund: 8, glanz: 0.9, ao: 0.4, aoR: 6 });
}

/** Wams aus Leder mit Nesteln, darunter der ausgefranste Saum des Hemds. */
function wams(b: Fellblatt, g: Diebgerippe): void {
  const { brust: B, becken: P, h } = g, sw = (-h.schw * Math.PI) / 180, H = (x: number, l: number): P2 => {
    const [a, c] = P(x, 20);
    return [a + Math.sin(sw) * l + x * 0.1, c + Math.cos(sw) * l];
  };
  b.form(kurve([P(-66, -20), H(-76, 60), [...H(-84, 128), 1], H(-50, 110), [...H(-34, 140), 1], H(-8, 112), [...H(14, 142), 1], H(36, 108), [...H(70, 126), 1], H(78, 50), P(72, -20)] as Pt[]), { f: stoff(LEDER, LEDER_D, 34, 24, P(0, 0)), rund: 30, ao: 0.5, win: 1.5 });
  b.form(kurve([...F([[20, -96], [66, -78], [84, -16], [74, 60]], B), ...F([[72, -50], [76, 20], [20, 40], [-44, 38], [-72, 10], [-76, -50]], P), ...F([[-76, 50], [-82, -30], [-52, -92]], B)]), { f: stoff(LEDER, LEDER_D, 44, 11, B(0, 0)), rund: 54, ao: 0.5, win: 1.3 });
  b.wulst(glied(G([[-50, 20, 18], [-54, 110, 16]], B)), 0.5, 18, 0.1).wulst(glied(G([[-30, 130, 7], [30, 118, 8], [72, 96, 6]], B)), -0.8, 9, -0.2).wulst(glied(G([[-40, 90, 6], [20, 80, 7], [70, 60, 5]], B)), -0.6, 9, -0.16);
  for (let i = 0; i < 4; i++) b.strich(G([[44, -30 + i * 34, 4], [72, -22 + i * 34, 4]], B), hex('#d8b98a'), { ao: 0.3, aoR: 4, nur: true });
  guertel(b, P, [-78, 78], -14, 17, [LEDER_D, hex('#1a0e0a')], MESSING);
}

/** Geldbeutel und, solange er ihn nicht zieht, der Dolch in der Scheide. */
function gehaenge(b: Fellblatt, g: Diebgerippe): void {
  const { becken: P, h } = g, S = kreuz(P(-16, 0), h.pw * 0.3 + 24 - h.schw * 0.5), Q = kreuz(P(46, 4), -h.schw * 0.7 - 6);
  b.form(kurve(F([[-15, -6, 1], [15, -6, 1], [12, 96], [0, 128, 1], [-12, 96]], S)), { f: stoff(hex('#4a2a1c'), hex('#1c100c'), 20, 31, S(0, 0)), rund: 11, ao: 0.6, aoR: 9 });
  b.strich(G([[-13, 88, 6], [13, 88, 6]], S), MESSING, { glanz: 0.8 });
  if (h.klinge < 0.5) {
    b.strich(G([[-26, -12, 7], [26, -12, 7]], S), MESSING, { glanz: 0.9, ao: 0.5, aoR: 6 }).strich(G([[0, -18, 9], [0, -62, 9]], S), hex('#2a1812'));
    b.form(glied(G([[-3, -70, 12], [3, -70, 12]], S)), { f: MESSING, rund: 8, glanz: 0.9, ao: 0.4, aoR: 6 });
  }
  b.form(kurve(F([[-12, 2], [12, 2], [30, 42], [20, 68], [-18, 68], [-30, 42]], Q)), { f: stoff(hex('#a5532c'), hex('#4e2416'), 20, 33, Q(0, 0)), rund: 20, ao: 0.6, aoR: 9 });
  b.strich(G([[-14, 8, 5], [14, 8, 5]], Q), GOLD, { glanz: 0.6 });
}

/** Augen im Kopfkreuz: nah und fern. */
export const AUGEN = [{ u: 44, v: 4, l: 15 }, { u: 84, v: 2, l: 10 }];

/** Gesicht im Schatten: nur Nase, Kinn und ein schiefes Grinsen fangen Licht. */
function gesicht(b: Fellblatt, K: Abb): void {
  const f = stoff(BLASS, BLASS_D, 26, 31, K(0, 0));
  b.form(kurve(F([[10, -70], [78, -64], [104, -20], [98, 50], [70, 92], [10, 84], [-20, 10]], K)), { f: hex('#150c16'), rund: 20, ao: 0, lk: 0.4 });
  b.feinform(kurve(F([[40, 52], [70, 46], [98, 50], [100, 70], [112, 92], [92, 108], [60, 102], [36, 80]], K)), { f, rund: 16, ao: 0.2, lk: 0.9 }, 0.8);
  // Lange, spitze Nase
  b.feinform(kurve(F([[72, 2], [90, 0], [118, 26], [136, 46, 1], [112, 50], [84, 44], [72, 28]], K)), { f, rund: 11, ao: 0.4, aoR: 7 }, 0.85);
  b.haar(G([[62, 74, 2], [84, 76, 4.5], [104, 68, 2]], K), hex('#2a1418'), hex('#2a1418'), { fein: 0.9 });
  b.haar(G([[88, 73, 2.5], [90, 80, 1]], K), hex('#e8d8b0'), hex('#e8d8b0'), { fein: 0.9 });
}

/** Zipfel der Kapuze, weht nach hinten. */
function zipfel(b: Fellblatt, K: Abb, h: Diebhaltung, f: ReturnType<typeof tuch>): void {
  const w = (d: number) => ((h.weh * d - 8) * Math.PI) / 180, p: Gl[] = [[-40, -92, 52]];
  let [x, y] = [-98, -112];
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 2 + 1.15 - i * 0.34 + w(0.9 + i * 0.25) - (h.kw * Math.PI) / 180;
    p.push([x, y, [44, 32, 22, 7][i]]);
    x += Math.cos(a) * 66;
    y += Math.sin(a) * 66;
  }
  b.form(glied(G(p, K)), { f, rund: 20, ao: 0.5, aoR: 18, win: 2 });
  b.haar(G(p.slice(1).map(([a, c, d]) => [a + d * 0.3, c - d * 0.5, d * 0.16] as Gl), K), LODEN_H, LODEN_H, { nk: 0.5, deck: 0.7 });
}

function kapuze(b: Fellblatt, g: Diebgerippe): void {
  const { kopf: K, h } = g, f = tuch(LODEN, LODEN_D, 51, K(0, 0));
  zipfel(b, K, h, f);
  b.form(kurve(F([[20, -80], [90, -70], [104, 0], [70, 96], [-20, 100], [-60, 20]], K)), { f: LODEN_D, rund: 20, ao: 0.3, lk: 0.4 });
  gesicht(b, K);
  // Die Kapuze ragt weit über die Stirn und läuft unten in den Kragen
  b.form(kurve(F([[146, -22, 1], [112, -84], [52, -132], [-30, -158], [-96, -128], [-122, -40], [-98, 64], [-70, 116], [-6, 128], [44, 112, 1], [22, 70], [12, 10], [34, -36], [78, -52]], K)), { f, rund: 54, ao: 0.6, win: (x, y) => 1.2 + (y - K(0, 0)[1]) / 260 + (x - K(0, 0)[0]) / 500 });
  b.wulst(glied(G([[-20, -96, 9], [-52, -20, 13], [-34, 70, 10]], K)), -0.8, 13, -0.2).wulst(glied(G([[30, -110, 9], [-8, -40, 12], [-4, 60, 9]], K)), 0.7, 13, 0.14);
  b.haar(G([[144, -22, 5], [84, -48, 7], [34, -34, 7], [13, 12, 7], [24, 70, 6], [44, 110, 4]], K), LODEN_H, LODEN, { nk: 0.7 });
}

/** Schulterkragen mit gezacktem Rand. */
function kragen(b: Fellblatt, g: Diebgerippe): void {
  const { brust: B, h } = g, n = 7, rand: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), x = mix(96, -112, t), y = mix(-44, 6, Math.sin(Math.PI * t) ** 0.7) + 12 * t - h.weh * 0.3 * t;
    rand.push([...B(x, y + 30), 1], [...B(x - 15, y), 1]);
  }
  b.form(kurve([...F([[-54, -128], [20, -140], [74, -116]], B), ...rand] as Pt[], true, 5), { f: tuch(LODEN, LODEN_D, 53, B(0, 0)), rund: 32, ao: 0.6, win: 1.4 });
  for (const [x, y, u, v] of [[-50, -100, -70, -10], [10, -110, 0, 0], [54, -100, 66, -30]]) b.wulst(glied(G([[x, y, 7], [u, v, 11]], B)), -0.7, 11, -0.2);
}

export function male(b: Fellblatt, g: Diebgerippe): void {
  const { h, brust: B } = g, wN = strecke(g.armN.ellbogen, g.armN.hand), wF = strecke(g.armF.ellbogen, g.armF.hand), amRuecken = h.sack < 0.5;
  if (!amRuecken) sack(b, g);
  aermel(b, g.armF, ARM, 0.62, 3);
  beinkleid(b, g.beinF, BEIN, 0.6, 12);
  if (amRuecken) sack(b, g);
  beinkleid(b, g.beinN, BEIN, 1, 16);
  wams(b, g);
  gehaenge(b, g);
  kragen(b, g);
  if (amRuecken) {
    // Die Schnur läuft vom Sack über die Schulter in die Faust
    const [sx, sy] = sackkreuz(g)(40, -116), [vx, vy] = g.armF.hand;
    b.strich([[sx, sy, 7], [...B(-10, -126), 7], [...B(50, -92), 7], [vx, vy, 7]], hex('#a5814e'), { ao: 0.45, aoR: 7 });
  }
  kapuze(b, g);
  hand(b, g.armF.hand, wF, { ...FINGER, lang: 1 }, 0.85, amRuecken);
  if (h.klinge > 0.5) dolch(b, g.armN.hand, h.kwi);
  aermel(b, g.armN, ARM, 1, 4);
  hand(b, g.armN.hand, wN + (klemme(1 - h.klinge) * h.nw * Math.PI) / 180, FINGER, 1, h.klinge > 0.5);
}
