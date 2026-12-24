// Rüstzeug des Gruben-Fürsten: Spitzhacke, Krone aus Hackenspitzen, zerbrochener Türstock mit toter Lampe, Lorenrad, Eisenbänder und Bart.
import { fbm, glied, hex, klemme, kurve, mix, mix3, zufall, type Gl, type Pt, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, kreuz, TAU, type Abb, type P2 } from '../foes/rig';
import { setzeStein } from './bossRock';
import { STIEL, type Koerper, type Teil } from './pitLordPose';

const EISEN = hex('#80868f');
const EISEN_D = hex('#2b2d34');
const STAHL_H = hex('#d5d9d8');
const ROST = hex('#8f5230');
const HOLZ = hex('#9a7348');
const HOLZ_D = hex('#3d2a1e');
const HOLZ_H = hex('#cda873');
const MESSING = hex('#c1934a');
/** Rostiges Eisen des Barts: warm, damit er sich vom Stein abhebt. */
const BART = hex('#5e4838');

/** Geschmiedetes Eisen mit Rostflecken; die Muster hängen am Kreuz des Stücks. */
const eisen = (o: P2, rost = 0.6): ((x: number, y: number) => RGB) => (x, y) => {
  const X = x - o[0], Y = y - o[1];
  return mix3(mix3(EISEN_D, EISEN, klemme(fbm(X / 40 + 9, Y / 40 + 9, 3, 5) * 1.5 - 0.15)), ROST, rost * klemme(fbm(X / 50 + 30, Y / 38 + 3, 3, 8) * 3 - 1.25));
};
const niete = (b: Fellblatt, p: P2, r: number, ton: RGB = STAHL_H): void => {
  b.feinform(glied([[p[0] - 1, p[1], r], [p[0] + 1, p[1], r]], 5), { f: ton, rund: r * 0.8, ao: 0.6, aoR: 9, glanz: 0.6 }, 0.6);
};

/** Behauener Balken: Maserung, helle Kante, zersplitterte Enden (0 = gesägt). */
function balken(b: Fellblatt, A: Abb, [x0, y0]: P2, [x1, y1]: P2, d: number, o: { seed: number; lk?: number; splitter?: [number, number] }): void {
  const w = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI, l = Math.hypot(x1 - x0, y1 - y0), B0 = kreuz([x0, y0], w), B: Abb = (x, y) => A(...B0(x, y)), r = zufall(o.seed), [s0, s1] = o.splitter ?? [0, 0], lk = o.lk ?? 1, m = B(0, 0);
  const rand: Pt[] = [[0, -d]];
  for (let i = 1; i < 6; i++) rand.push([(l * i) / 6, -d * (0.94 + 0.12 * r())]);
  const ende = (x: number, s: number, seite: number) => [[x, -d], [x + seite * s * 0.9, -d * 0.62], [x + seite * s * 0.2, -d * 0.4], [x + seite * s * 0.62, 0], [x + seite * s * 0.1, d * 0.2], [x + seite * s * 0.44, d * 0.6], [x, d]] as Pt[];
  rand.push(...ende(l, s1, 1));
  for (let i = 5; i > 0; i--) rand.push([(l * i) / 6, d * (0.94 + 0.12 * r())]);
  rand.push(...ende(0, s0, -1).reverse());
  b.form(rand.map(([x, y]) => B(x, y)), { f: (x, y) => mix3(HOLZ_D, HOLZ, klemme(fbm((x - m[0]) / 60 + 9, (y - m[1]) / 60 + o.seed, 3, 7) * 1.5 - 0.1)), rund: d * 0.9, ao: 0.6, aoR: 24, lk, win: (Math.atan2(B(1, 0)[1] - m[1], B(1, 0)[0] - m[0])) });
  for (let i = 0; i < 9; i++) {
    const y = d * (r() * 1.6 - 0.8), a = l * r() * 0.6, e = a + l * (0.2 + 0.3 * r());
    b.haar(G([[a, y, 3], [(a + e) / 2, y + 6 * (r() - 0.5), 6], [Math.min(l, e), y, 2]], B), i % 3 ? HOLZ_D : HOLZ_H, undefined, { deck: 0.65, nk: 0.6, lk });
  }
}

/** Spitzhacke: Stiel aus Esche, breiter Kopf aus Schmiedeeisen, vorn lang und spitz, hinten die Schaufel; Schneiden sind blank. */
export function hacke(b: Fellblatt, k: Koerper): void {
  const A = k.hacke, g = k.h.griff, H: Abb = (x, y) => A(x, y - g), o = H(0, 0);
  balken(b, A, [0, STIEL - g], [0, -g - 40], 34, { seed: 5 });
  for (const y of [60, 88, 116]) b.haar(G([[-36, y - 6, 9], [0, y + 4, 11], [36, y - 2, 9]], H), hex('#6d4630'), hex('#a97a52'), { nk: 0.9 });
  b.feinform(kurve(F([[-268, 96, 1], [-262, 22], [-160, -44], [0, -80], [170, -62], [300, 20], [372, 142, 1], [262, 74], [150, 30], [0, 18], [-140, 36], [-216, 104, 1]], H)), { f: eisen(o, 0.45), rund: 40, ao: 0.7, aoR: 26, glanz: 0.4, win: (k.hw * Math.PI) / 180 }, 0.5);
  // Blanke Schneiden und Grat
  b.haar(G([[160, 20, 5], [262, 62, 12], [334, 114, 11], [368, 138, 2]], H), STAHL_H, undefined, { nk: 0.8, fein: 0.8 });
  b.haar(G([[-140, -40, 4], [0, -66, 9], [160, -48, 7], [280, 14, 3]], H), hex('#b9bfc4'), undefined, { nk: 0.7, fein: 0.6 });
  b.haar(G([[-262, 34, 8], [-256, 88, 7]], H), STAHL_H, undefined, { nk: 0.8, fein: 0.7 });
  b.feinform(kurve(F([[-56, -92, 1], [56, -92, 1], [50, 46, 1], [-50, 46, 1]], H)), { f: eisen(o, 0.7), rund: 24, ao: 0.6, aoR: 18, glanz: 0.4 }, 0.5);
  for (const y of [-58, 12]) niete(b, H(0, y), 13);
}

/** Vier Finger aus Stein um den Stiel, dazu der Daumen. */
export function griffhand(b: Fellblatt, k: Koerper, y0: number, lk: number, seed: number): void {
  for (let i = 0; i < 4; i++) setzeStein(b, { rx: 88 - 5 * Math.abs(i - 1), ry: 37, seed: seed + i, platt: 0.7, staub: 0.1, lage: 0 }, { ort: k.hacke(6 + 5 * (i % 2), y0 - 96 + 62 * i), w: k.hw + 4 - 3 * i, lk, ao: 0.6 });
}

const KRONE: [number, number, number, number][] = [[-142, -34, 176, 40], [134, 34, 180, 40], [-78, -17, 246, 44], [74, 16, 250, 44], [0, 0, 344, 52]];
/** Krone: genieteter Eisenreif, fünf Hackenspitzen; vorn ein trüber Bergkristall. */
export function krone(b: Fellblatt, k: Koerper): void {
  const C = k.krone, o = C(0, 0);
  b.form(kurve(F([[-168, -36], [0, -70], [168, -36], [150, 20], [0, 0], [-150, 20]], C)), { f: EISEN_D, rund: 12, ao: 0.4, aoR: 20, lk: 0.5 });
  for (const [x, w, l, d] of KRONE) {
    const Z0 = kreuz([x, -20 + Math.abs(x) * 0.1], w), Z: Abb = (u, v) => C(...Z0(u, v)), s = Math.sign(x || 1);
    b.feinform(kurve(F([[-d, 20, 1], [-d * 0.86, -l * 0.42], [-d * 0.36 + s * 8, -l * 0.8], [s * 16, -l, 1], [d * 0.44 + s * 6, -l * 0.74], [d * 0.9, -l * 0.4], [d, 20, 1]], Z)), { f: eisen(Z(0, -l / 2), 0.55), rund: 22, ao: 0.6, aoR: 18, glanz: 0.4, win: 1.5 }, 0.5);
    b.haar(G([[-d * 0.3, 0, 8], [-d * 0.2, -l * 0.5, 9], [s * 12, -l * 0.94, 2]], Z), STAHL_H, undefined, { nk: 0.8, fein: 0.6, deck: 0.8 });
  }
  b.feinform(kurve(F([[-184, -44, 1], [-90, 0], [0, 14], [90, 0], [184, -44, 1], [180, 36, 1], [88, 78], [0, 92], [-88, 78], [-180, 36, 1]], C)), { f: eisen(o, 0.6), rund: 22, ao: 0.7, aoR: 20, glanz: 0.4 }, 0.5);
  b.haar(G([[-178, 20, 5], [-88, 62, 7], [0, 76, 7], [88, 62, 7], [176, 20, 5]], C), EISEN_D, undefined, { deck: 0.8, nk: 0.3 });
  for (const x of [-140, -86, -36, 112, 150]) niete(b, C(x, 38 - Math.abs(x) * 0.24), 13);
  b.feinform(kurve(F([[36, 0, 1], [70, 14, 1], [72, 66, 1], [38, 92, 1], [8, 66, 1], [6, 14, 1]], C)), { f: hex('#a9bcc4'), rund: 16, ao: 0.7, aoR: 12, glanz: 0.7 }, 0.8);
}

/** Zerbrochener Türstock: zwei Stempel, der Sturz darüber geborsten; daran hängt die Lampe an einer Kette. */
export function tuerstock(b: Fellblatt, k: Koerper): void {
  const S = k.stock;
  balken(b, S, [170, 120], [128, -560], 44, { seed: 11, lk: 0.62, splitter: [0, 30] });
  balken(b, S, [-150, 160], [-196, -600], 50, { seed: 12, lk: 0.9, splitter: [0, 70] });
  balken(b, S, [-352, -412], [44, -470], 48, { seed: 13, splitter: [16, 90] });
  // Der abgebrochene Rest hängt schräg am fernen Stempel
  balken(b, S, [92, -430], [290, -330], 40, { seed: 14, lk: 0.7, splitter: [70, 40] });
  for (const [x, y] of [[-190, -434], [118, -452]]) {
    b.haar(G([[x - 58, y - 44, 9], [x, y + 6, 12], [x + 56, y + 50, 9]], S), hex('#7d6446'), hex('#c2a577'), { nk: 0.9 });
    b.haar(G([[x + 54, y - 50, 9], [x, y + 2, 12], [x - 58, y + 44, 9]], S), hex('#7d6446'), hex('#c2a577'), { nk: 0.9 });
  }
  const L = kreuz(S(-312, -376), k.h.lw);
  lampe(b, L);
}
function lampe(b: Fellblatt, L: Abb): void {
  for (let i = 0; i < 6; i++) b.form(glied(G([[0, 6 + i * 26, i % 2 ? 7 : 12], [0, 28 + i * 26, i % 2 ? 7 : 12]], L), 3), { f: i % 2 ? EISEN : EISEN_D, rund: 7, ao: 0.4, aoR: 8 });
  b.feinform(kurve(F([[-62, 220, 1], [-20, 168], [20, 168], [62, 220, 1]], L)), { f: eisen(L(0, 190), 0.8), rund: 18, ao: 0.4, aoR: 14 }, 0.5);
  b.feinform([L(-46, 220), L(46, 220), L(52, 330), L(-52, 330)], { f: hex('#1c2028'), rund: 18, ao: 0.4, aoR: 12, lk: 0.6 }, 0.5);
  b.haar(G([[-24, 232, 3], [-6, 272, 5], [-26, 312, 2]], L), hex('#7f97a4'), undefined, { deck: 0.8, fein: 0.8 });
  for (const x of [-48, 0, 48]) b.haar(G([[x, 214, 8], [x * 1.08, 334, 8]], L), EISEN_D, EISEN, { nk: 0.9 });
  b.feinform([L(-62, 326), L(62, 326), L(54, 358), L(-54, 358)], { f: eisen(L(0, 340), 0.8), rund: 12, ao: 0.4, aoR: 10 }, 0.5);
}

/** Zerbrochenes Lorenrad als Schulterstück: Felge mit Lücke, Speichen, Nabe. */
export function lorenrad(b: Fellblatt, k: Koerper): void {
  const S0 = k.an('schulterN'), S = ((D) => (x: number, y: number): P2 => S0(...D(x, y)))(kreuz([10, 14], k.h.rad)), R = 178, bogen = (r: number, d: number, von: number, bis: number): Gl[] => Array.from({ length: 25 }, (_v, i) => {
    const a = mix(von, bis, i / 24) * TAU;
    return [...S(Math.cos(a) * r, Math.sin(a) * r * 0.97), d];
  }), f = eisen(S(0, 0), 0.75);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8 + 0.03) * TAU, kurz = i === 1 ? 0.52 : 0.97;
    b.feinform(glied(G([[Math.cos(a) * 30, Math.sin(a) * 30, 19], [Math.cos(a) * R * kurz, Math.sin(a) * R * kurz, 13]], S)), { f, rund: 12, ao: 0.6, aoR: 16, glanz: 0.3 }, 0.4);
  }
  b.feinform(glied(bogen(R, 27, 0.2, 1.1), 3), { f, rund: 20, ao: 0.7, aoR: 20, glanz: 0.3 }, 0.4);
  b.haar(bogen(R + 9, 5, 0.42, 0.98), hex('#b4b9bc'), undefined, { nk: 0.6, deck: 0.7 });
  b.feinform(glied(G([[-2, 0, 52], [2, 0, 52]], S), 7), { f, rund: 26, ao: 0.7, aoR: 18, glanz: 0.4 }, 0.5);
  niete(b, S(0, 0), 22, MESSING);
}

/** Eisenband quer um einen Stein auf der Höhe y, mit Nieten. */
export function band(b: Fellblatt, k: Koerper, t: Teil, y: number, halb: number, breit: number): void {
  const A = k.an(t), lk = k.lagen[t].lk;
  b.feinform(kurve(F([[-halb, y - breit, 1], [0, y - breit + 24], [halb, y - breit, 1], [halb, y + breit, 1], [0, y + breit + 24], [-halb, y + breit, 1]], A)), { f: eisen(A(0, y), 0.8), rund: 18, ao: 0.7, aoR: 18, glanz: 0.35, lk, win: 0 }, 0.4);
  for (const x of [-0.62, 0, 0.62]) niete(b, A(x * halb, y + 20 * (1 - x * x)), 11);
}

/** Gürtel aus Loreneisen mit großer Schnalle. */
export function guertel(b: Fellblatt, k: Koerper): void {
  const A = k.an('becken');
  b.feinform(kurve(F([[-226, -92, 1], [0, -44], [222, -92, 1], [226, -10, 1], [0, 40], [-230, -10, 1]], A)), { f: eisen(A(0, 0), 0.9), rund: 26, ao: 0.7, aoR: 24, glanz: 0.35 }, 0.4);
  for (const x of [-190, -130, 176]) niete(b, A(x, -28 - Math.abs(x) * 0.1), 14);
  b.feinform(kurve(F([[10, -84, 1], [126, -98, 1], [140, 46, 1], [22, 66, 1]], A)), { f: (x, y) => mix3(hex('#5c4124'), MESSING, klemme(fbm(x / 30, y / 30, 2, 6) * 1.6 - 0.2)), rund: 24, ao: 0.7, aoR: 18, glanz: 0.5 }, 0.5);
  // Gekreuzte Schlägel auf der Schnalle
  for (const s of [-1, 1]) {
    b.haar(G([[74 - 34 * s, 36, 7], [74 + 32 * s, -56, 7]], A), EISEN_D, undefined, { nk: 0.4, fein: 0.9 });
    b.haar(G([[74 + 14 * s, -66, 10], [74 + 48 * s, -44, 10]], A), EISEN_D, undefined, { nk: 0.4, fein: 0.9 });
  }
}

/** Bart aus Eisenzöpfen: Fuß am Kiefer, Länge, Stärke. */
const ZOEPFE: [number, number, number][] = [[-100, 110, 24], [150, 140, 24], [-58, 170, 28], [116, 210, 29], [-14, 230, 32], [78, 280, 32], [32, 320, 35]];
export function bart(b: Fellblatt, k: Koerper): void {
  const J = k.an('kiefer'), lang = k.h.los > 0 ? 0.6 : 1;
  for (const [n, [x, l, d]] of ZOEPFE.entries()) {
    const [x0, y0] = J(x, 8 + 20 * (1 - Math.abs(x) / 140)), r = zufall(80 + n), p: Gl[] = Array.from({ length: 9 }, (_v, i) => {
      const t = i / 8;
      // Zöpfe hängen lotrecht und schwingen nach
      return [x0 - x * 0.16 * t + (k.h.weh * 5 + 5 * Math.sin(n * 2 + k.h.phase * TAU)) * t * t, Math.min(-10, y0 + l * lang * t), d * (1 - 0.62 * t ** 1.6)];
    });
    b.feinform(glied(p, 3), { f: (x, y) => mix3(eisen([x0, y0], 0.55)(x, y), BART, 0.55), rund: d * 0.8, ao: 0.75, aoR: 18, glanz: 0.35, win: 1.5 }, 0.4);
    // Glieder des Zopfs
    for (let i = 1; i < 9; i++) {
      const [X, Y, D] = p[i], dunkel = i % 2;
      b.haar([[X - D * 0.8, Y - 12, 4], [X, Y + 2, 6], [X + D * 0.8, Y - 12, 4]], dunkel ? hex('#1c1416') : hex('#b98a68'), undefined, { nk: 0.5, deck: 0.75 });
    }
    const [X, Y] = p[7];
    b.feinform(glied([[X - 12 - 4 * r(), Y, 12], [X + 13, Y, 12]], 3), { f: MESSING, rund: 9, ao: 0.5, aoR: 8, glanz: 0.5 }, 0.6);
  }
}

/** Aufgebrochener Brustkorb: Höhle, glühender Erzkern, verbogene Eisenstäbe wie an einer Grubenlampe. */
export const KERN: P2 = [-10, 30];
const KERNFORM: P2[] = [[-6, -116], [48, -58], [58, 20], [18, 104], [-44, 60], [-56, -30]];
export function brustkorb(b: Fellblatt, k: Koerper): void {
  const B = k.an('brust'), K: Abb = (x, y) => B(x + KERN[0], y + KERN[1]);
  b.feinform(kurve(F([[-116, -96], [-20, -168, 1], [84, -136], [128, -30, 1], [106, 90], [10, 158, 1], [-94, 118], [-134, 10, 1]], K)), { f: hex('#0c080f'), rund: 26, flach: -1, ao: 0.7, aoR: 30, lk: 0.3 }, 0.6);
  b.feinform(KERNFORM.map(([x, y]) => K(x, y)), { f: hex('#6a2a72'), rund: 30, ao: 0.3, aoR: 14 }, 0.8);
  for (const p of [[[-6, -116], [4, -20], [18, 104]], [[-56, -30], [4, -20], [58, 20]]] as P2[][]) b.haar(G(p.map(([x, y]): Gl => [x, y, 4]), K), hex('#e9a5e0'), undefined, { nk: 0.6, fein: 0.9 });
}
export function staebe(b: Fellblatt, k: Koerper): void {
  const B = k.an('brust'), K: Abb = (x, y) => B(x + KERN[0], y + KERN[1]);
  for (const p of [[[-78, -170, 13], [-104, -40, 14], [-88, 80, 14], [-62, 176, 13]], [[60, -176, 13], [96, -96, 14], [142, -44, 10]], [[84, 170, 13], [104, 96, 13], [150, 54, 9]]] as Gl[][]) b.feinform(glied(G(p, K)), { f: eisen(K(0, 0), 0.7), rund: 12, ao: 0.6, aoR: 14, glanz: 0.4 }, 0.5);
  for (const y of [-172, 170]) {
    b.feinform(glied(G([[-112, y - 6, 20], [0, y + (y > 0 ? 14 : -14), 22], [112, y - 6, 20]], K)), { f: eisen(K(0, y), 0.8), rund: 16, ao: 0.7, aoR: 18, glanz: 0.35 }, 0.4);
    for (const x of [-90, 0, 90]) niete(b, K(x, y + (y > 0 ? 6 : -8)), 10);
  }
}
/** Umriss des Kerns in der Welt, für die Glut. */
export const kernform = (k: Koerper): P2[] => KERNFORM.map(([x, y]) => k.an('brust')(x + KERN[0], y + KERN[1]));
