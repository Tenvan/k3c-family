// Was der Sachse trägt: breite Bartaxt, bemalter Rundschild auf dem Rücken, Nasenhelm mit Messingspangen über dem geflochtenen Bart.
import { fbm, glatt, glied, hex, klemme, kurve, mix, mix3, zufall, type Gl, type Pt, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, kreuz, type Abb, type P2 } from '../foes/rig';
import { stoff } from '../foes/tones';
import { blech } from '../foes-worlds/tones';
import { BLASS, BLASS_D, EISEN, EISEN_D, LEDER, LEDER_D, MESSING, MESSING_D } from './tones';

const ESCHE = hex('#a87a48'), ESCHE_D = hex('#4e3220'), BART = hex('#e08a34'), BART_D = hex('#7a3418'), BART_H = hex('#ffc870');
const KRAPP = hex('#b8322a'), KREIDE = hex('#e6d8b8'), SCHNEIDE = hex('#eef4fa');
/** Abstand von der Hand bis zum Ende des Schafts. */
export const AXT = 640;

/** Bartaxt: langer Eschenschaft, das breite Blatt zeigt zur Schlagseite. w = Winkel des Schafts (0 hängt, 90 vorn, 180 hoch), `seite` +1 = Schneide in Richtung wachsender x im Axtkreuz. */
export function axt(b: Fellblatt, h: P2, w: number, seite: number, lk = 1): void {
  const K0 = kreuz(h, 180 - w), K: Abb = (x, y) => K0(x * seite, y), win = ((90 - w) * Math.PI) / 180, m = K(60, -560);
  b.form(glied(G([[0, 120, 15], [3, 20, 16], [-3, -240, 16], [2, -460, 17], [0, -AXT, 16]], K)), { f: stoff(ESCHE, ESCHE_D, 26, 9, h), rund: 15, lk, ao: 0.45, win, glanz: 0.15 });
  for (let i = 0; i < 5; i++) b.strich(G([[-17, -70 + i * 26, 6], [0, -62 + i * 26, 7], [17, -70 + i * 26, 6]], K), i % 2 ? LEDER : LEDER_D, { lk, ao: 0.3, aoR: 5 });
  // Blatt: schmal am Auge, unten der lange Bart
  const blatt: Pt[] = [[-30, -612, 1], [-34, -528, 1], [26, -524], [64, -490], [84, -424], [112, -366, 1], [176, -432], [206, -540], [196, -640], [158, -706, 1], [104, -646], [30, -618]];
  b.feinform(kurve(F(blatt, K), true, 7), { f: blech(EISEN, EISEN_D, 12, m), rund: 26, lk, ao: 0.55, aoR: 12, win: win + 0.5, glanz: 0.7 }, 0.7);
  b.feinform(kurve(F([[112, -366, 1], [176, -432], [206, -540], [196, -640], [158, -706, 1], [168, -634], [172, -540], [150, -446]], K)), { f: SCHNEIDE, rund: 8, lk, ao: 0, win: win + 1.5, glanz: 1.3 }, 0.8);
  // Eingelegtes Messing: Band am Auge und eine Spirale
  b.strich(G([[30, -612, 5], [34, -528, 5]], K), MESSING, { lk, glanz: 0.9 });
  b.strich(Array.from({ length: 14 }, (_v, i): Gl => [...K(104 + Math.cos(i * 0.72) * (34 - i * 2.1), -560 + Math.sin(i * 0.72) * (34 - i * 2.1)), 4.4]), MESSING, { lk, glanz: 0.8 });
  b.form(glied(G([[-6, -AXT - 4, 20], [6, -AXT - 4, 20]], K)), { f: EISEN_D, rund: 12, lk, glanz: 0.6, ao: 0.3 });
}

/** Rundschild schräg auf dem Rücken: vier Felder in Krapp und Kreide, eiserner Buckel, Lederrand mit Scharten. */
export function schild(b: Fellblatt, B: Abb, weh: number): void {
  const S0 = kreuz(B(-184, 50), -12 - weh * 0.25), S: Abb = (x, y) => S0(x * 0.7, y), m = S(0, 0), R = 236;
  const kreis = (r: number, n = 20): Pt[] => Array.from({ length: n }, (_v, i) => [...S(Math.cos((i / n) * 6.283) * r, Math.sin((i / n) * 6.283) * r)] as Pt);
  b.form(kurve(kreis(R)), { f: stoff(LEDER, LEDER_D, 24, 5, m), rund: 26, ao: 0.5, win: 1.5 });
  const c = Math.cos(((12 + weh * 0.25) * Math.PI) / 180), s = Math.sin(((12 + weh * 0.25) * Math.PI) / 180);
  b.feinform(kurve(kreis(R - 20)), { f: (x, y) => {
    const dx = x - m[0], dy = y - m[1], u = (dx * c - dy * s) / 0.7, v = dx * s + dy * c, n = fbm(u / 30 + 30, v / 90 + 30, 3, 6), w = Math.atan2(v, u) + Math.hypot(u, v) / 260;
    return mix3(mix3(Math.sin(w * 3) > 0 ? KRAPP : KREIDE, ESCHE_D, klemme(n * 1.9 - 0.8)), ESCHE_D, 0.3 * glatt(120, 220, Math.hypot(u, v)));
  }, rund: 40, ao: 0.3, win: 1.55 }, 0.7);
  for (const x of [-120, -56, 12, 78, 140]) b.strich(G([[x, -Math.sqrt(216 ** 2 - x * x) + 6, 2.4], [x, Math.sqrt(216 ** 2 - x * x) - 6, 2.4]], S), hex('#3a1a18'), { a: 0.5 });
  b.form(kurve(kreis(64, 12)), { f: blech(EISEN, EISEN_D, 8, m), rund: 30, ao: 0.6, glanz: 0.8 });
  for (let i = 0; i < 12; i++) b.form(glied([[...S(Math.cos(i * 0.5236) * 226, Math.sin(i * 0.5236) * 226), 8], [...S(Math.cos(i * 0.5236) * 226 + 3, Math.sin(i * 0.5236) * 226), 8]]), { f: MESSING, rund: 6, ao: 0.3, aoR: 5, glanz: 0.8 });
}

/** Augen im Kopfkreuz: nah und fern. */
export const AUGEN = [{ u: 62, v: -4, l: 17 }, { u: 108, v: -6, l: 11 }];

/** Strähne des Barts, hängt und weht. */
function strang(b: Fellblatt, K: Abb, r: () => number, [x, y]: P2, l: number, w: number, d: number): void {
  const a = (w * Math.PI) / 180, k = r(), q = (t: number, v = 0): P2 => [x + Math.sin(a * (0.6 + 0.6 * t)) * l * t + v, y + Math.cos(a) * l * t];
  b.bogenhaar(G([[...q(0), d * 0.8], [...q(0.45, 6 * (k - 0.5)), d], [...q(1), 0.8]], K), mix3(BART_D, BART, 0.3 + 0.6 * k), mix3(BART, BART_H, k * 0.8), { nk: 0.8, lk: 0.85 + 0.15 * k });
}

/** Zopf aus Gliedern mit einem Ring am Ende. */
function zopf(b: Fellblatt, K: Abb, [x, y]: P2, l: number, w: number): void {
  const a = (w * Math.PI) / 180, n = 6;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), p: P2 = [x + Math.sin(a * (0.5 + t * 0.7)) * l * t, y + Math.cos(a) * l * t], d = mix(23, 13, t);
    b.form(glied(G([[p[0] - (i % 2 ? 7 : -7), p[1] - 10, d * 0.8], [p[0] + (i % 2 ? 5 : -5), p[1] + 12, d]], K)), { f: mix3(BART, i % 2 ? BART_D : BART_H, 0.25), rund: 11, ao: 0.5, aoR: 7 });
  }
  const e: P2 = [x + Math.sin(a * 1.2) * l * 1.08, y + Math.cos(a) * l * 1.08];
  b.strich(G([[e[0] - 12, e[1] - 4, 7], [e[0] + 12, e[1] - 4, 7]], K), MESSING, { glanz: 0.9, ao: 0.5, aoR: 6 });
  for (const v of [-9, 0, 9]) b.haar(G([[e[0] + v * 0.5, e[1], 6], [e[0] + v, e[1] + 34, 0.8]], K), BART, BART_H, {});
}

function gesicht(b: Fellblatt, K: Abb, maul: number): void {
  const f = stoff(BLASS, BLASS_D, 30, 31, K(0, 0)), t = maul * 26;
  b.feinform(kurve(F([[-20, -60], [96, -56], [116, -20], [114, 10], [112, 70], [70, 110], [0, 96], [-30, 20]], K)), { f, rund: 34, ao: 0.4, lk: 0.9, win: 1.2 });
  b.feinform(kurve(F([[22, -44], [112, -42], [122, -8], [104, 14], [40, 18], [20, -6]], K)), { f: hex('#170d16'), rund: 10, ao: 0, lk: 0.4 }, 0.8);
  // Breite Nase, darunter der aufgerissene Mund
  b.feinform(kurve(F([[92, -8], [112, -8], [130, 20], [146, 38], [134, 54], [104, 52], [92, 36]], K)), { f, rund: 13, ao: 0.4, aoR: 7 }, 0.8);
  b.feinform(kurve(F([[70, 66], [116, 62], [118, 82 + t], [94, 96 + t * 1.2], [70, 84 + t]], K)), { f: hex('#2a0c14'), rund: 8, ao: 0, lk: 0.5 }, 0.8);
  if (maul > 0.3) for (const x of [84, 98, 110]) b.haar(G([[x, 64, 5], [x, 76, 3.5]], K), KREIDE, KREIDE, { fein: 0.9 });
}

/** Spangenhelm mit Nasenschiene, hinten ein Nackenschutz aus Ringen. */
function helm(b: Fellblatt, K: Abb): void {
  const m = K(0, 0), stahl = blech(EISEN, EISEN_D, 15, m), messing = blech(MESSING, MESSING_D, 16, m);
  b.form(kurve(F([[-116, -36], [-20, -20], [-20, 40], [-40, 108, 1], [-84, 100, 1], [-134, 92, 1], [-136, 20]], K)), { f: (x, y) => mix3(EISEN_D, EISEN, 0.5 + 0.5 * Math.sin(x * 0.32 + Math.floor(y / 11) * 1.6) * Math.sin(y * 0.57)), rund: 24, ao: 0.5, glanz: 0.4 });
  b.form(kurve(F([[118, -48], [104, -104], [64, -148], [8, -190, 1], [-52, -158], [-104, -104], [-128, -34], [-60, -22], [30, -34]], K)), { f: stahl, rund: 54, ao: 0.5, win: 1.9, glanz: 0.5 });
  for (const p of [[[6, -188, 7], [26, -120, 12], [32, -44, 12]], [[6, -188, 7], [-64, -126, 11], [-100, -40, 11]], [[6, -188, 6], [80, -120, 9], [104, -56, 9]]] as Gl[][]) b.form(glied(G(p, K)), { f: messing, rund: 8, ao: 0.5, aoR: 7, glanz: 0.6 });
  b.form(kurve(F([[-130, -44], [-30, -42], [60, -58], [126, -64, 1], [130, -36, 1], [64, -32], [-28, -16], [-130, -16]], K)), { f: messing, rund: 11, ao: 0.6, aoR: 10, glanz: 0.6 });
  b.feinform(kurve(F([[92, -60, 1], [118, -62, 1], [124, -20], [130, 26, 1], [108, 28, 1], [102, -20]], K)), { f: stahl, rund: 9, ao: 0.6, aoR: 8, glanz: 0.8 }, 0.7);
  b.form(glied(G([[4, -192, 13], [9, -204, 11]], K)), { f: MESSING, rund: 9, ao: 0.4, glanz: 1 });
}

export function kopf(b: Fellblatt, K: Abb, maul: number, schw: number): void {
  const r = zufall(71), t = maul * 24, w = -schw * 0.9;
  for (let i = 0; i < 12; i++) strang(b, K, r, [-112 + i * 7, 40 + i * 4], 130 + r() * 50, w - 14 + i * 2, 15);
  gesicht(b, K, maul);
  // Vollbart: erst der Grund, dann Strähnen, darüber zwei Zöpfe und der Schnauzbart
  b.form(kurve(F([[-34, 16], [10, 58], [64, 90 + t], [112, 92 + t], [124, 130 + t], [104, 196 + t], [44, 226 + t], [-20, 190], [-60, 110]], K)), { f: mix3(BART_D, BART, 0.45), rund: 40, ao: 0.5 });
  for (let i = 0; i < 46; i++) {
    const u = r(), v = r();
    strang(b, K, r, [mix(-44, 116, u), mix(40 + 50 * u, 130, v) + t * u], 64 + r() * 46, w + mix(-16, 10, u), 10);
  }
  zopf(b, K, [26, 160 + t * 0.7], 130, w - 4);
  zopf(b, K, [86, 158 + t], 112, w + 5);
  for (let i = 0; i < 12; i++) {
    const s = i < 8 ? -1 : 1, k = r();
    b.bogenhaar(G([[104, 56, 8], [104 + s * (26 + 12 * k), 62 + 6 * k, 10], [104 + s * (s < 0 ? 62 + 20 * k : 24), 92 + 30 * k, 1]], K), mix3(BART, BART_D, 0.3 * k), mix3(BART, BART_H, k), { nk: 0.8 });
  }
  helm(b, K);
}
/** Pelzkragen: Farbe je Büschel. */
export const pelzfarbe = (k: number): RGB => mix3(hex('#2c2020'), hex('#a08468'), k);
