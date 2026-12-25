// Skorpion: Panzer aus überlappenden Ringen, Schweif aus fünf gekielten Gliedern mit glühendem Stachel, schwere Scheren, acht dornige Beine.
import { fbm, glied, heller, hex, klemme, kurve, mix, mix3, type Gl, type Pt, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, neben, strecke, zwischen, type Abb, type P2 } from '../foes/rig';
import type { Bein, Gerippe, Glieder, Schere } from './scorpionPose';

const HELL = hex('#f0a45a');
const MITTEL = hex('#a8502a');
const TIEF = hex('#43191a');
const GRAT = hex('#ffd596');
const NACHT = hex('#1d0d14');

/** Chitin: dunkel gewölkt mit bernsteinfarbenen Adern; das Muster hängt am Punkt o. */
const chitin = ([ox, oy]: P2, k = 1) => (x: number, y: number): RGB => {
  const n = fbm((x - ox) / 90 + 30, (y - oy) / 60 + 30, 3, 9), z = fbm((x - ox) / 16 + 90, (y - oy) / 70 + 90, 2, 23) - 0.5;
  return heller(n > 0.5 ? mix3(MITTEL, HELL, klemme((n - 0.5) * 1.7)) : mix3(MITTEL, TIEF, klemme((0.5 - n) * 2.4)), k * (1 + 0.35 * z));
};
const grat = (b: Fellblatt, p: Gl[], lk = 1, deck = 0.85) => b.bogenhaar(p, GRAT, GRAT, { deck: deck * (lk > 0.8 ? 1 : 0.45), nk: 0.35, glanz: 0.9, lk, fein: 0.7 });

/** Dorn auf Schweif und Schere. */
function dorn(b: Fellblatt, [x, y]: P2, w: number, l: number, q: number, lk: number): void {
  const c = Math.cos(w), s = Math.sin(w);
  b.haar([[x, y, q], [x + c * l * 0.55, y + s * l * 0.55, q * 0.6], [x + c * l, y + s * l, 0.8]], MITTEL, GRAT, { lk, glanz: 0.5 });
}

function bein(b: Fellblatt, g: Glieder, nah: boolean, paar: number): void {
  const { huefte: h, knie: k, fuss: f } = g, lk = nah ? 1 : 0.52, hell = nah ? 1.05 : 0.6, d = nah ? 1 : 0.86, vor = paar > 2 ? -1 : 1, w1 = strecke(h, k), w2 = strecke(k, f), a = neben(k, f, 0.72, vor * -10), zehe: P2 = [f[0] + vor * 40, f[1] - 4];
  b.form(glied([[...a, 14 * d], [f[0] - vor * 6, f[1] - 16, 11 * d], [...zehe, 3 * d]]), { f: chitin(f, hell * 0.75), rund: 9, lk, ao: 0.35, aoR: 8, glanz: 0.4 });
  b.form(glied([[...k, 23 * d], [...neben(k, f, 0.35, vor * -8), 24 * d], [...a, 14 * d]]), { f: chitin(k, hell), rund: 17, lk, ao: 0.5, aoR: 12, glanz: 0.6, win: w2 });
  for (const t of [0.28, 0.5]) dorn(b, neben(k, f, t, vor * -24 * d), w2 - vor * 0.9, 38 * d, 7, lk);
  b.form(glied([[...h, 30 * d], [...neben(h, k, 0.5, vor * -8), 36 * d], [...k, 24 * d]]), { f: chitin(h, hell * 1.05), rund: 24, lk, ao: 0.65, aoR: 16, glanz: 0.6, win: w1 });
  b.form(glied([[k[0] - 4, k[1], 25 * d], [k[0] + 4, k[1], 25 * d]]), { f: chitin(k, hell * 1.15), rund: 18, lk, ao: 0.5, aoR: 10, glanz: 0.7 });
  if (nah) grat(b, [[...neben(h, k, 0.15, vor * -22), 3], [...neben(h, k, 0.6, vor * -26), 6], [...neben(h, k, 0.96, vor * -16), 3]]);
  if (nah) grat(b, [[...neben(k, f, 0.06, vor * -15), 3], [...neben(k, f, 0.4, vor * -24), 5], [...neben(k, f, 0.7, vor * -18), 2]]);
}
export function beine(b: Fellblatt, g: Gerippe, seite: 'n' | 'f'): void {
  for (const p of [4, 1, 3, 2]) bein(b, g.bein[`${seite}${p}` as Bein], seite === 'n', p);
}

/** Schweif: Glieder wie Perlen, jedes mit zwei Kielen und einem Dorn, zur Spitze schwerer. */
function schweif(b: Fellblatt, g: Gerippe): void {
  const p = g.schweif;
  for (let i = 4; i >= 0; i--) {
    const u = p[i], o = p[i + 1], w = strecke(u, o), r = [58, 52, 50, 52, 55][i], q = (t: number, v: number, d: number): Gl => [...neben(u, o, t, v), d], f = chitin(u, 1 - i * 0.03);
    b.form(glied([q(-0.06, 0, r * 0.62), q(0.12, 0, r * 0.66)]), { f: NACHT, rund: 14, ao: 0.5, aoR: 12, lk: 0.6 });
    b.form(kurve([neben(u, o, 0, r * 0.62), neben(u, o, 0.32, r * 0.92), neben(u, o, 0.76, r), neben(u, o, 1.02, r * 0.74), neben(u, o, 1.02, -r * 0.74), neben(u, o, 0.76, -r), neben(u, o, 0.32, -r * 0.92), neben(u, o, 0, -r * 0.62)]), { f, rund: 40, ao: 0.7, aoR: 20, glanz: 0.6, win: w });
    // Außenkiel hell, Innenkiel dunkel
    b.wulst(glied([q(0.14, r * 0.3, 5), q(0.55, r * 0.4, 9), q(0.94, r * 0.3, 5)]), -1, 10, -0.3);
    grat(b, [q(0.1, -r * 0.62, 3), q(0.5, -r * 0.78, 7), q(0.94, -r * 0.6, 4)]);
    grat(b, [q(0.16, -r * 0.05, 2), q(0.5, -r * 0.08, 5), q(0.9, -r * 0.05, 3)], 1, 0.5);
    dorn(b, neben(u, o, 0.92, -r * 0.82), w - 0.75, 46, 13, 1);
  }
}

/** Giftblase und gebogener Stachel; A: x in Richtung des Schweifs, y nach innen. */
function stachel(b: Fellblatt, A: Abb): void {
  b.form(glied(G([[-10, 0, 34], [14, 0, 34]], A)), { f: NACHT, rund: 14, ao: 0.5, aoR: 12, lk: 0.6 });
  b.form(kurve(F([[2, -40], [52, -66], [108, -52], [150, -14], [176, 34], [178, 64, 1], [150, 38], [112, 22], [84, 44], [30, 46], [-4, 28]], A)), { f: (x, y) => mix3(chitin(A(40, 0))(x, y), hex('#7a2f6e'), 0.35), rund: 42, ao: 0.6, aoR: 18, glanz: 0.9, win: 0.5 });
  b.haar(G([[110, -8, 13], [152, 10, 9], [176, 56, 2]], A), NACHT, hex('#ffb8ee'), { nk: 0.7, glanz: 0.9 });
  grat(b, G([[20, -42, 4], [62, -52, 7], [112, -38, 5]], A));
}

/** Schere: Arm aus zwei Gliedern, bauchige Hand, fester und beweglicher Finger mit gezähnter Schneide. */
function schere(b: Fellblatt, s: Schere, nah: boolean): void {
  const lk = nah ? 1 : 0.6, k = nah ? 1.05 : 0.68, d = nah ? 1 : 0.9, { schulter: a, ellbogen: e, hand: h } = s, A: Abb = (x, y) => s.A(x * d, y * d);
  b.form(glied([[...a, 34 * d], [...zwischen(a, e, 0.5), 40 * d], [...e, 32 * d]]), { f: chitin(a, k), rund: 28, lk, ao: 0.6, aoR: 16, glanz: 0.6, win: strecke(a, e) });
  b.form(glied([[...e, 34 * d], [...zwischen(e, h, 0.55), 44 * d], [...h, 28 * d]]), { f: chitin(e, k), rund: 30, lk, ao: 0.65, aoR: 16, glanz: 0.6, win: strecke(e, h) });
  if (nah) grat(b, [[...neben(e, h, 0.1, -20), 3], [...neben(e, h, 0.55, -30), 6], [...neben(e, h, 0.92, -18), 3]]);
  const w = (s.auf * 34 * Math.PI) / 180, B: Abb = (x, y) => {
    const u = x - 112, v = y - 34;
    return A(112 + u * Math.cos(w) - v * Math.sin(w), 34 + u * Math.sin(w) + v * Math.cos(w));
  };
  // Beweglicher Finger unten, zuerst: Die Hand liegt darüber
  b.form(kurve(F([[92, 20], [130, 18], [190, 30, 0], [252, 16], [288, -8, 1], [262, 38], [206, 68], [138, 72], [96, 58]], B)), { f: chitin(A(60, 60), k * 0.95), rund: 22, lk, ao: 0.6, aoR: 14, glanz: 0.7, win: 0.1 });
  b.form(kurve(F([[-18, -22], [34, -72], [100, -80], [160, -58], [226, -44], [290, -6, 1], [286, 6, 1], [226, -8], [168, 2], [146, 18], [132, 54], [80, 70], [20, 54], [-16, 22]], A)), { f: chitin(A(40, -20), k * 1.05), rund: 46, lk, ao: 0.7, aoR: 20, glanz: 0.7, win: 0.2 });
  for (const x of [176, 204, 232]) b.haar(G([[x, 0, 7], [x + 5, 15, 1]], A), GRAT, GRAT, { lk });
  for (const x of [168, 198, 228]) b.haar(G([[x, 30, 7], [x + 4, 14, 1]], B), GRAT, GRAT, { lk });
  b.wulst(glied(G([[20, 24, 8], [76, 34, 11], [124, 26, 7]], A)), -0.9, 12, -0.25);
  grat(b, G([[14, -52, 4], [96, -66, 8], [206, -38, 6], [272, -10, 2]], A), lk);
  grat(b, G([[128, 60, 3], [204, 56, 5], [268, 22, 2]], B), lk, 0.6);
  for (const [x, y] of [[54, -78], [104, -82]]) dorn(b, A(x, y), -1.2, 26, 8, lk);
}

/** Rückenlinie und Bauch im Leibkreuz: t 0 hinten .. 1 vorn. */
const ruecken = (t: number) => -58 - 82 * Math.sin(Math.PI * klemme(t * 0.86 + 0.1)) ** 0.8;
const lage = (t: number) => mix(-286, 268, t);

function rumpf(b: Fellblatt, g: Gerippe): void {
  const { K, o } = g;
  b.form(kurve(F([[-270, 0], [-180, 64], [0, 86], [160, 70], [230, 26], [200, -40], [-240, -50]], K)), { f: chitin(K(0, 60), 0.5), rund: 50, lk: 0.55, ao: 0.4 });
  const N = 7;
  for (let i = 0; i <= N; i++) {
    const kopf = i === N, t0 = i * 0.098, t1 = kopf ? 1 : t0 + 0.135, x0 = lage(t0), x1 = lage(t1), hoch = 4 * Math.sin(6.283 * (o.ph + i * 0.12));
    const p: Pt[] = kopf ? [[x0 - 6, 40, 1], [x0 - 16, -40], [x0 - 2, ruecken(t0) - 4], [x0 + 60, -126], [x1 - 50, -92], [x1, -36], [x1 - 6, 14], [x1 - 60, 48], [x0 + 50, 60]] : [[x0 - 8, 46, 1], [x0 - 20, -20], [x0 - 4, ruecken(t0) - 6 + hoch], [(x0 + x1) / 2, ruecken((t0 + t1) / 2) - 7 + hoch], [x1, ruecken(t1)], [x1 + 8, 50]];
    b.form(kurve(F(p, K)), { f: chitin(K(0, 0), 0.68 + 0.035 * i), rund: kopf ? 74 : 60, ao: 0.75, aoR: 20, glanz: 0.6, win: 1.5 });
    // Heller Hinterrand der Platte, Warzenreihe
    grat(b, G([[x0 - 9, 26, 1], [x0 - 14, -30, 3], [x0 - 2, ruecken(t0) + 8 + hoch, 7]], K), 1, 0.55);
    if (!kopf) for (const y of [-18, -56]) b.form(glied(G([[(x0 + x1) / 2 + 2, y, 7], [(x0 + x1) / 2 + 6, y, 7]], K)), { f: HELL, rund: 6, ao: 0.3, aoR: 5, glanz: 0.5 });
  }
}

/** Kopfschild: Augenhügel, Seitenaugen, Kieferklauen. */
function gesicht(b: Fellblatt, g: Gerippe): void {
  const { K, o } = g, m = o.maul;
  for (const [y, w] of [[2, 0.2 + 0.5 * m], [-16, -0.1 - 0.3 * m]]) b.form(kurve(F([[232, y - 12], [276, y - 14 + 30 * w], [312, y + 40 * w, 1], [280, y + 14 + 20 * w], [236, y + 14]], K)), { f: chitin(K(250, 0), 1.1), rund: 11, ao: 0.6, aoR: 9, glanz: 0.6 });
  b.form(kurve(F([[136, -106], [166, -134], [200, -120], [212, -94], [172, -88]], K)), { f: chitin(K(170, -110), 1.05), rund: 16, ao: 0.6, aoR: 10, glanz: 0.7 });
  grat(b, G([[96, -112, 3], [160, -84, 6], [246, -34, 4]], K), 1, 0.7);
  b.wulst(glied(G([[90, -60, 8], [150, -30, 12], [220, -10, 7]], K)), -0.9, 13, -0.25);
  for (const [x, y, r] of [[184, -112, 11], [244, -46, 8]]) b.form(glied(G([[x - 2, y, r], [x + 3, y, r]], K)), { f: NACHT, rund: 7, ao: 0.3, aoR: 5, glanz: 1 });
}

export function male(b: Fellblatt, g: Gerippe): void {
  beine(b, g, 'f');
  schere(b, g.fern, false);
  stachel(b, g.stich);
  schweif(b, g);
  rumpf(b, g);
  gesicht(b, g);
  beine(b, g, 'n');
  schere(b, g.nah, true);
}
