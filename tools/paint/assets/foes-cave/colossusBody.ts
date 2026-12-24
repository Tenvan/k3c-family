// Höhlen-Koloss, gemalt: Felsblöcke mit tiefen Fugen, Tropfsteine auf dem Buckel, Moosbärte, Fingerknöchel, glimmende Risse.
import { glatt, hex, klemme, kurve, mix, mix3, type Gl } from '../../core';
import type { Fellblatt } from '../foes/fur';
import type { Glut } from '../foes/glow';
import { F, G, type P2 } from '../foes/rig';
import { MAGENTA, VIOLETT } from '../foes/tones';
import { folge, sichtbar, STEINE, verdeckt, type Koerper, type Teil } from './colossusPose';
import { moosbart, zapfen } from './dripstone';
import { bruch, kerbe, rissglut, widerschein, type Quelle } from './glimmer';
import { setzeStein, STEIN_D, type Steinart } from './rock';

/** Höhe der höchsten Tropfsteinspitze im Stand. */
export const HOCH = 1640;
const HOHL = hex('#0a090d');

/** Tropfsteine: Fuß im Kreuz ihres Steins, Neigung, Länge, halbe Breite. */
const ZAPFEN: Partial<Record<Teil, [number, number, number, number, number][]>> = {
  buckel: [[-266, -84, -34, 170, 56], [-150, -130, -16, 226, 74], [120, -130, 26, 236, 62], [-14, -140, 7, 340, 104], [70, -132, 34, 130, 40]],
  schulterN: [[-186, -120, -46, 200, 62], [-222, 0, -80, 130, 46]],
  schulterV: [[176, 10, 84, 110, 44]],
  braue: [[-130, -34, -14, 104, 30]],
};
/** Finger der Fäuste: Mitte im Faustkreuz, Größe, Drehung. */
const FINGER: [number, number, Steinart, number][] = [
  [-118, 62, { rx: 66, ry: 92, seed: 41, moos: 0.05 }, 8], [-14, 80, { rx: 68, ry: 96, seed: 42, moos: 0.05, warm: 0.3 }, 0], [94, 66, { rx: 64, ry: 90, seed: 43, moos: 0.05 }, -8],
];
const ZEHEN: [number, number, Steinart, number][] = [[-104, 30, { rx: 66, ry: 60, seed: 44, moos: 0 }, 0], [10, 38, { rx: 70, ry: 58, seed: 45, moos: 0 }, 0], [122, 32, { rx: 62, ry: 58, seed: 46, moos: 0 }, 0]];

/** Risse im Kreuz ihres Steins: grober Zug, größte halbe Breite, Seed. */
const RISSE: [Teil, P2[], number, number][] = [
  ['brust', [[-60, -196], [-20, -96], [-46, -4], [6, 90], [90, 176]], 27, 3], ['brust', [[-46, -4], [-150, 84], [-262, 96]], 13, 4], ['brust', [[6, 90], [-30, 170], [-10, 236]], 9, 5],
  ['schulterN', [[196, -60], [226, 30], [170, 120], [130, 196]], 20, 6], ['schulterV', [[-150, 20], [-90, 90], [-110, 170]], 10, 7],
  ['unterarmV', [[-140, -118], [-30, -86], [40, -112], [150, -74]], 17, 9], ['unterarmN', [[-150, 128], [-40, 160], [40, 134], [146, 158]], 16, 12], ['becken', [[40, -60], [90, 20], [60, 100]], 8, 13],
];
const ZUEGE = RISSE.map(([teil, p, w, seed]): [Teil, Gl[]] => [teil, bruch(p, w, seed)]);
const AUGEN: { u: number; v: number; l: number }[] = [{ u: 4, v: -30, l: 34 }, { u: 116, v: -22, l: 25 }];

function finger(b: Fellblatt, k: Koerper, t: Teil, teile: typeof FINGER): void {
  const A = k.an(t), l = k.lagen[t];
  for (const [x, y, art, w] of teile) setzeStein(b, art, { ort: A(x, y), w: l.w + w, lk: (l.lk ?? 1) * 0.96, ao: 0.6 });
}

function tropfsteine(b: Fellblatt, k: Koerper, t: Teil): void {
  const A = k.an(t);
  for (const [i, [x, y, w, l, d]] of (ZAPFEN[t] ?? []).entries()) zapfen(b, { fuss: A(x, y), w: w + k.lagen[t].w, l, b: d, seed: i * 7 + x, tief: STEIN_D, hell: hex('#aab5a4'), krumm: 0.1 });
}

/** Augenhöhlen und Nasenscharte im Schädel. */
function gesicht(b: Fellblatt, k: Koerper): void {
  const K = k.kopf, hoehle = (p: P2[]) => b.feinform(kurve(F(p, K)), { f: HOHL, rund: 14, ao: 0.5, aoR: 22, lk: 0.3 }, 0.9);
  hoehle([[-62, -46], [10, -62], [58, -40], [40, 4], [-20, 8]]);
  hoehle([[82, -40], [126, -50], [164, -30], [150, 6], [98, 6]]);
  b.wulst(G([[70, -30, 20], [84, 40, 26], [92, 86, 22]], K).map(([x, y]): P2 => [x, y]), 0.9, 20, 0.1);
}

/** Rachen zwischen Schädel und Kiefer, dazu Zähne aus Stein. */
function rachen(b: Fellblatt, k: Koerper): void {
  const S = k.kopf, J = k.an('kiefer');
  if (k.h.maul < 0.06 || k.h.los > 0) return;
  b.form(kurve([S(-110, 60), S(40, 70), S(150, 40), J(164, -30), J(20, 0), J(-150, -20)]), { f: hex('#1d0a1c'), rund: 20, ao: 0, lk: 0.3 });
}
function zaehne(b: Fellblatt, k: Koerper): void {
  const J = k.an('kiefer');
  for (const [i, x] of [-112, -44, 40, 122].entries()) zapfen(b, { fuss: J(x, -34), w: k.lagen.kiefer.w + (i - 1.5) * 5, l: i === 3 || i === 0 ? 112 : 62, b: 30, seed: 60 + i, tief: hex('#6b7468'), hell: hex('#c3c9b0'), ringe: 2, krumm: 0 });
}

function bart(b: Fellblatt, k: Koerper, t: Teil, [x0, x1, y]: [number, number, number], [n, l, seed]: [number, number, number]): void {
  const A = k.an(t);
  moosbart(b, (u) => A(mix(x0, x1, u), y + 34 * Math.sin(Math.PI * u)), { n, l, b: 15, seed, weh: k.h.weh, lk: k.lagen[t].lk });
}

/** Was zu einem Stein gehört und mit ihm gemalt wird. */
const DAZU: Partial<Record<Teil, (b: Fellblatt, k: Koerper) => void>> = {
  faustV: (b, k) => finger(b, k, 'faustV', FINGER), faustN: (b, k) => finger(b, k, 'faustN', FINGER), fussV: (b, k) => finger(b, k, 'fussV', ZEHEN), fussN: (b, k) => finger(b, k, 'fussN', ZEHEN),
  kiefer: zaehne, schaedel: gesicht, buckel: (b, k) => bart(b, k, 'buckel', [-300, 240, 96], [20, 120, 71]),
  schulterN: (b, k) => bart(b, k, 'schulterN', [-190, 190, 110], [13, 140, 72]), schulterV: (b, k) => bart(b, k, 'schulterV', [-160, 160, 100], [10, 120, 73]), braue: (b, k) => bart(b, k, 'braue', [-190, -60, 30], [8, 120, 74]),
};

/** Steine, die der Ruf aus dem Boden hebt: Ort am Boden, Höhe des Flugs, Größe, Seed. */
const BROCKEN: [number, number, number, number][] = [[-640, 420, 78, 51], [-620, 1440, 60, 52], [-350, 240, 58, 53], [40, 300, 74, 54], [420, 200, 50, 55], [600, 1490, 64, 56], [690, 330, 84, 57], [745, 1130, 46, 58]];
function schwebend(k: Koerper): { ort: P2; g: number; seed: number }[] {
  const { hebt } = k.h;
  return BROCKEN.map(([x, hoch, g, seed], n) => {
    const t = klemme(hebt * 1.25 - 0.03 * n), faellt = klemme((hebt - 1.05) / 0.5);
    return { ort: [x + 10 * Math.sin(hebt * 9 + n), -hoch * glatt(0, 1, t) * (1 - faellt * faellt) + g * 1.4 * (1 - glatt(0, 0.25, t) + faellt ** 3)], g, seed };
  });
}
function brocken(b: Fellblatt, k: Koerper): void {
  if (k.h.hebt <= 0) return;
  for (const s of schwebend(k)) if (s.ort[1] < -s.g * 0.5) setzeStein(b, { rx: s.g, ry: s.g * 0.86, seed: s.seed, moos: 0.3 }, { ort: s.ort, w: k.h.hebt * 90 * (s.seed % 2 ? 1 : -1), ao: 0 });
}

export function male(b: Fellblatt, k: Koerper): void {
  for (const t of folge(k.h)) {
    tropfsteine(b, k, t);
    if (t === 'kiefer') rachen(b, k);
    setzeStein(b, STEINE[t], k.lagen[t]);
    for (const [teil, zug] of ZUEGE) if (teil === t) kerbe(b, G(zug, k.an(t)));
    DAZU[t]?.(b, k);
  }
  brocken(b, k);
}

/** Lichtquellen am Leib: Risse, Augen, Rachen. */
function quellen(k: Koerper, g: number, wach: number): Quelle[] {
  const o: Quelle[] = [];
  for (const [t, zug] of ZUEGE) for (let i = 2; i < zug.length; i += 5) o.push({ ort: k.an(t)(zug[i][0], zug[i][1]), r: 190, k: 0.5 * g * (t === 'unterarmV' ? 1 - k.h.hinter : 1) });
  for (const a of AUGEN) o.push({ ort: k.kopf(a.u, a.v + 10), r: 170, k: 0.75 * wach });
  if (k.h.hebt > 0) for (const s of schwebend(k)) if (s.ort[1] < -s.g) o.push({ ort: [s.ort[0], s.ort[1] + s.g * 1.2], r: s.g * 2.6, k: 1.2 * klemme((1.35 - k.h.hebt) * 3) });
  o.push({ ort: k.an('kiefer')(20, -60), r: 330, k: 1.3 * k.h.maul * g });
  return o;
}

/** Was einen schwebenden Stein trägt: Schein von unten und ein paar Funken, die nach unten wegfallen. */
function traegt(l: Glut, s: { ort: P2; g: number }, k: number): void {
  const [x, y] = s.ort, g = s.g;
  if (y > -g * 0.5) return;
  l.schein([x, y + g * 1.05], g * 1.5, MAGENTA, 0.4 * k);
  for (let i = 0; i < 3; i++) l.funke([x + g * (0.5 * i - 0.5), Math.min(-10, y + g * (1.5 + 0.5 * ((i * 2) % 3)))], Math.PI / 2, g * 0.07, 0.6, 0.7 * k, i);
}

export function leuchte(l: Glut, k: Koerper, wach: number): void {
  const g = wach * k.h.glut * (k.h.los > 0 ? Math.exp(-k.h.los * 5) : 1), auge = wach * (k.h.los > 0 ? Math.exp(-k.h.los * 9) : 1);
  for (const [t, zug] of ZUEGE) for (const z of sichtbar(k, t, G(zug, k.an(t)))) rissglut(l, z, t === 'unterarmV' ? g * (1 - 0.88 * k.h.hinter) : g);
  for (const a of AUGEN) if (!verdeckt(k, 'braue', k.kopf(a.u, a.v))) l.auge({ ort: k.kopf(a.u, a.v), win: (k.lagen.schaedel.w * Math.PI) / 180 + 0.16, l: a.l, b: 10, k: auge * (0.8 + 0.2 * k.h.glut) });
  if (k.h.hebt > 0) for (const s of schwebend(k)) traegt(l, s, klemme(k.h.hebt * 3) * klemme((1.35 - k.h.hebt) * 3));
  // Glut tief im Rachen
  if (k.h.maul > 0.3 && k.h.los <= 0) {
    l.schein(k.kopf(36, 128), 150 * k.h.maul, mix3(MAGENTA, VIOLETT, 0.4), 0.42 * g * k.h.maul, 1.6);
  }
  widerschein(l, quellen(k, g, auge));
}
