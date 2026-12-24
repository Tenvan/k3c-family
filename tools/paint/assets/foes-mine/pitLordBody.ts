// Gruben-Fürst, gemalt: Schieferblöcke in Schichten, Gesicht unter schwerer Braue, Risse, dazu die Glut aus Brustkorb und Augen.
import { glatt, glied, hex, klemme, kurve, mix3, type Gl } from '../../core';
import type { Fellblatt } from '../foes/fur';
import type { Glut } from '../foes/glow';
import { F, G, type P2 } from '../foes/rig';
import { MAGENTA, VIOLETT, WEISSGLUT } from '../foes/tones';
import { bruch, kerbe, rissglut, widerschein, type Quelle } from './bossGlow';
import { setzeStein, type Steinart } from './bossRock';
import { band, bart, brustkorb, griffhand, guertel, hacke, KERN, kernform, krone, lorenrad, staebe, tuerstock } from './pitLordGear';
import { folge, KRONE_AB, sichtbar, STEINE, verdeckt, type Koerper, type Teil } from './pitLordPose';

const HOHL = hex('#07060a');
/** Finger der freien Hand und Zehen: Mitte im Kreuz ihres Steins, Größe, Drehung. */
const FINGER: [number, number, Steinart, number][] = [
  [-78, 96, { rx: 44, ry: 84, seed: 41, platt: 0.6, staub: 0 }, 10], [-14, 114, { rx: 46, ry: 90, seed: 42, platt: 0.6, staub: 0 }, 2], [52, 104, { rx: 44, ry: 84, seed: 43, platt: 0.6, staub: 0 }, -6], [110, 30, { rx: 42, ry: 74, seed: 47, platt: 0.6, staub: 0 }, -24],
];
const ZEHEN: [number, number, Steinart, number][] = [[-20, 26, { rx: 62, ry: 48, seed: 44, staub: 0.3 }, 0], [70, 30, { rx: 62, ry: 46, seed: 45, staub: 0.3 }, 0], [150, 32, { rx: 54, ry: 42, seed: 46, staub: 0.3 }, 0]];

/** Risse im Kreuz ihres Steins: grober Zug, größte halbe Breite, Seed. */
const RISSE: [Teil, P2[], number, number][] = [
  ['brust', [[-70, -30], [-140, 10], [-196, -30]], 15, 3], ['brust', [[60, 176], [20, 214], [40, 260]], 13, 4], ['bauch', [[40, -140], [10, -40], [60, 40], [20, 140]], 15, 5],
  ['schulterN', [[-120, 60], [-60, 130], [30, 150], [90, 196]], 13, 6], ['unterarmN', [[-90, 90], [-20, 60], [40, 110], [90, 80]], 13, 12], ['wadeN', [[-60, -100], [10, -40], [-10, 40], [40, 110]], 12, 14], ['schenkelN', [[80, -80], [30, 0], [60, 90]], 10, 15],
];
const ZUEGE = RISSE.map(([teil, p, w, seed]): [Teil, Gl[]] => [teil, bruch(p, w, seed)]);
export const AUGEN = [{ u: 24, v: -8, l: 32 }, { u: 120, v: -2, l: 21 }];

function glieder(b: Fellblatt, k: Koerper, t: Teil, teile: typeof FINGER): void {
  const A = k.an(t), l = k.lagen[t];
  for (const [x, y, art, w] of teile) setzeStein(b, art, { ort: A(x, y), w: l.w + w, lk: (l.lk ?? 1) * 0.96, ao: 0.6 });
}

/** Augenhöhlen, Nase und die Kerben der Wangen. */
function gesicht(b: Fellblatt, k: Koerper): void {
  const K = k.kopf, hoehle = (p: P2[]) => b.feinform(kurve(F(p, K)), { f: HOHL, rund: 14, ao: 0.6, aoR: 20, lk: 0.3 }, 0.9);
  hoehle([[-44, -34], [20, -44], [68, -26], [60, 14], [10, 22], [-32, 8]]);
  hoehle([[92, -30], [128, -36], [158, -20], [150, 14], [104, 16]]);
  b.wulst(glied(G([[-60, 60, 26], [0, 74, 34], [40, 62, 18]], K)), 0.8, 24, 0.1);
  setzeStein(b, { rx: 40, ry: 66, seed: 33, platt: 0.8, staub: 0 }, { ort: K(92, 34), w: k.lagen.schaedel.w - 14, ao: 0.6 });
}

/** Rachen zwischen Schädel und Kiefer. */
function rachen(b: Fellblatt, k: Koerper): void {
  const S = k.kopf, J = k.an('kiefer');
  if (k.h.maul < 0.06 || k.h.los > 0) return;
  b.form(kurve([S(-96, 60), S(40, 80), S(140, 60), J(130, -20), J(20, 0), J(-120, -10)]), { f: hex('#1d0a1c'), rund: 20, ao: 0, lk: 0.3 });
}

/** Was zu einem Stein gehört und mit ihm gemalt wird. */
const DAZU: Partial<Record<Teil, (b: Fellblatt, k: Koerper) => void>> = {
  faustN: (b, k) => (k.h.zwei > 0.6 ? griffhand(b, k, k.h.nab, 1, 48) : glieder(b, k, 'faustN', FINGER)),
  faustS: (b, k) => { if (k.h.los <= 0) griffhand(b, k, 0, 0.92, 52); },
  fussN: (b, k) => glieder(b, k, 'fussN', ZEHEN), fussS: (b, k) => glieder(b, k, 'fussS', ZEHEN),
  becken: guertel, brust: (b, k) => { brustkorb(b, k); staebe(b, k); }, schaedel: gesicht, schulterN: lorenrad,
  unterarmN: (b, k) => { band(b, k, 'unterarmN', -30, 138, 26); band(b, k, 'unterarmN', 66, 140, 22); },
  unterarmS: (b, k) => band(b, k, 'unterarmS', 70, 112, 24), wadeN: (b, k) => band(b, k, 'wadeN', 40, 146, 28),
};

/** Steine, die der Ruf aus dem Boden hebt: Ort am Boden, Höhe des Flugs, Größe, Seed. */
const BROCKEN: [number, number, number, number][] = [[-640, 400, 70, 61], [-500, 580, 50, 62], [-330, 300, 48, 63], [60, 330, 56, 64], [400, 260, 44, 65], [760, 560, 62, 66], [860, 400, 74, 67]];
export function schwebend(k: Koerper): { ort: P2; g: number; seed: number }[] {
  const { hebt } = k.h;
  return BROCKEN.map(([x, hoch, g, seed], n) => {
    const t = klemme(hebt * 1.12 - 0.02 * n), faellt = klemme((hebt - 1.05) / 0.5);
    return { ort: [x + 10 * Math.sin(hebt * 9 + n), -hoch * t ** 0.85 * (1 - faellt * faellt) + g * 1.4 * (1 - glatt(0, 0.25, t) + faellt ** 3)], g, seed };
  });
}

/** Die Hacke liegt vor dem Leib, aber unter den Händen. */
export function male(b: Fellblatt, k: Koerper): void {
  tuerstock(b, k);
  for (const t of folge(k.h)) {
    if (t === 'faustS') hacke(b, k);
    if (t === 'schaedel') rachen(b, k);
    setzeStein(b, STEINE[t], k.lagen[t]);
    for (const [teil, zug] of ZUEGE) if (teil === t) kerbe(b, G(zug, k.an(t)));
    DAZU[t]?.(b, k);
    if (t === 'kiefer') bart(b, k);
    if (t === 'braue' && k.h.los <= KRONE_AB) krone(b, k);
  }
  if (k.h.los > KRONE_AB) krone(b, k);
  if (k.h.hebt > 0) for (const s of schwebend(k)) if (s.ort[1] < -s.g * 0.5) setzeStein(b, { rx: s.g, ry: s.g * 0.86, seed: s.seed }, { ort: s.ort, w: k.h.hebt * 90 * (s.seed % 2 ? 1 : -1), ao: 0 });
}

/** Lichtquellen am Leib: Kern, Risse, Augen, Rachen. */
function quellen(k: Koerper, g: number, wach: number): Quelle[] {
  const o: Quelle[] = [{ ort: k.an('brust')(...KERN), r: 460, k: 1.15 * g }];
  for (const [t, zug] of ZUEGE) for (let i = 2; i < zug.length; i += 6) o.push({ ort: k.an(t)(zug[i][0], zug[i][1]), r: 140, k: 0.3 * g });
  for (const a of AUGEN) o.push({ ort: k.kopf(a.u, a.v + 10), r: 150, k: 0.7 * wach });
  if (k.h.hebt > 0) for (const s of schwebend(k)) if (s.ort[1] < -s.g) o.push({ ort: [s.ort[0], s.ort[1] + s.g * 1.2], r: s.g * 2.6, k: 1.2 * klemme((1.35 - k.h.hebt) * 3) });
  return o;
}

/** Kern im Brustkorb: Flächen in Magenta, weißer Grat; was davor liegt, verdeckt ihn. */
function kern(l: Glut, k: Koerper, g: number): void {
  const m = k.an('brust')(...KERN);
  l.schein(m, 330, MAGENTA, 0.3 * g, 2.2);
  if (verdeckt(k, 'brust', m)) return;
  const p = kernform(k), [oben, , , unten] = p, mitte = (t: number): P2 => [oben[0] + (unten[0] - oben[0]) * t, oben[1] + (unten[1] - oben[1]) * t];
  l.zug([[...mitte(0.04), 6], [...mitte(0.3), 38], [...mitte(0.62), 44], [...mitte(0.96), 8]], (_t, rand) => [mix3(MAGENTA, VIOLETT, 0.2 + 0.7 * rand), 0.75 * g * (1 - 0.35 * rand)]);
  l.zug([[...mitte(0.12), 2], [...mitte(0.45), 13], [...mitte(0.6), 14], [...mitte(0.88), 2]], (_t, rand) => [mix3(WEISSGLUT, MAGENTA, klemme(rand)), 0.7 * g]);
}

function traegt(l: Glut, s: { ort: P2; g: number }, k: number): void {
  const [x, y] = s.ort, g = s.g;
  if (y > -g * 0.5) return;
  l.schein([x, y + g * 1.05], g * 1.5, MAGENTA, 0.4 * k);
  for (let i = 0; i < 3; i++) l.funke([x + g * (0.5 * i - 0.5), Math.min(-10, y + g * (1.5 + 0.5 * ((i * 2) % 3)))], Math.PI / 2, g * 0.07, 0.6, 0.7 * k, i);
}

export function leuchte(l: Glut, k: Koerper, wach: number): void {
  const g = wach * k.h.glut * (k.h.los > 0 ? Math.exp(-k.h.los * 5) : 1), auge = wach * (k.h.los > 0 ? Math.exp(-k.h.los * 7) : 1);
  kern(l, k, g);
  for (const [t, zug] of ZUEGE) for (const z of sichtbar(k, t, G(zug, k.an(t)))) rissglut(l, z, g * 0.8);
  for (const a of AUGEN) l.auge({ ort: k.kopf(a.u, a.v), win: (k.lagen.schaedel.w * Math.PI) / 180 + 0.18, l: a.l, b: 10, k: auge * (0.8 + 0.2 * k.h.glut) });
  if (k.h.hebt > 0) for (const s of schwebend(k)) traegt(l, s, klemme(k.h.hebt * 3) * klemme((1.35 - k.h.hebt) * 3));
  if (k.h.maul > 0.3 && k.h.los <= 0) l.schein(k.kopf(36, 110), 130 * k.h.maul, mix3(MAGENTA, VIOLETT, 0.4), 0.4 * g * k.h.maul, 1.6);
  widerschein(l, quellen(k, g, auge));
}
