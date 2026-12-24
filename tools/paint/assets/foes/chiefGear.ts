// Was der Waldhäuptling trägt: Geweihkrone, entwurzelter Baum als Keule, junge Tannen und Baumpilze auf dem Rücken.
import { fbm, glied, hex, klemme, kurve, mix, mix3, zufall, type Gl, type RGB } from '../../core';
import type { Fellblatt } from './fur';
import { F, G, kreuz, type Abb, type P2 } from './rig';
import { zottel } from './shag';
import { EISEN, type Farbe } from './tones';

export const RINDE = hex('#75624d');
export const RINDE_D = hex('#2c221d');
export const RINDE_H = hex('#a8916d');
export const MOOS = hex('#6f8440');
export const MOOS_D = hex('#2b3a20');
export const MOOS_H = hex('#aebb62');
const HORN = hex('#cbb994');
const HORN_D = hex('#5a4a3a');

/** Borke: Risse laufen in Richtung w (Bogenmaß) durch den Stamm. */
export const borke = ([ox, oy]: P2, w: number, s = 1): Farbe => {
  const c = Math.cos(w), t = Math.sin(w);
  return (x, y) => {
    const u = ((x - ox) * c + (y - oy) * t) / (90 * s), v = (-(x - ox) * t + (y - oy) * c) / (17 * s), n = fbm(u + 40, v + 40, 3, 17);
    return n > 0.5 ? mix3(RINDE, RINDE_H, klemme((n - 0.5) * 3.2)) : mix3(RINDE, RINDE_D, klemme((0.5 - n) * 4.4));
  };
};
/** Zufälliger Moos-Ton. */
export const moos = (r: () => number, hell = 0.4): RGB => (r() < hell ? mix3(MOOS, MOOS_H, r()) : mix3(MOOS_D, MOOS, r()));

/** Stangen des Geweihs im Kopfkreuz: Hauptstange zuerst, danach die Enden. */
const NAH: Gl[][] = [
  [[-46, -112, 40], [-104, -214, 36], [-168, -330, 32], [-164, -450, 26], [-104, -566, 18], [-34, -652, 3]],
  [[-104, -214, 27], [-18, -262, 24], [54, -340, 15], [78, -412, 2]], [[-168, -340, 26], [-78, -402, 21], [-26, -490, 3]], [[-166, -430, 24], [-250, -500, 18], [-304, -606, 2]],
];
const FERN: Gl[][] = [
  [[60, -118, 32], [132, -210, 28], [214, -312, 25], [240, -430, 20], [214, -540, 13], [168, -618, 2]],
  [[132, -210, 21], [216, -232, 18], [290, -300, 11], [318, -368, 2]], [[222, -330, 20], [306, -384, 15], [356, -478, 2]],
];
export function geweih(b: Fellblatt, K: Abb, fern: boolean, weh: number): void {
  const [wx, wy] = K(0, -110), lk = fern ? 0.62 : 1, r = zufall(fern ? 83 : 84), stangen = fern ? FERN : NAH;
  const f: Farbe = (x, y) => mix3(HORN_D, HORN, klemme(Math.hypot(x - wx, y - wy) / 560 + 0.6 * (fbm(x / 34, y / 34, 2, 8) - 0.5)));
  for (const s of [...stangen].reverse()) b.form(glied(G(s, K), 10), { f, rund: 24, lk, ao: 0.4, aoR: 16, glanz: 0.25 });
  // Bartflechten hängen von den Stangen
  for (const s of stangen) for (let i = 0; i < 4; i++) {
    const t = 0.15 + 0.6 * r(), n = Math.min(s.length - 2, Math.floor(t * (s.length - 1))), q = t * (s.length - 1) - n;
    zottel(b, { ort: K(mix(s[n][0], s[n + 1][0], q), mix(s[n][1], s[n + 1][1], q) + 14), w: -weh + (r() - 0.5) * 16, l: 60 + r() * 80, b: 13, f: mix3(moos(r, 0.5), hex('#a9b48c'), 0.45), lk, bieg: -weh });
  }
}

/** Länge der Keule von der Hand bis zu den Wurzeln. */
export const STAMM = 900;
/** Kreuz der Keule: Ursprung an der greifenden Hand, Wurzelballen bei negativem y. */
export const stammkreuz = (hand: P2, w: number): Abb => kreuz(hand, 180 - w);
/** Eingeritzte Runen auf dem Stamm, für die Glut. */
export const RUNEN: Gl[][] = [
  [[-46, -470, 6], [10, -510, 9], [-36, -560, 9], [34, -606, 6]], [[-60, -660, 6], [0, -640, 9], [54, -690, 9], [-6, -742, 6]], [[-4, -640, 7], [2, -742, 7]],
];

export function stamm(b: Fellblatt, hand: P2, w: number, lk = 1): void {
  const K = stammkreuz(hand, w), rad = ((90 - w) * Math.PI) / 180, f = borke(hand, rad), r = zufall(87);
  // Wurzelballen: ausgerissene Wurzeln in alle Richtungen
  for (let i = 0; i < 15; i++) {
    const a = mix(-1.9, 1.9, (i + r() * 0.7) / 15), l = 130 + 110 * r(), x = Math.sin(a) * 84, y = -790 - Math.cos(a) * 70, k = (r() - 0.5) * 0.9;
    b.form(glied(G([[x, y, 34], [x + Math.sin(a) * l * 0.5, y - Math.cos(a) * l * 0.5, 23], [x + Math.sin(a + k) * l, y - Math.cos(a + k) * l, 3]], K)), { f, rund: 18, lk: lk * (0.7 + 0.3 * r()), ao: 0.4, aoR: 12 });
  }
  b.form(glied(G([[8, 250, 44], [-4, 120, 42], [4, -80, 46], [-4, -300, 62], [4, -500, 86], [-2, -680, 112], [0, -800, 118], [0, -850, 70]], K)), { f, rund: 62, lk, ao: 0.45, win: rad });
  for (const [x, y, d] of [[52, -380, 24], [-58, -560, 30], [44, -210, 18]]) b.form(glied(G([[x * 0.6, y, d], [x * 1.45, y - 34, d * 0.75]], K)), { f, rund: 16, lk, ao: 0.4, aoR: 10 });
  for (const y of [-420, -790]) b.form(glied(G([[y < -500 ? -116 : -74, y + 8, 19], [0, y + 22, 21], [y < -500 ? 116 : 74, y + 8, 19]], K)), { f: mix3(EISEN, hex('#6d4a3a'), 0.3), rund: 14, lk, ao: 0.5, aoR: 10, glanz: 0.6 });
  for (let i = 0; i < 16; i++) zottel(b, { ort: K((r() - 0.5) * 150, -330 - r() * 440), w: (r() - 0.5) * 40, l: 60 + r() * 60, b: 17, f: moos(r), lk, deck: 0.9 });
}

/** Junge Tanne; steht senkrecht auf dem Rücken und neigt sich nur wenig. */
export function tanne(b: Fellblatt, ort: P2, w: number, h: number, lk: number, seed: number): void {
  const T = kreuz(ort, w), r = zufall(seed);
  b.haar(G([[0, 10, h * 0.05], [0, -h * 0.5, h * 0.035], [0, -h, 1]], T), RINDE_D, RINDE, { lk });
  for (let q = 0; q < 8; q++) {
    const t = q / 7, y = -h * (0.14 + 0.78 * t), l = h * mix(0.4, 0.1, t);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      const k = 0.4 + 0.3 * i + (r() - 0.5) * 0.34;
      b.haar(G([[0, y, h * 0.036], [s * l * k * 0.55, y + l * 0.24, h * 0.05], [s * l * k, y + l * (0.6 + 0.2 * r()), 1]], T), mix3(hex('#1f3a2a'), hex('#5f8a50'), r() * 0.8 + 0.2 * t), undefined, { lk });
    }
  }
}

/** Baumpilz: halbrunde Konsole mit heller Kante. */
export function baumpilz(b: Fellblatt, ort: P2, w: number, g: number, lk: number): void {
  const A = kreuz(ort, w);
  b.form(kurve(F([[-g, 0, 1], [-g * 0.7, -g * 0.5], [0, -g * 0.66], [g * 0.7, -g * 0.48], [g, 0, 1], [0, g * 0.24]], A)), { f: hex('#b0764a'), rund: g * 0.4, lk, ao: 0.6, aoR: 12 });
  b.strich(G([[-g * 0.96, 2, 6], [0, g * 0.2, 9], [g * 0.96, 2, 6]], A), hex('#ead9b6'), { lk });
}
