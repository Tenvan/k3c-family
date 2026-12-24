// Was der Schmelz-Titan trägt: Schulterpanzer mit Dornen und Schlot, das Ofenmaul in der Brust.
import { glied, hex, klemme, kurve, type Gl, type Pt } from '../../core';
import { F, G, type P2 } from '../foes/rig';
import { wallen } from './bossFire';
import type { Glutlage } from './bossRock';
import type { Glutblatt, Teil } from './bossSheet';
import { bronze, dorn, niete, platte, SCHWARZ } from './bossSteel';

/** Schulterpanzer: drei Schienen unter einer gewölbten Kappe; seite -1 links, 1 rechts. Links sitzt der Schlot. */
export function schulter(b: Glutblatt, S: Teil, seite: number, q: Glutlage): void {
  const m = (p: Pt[]): Pt[] => p.map(([x, y, e]) => [seite * x, y, e]), n = (p: P2[]): P2[] => p.map(([x, y]) => [seite * x, y]), { lk } = q, s = 130 + seite * 4;
  for (const [i, d] of [[2, 230], [1, 122], [0, 14]]) platte(b, S, m([[-150 - i * 4, d - 70], [90, d - 66], [240 - i * 14, d + 116, 1], [180 - i * 12, d + 206], [-60, d + 160], [-190, d + 60, 1]]), { seed: s + i, lk, rund: 30, neig: [seite * 0.4, 0.1], hell: 0.2 - i * 0.05, saum: n([[234 - i * 14, d + 122], [178 - i * 12, d + 194], [-60, d + 150], [-180, d + 66]]), niet: n([[60, d + 116]]), heiss: 0.4 * q.k });
  for (const [x, y, h, k] of [[-130, -150, 190, -20], [30, -210, 290, 10], [170, -110, 180, 60]]) if (seite > 0 || x < 0 || x > 100) dorn(b, S, [seite * x, y], h, seite * k, s + 5, lk);
  if (seite < 0) {
    // Schlot: genietetes Rohr mit Bronzekranz, oben schlägt die Flamme heraus
    platte(b, S, [[-84, -120, 1], [-74, -360, 1], [44, -360, 1], [60, -120, 1]], { seed: s + 6, lk, rund: 44, win: 1.5, niet: [[-12, -200]] });
    b.form(kurve(F([[-94, -390, 1], [64, -390, 1], [60, -326, 1], [-90, -326, 1]], S.hin)), { f: bronze(S, 31), rund: 16, lk, ao: 0.7, glanz: 0.8, win: 0, saum: 0.6 * q.k });
  }
  platte(b, S, m([[-240, -90], [-80, -240], [130, -166], [246, 40, 1], [170, 122], [-50, 96], [-216, 34, 1]]), { seed: s + 8, lk, rund: 88, neig: [seite * 0.25, -0.3], hell: 0.32, dick: 18, saum: n([[238, 44], [168, 110], [-50, 84], [-206, 32]]), niet: n([[-120, 14], [140, 40]]) });
}
/** Mündung des Schlots in den Achsen der linken Schulter. */
export const SCHLOT: P2 = [-14, -392];

/** Ofenmaul: Bronzerahmen, dahinter die Glut, davor der Rost. */
export function esse(b: Glutblatt, B: Teil, feuer: number, phase: number): void {
  platte(b, B, [[-262, -200, 1], [-146, -316, 1], [146, -316, 1], [262, -200, 1], [278, 236, 1], [-278, 236, 1]], { seed: 44, rund: 30, hell: -0.25, win: 0 });
  b.form(kurve(F([[-238, -190, 1], [-134, -292, 1], [134, -292, 1], [238, -190, 1], [252, 214, 1], [-252, 214, 1]], B.hin)), { f: bronze(B, 45), rund: 26, ao: 0.5, glanz: 0.75, win: 0, saum: 0.25 * feuer });
  for (const p of [[-206, -130], [206, -130], [-216, 60], [216, 60], [0, -262], [-130, 188], [130, 188]] as P2[]) niete(b, B, p, 32);
  // Glut: unten weiß, nach oben und zu den Seiten dunkler, von Zungen durchzogen
  const glut = (X: number, Y: number): number => {
    const [x, y] = B.her(X, Y), t = klemme((y + 220) / 390), zunge = wallen(x / 52, y / 120 + 3, phase, 46) - 0.5;
    return klemme(feuer * 1.25, 0, 1.1) * klemme(0.3 + 0.62 * t ** 0.8 - 0.42 * Math.abs(x / 170) ** 2 + zunge * 0.75, 0.08, 0.93);
  };
  b.form(kurve(F([[-164, -150, 1], [-98, -222, 1], [98, -222, 1], [164, -150, 1], [176, 160, 1], [-176, 160, 1]], B.hin)), { f: SCHWARZ, rund: 14, ao: 0.4, lk: 0.5, heiss: glut, win: 1.5 });
  const stab = (p: Gl[]): void => void b.form(glied(G(p, B.hin), 4), { f: hex('#2a2226'), rund: 7, ao: 0, lk: 0.8, glanz: 0.3, win: 1.5 });
  for (const x of [-104, -36, 34, 102]) stab([[x, 172, 10], [x + 3, 0, 9], [x, -210, 10]]);
  for (const y of [-84, 48]) stab([[-172, y, 9], [172, y + 4, 9]]);
}
