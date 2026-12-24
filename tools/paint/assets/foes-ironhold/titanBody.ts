// Schmelz-Titan: Schlackenleib in vernieteter Rüstung, in der Brust brennt die Esse. Er steht dem Betrachter zugewandt, den Blick nach rechts.
import { klemme, type Gl, type Pt } from '../../core';
import { knick, plus, richtung, zwischen, type P2 } from '../foes/rig';
import { gerippe, type Arm, type Bein, type Gerippe, type Haltung, type Mass } from '../foes/skeleton';
import { glutkern, knochen, kruste, scholle, type Glutlage } from './bossRock';
import { teil, type Glutblatt, type Teil } from './bossSheet';
import { platte } from './bossSteel';
import { esse, schulter } from './titanGear';
import { hammer } from './titanHammer';
import { titankopf } from './titanHead';

/** Einheiten: Kronenspitzen im Stand. */
export const HOCH = 2100;
export const MASS: Mass = { bein: [294, 286], arm: [400, 400], rumpf: 560, schulterN: [-560, -215], schulterF: [540, -205], huefteN: [-250, 20], huefteF: [250, 10], knoechel: 96, ballen: 150, ferse: 120 };

/** Haltung: vx, vy = Hammerhand (rechts im Bild), nx, ny = freie Hand; kwi = Richtung des Hammers, stiel = Abstand Griff bis Mitte des Kopfs, kvorn = vor (1) oder hinter (0) dem Leib, zwei = beide Hände am Stiel, los = Hammer hängt bei lx, ly. knieN, knieF = Knie am Boden, klapp = Wippen der Schulterplatten (Grad), blick = Kopf zur Seite gedreht 0..1. */
export interface Titanhaltung extends Haltung { kwi: number; stiel: number; kvorn: number; zwei: number; los: number; lx: number; ly: number; glut: number; feuer: number; krone: number; pha: number; griff: number; knieN: number; knieF: number; klapp: number; blick: number }
export type Titan = Gerippe<Titanhaltung>;

export const griff = (h: Titanhaltung): P2 => (h.los > 0.5 ? [h.lx, h.ly] : [h.vx, h.vy]);
/** Mitte des Hammerkopfs. */
export const hammerkopf = (h: Titanhaltung): P2 => plus(griff(h), richtung(h.kwi, h.stiel));

/** Wo die Knie beim Zusammenbruch neben dem Schurz aufsetzen. */
const KNIE: { n: P2; f: P2 } = { n: [-520, -128], f: [540, -132] };

/** Gerippe mit nach außen zeigenden Ellbogen, auch wenn die Hände über den Kopf gehen; beim Zusammenbruch sinken die Knie nach außen auf den Boden. */
export function titan(h: Titanhaltung): Titan {
  const zweite = plus([h.vx, h.vy], richtung(h.kwi, h.griff)), n = zwischen([h.nx, h.ny], zweite, klemme(h.zwei)), g = gerippe({ ...h, nx: n[0], ny: n[1] }, MASS);
  const arm = (a: Arm, seite: number): Arm => ({ ...a, ellbogen: knick(a.schulter, a.hand, MASS.arm, seite * klemme((a.hand[1] - a.schulter[1]) / 260, -1, 1)) });
  const bein = (l: Bein, knie: P2, k: number): Bein => ({ ...l, knie: zwischen(l.knie, [h.hx + knie[0], knie[1]], klemme(k)) });
  return { ...g, armN: arm(g.armN, -1), armF: arm(g.armF, 1), beinN: bein(g.beinN, KNIE.n, h.knieN), beinF: bein(g.beinF, KNIE.f, h.knieF) };
}

const lage = (g: Titan, lk: number, k = 1): Glutlage => ({ k: klemme(g.h.glut * k), phase: g.h.pha, lk });

function bein(b: Glutblatt, l: Bein, q: Glutlage, seed: number): void {
  const O = knochen(l.huefte, l.knie), U = knochen(l.knie, l.knoechel), Z = teil(l.knoechel, l.dreh), { lk } = q, l1 = Math.hypot(l.knie[0] - l.huefte[0], l.knie[1] - l.huefte[1]), l2 = Math.hypot(l.knoechel[0] - l.knie[0], l.knoechel[1] - l.knie[1]);
  glutkern(b, O, [[0, -30, 190], [0, l1, 150]], q, seed);
  glutkern(b, U, [[0, 0, 150], [0, l2 * 0.66, 128]], q, seed + 1);
  // Stiefel: Kappe, Rist und glühende Sohlenfuge
  platte(b, Z, [[-170, 74, 1], [-160, -20], [-60, -70], [90, -60], [200, 10], [236, 72, 1]], { seed: seed + 2, lk, rund: 36, hell: 0.25, heiss: 0.35 * q.k });
  platte(b, Z, [[-186, 52, 1], [30, 40], [248, 50, 1], [252, 96, 1], [-190, 96, 1]], { seed: seed + 3, lk, rund: 14, hell: 0.35, heiss: 0.6 * q.k });
  platte(b, O, [[-186, -60, 1], [176, -70, 1], [190, l1 * 0.5], [130, l1 * 0.86], [-140, l1 * 0.86], [-196, l1 * 0.5]], { seed: seed + 4, lk, saum: [[-150, l1 * 0.8], [0, l1 * 0.88], [140, l1 * 0.8]], hell: 0.3 });
  // Beinröhre mit Mittelgrat, darüber der Kniebuckel
  platte(b, U, [[-150, 20, 1], [150, 20, 1], [186, l2 * 0.72], [196, l2 * 1.08, 1], [-190, l2 * 1.08, 1], [-184, l2 * 0.7]], { seed: seed + 5, lk, rund: 52, win: 1.5, saum: [[-186, l2], [0, l2 * 1.05], [190, l2]], niet: [[-122, l2 * 0.7], [128, l2 * 0.7]], hell: 0.35 });
  platte(b, U, [[-22, 60, 1], [26, 60, 1], [32, l2 * 0.98, 1], [-26, l2 * 0.98, 1]], { seed: seed + 6, lk, rund: 16, hell: 0.75, win: 1.5 });
  platte(b, U, [[-176, 10], [-110, -120], [0, -160], [110, -120], [176, 10], [80, 110], [0, 150, 1], [-80, 110]], { seed: seed + 7, lk, rund: 46, saum: [[-160, 24], [-74, 104], [0, 138], [74, 104], [160, 24]], niet: [[0, -56]], hell: 0.65 });
}

/** Faust aus Schlacke mit Fingerplatten; quer zum Stiel, wenn sie greift. */
export function faust(b: Glutblatt, hand: P2, w: number, q: Glutlage, seed: number): void {
  const T = teil(hand, w), { lk } = q;
  scholle(b, T, [[-118, -110], [20, -134], [112, -96], [120, 90], [20, 132], [-110, 104]], { seed, lk, saum: 0.5 * q.k });
  for (let i = 0; i < 4; i++) {
    const y = -96 + i * 62;
    scholle(b, T, [[-60, y - 28], [70, y - 32], [136, y - 14], [138, y + 22], [70, y + 32], [-60, y + 28]], { seed: seed + i + 1, lk, saum: 0.7 * q.k, ao: 0.85 });
    platte(b, T, [[-30, y - 25, 1], [66, y - 27, 1], [80, y], [66, y + 25, 1], [-30, y + 23, 1]], { seed: seed + i + 5, lk, rund: 14, hell: 0.25, kante: 0.5 });
  }
}

function arm(b: Glutblatt, a: Arm, q: Glutlage, seed: number): void {
  const O = knochen(a.schulter, a.ellbogen), U = knochen(a.ellbogen, a.hand), { lk } = q, l1 = Math.hypot(a.ellbogen[0] - a.schulter[0], a.ellbogen[1] - a.schulter[1]), l2 = Math.hypot(a.hand[0] - a.ellbogen[0], a.hand[1] - a.ellbogen[1]);
  glutkern(b, O, [[0, 0, 140], [0, l1, 112]], q, seed);
  kruste(b, O, q, { l: [l1 * 0.2, l1 * 1.02], w: () => 132, reihen: 2, quer: 2, spalt: 16, seed });
  platte(b, O, [[-150, l1 * 0.25, 1], [150, l1 * 0.25, 1], [160, l1 * 0.72], [0, l1 * 0.84], [-158, l1 * 0.72]], { seed: seed + 2, lk, saum: [[-150, l1 * 0.7], [0, l1 * 0.8], [150, l1 * 0.7]], hell: 0.05 });
  glutkern(b, U, [[0, 0, 116], [0, l2 * 0.5, 128], [0, l2 * 0.92, 92]], q, seed + 1);
  // Unterarmröhre mit weiter Stulpe
  platte(b, U, [[-140, l2 * 0.06, 1], [0, -26], [140, l2 * 0.06, 1], [164, l2 * 0.42], [136, l2 * 0.84, 1], [-130, l2 * 0.84, 1], [-168, l2 * 0.42]], { seed: seed + 3, lk, rund: 54, win: 1.5, saum: [[-128, l2 * 0.8], [0, l2 * 0.86], [132, l2 * 0.8]], niet: [[-96, l2 * 0.56], [98, l2 * 0.56]], hell: 0.15 });
  platte(b, U, [[-190, l2 * 0.02, 1], [0, -40], [190, l2 * 0.02, 1], [176, l2 * 0.24, 1], [0, l2 * 0.14], [-176, l2 * 0.24, 1]], { seed: seed + 4, lk, rund: 24, hell: 0.4, heiss: 0.2 * q.k });
  kachel(b, a, lk, seed + 6, 0.35 * q.k);
}

/** Schlackenleib unter der Rüstung; er schimmert nur in den Fugen durch. */
function schlacke(b: Glutblatt, g: Titan): void {
  const q = lage(g, 1), B = teil(g.brust(0, 0), g.h.bw), P = teil(g.becken(0, 0), g.h.pw), leib: Gl[] = [[0, -90, 380], [0, 60, 460], [0, 380, 370], [0, 540, 310]];
  glutkern(b, P, [[-190, -10, 150], [190, -10, 150]], q, 40);
  glutkern(b, B, leib, q, 41);
  scholle(b, B, [[-430, -330], [-250, -450], [280, -450], [470, -330], [300, -230], [-280, -230]], { seed: 420, lk: 0.75, saum: 0.3 * q.k });
}

/** Ellbogenkachel: gewölbte Scheibe mit Dorn, sie deckt die Fuge zwischen den Röhren. */
function kachel(b: Glutblatt, a: Arm, lk: number, seed: number, heiss: number): void {
  const T = knochen(a.schulter, a.ellbogen), E = teil(a.ellbogen, T.w);
  platte(b, E, [[-138, -20], [-90, -118], [0, -146], [90, -118], [138, -20], [96, 100], [0, 138], [-96, 100]], { seed, lk, rund: 62, hell: 0.25, heiss, saum: [[-122, 24], [-84, 90], [0, 122], [84, 90], [122, 24]], niet: [[0, -10]] });
}

/** Bauchringe und Brustschalen. */
function rumpf(b: Glutblatt, g: Titan): void {
  const q = lage(g, 1), B = teil(g.brust(0, 0), g.h.bw);
  for (const [i, y, w] of [[2, 540, 360], [1, 425, 370], [0, 305, 390]]) platte(b, B, [[-w, y - 76, 1], [0, y - 36], [w, y - 76, 1], [w + 12, y + 44, 1], [0, y + 88], [-w - 12, y + 44, 1]], { seed: 50 + i, rund: 30, win: 0, saum: [[-w, y + 36], [-w * 0.5, y + 66], [0, y + 76], [w * 0.5, y + 66], [w, y + 36]], niet: [-0.78, 0, 0.78].map((k) => [k * w, y - 8 + 36 * (1 - Math.abs(k))] as P2), hell: 0.1 + 0.08 * i, heiss: 0.35 * q.k });
  for (const k of [-1, 1]) {
    const m = (p: Pt[]): Pt[] => p.map(([x, y, e]) => [k * x + 14, y, e]), m2 = (p: P2[]): P2[] => p.map(([x, y]) => [k * x + 14, y]);
    platte(b, B, m([[6, -390, 1], [240, -410], [480, -290, 1], [524, -60], [430, 180], [240, 300, 1], [6, 330, 1]]), { seed: 56 + k, rund: 92, win: 1.2, neig: [k * 0.45, -0.1], hell: 0.22, saum: m2([[516, -50], [430, 172], [240, 288], [20, 316]]), niet: m2([[420, -220], [446, 0], [330, 180]]) });
  }
}

/** Schurz aus fünf Platten am Hüftring, darüber die Kette. */
function schurz(b: Glutblatt, g: Titan): void {
  const P = teil(g.becken(0, 0), g.h.pw - g.h.schw * 0.5), q = lage(g, 1), w = 118;
  for (const [i, x] of [-370, -196, 200, 372, 0].entries()) {
    const h = [170, 250, 240, 160, 300][i], s = teil(P.hin(x, -60), P.w - g.h.schw * (0.6 + 0.2 * (i % 3)) + x * 0.012);
    platte(b, s, [[-w, -20, 1], [w, -20, 1], [w + 10, h], [0, h + 90, 1], [-w - 10, h]], { seed: 60 + i, rund: 32, win: 1.5, hell: (i % 3) * 0.1 - 0.42, saum: [[-w, h - 4], [0, h + 74], [w, h - 4]], heiss: 0.35 * q.k, neig: [x / 900, 0] });
  }
  platte(b, P, [[-450, -110, 1], [0, -60], [450, -110, 1], [446, -20, 1], [0, 36], [-446, -20, 1]], { seed: 66, rund: 26, win: 0, hell: 0.2, niet: [[-330, -52], [-180, -30], [180, -30], [330, -52]] });
  platte(b, P, [[-84, -84], [0, -120], [84, -84], [70, 40], [0, 92, 1], [-70, 40]], { seed: 67, rund: 30, hell: 0.35, saum: [[-70, 34], [0, 78], [70, 34]] });
}

/** Achsen einer Schulterplatte: Sie klappt um ihren Ansatz am Hals nach. */
export const schulterteil = (g: Titan, seite: number): Teil => teil(plus(seite < 0 ? g.armN.schulter : g.armF.schulter, [0, -5 * g.h.klapp]), g.h.bw - seite * g.h.klapp);

export function male(b: Glutblatt, g: Titan, wach: number): void {
  const w: Titan = { ...g, h: { ...g.h, glut: g.h.glut * wach, feuer: g.h.feuer * wach } }, { h } = w, nah = lage(w, 1), G1 = griff(h), waffe = () => hammer(b, G1, h);
  if (h.kvorn < 0.5) waffe();
  // Ein Knie am Boden liegt vor dem Schurz, ein stehendes Bein dahinter
  const beine = (kniet: boolean): void => {
    if (h.knieF > 0.5 === kniet) bein(b, w.beinF, nah, 70);
    if (h.knieN > 0.5 === kniet) bein(b, w.beinN, nah, 80);
  };
  beine(false);
  schlacke(b, w);
  schurz(b, w);
  beine(true);
  rumpf(b, w);
  esse(b, teil(w.brust(62, -20), h.bw), h.feuer, h.pha);
  titankopf(b, w.kopf, nah, h.blick);
  arm(b, w.armN, nah, 90);
  arm(b, w.armF, nah, 100);
  schulter(b, schulterteil(w, -1), -1, nah);
  schulter(b, schulterteil(w, 1), 1, nah);
  if (h.kvorn >= 0.5) waffe();
  const frei = knochen(w.armN.ellbogen, w.armN.hand).w + 90, quer = 180 - h.kwi;
  faust(b, w.armN.hand, h.zwei > 0.5 ? quer : frei, nah, 110);
  faust(b, w.armF.hand, h.los > 0.5 ? knochen(w.armF.ellbogen, w.armF.hand).w + 90 : quer, nah, 120);
}
