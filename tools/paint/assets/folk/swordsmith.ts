// Schwertschmied des Einsiedlers: alter Meister mit grauem Haarknoten, rotem Stirnband und Lederschürze; er putzt eine Klinge und prüft ihren Glanz.
import { type Blatt, glied, hex, klemme, kurve, mix3, type RGB, type Stueck } from '../../core';
import { falten, GOLD, HAUT, HAUT_D, type Paar, riemen, stoff } from './cloth';
import { bewegung, MENSCH, type Zeichner } from './figure';
import { welle } from './gait';
import { gesicht } from './head';
import { arm, bein, hand } from './limbs';
import { F, G, griff, mitHand, STAND, strecke, type Gerippe, type Haltung, type P2 } from './pose';
import { stielkreuz } from './workTools';

const KITTEL: Paar = [hex('#6f6c92'), hex('#343350')];
const KITTEL_D: Paar = [hex('#514f70'), hex('#28283e')];
const HOSE: Paar = [hex('#45434f'), hex('#24232c')];
const SCHURZ: Paar = [hex('#8a5834'), hex('#452a1c')];
const BAND: Paar = [hex('#c43a30'), hex('#6a1e1e')];
const GRAU: RGB = hex('#a7a29a');
const ALT: RGB = hex('#c98f69');
const BEINE = { hose: HOSE, stiefel: hex('#3a322e'), stulpe: hex('#8d8574'), schaft: 0.3, dick: 1.1 };
const NACKT: Paar = [ALT, HAUT_D];
const KLINGE = 372;

/** Klinge mit Schneide und Glanzlicht bei `licht` (0 Stichblatt, 1 Spitze). */
function katana(b: Blatt, h: P2, w: number, licht: number): void {
  const A = stielkreuz(h, w), bg = (v: number) => -((v / KLINGE) ** 2) * 30, win = ((90 - w) * Math.PI) / 180;
  const vorn = [0, 0.35, 0.7, 0.94].map((q) => [13 + bg(q * KLINGE), -34 - q * KLINGE] as [number, number]), hinten = [0.9, 0.6, 0.3, 0].map((q) => [-12 + bg(q * KLINGE), -34 - q * KLINGE] as [number, number]);
  b.form(kurve(F([...vorn, [-8 + bg(KLINGE), -40 - KLINGE, 1], ...hinten], A)), { f: stoff([hex('#cfd8de'), hex('#8792a0')], 40, 3, h), rund: 9, ao: 0.4, aoR: 8, glanz: 1, win });
  b.strich(G([[9, -44, 3.4], [9 + bg(KLINGE * 0.5), -34 - KLINGE * 0.5, 3.4], [6 + bg(KLINGE * 0.94), -34 - KLINGE * 0.92, 2]], A), hex('#f6f9fa'), { glanz: 1 });
  const q = klemme(licht), v = q * KLINGE;
  if (q > 0.03 && q < 0.97) b.strich(G([[1 + bg(v), -34 - v - 26, 4], [1 + bg(v), -34 - v, 11], [1 + bg(v), -34 - v + 26, 4]], A), hex('#ffffff'), { glanz: 1.4 });
  b.form(glied(G([[0, 96, 11], [0, -26, 11]], A)), { f: hex('#26304a'), rund: 8, ao: 0.4 });
  for (const y of [84, 58, 32]) b.strich(G([[-7, y, 3.4], [7, y - 12, 3.4]], A), hex('#cfc4a6'));
  b.form(glied(G([[-26, -32, 8], [26, -32, 8]], A)), { f: GOLD, rund: 7, ao: 0.45, glanz: 0.9 });
}

/** Kittel mit Kreuzkragen, Schurz vom Bauch bis unter die Knie, breiter Gürtel. */
function kleid(b: Blatt, g: Gerippe): void {
  const S = g.schoss, R = g.rumpf, o = R(430, 480);
  b.form(kurve(F([[370, 250], [472, 244], [526, 316], [532, 430], [528, 520], [544, 620], [552, 700], [430, 716], [314, 702], [318, 610], [332, 520], [330, 410], [338, 304]], S)), { f: stoff(KITTEL, 60, 5, o), rund: 70, win: 1.5 });
  falten(b, [[[372, 330, 13], [384, 490, 13]], [[362, 548, 8], [340, 690, 14]], [[396, 552, 8], [384, 700, 12]], [[470, 330, 8], [446, 470, 10]]], S, 0.8, 13);
  b.strich(G([[446, 240, 13], [494, 308, 14], [508, 400, 12]], R), hex('#ded6c2'), { ao: 0.35, aoR: 7 }).strich(G([[424, 244, 11], [470, 330, 12], [486, 450, 11]], R), hex('#2d2c44'), { ao: 0.35, aoR: 7 });
  b.form(kurve(F([[420, 500, 1], [534, 494, 1], [556, 640], [566, 786, 1], [494, 806], [410, 788, 1], [404, 640]], S)), { f: stoff(SCHURZ, 60, 14, o), rund: 38, ao: 0.5, win: 1.5, glanz: 0.25 });
  falten(b, [[[440, 550, 7], [432, 780, 13]], [[484, 556, 7], [488, 792, 13]], [[522, 550, 6], [544, 780, 10]]], S, 0.7, 12);
  riemen(b, [[330, 512, 20], [430, 528, 21], [532, 508, 20]], S, hex('#7a2f2a'));
  b.strich(G([[330, 520, 5], [430, 536, 5], [532, 516, 5]], S), hex('#c9a25a'));
}

function kopf(b: Blatt, g: Gerippe): void {
  const K = g.kopf, w = g.h.weh, m = K(440, 90), f = stoff([mix3(GRAU, [1, 1, 1], 0.2), mix3(GRAU, [0, 0, 0], 0.45)], 14, 5, m);
  gesicht(b, K, { bart: 0.5, haar: GRAU, haut: ALT });
  // Kinnbart, Haar und Knoten
  b.form(kurve(F([[508, 212], [506, 262], [488, 306, 1], [470, 266], [470, 230]], K)), { f, rund: 13, ao: 0.35, win: 1.5 });
  b.form(kurve(F([[506, 70], [512, 100], [470, 116], [456, 150], [448, 200], [420, 214], [390, 200], [378, 146], [388, 92], [430, 56], [474, 50]], K)), { f, rund: 28, ao: 0.4, win: 1.8 });
  b.form(glied(G([[418, 62, 14], [396, 34, 24], [382, 26, 20]], K)), { f, rund: 18, ao: 0.45, win: 2.4 }).strich(G([[402, 60, 7], [430, 50, 7]], K), hex('#7a2f2a'), { ao: 0.3 });
  b.form(glied(G([[456, 152, 12], [454, 172, 9]], K)), { f: ALT, rund: 8, ao: 0.3 });
  // Stirnband mit zwei wehenden Enden
  const enden: [number, number][] = [[30, 0.6], [4, 1]];
  for (const [y, k] of enden) b.form(glied(G([[388, 118, 9], [350 - w * k, 128 + y - w * 1.4 * k, 12], [306 - w * 1.6 * k, 150 + y * 1.7 - w * 2.6 * k, 9]], K)), { f: stoff(BAND, 24, 6, m), rund: 9, lk: 0.7 + 0.3 * k, ao: 0.4 });
  b.strich(G([[384, 116, 13], [450, 112, 14], [514, 96, 13]], K), BAND[0], { rund: 10, ao: 0.4, aoR: 6 });
}

const AERMEL = { oben: KITTEL, unten: NACKT, bund: hex('#ded6c2'), dick: 1.08, hand: ALT };
const FERN = { oben: KITTEL_D, unten: [HAUT_D, mix3(HAUT_D, [0, 0, 0], 0.35)] as Paar, dick: 1.04 };

const zeichne: Zeichner = (b, g) => {
  const h = g.h, K = stielkreuz(g.nahArm.hand, h.wz), fern = griff(g.fernArm.schulter, K(-2, -h.tuch));
  bein(b, g.fernBein, BEINE, 0.55, 12);
  arm(b, fern, FERN, 0.66, 3, 'keine');
  bein(b, g.nahBein, BEINE, 1, 16);
  kleid(b, g);
  kopf(b, g);
  katana(b, g.nahArm.hand, h.wz, h.licht);
  // Tuch in der fernen Hand, um die Klinge gelegt
  b.form(kurve(F([[-34, -h.tuch - 30], [22, -h.tuch - 34], [34, -h.tuch + 8], [26, -h.tuch + 58], [2, -h.tuch + 74, 1], [-18, -h.tuch + 34], [-38, -h.tuch + 14]], K)), { f: stoff([hex('#efe6d2'), hex('#b5aa92')], 24, 6, K(0, -h.tuch)), rund: 15, ao: 0.5 });
  hand(b, fern.hand, strecke(fern.ellbogen, fern.hand), 0.85, 'faust', mix3(HAUT, HAUT_D, 0.35));
  arm(b, g.nahArm, AERMEL, 1, 4);
};

/** Streicht einmal je Umlauf mit dem Tuch die Klinge hinauf, kippt sie und lässt das Licht an ihr entlanglaufen. */
function putzt(t: number): Haltung {
  const a = welle(t, 1, 0.3), hin = t < 0.5 ? 0.5 - 0.5 * Math.cos((t / 0.5) * Math.PI) : 0.5 + 0.5 * Math.cos(((t - 0.5) / 0.5) * Math.PI), kipp = klemme((t - 0.45) / 0.25) * klemme((1 - t) / 0.25);
  return mitHand({ ...STAND, nx: -62, fx: 58, hx: 3 * welle(t, 1, 0.8), hy: 8 - 2 * a, dehn: 1 + 0.008 * a, neig: 3 + 0.5 * a, rund: 9, kopf: 9 - 5 * kipp, vor: 6, heb: 2 * a, wz: 138 + 9 * kipp, tuch: 84 + 150 * hin, licht: klemme((t - 0.5) / 0.42), weh: 4 * welle(t, 1, 0.5) + 2 * welle(t, 2, 0.2), schw: welle(t, 1, 0.45) } as Haltung, [98, -508 - 3 * a - 10 * kipp]);
}

export const schwertschmied: Stueck = {
  id: 'figuren/schwertschmied',
  bewegungen: { idle: bewegung({ frames: 24, fps: 8, haltung: putzt, zeichne, art: { faktor: MENSCH, feld: [-52, -124, 66, 14] } }) },
};
