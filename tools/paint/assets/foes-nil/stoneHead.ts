// Pharaonenkopf der Statue: Königskopftuch aus Stein mit Resten von Blau und Gold, strenges Gesicht, Kobra und Zeremonialbart. K: x zur Nase, y nach unten.
import { glied, hex, kurve, mix, mix3, type Pt } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, type Abb } from '../foes/rig';
import { block, furche, kante, sandstein, SPALT } from './stoneSkin';
import { GOLD, gold, LAPIS, LAPIS_D } from './tones';

/** Augen im Kopfkreuz: nah und fern. */
export const AUGEN = [{ u: 44, v: -22, l: 19, b: 7 }, { u: 96, v: -23, l: 11, b: 5 }];
/** Farbreste: Lapis, vom Sand halb abgeschliffen. */
const BEMALT = mix3(LAPIS, LAPIS_D, 0.25);

function tuch(b: Fellblatt, K: Abb): void {
  // Hinterer Flügel und Kuppel
  block(b, [[24, -148], [-60, -150], [-116, -116], [-150, -30], [-178, 78], [-188, 158, 1], [-60, 172, 1], [-24, 60], [10, -40]], { K, lk: 0.95, rund: 46, win: 1.4, rau: 0.3 });
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    b.strich(G([[mix(-40, -10, t), mix(-140, -60, t), 4], [mix(-112, -58, t), mix(-96, 10, t), 9], [mix(-176, -70, t), mix(60, 160, t), 9]], K), i % 2 ? BEMALT : mix3(GOLD, hex('#b88a50'), 0.3), { nur: true, ao: 0.4, aoR: 7, a: 0.85 });
    furche(b, [[mix(-36, -4, t), mix(-130, -50, t), 2], [mix(-104, -48, t), mix(-84, 22, t), 4], [mix(-172, -58, t), mix(74, 164, t), 3]], K, 0.7);
  }
}

function gesicht(b: Fellblatt, K: Abb, maul: number): void {
  const d = maul * 20;
  // Zeremonialbart
  b.form(kurve(F([[44, 118 + d, 1], [100, 112 + d, 1], [118, 232 + d, 1], [76, 246 + d, 1]], K)), { f: gold(3, K(0, 0)), rund: 18, ao: 0.7, aoR: 14, win: 1.4, glanz: 0.5 });
  for (const y of [146, 172, 198, 222]) b.wulst(glied(G([[54 + (y - 118) * 0.24, y + d, 4], [106 + (y - 118) * 0.1, y - 4 + d, 4]], K)), -1, 7, -0.35);
  // Kiefer klappt als eigener Block herunter
  block(b, [[-24, 54 + d * 0.5, 1], [100, 62 + d, 1], [114, 96 + d], [98, 132 + d], [30, 134 + d], [-20, 100 + d * 0.5]], { K, lk: 0.95, rund: 26, rau: 0.25 });
  if (d > 2) b.form(kurve(F([[10, 64, 1], [100, 64, 1], [98, 70 + d, 1], [14, 70 + d * 0.8, 1]], K)), { f: SPALT, rund: 6, ao: 0, lk: 0.3 });
  block(b, [[-30, -94], [60, -100], [104, -84], [110, -44], [106, -20], [130, 22, 1], [110, 34], [108, 56], [98, 74, 1], [40, 82], [-26, 72], [-44, 0]], { K, lk: 1, rund: 44, win: 0.5, hell: 0.06, rau: 0.2 });
  // Nasenrücken, Braue, Lippen, Wange
  b.wulst(glied(G([[98, -28, 9], [112, 4, 11], [120, 18, 8]], K)), 0.8, 11, 0.18).wulst(glied(G([[20, 20, 26], [60, 26, 22]], K)), 0.5, 22, 0.1);
  const fein = (p: Pt[], f: typeof SPALT, lk = 0.35) => b.feinform(kurve(F(p, K)), { f, rund: 7, ao: 0, lk }, 0.8);
  fein([[14, -20, 1], [42, -42], [74, -24, 1], [44, -6]], SPALT);
  fein([[84, -24, 1], [98, -38], [112, -24, 1], [98, -10]], SPALT);
  b.haar(G([[8, -40, 5], [44, -58, 10], [78, -40, 6]], K), BEMALT, BEMALT, { nk: 0.8, glanz: 0.3 });
  b.haar(G([[84, -44, 5], [100, -54, 8], [114, -40, 4]], K), BEMALT, BEMALT, { nk: 0.8 });
  b.haar(G([[12, -16, 5], [-18, -8, 7], [-34, -12, 3]], K), BEMALT, BEMALT, { nk: 0.5 });
  furche(b, [[62, 60, 3], [90, 64, 5], [114, 58, 3]], K, 1);
  b.wulst(glied(G([[74, 50, 5], [96, 50, 7], [106, 50, 4]], K)), 0.8, 7, 0.2);
  furche(b, [[62, 20, 3], [56, 40, 5], [64, 54, 2]], K, 0.6);
}

/** Vorderer Flügel des Tuchs, Stirnreif und Kobra liegen über dem Gesicht. */
function vorn(b: Fellblatt, K: Abb): void {
  block(b, [[-6, -60], [-40, -66], [-64, 0], [-70, 90], [-74, 206, 1], [6, 212, 1], [8, 110], [-14, 40], [-16, -10]], { K, lk: 1, rund: 22, win: 1.5, rau: 0.3 });
  for (let i = 0; i < 7; i++) b.strich(G([[-66, 2 + i * 31, 7], [-34, 8 + i * 31, 9], [0, 2 + i * 31, 7]], K), i % 2 ? mix3(GOLD, hex('#b88a50'), 0.3) : BEMALT, { nur: true, ao: 0.4, aoR: 6, a: 0.9 });
  block(b, [[-118, -66], [-96, -124], [-30, -164], [44, -158], [96, -124], [116, -82, 1], [60, -78], [-30, -66], [-112, -34]], { K, lk: 1, rund: 40, win: 0.3, rau: 0.25 });
  for (const t of [0, 0.25, 0.5, 0.75, 1]) b.strich(G([[mix(-84, 82, t), -84 - 12 * Math.sin(t * 3.1), 6], [mix(-66, 62, t), -124 - 14 * Math.sin(t * 3.1), 8], [mix(-34, 34, t), -156, 5]], K), t === 0.25 || t === 0.75 ? mix3(GOLD, hex('#b88a50'), 0.3) : BEMALT, { nur: true, ao: 0.4, aoR: 6, a: 0.85 });
  b.form(glied(G([[-116, -44, 13], [-30, -74, 16], [60, -84, 16], [118, -76, 12]], K)), { f: gold(5, K(0, 0)), rund: 14, ao: 0.7, aoR: 10, glanz: 0.7 });
  b.form(glied(G([[94, -84, 16], [118, -118, 20], [106, -160, 16], [132, -182, 12], [156, -168, 6]], K)), { f: gold(6, K(90, -90)), rund: 16, ao: 0.5, aoR: 9, glanz: 0.7 });
  b.form(glied(G([[114, -116, 9], [110, -132, 9]], K)), { f: LAPIS, rund: 7, ao: 0.4, aoR: 5, glanz: 0.8 });
  kante(b, [[-92, -122, 3], [-28, -162, 5], [44, -156, 4]], K);
}

export function kopf(b: Fellblatt, K: Abb, maul: number): void {
  tuch(b, K);
  b.form(glied(G([[-40, 60, 60], [0, 130, 64]], K)), { f: sandstein(K(0, 0), 0.9), rund: 40, lk: 0.7, ao: 0.5 });
  gesicht(b, K, maul);
  vorn(b, K);
}
