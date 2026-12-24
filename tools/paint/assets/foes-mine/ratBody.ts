// Leib der Ratte: struppiger Buckel in Büscheln, rosa Ringelschwanz, dürre Pfoten mit Krallen, spitzer Kopf mit Nagezähnen.
import { fbm, glatt, glied, hex, klemme, kurve, mix, mix3, zufall, type Form, type Gl, type Pt, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, kreuz, strecke, zwischen, type Abb, type P2 } from '../foes/rig';
import { huelle, type Huelle } from '../foes/wolfBody';
import { bueschelchen } from '../foes/wolfCoat';
import type { Gerippe, Pfote } from './ratPose';

const FELL = hex('#9a918c');
const TIEF = hex('#352b2e');
const HELL = hex('#d2c6b6');
const BAUCH = hex('#a08c7a');
const ROSA = hex('#c98a80');
const ROSA_D = hex('#6e3f42');
const ZAHN = hex('#ead69a');
const RACHEN = hex('#4a121e');
/** Auge in Kopfeinheiten. */
export const AUGE: P2 = [48, -22];
const FERN = hex('#1a1822');
/** Schatten unter Bauch und Hals: Er trennt im Schwarm ein Tier vom nächsten. */
const SCHATTEN = hex('#1d171b');
const RUECKEN = hex('#bdb2a8');

/** Pfote: schmaler Ballen, drei Zehen, dunkle Krallen. Z liegt im Ballen, x zu den Zehen. */
function zehen(b: Fellblatt, Z: Abb, lk: number, gross: number): void {
  const f = lk > 0.9 ? ROSA : mix3(ROSA_D, FERN, 0.45);
  for (const [i, w] of [-0.2, 0.06, 0.3].entries()) {
    const q = (x: number, y: number): P2 => {
      const [X, Y] = Z((x * Math.cos(w * 0.7) - y * Math.sin(w * 0.7)) * gross, (x * Math.sin(w * 0.7) + y * Math.cos(w * 0.7)) * gross + 4);
      // Beim Abstoßen knicken die Zehen am Boden, statt darin zu versinken
      return [X, Math.min(Y, -7)];
    };
    b.haar([[...q(-8, 0), 8], [...q(14, -4), 7.5], [...q(28, 2), 6]], f, f, { lk: lk * (0.8 + i * 0.1), nk: 0.8, fein: 0.6 });
    b.haar([[...q(27, 1), 5], [...q(42, 8), 0.8]], hex('#d8c8a8'), hex('#d8c8a8'), { lk: lk * 0.8, fein: 0.7 });
  }
}

/** Maße eines Laufs: halbe Breiten von Schenkel und nacktem Fuß, Wölbung, Zahl und Länge der Büschel, Streuung quer, Größe der Zehen. */
interface Lauf { schenkel: Gl; fuss: [number, number, number]; rund: number; bueschel: number; haar: number; quer: P2; zehen: number; seed: number }
const HINTEN: Lauf = { schenkel: [74, 42, 23], fuss: [21, 16, 13], rund: 50, bueschel: 26, haar: 34, quer: [60, 26], zehen: 1.15, seed: 71 };
const VORN: Lauf = { schenkel: [48, 29, 17], fuss: [16, 12, 10.5], rund: 26, bueschel: 12, haar: 24, quer: [38, 14], zehen: 0.95, seed: 73 };
/** Farben eines Laufs; ferne liegen im Schatten des Leibs. */
interface Toene { haut: RGB; fell: RGB; fleck: RGB; grund: RGB; licht: RGB; lk: number; ao: number }
const NAH: Toene = { haut: mix3(ROSA, ROSA_D, 0.25), fell: FELL, fleck: HELL, grund: FELL, licht: HELL, lk: 1, ao: 0.6 };
const WEIT: Toene = { haut: mix3(ROSA_D, FERN, 0.45), fell: mix3(TIEF, FELL, 0.25), fleck: TIEF, grund: TIEF, licht: mix3(FELL, TIEF, 0.4), lk: 0.46, ao: 0.25 };

function bein(b: Fellblatt, g: Gerippe, n: Pfote): void {
  const k = g.bein[n], m = n[0] === 'h' ? HINTEN : VORN, nah = n[1] === 'n', c = nah ? NAH : WEIT, lk = c.lk, r = zufall(m.seed), [s1, s2, s3] = m.schenkel, w = strecke(k[0], k[1]);
  const form = glied([[...k[0], s1], [...zwischen(k[0], k[1], 0.6), mix(s1, s2, 0.4)], [...k[1], s2], [...zwischen(k[1], k[2], 0.65), s3]]);
  const o: Form = { f: (x, y) => mix3(c.fell, c.fleck, 0.2 * klemme(fbm(x / 26, y / 40, 2, 5) * 2 - 0.7)), rund: m.rund, lk, ao: c.ao, aoR: 16, win: 1.7 };
  // Der nahe Schenkel wächst ohne harte Oberkante aus dem Leib
  if (nah) b.einblenden(form, o, (_x, y) => glatt(-70, 20, y - k[0][1]));
  else b.form(form, o);
  for (let i = 0; i < m.bueschel; i++) {
    const t = 0.86 * (1 - i / m.bueschel), v = (r() * 2 - 1) * mix(...m.quer, t), p = zwischen(k[0], k[1], t * 1.05);
    bueschelchen(b, r, { ort: [p[0] - Math.sin(w) * v, p[1] + Math.cos(w) * v], w: w + 0.55 + (r() - 0.5) * 0.5, l: m.haar * (0.8 + 0.5 * r()), b: 5, grund: mix3(TIEF, c.grund, 0.3 + 0.7 * r()), licht: c.licht, lk, nk: 0.42, deck: 0.85 });
  }
  // Mittelfuß bzw. Unterarm ist nackt, darüber sitzt Fell
  b.feinform(glied([[...zwischen(k[1], k[2], 0.55), m.fuss[0]], [...k[2], m.fuss[1]], [...k[3], m.fuss[2]]]), { f: c.haut, rund: 11, lk, ao: 0.35, aoR: 8, win: strecke(k[2], k[3]) }, 0.5);
  zehen(b, kreuz(k[3], g.o[`${n}a`] * (180 / Math.PI)), lk, m.zehen);
}

/** Nackter Schwanz: geringelt, oben hell, zur Spitze dünn. */
function schwanz(b: Fellblatt, g: Gerippe): void {
  const m = kurve(g.schwanz.map(([x, y]) => [x, y] as Pt), false, 5), breit = (i: number) => {
    const q = i / 5, j = Math.min(g.schwanz.length - 2, Math.floor(q));
    return mix(g.schwanz[j][2], g.schwanz[j + 1][2], q - j);
  };
  b.feinform(glied(m.map(([x, y], i) => [x, y, breit(i)] as Gl), 1), { f: (x, y) => mix3(ROSA, ROSA_D, klemme(fbm(x / 30, y / 30, 2, 8) * 1.6 - 0.45)), rund: 13, ao: 0.35, aoR: 8, win: 0.1, glanz: 0.25 }, 0.5);
  for (let i = 2; i < m.length - 3; i += 3) {
    const w = strecke([m[i - 1][0], m[i - 1][1]], [m[i + 1][0], m[i + 1][1]]), B = breit(i) * 0.9, q = (v: number): P2 => [m[i][0] - Math.sin(w) * v + Math.cos(w) * 4 * (1 - (v / B) ** 2), m[i][1] + Math.cos(w) * v];
    b.strich([[...q(-B), 1.5], [...q(0), 3], [...q(B), 1.5]], ROSA_D, { a: 0.6 });
  }
  b.strich(m.slice(0, -4).map(([x, y], i) => [x, y - breit(i) * 0.5, 0.18 * breit(i) + 1] as Gl), hex('#f0c0b0'), { a: 0.6, glanz: 0.5 });
}

/** Ton und Licht eines Büschels zur Lage v (-1 Rücken, 1 Bauch): Rücken hell, Flanke mittel, Bauchkante im Schatten. */
function fellton(v: number, k: number): { grund: RGB; licht: RGB; lk: number } {
  const tief = glatt(0.35, 0.8, v), oben = glatt(-0.15, -0.7, v), grund = mix3(mix3(mix3(TIEF, FELL, 0.08 + k * 0.62), RUECKEN, oben * (0.15 + 0.5 * k)), SCHATTEN, tief * 0.85);
  return { grund, licht: mix3(mix3(FELL, HELL, 0.15 + 0.85 * oben), BAUCH, tief), lk: 1 - 0.45 * tief };
}

/** Rumpf: heller Rücken, dunkle Kante unter Bauch und Hals, darüber Büschel von hinten nach vorn. */
function rumpf(b: Fellblatt, g: Gerippe, h: Huelle): void {
  b.form(h.rand(), { f: (x, y) => mix3(mix3(FELL, TIEF, 0.35 + 0.5 * (fbm(x / 50, y / 34, 3, 4) - 0.3)), SCHATTEN, 0.85 * glatt(-150 + g.o.y, -92 + g.o.y, y)), rund: 74, ao: 0.4, win: 3 });
  const r = zufall(7), lagen = Array.from({ length: 120 }, () => ({ u: 0.03 + 0.93 * r(), v: -0.95 + 1.85 * r(), k: r(), s: r(), l: r() })).sort((a, c) => a.u - c.u);
  for (const { u, v, k, s, l } of lagen) {
    bueschelchen(b, r, { ort: h.haut(u, v), w: h.win(u) + Math.PI - (v > 0 ? 0.5 : 0.16) + (s - 0.5) * 0.4, l: 38 + 26 * l, b: 6.5, ...fellton(v, k), nk: 0.4, deck: 0.9, bg: -0.15 });
  }
  // Rückenlinie: struppige Zacken, je nach Laune gesträubt
  for (let i = 0; i < 34; i++) {
    const u = 0.04 + (i / 34) * 0.92, st = g.o.straub * glatt(0.15, 0.4, u) * glatt(1.05, 0.8, u);
    bueschelchen(b, r, { ort: h.haut(u, -0.86), w: h.win(u) + Math.PI + 0.12 + 0.75 * st + (r() - 0.5) * 0.3, l: 34 + 14 * r() + 34 * st, b: 6.5, grund: mix3(TIEF, RUECKEN, 0.25 + 0.75 * r()), licht: HELL, nk: 0.6, bg: -0.25 });
  }
  // Halsschatten: dunkle Büschel hinter Ohr und Kiefer, der Kopf hebt sich davon ab
  for (let i = 0; i < 16; i++) {
    const v = mix(-0.5, 0.95, i / 15);
    bueschelchen(b, r, { ort: h.haut(0.9 + 0.05 * r(), v), w: h.win(0.9) + Math.PI - 0.25 + (r() - 0.5) * 0.4, l: 34 + 18 * r(), b: 6, grund: mix3(SCHATTEN, TIEF, 0.6 * r()), licht: mix3(TIEF, FELL, 0.5), nk: 0.4, deck: 0.35 + 0.5 * glatt(-0.5, 0.2, v), lk: 0.62 });
  }
  raeude(b, h);
}

/** Kahle Stelle an der Flanke mit alter Bissnarbe: So liest sich das Tier als krank, nicht als Haustier. */
function raeude(b: Fellblatt, h: Huelle): void {
  const p = ([[0.49, -0.36], [0.53, -0.46], [0.6, -0.36], [0.59, -0.14], [0.53, -0.06], [0.48, -0.16]] as P2[]).map(([u, v]) => h.haut(u, v));
  b.feinform(kurve(p as Pt[]), { f: mix3(mix3(ROSA, ROSA_D, 0.4), FELL, 0.45), rund: 16, ao: 0.4, aoR: 7, lk: 0.9, nur: true }, 0.4);
  for (const u of [0.52, 0.56]) b.strich([[...h.haut(u - 0.012, -0.4), 1.5], [...h.haut(u, -0.24), 4], [...h.haut(u + 0.012, -0.1), 1.5]], ROSA_D);
}

/** Ohr: große, rosa Muschel, am Rand eingerissen. */
function ohr(b: Fellblatt, K: Abb, [x, y]: P2, w: number, lk: number, gross: number): void {
  const O = kreuz(K(x, y), w);
  b.feinform(kurve(F([[-20, 10], [-34, -28], [-18, -62], [6, -70, 1], [8, -52, 1], [20, -62], [34, -34], [22, 8]].map(([a, c, e]) => [a * gross, c * gross, e] as Pt), O)), { f: mix3(ROSA, FELL, 0.25), rund: 12, lk, ao: 0.5, aoR: 9, win: 1.5 }, 0.6);
  b.feinform(kurve(F([[-11, 2], [-20, -28], [-9, -50], [8, -42], [20, -34], [13, 2]].map(([a, c]) => [a * gross, c * gross] as Pt), O)), { f: ROSA_D, rund: 9, lk: lk * 0.75, ao: 0, nur: true }, 0.6);
}

function kopf(b: Fellblatt, g: Gerippe): void {
  const { kopf: K, o } = g, Wo = (o.kopf + o.neig * 0.35) * (180 / Math.PI), r = zufall(79), J: Abb = (() => {
    const j = kreuz([34, 22], o.kiefer * 38);
    return (x, y) => K(...j(x - 34, y - 22));
  })(), n = o.nase * 4;
  ohr(b, K, [6, -36], Wo + 14 - 62 * o.ohr, 0.6, 0.92);
  if (o.kiefer > 0.08) b.form(kurve([...F([[30, 8], [90, 16], [138, 16]], K), ...F([[122, 30], [80, 38], [34, 34]], J)]), { f: RACHEN, rund: 8, ao: 0, lk: 0.5 });
  b.feinform(kurve(F([[14, 20], [70, 26], [118, 24], [126, 33], [104, 44], [54, 52], [4, 46]], J)), { f: mix3(BAUCH, FELL, 0.4), rund: 14, ao: 0.4, aoR: 8, win: 0.1 }, 0.6);
  b.haar(G([[116, 30, 6], [122, 12, 4.5]], J), ZAHN, ZAHN, { fein: 0.9 });
  // Schädel: flache Stirn, lange Schnauze
  b.feinform(kurve(F([[-34, -36], [0, -58], [44, -54], [84, -36], [130, -16 - n], [152, -2 - n], [150, 12], [124, 20], [70, 28], [16, 38], [-30, 36]], K)), { f: (x, y) => mix3(FELL, TIEF, 0.75 * klemme(fbm(x / 24, y / 16, 2, 9) * 2 - 0.75)), rund: 32, ao: 0.4, win: 0.15 }, 0.35);
  b.wulst(glied(G([[10, 14, 20], [44, 10, 14]], K)), 0.6, 14, 0.12).wulst(glied(G([[34, -40, 7], [70, -30, 5]], K)), 0.9, 7, 0.2);
  for (let i = 0; i < 26; i++) {
    const x = -26 + (1 - i / 26) * 104, y = mix(-46, 26, r()) * (1 - klemme((x - 40) / 130) * 0.6);
    bueschelchen(b, r, { ort: K(x, y), w: g.kopfW + Math.PI + (y < 0 ? 0.14 : -0.35), l: 20 + 16 * r(), b: 4, grund: mix3(TIEF, FELL, 0.3 + 0.7 * r()), licht: HELL, nk: 0.4, deck: 0.85 });
  }
  b.strich(G([[6, -58, 2], [48, -54, 4], [92, -33, 3.5], [136, -14 - n, 2]], K), HELL, { a: 0.75 });
  // Lefze, Nagezähne, Nase
  b.strich(G([[34, 22, 2], [84, 22, 3], [134, 14, 2]], K), TIEF, { a: 0.8 });
  for (const x of [136, 128]) b.haar(G([[x, 12, 6.5], [x - 3, 36, 5]], K), ZAHN, hex('#fff2c8'), { fein: 0.9, lk: x > 130 ? 1 : 0.7 });
  b.feinform(kurve(F([[140, -14 - n], [156, -10 - n], [160, 2 - n], [150, 8 - n], [138, 2 - n]], K)), { f: ROSA, rund: 7, ao: 0.3, aoR: 5, glanz: 0.9 }, 0.9);
  b.feinform(kurve(F([[28, -20], [44, -36], [66, -26], [62, -10], [40, -8]], K)), { f: hex('#120a12'), rund: 6, ao: 0, lk: 0.5 }, 0.9);
  for (const [y, w] of [[2, -26], [8, -4], [12, 18]]) b.haar(G([[126, y, 2.4], [112, y + w * 0.5, 2.2], [88, y + w * 1.4, 0.6]], K), hex('#e8dcc4'), undefined, { deck: 0.7, nk: 0.3 });
  ohr(b, K, [-10, -34], Wo - 8 - 66 * o.ohr, 1, 1.05);
}

export function male(b: Fellblatt, g: Gerippe): void {
  const h = huelle(g.rumpf);
  schwanz(b, g);
  bein(b, g, 'hf');
  bein(b, g, 'vf');
  rumpf(b, g, h);
  bein(b, g, 'hn');
  bein(b, g, 'vn');
  kopf(b, g);
}
