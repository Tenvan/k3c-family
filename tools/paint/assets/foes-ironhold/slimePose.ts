// Lavaschleim: Haltung und Verformung. Einheit rund 0,1 Bildpunkt, Boden y = 0; der Panzer ist in Ruhe 800 hoch.
// Lage auf dem Leib: u 0 Schwanz .. 1 Maul, v 0 Boden .. 1 Oberfläche.
import { glatt, hex, klemme, kurve, mix, type Pt } from '../../core';
import type { P2 } from '../foes/rig';

export const BASALT = hex('#756d74');
export const BASALT_H = hex('#b4a8ab');
export const BASALT_D = hex('#332c32');

/** Fünf Sohlenpunkte b0..b4 von hinten nach vorn: Sie haften am Boden, der Leib dazwischen staucht und streckt sich. */
export interface Pose extends Record<string, number> {
  b0: number; b1: number; b2: number; b3: number; b4: number;
  /** Höhe, Neigung nach vorn, angehobener Vorderleib, vorgeschobenes Maul. */
  hoch: number; lehn: number; kopf: number; schub: number;
  /** Maul 0..1, Glut 0..1, Phase der Tropfen, zurückgelegter Weg für die Spur (0 = keine). */
  maul: number; glut: number; ph: number; spur: number;
  /** Atemwelle durch die Schollen 0..1, Fäden, die das Maul beim Herabklatschen nach oben hinten nachzieht 0..1, Erkalten von außen nach innen 0..1, Bugwelle 0..1. */
  atem: number; zieh: number; kalt: number; woge: number;
}
export const RUHE = [-620, -300, 30, 355, 690];
export const STAND: Pose = { b0: RUHE[0], b1: RUHE[1], b2: RUHE[2], b3: RUHE[3], b4: RUHE[4], hoch: 1, lehn: 0, kopf: 0, schub: 0, maul: 0.35, glut: 1, ph: 0, spur: 0, atem: 1, zieh: 0, kalt: 0, woge: 0 };

/** Umriss des Rückens in Ruhe: Lage u, Höhe. */
const RUECKEN: P2[] = [[0, 60], [0.05, 190], [0.13, 390], [0.26, 610], [0.4, 735], [0.54, 770], [0.7, 740], [0.82, 660], [0.92, 540], [1, 400]];
const STUFEN = 100;

export interface Leib { o: Pose; haut: (u: number, v: number) => P2; hoehe: (u: number) => number; innen: (x: number, y: number) => P2; glimm: (u: number, t: number) => number; win: (u: number) => number; rand: P2[] }

const zwischen = (p: P2[], u: number): number => {
  let i = 0;
  while (i < p.length - 2 && u > p[i + 1][0]) i++;
  const [a, b] = [p[i], p[i + 1]], t = klemme((u - a[0]) / (b[0] - a[0]));
  return mix(a[1], b[1], t);
};

/** Sohle und Höhe je Stufe: Wo der Leib gestaucht ist, quillt er auf. */
function profil(o: Pose): { x: number[]; h: number[] } {
  const b = [o.b0, o.b1, o.b2, o.b3, o.b4], x = kurve(b.map((v, i) => [i, v] as Pt), false, STUFEN / 4).map((p) => p[1]);
  const roh = x.map((_v, i) => {
    const a = Math.max(0, i - 9), e = Math.min(STUFEN, i + 9), weit = (x[e] - x[a]) / ((e - a) * ((RUHE[4] - RUHE[0]) / STUFEN));
    return zwischen(RUECKEN, i / STUFEN) * o.hoch * klemme(Math.max(0.2, weit) ** -0.62, 0.55, 1.6);
  });
  return { x, h: roh.map((_v, i) => roh.slice(Math.max(0, i - 4), i + 5).reduce((s, q) => s + q, 0) / (Math.min(STUFEN, i + 4) - Math.max(0, i - 4) + 1)) };
}

export function leib(o: Pose): Leib {
  const { x, h } = profil(o), an = (f: number[], u: number) => {
    const k = klemme(u) * STUFEN, i = Math.min(STUFEN - 1, Math.floor(k));
    return mix(f[i], f[i + 1], k - i);
  };
  const hebung = (u: number) => o.kopf * 330 * glatt(0.52, 1, u) ** 1.3, bauch = (u: number, v: number) => glatt(0.72, 1, u) * Math.sin(Math.PI * klemme(0.14 + v * 0.8)) * (110 + 130 * o.schub);
  const haut = (u: number, v: number): P2 => [an(x, u) + o.lehn * 220 * v * v * glatt(0, 0.4, u) + bauch(u, v) - 60 * o.kopf * v * glatt(0.5, 1, u), -an(h, u) * v - hebung(u) * (0.75 + 0.25 * v)];
  const rand: P2[] = [];
  for (let i = 0; i <= 40; i++) rand.push(haut(i / 40, 1));
  for (let i = 9; i >= 0; i--) rand.push(haut(1, i / 10));
  for (let i = 39; i > 0; i--) rand.push(haut(i / 40, 0));
  const win = (u: number) => {
    const a = haut(klemme(u - 0.05), 1), b = haut(klemme(u + 0.05), 1);
    return Math.atan2(b[1] - a[1], b[0] - a[0]);
  };
  // Umkehrung für Muster, die an der Haut hängen: erst die Sohle suchen, dann die Höhe
  const innen = (X: number, Y: number): P2 => {
    let i = 0;
    while (i < STUFEN && x[i] < X - (i > 72 ? bauch(i / STUFEN, 0.5) : 0)) i++;
    const u = i / STUFEN;
    return [u, klemme((-Y - hebung(u) * 0.8) / Math.max(60, an(h, u)), -0.1, 1.1)];
  };
  // Erkaltet: Die Glut zieht sich von beiden Enden zur Mitte zurück
  const glimm = (u: number, t: number) => t * (1 - 0.95 * klemme(o.kalt * 2.2 - 1.2 * (1 - Math.abs(u - 0.55) * 2)));
  return { o, haut, hoehe: (u) => an(h, u), innen, glimm, win, rand };
}
