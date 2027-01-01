// Tengu: helle Bergmönch-Tracht mit roten Bommeln, ockerfarbene Pluderhose, hohe Stegsandalen und angelegte Rabenflügel. Haltung und Pfeil teilt er mit dem Goblin-Schützen.
import { glied, hex, klemme, kurve, mix, mix3, zufall, type Gl } from '../../core';
import { MASS, type Schuetzengerippe } from '../foes/archerBody';
import { enden, pfeil } from '../foes/archerBow';
import type { Fellblatt } from '../foes/fur';
import { F, G, kreuz, strecke, type Abb, type P2 } from '../foes/rig';
import { stoff } from '../foes/tones';
import { hand } from '../foes-mine/zombieLimbs';
import { aermel, hosenbein, schuh } from './gear';
import { kopf } from './tenguHead';
import { GOLD, LACK, LACK_D, ROT, ROT_D, ROT_H, STROH, STROH_D, tuch } from './tones';

const KUTTE = hex('#ddd3bd');
const KUTTE_D = hex('#7a6c62');
const HOSE = hex('#b27a34');
const HOSE_D = hex('#4e2c16');
const FEDER = hex('#262433');
const FEDER_D = hex('#0a0910');
const FEDER_H = hex('#6c6f9c');
const haut = (o: P2) => stoff(hex('#c8382a'), hex('#5c1014'), 24, 5, o);

/** Angelegter Rabenflügel: Handgelenk über der Schulter, Schwingen hängen hinter dem Rücken; `auf` fächert sie. */
function fluegel(b: Fellblatt, g: Schuetzengerippe, nah: boolean): void {
  const { brust: B, h } = g, liegt = klemme((-h.bw - 30) / 40), auf = klemme((h.schw - 14) / 26, 0, 1) * 0.5 + klemme(-h.weh / 40, 0, 0.5) + liegt * 0.3, o = B(nah ? -74 : -34, -82), W0 = kreuz(o, h.bw * 0.7 + 7 + h.schw * 0.5 + (nah ? 0 : -9)), lk = nah ? 0.9 : 0.58, r = zufall(nah ? 21 : 22);
  const W: Abb = (x, y) => {
    const p = W0(x, y);
    return [p[0], Math.min(-10, p[1])];
  }, feder = (wx: number, wy: number, w: number, l: number, d: number, k: number) => {
    const c = Math.sin(w), s = Math.cos(w), p = (t: number, q: number): Gl => [wx - c * l * t - s * q, wy + s * l * t - c * q, 0], dick = ([x, y]: Gl, q: number): Gl => [x, y, q];
    b.haar(G([dick(p(0, 0), d * 0.6), dick(p(0.45, 5), d), dick(p(0.82, 2), d * 0.86), dick(p(1, -6), 1)], W), mix3(FEDER_D, FEDER, k), mix3(FEDER, FEDER_H, k * 0.55), { lk, nk: 0.8, glanz: 0.5 });
    b.haar(G([dick(p(0.1, 0), 1.6), dick(p(0.9, 1), 1.2)], W), FEDER_H, FEDER_D, { lk, fein: 0.6, deck: 0.6 });
  };
  // Handschwingen, Armschwingen, Decken – von hinten nach vorn
  for (let i = 0; i < 8; i++) feder(-86 + i * 4, -118 + i * 12, 0.34 + 0.05 * (7 - i) + auf * (0.95 - i * 0.1), 520 - i * 20, 24, 0.2 + 0.5 * r());
  for (let i = 0; i < 7; i++) feder(-82 + i * 14, -96 + i * 16, 0.3 - i * 0.03 + auf * (0.55 - i * 0.06), 340 - i * 12, 24, 0.3 + 0.6 * r());
  for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) feder(-88 + i * 18 - j * 2, -120 + i * 14 + (2 - j) * 52 - 40, 0.28 - i * 0.04 + auf * 0.3, 130 - j * 16, 20, 0.35 + 0.65 * r());
  b.form(glied(G([[16, 8, 22], [-30, -70, 27], [-76, -136, 24], [-98, -150, 13]], W)), { f: (x, y) => mix3(FEDER, FEDER_H, 0.18 + 0.16 * Math.sin(x * 0.11 + y * 0.07)), rund: 22, lk, ao: 0.6, aoR: 12, glanz: 0.5 });
  for (let i = 0; i < 9; i++) feder(8 - i * 12, -6 - i * 17, 0.5 + 0.3 * r(), 50 + 14 * r(), 12, 0.5 + 0.5 * r());
}

/** Langbogen (Yumi): schwarzer Lack, mit rotem Rattan umwickelt, der obere Wurfarm schlägt zurück. */
function yumi(b: Fellblatt, A: Abb, zug: number, w: number): void {
  const z = zug / 290, [[tx, to], [, tu]] = enden(zug);
  const W: Gl[] = [[tx - 10, to - 26, 5], [tx + 6, to, 8], [tx * 0.5, to * 0.84, 11], [10 - 24 * z, to * 0.6, 13], [26 - 10 * z, to * 0.36, 14], [10, to * 0.16, 14], [0, 0, 15], [8, tu * 0.24, 14], [22 - 8 * z, tu * 0.48, 13], [-2 - 22 * z, tu * 0.72, 11], [tx * 0.6, tu * 0.9, 9], [tx + 4, tu, 7], [tx - 12, tu + 20, 4]];
  b.form(glied(G(W, A)), { f: (x, y) => mix3(LACK, LACK_D, 0.5 + 0.4 * Math.sin(x * 0.05 + y * 0.03)), rund: 10, lk: 0.95, ao: 0.4, win: ((90 + w) * Math.PI) / 180, glanz: 1.2 });
  for (const i of [1, 2, 3, 4, 7, 8, 9, 10]) b.strich(G([[W[i][0] - W[i][2] - 2, W[i][1], 6], [W[i][0] + W[i][2] + 2, W[i][1], 6]], A), ROT, { lk: 0.95, ao: 0.3, aoR: 4 });
  for (const i of [3, 8]) b.strich(G([[W[i][0] - 15, W[i][1] + 15, 3], [W[i][0] + 15, W[i][1] + 15, 3]], A), GOLD, { lk: 0.95, glanz: 0.8 });
  b.form(glied(G([[0, -40, 18], [0, 34, 18]], A)), { f: tuch(ROT, ROT_D, 9, A(0, 0)), rund: 10, lk: 0.95, ao: 0.4, aoR: 6 });
}

/** Köcher am Gürtel mit Rabenfedern; liegt der Tengu, liegt er flach. */
function koecher(b: Fellblatt, g: Schuetzengerippe): void {
  const ko = g.becken(-70, 0), Q = kreuz([ko[0], Math.min(ko[1], -50)], mix(-34, -86, klemme((-g.h.bw - 40) / 40)) + g.h.pw), r = zufall(3);
  for (let i = 0; i < 5; i++) {
    const x = -18 + i * 9, l = 64 + r() * 30;
    b.strich(G([[x, -90, 3.5], [x * 1.4, -90 - l, 3.5]], Q), STROH);
    b.haar(G([[x * 1.3, -96 - l * 0.4, 6], [x * 1.4, -100 - l * 0.8, 11], [x * 1.5, -116 - l, 2]], Q), i % 2 ? FEDER_H : ROT, i % 2 ? FEDER : ROT_H, { nk: 0.6 });
  }
  b.form(kurve(F([[-28, -104, 1], [28, -104, 1], [26, 60], [14, 92], [-16, 92], [-26, 60]], Q)), { f: tuch(LACK, LACK_D, 6, Q(0, 0)), rund: 20, ao: 0.5, glanz: 0.9 });
  for (const y of [-92, -20, 56]) b.strich(G([[-29, y, 6], [0, y + 4, 7], [28, y, 6]], Q), GOLD, { ao: 0.4, aoR: 5, glanz: 0.7 });
}

/** Kutte mit Kreuzkragen, Schärpe (Yuigesa) mit roten Bommeln. */
function rumpf(b: Fellblatt, g: Schuetzengerippe): void {
  const { brust: B, becken: P } = g;
  b.form(kurve([...F([[30, -122], [86, -98], [112, -26], [96, 74]], B), ...F([[88, -80], [86, -6], [56, 44], [-56, 44], [-88, 0], [-80, -80]], P), ...F([[-98, 60], [-104, -20], [-80, -104]], B)]), { f: tuch(KUTTE, KUTTE_D, 11, B(0, 0)), rund: 58, ao: 0.5, win: 1.3 });
  b.wulst(glied(G([[-52, -60, 9], [-40, 70, 14]], B)), -0.9, 14, -0.24).wulst(glied(G([[-14, -60, 9], [-6, 90, 13]], B)), 0.8, 14, 0.12);
  b.form(glied(G([[62, -112, 14], [74, -40, 15], [40, 76, 14]], B)), { f: tuch(HOSE, HOSE_D, 12, B(0, 0)), rund: 10, ao: 0.4, aoR: 7 });
  b.form(glied(G([[-4, -122, 15], [44, -46, 17], [86, 54, 14]], B)), { f: tuch(HOSE, HOSE_D, 13, B(0, 0)), rund: 11, ao: 0.5, aoR: 8 });
  b.strich(G([[-44, -116, 7], [-6, -20, 8], [26, 96, 7]], B), LACK, { ao: 0.4, aoR: 6 });
  for (const [x, y, d] of [[-32, -78, 22], [-4, -14, 23], [20, 56, 22], [72, -66, 19], [66, 14, 19]]) bommel(b, B(x, y), d);
}

/** Flauschige rote Bommel. */
function bommel(b: Fellblatt, [x, y]: P2, d: number): void {
  const r = zufall(Math.round(d * 7 + 3));
  b.form(glied([[x - 1, y, d * 0.86], [x + 1, y, d * 0.86]]), { f: mix3(ROT, ROT_D, 0.2), rund: d * 0.8, ao: 0.6, aoR: 10 });
  for (let i = 0; i < 16; i++) {
    const w = (i / 16) * 6.283 + r() * 0.3, s = Math.cos(w), c = Math.sin(w);
    b.haar([[x + s * d * 0.3, y + c * d * 0.3, 4], [x + s * d * (1 + r() * 0.22), y + c * d * (1 + r() * 0.22), 1]], ROT, mix3(ROT, ROT_H, klemme(0.5 - c * 0.6)), { nk: 0.8 });
  }
}

/** Schöße der Kutte, Strohseil und das Fell, auf dem der Bergmönch rastet. */
function schurz(b: Fellblatt, g: Schuetzengerippe): void {
  const { becken: P, h } = g, w = (-h.schw * 0.7 * Math.PI) / 180, H = (x: number, l: number): P2 => {
    const [a, c] = P(x, -4);
    return [a + Math.sin(w) * l + x * 0.18 * (l / 150), Math.min(-10, c + Math.cos(w) * l + h.weh * 0.05 * x * (l / 190))];
  };
  b.form(kurve([P(-88, -30), H(-98, 80), [...H(-100, 138), 1], H(-50, 150), [...H(-4, 132), 1], H(40, 150), [...H(100, 128), 1], H(96, 60), P(88, -30)]), { f: tuch(KUTTE, KUTTE_D, 24, P(0, 0)), rund: 28, ao: 0.5, win: 1.6 });
  for (const [x, s] of [[-58, -1], [-28, 0.8], [6, -1], [52, 0.8]]) b.wulst(glied([[...H(x, 10), 7], [...H(x + 4, 130), 12]]), s, 13, s < 0 ? -0.22 : 0.1);
  for (const d of [0, 9]) b.form(glied(G([[-88, -32 + d, 9], [0, -16 + d, 10], [90, -34 + d, 9]], P)), { f: tuch(STROH, STROH_D, 5 + d, P(0, 0)), rund: 8, ao: 0.6, aoR: 8 });
  const [x, y] = P(56, -14);
  for (const q of [-8, 10]) b.haar([[x + q * 0.4, y, 8], [x + q + Math.sin(w) * 70, Math.min(-8, y + 70), 7], [x + q * 1.4 + Math.sin(w) * 130, Math.min(-6, y + 124), 2]], STROH_D, STROH, { nk: 0.7 });
}

export function male(b: Fellblatt, g: Schuetzengerippe): void {
  const { h, kopf: K } = g, an = h.bogen > 0.5, wF = strecke(g.armF.ellbogen, g.armF.hand), wN = strecke(g.armN.ellbogen, g.armN.hand), weh = h.schw * 1.4 + h.weh;
  const hose = { weit: 72, hell: HOSE, dunkel: HOSE_D, wickel: KUTTE, band: ROT }, fuss = { k: MASS.knoechel, socke: KUTTE, riemen: ROT, zahn: 24, lang: 0.92 };
  fluegel(b, g, false);
  schuh(b, g.beinF, { ...fuss, lk: 0.6, seed: 12 });
  hosenbein(b, g.beinF, { ...hose, lk: 0.6, seed: 13 });
  yumi(b, g.bogenkreuz, g.fest ? h.zug : 0, h.bo);
  aermel(b, g.armF, { lk: 0.72, seed: 3, breit: 50, hell: KUTTE, dunkel: KUTTE_D, hang: 66, weh, wickel: LACK, band: GOLD, saum: ROT });
  hand(b, g.armF.hand, wF, 0.8, an ? 1 : 0, haut(g.armF.hand));
  koecher(b, g);
  schuh(b, g.beinN, { ...fuss, lk: 1, seed: 16 });
  hosenbein(b, g.beinN, { ...hose, lk: 1, seed: 17 });
  rumpf(b, g);
  schurz(b, g);
  fluegel(b, g, true);
  kopf(b, K, h.maul, 20 + h.schw + h.weh * 0.8 - h.zipf * 0.4);
  if (h.pfeil > 0.5) pfeil(b, kreuz(g.armN.hand, h.nock > 0.5 ? h.bo : h.pw2));
  aermel(b, g.armN, { lk: 1, seed: 4, breit: 54, hell: KUTTE, dunkel: KUTTE_D, hang: 76, weh, wickel: LACK, band: GOLD, saum: ROT });
  hand(b, g.armN.hand, wN, 1, klemme(h.nock + h.pfeil) > 0.2 ? 1 : 0, haut(g.armN.hand));
}
