// Kaltes Werk: eine aufgegebene Halle aus Eisen. Keine Glut, blaues Zwielicht; Brücken aus Fachwerk queren den Raum, dicke Rohre fallen
// senkrecht, Ketten hängen, ein Teil ist eingestürzt.
import { glatt, zufall, type Ebenen, type Stueck } from '../../core';
import type { Relief } from '../cave/relief';
import { BLECH, fertig, form, gegend, kante, kette, panorama, rohr, traeger } from './common';
import { bogen, kasten, zahnrad } from '../shared/region/shapes';

/** Fachwerkbrücke; `bogenhoehe` > 0 spannt einen Bogen darunter. */
function bruecke(R: Relief, x0: number, y0: number, x1: number, y1: number, hoch: number, dick: number, z: number, bogenhoehe = 0): void {
  const n = Math.max(3, Math.round((x1 - x0) / (hoch * 1.1))), yy = (t: number) => y0 + (y1 - y0) * t, xx = (t: number) => x0 + (x1 - x0) * t;
  traeger(R, x0, y0, x1, y1, dick * 1.5, z + 2);
  traeger(R, x0, y0 - hoch, x1, y1 - hoch, dick, z + 2);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    traeger(R, xx(t), yy(t), xx(t), yy(t) - hoch, dick * 0.8, z);
    if (i < n) traeger(R, xx(t), yy(t) - (i % 2 ? hoch : 0), xx(t + 1 / n), yy(t + 1 / n) - (i % 2 ? 0 : hoch), dick * 0.7, z - 1);
    if (bogenhoehe) {
      const tief = (s: number) => bogenhoehe * (2 * s - 1) ** 2;
      if (i < n) traeger(R, xx(t), yy(t) + 8 + tief(t), xx(t + 1 / n), yy(t + 1 / n) + 8 + tief(t + 1 / n), dick * 1.2, z);
      traeger(R, xx(t), yy(t), xx(t), yy(t) + tief(t) + 8, dick * 0.6, z - 1);
    }
  }
}

/** Hoher Bogen aus Eisen, die Rippe der Halle. */
function rippe(R: Relief, x: number, b: number, hoch: number, dick: number, z: number): void {
  form(R, { ...BLECH, x, y: 590 - hoch / 2, b: b + dick, h: hoch / 2 + dick, z, d: (u, v) => {
    const w = v - hoch / 2, aussen = bogen(b, hoch)(u, w), innen = bogen(b - dick, hoch - dick)(u, w), steg = dick * 0.12 - Math.abs(Math.sin((Math.atan2(w + hoch * 0.4, u) * 21)) * dick * 0.4);
    return Math.max(Math.min(aussen, dick * 0.22 - aussen), Math.min(innen + dick * 0.22, -innen), Math.min(aussen, -innen, steg));
  } });
}

function fern(): Ebenen {
  return fertig(panorama({
    seed: 3203, boden: kante(574, [[1500, 300, -34]], 12, 3201), tiefe: 0.6, ruhe: 1, strich: 0.42, bruch: 0.5, dunst: (_x, y) => 0.26 + 0.38 * glatt(160, 570, y),
    mehr: (R) => {
      for (const [i, x] of [240, 720, 1200, 1680, 2160, 2640].entries()) rippe(R, x, 236, 600, 40, 4 + (i % 2) * 5);
      bruecke(R, 0, 392, 1180, 392, 40, 8, 20, 90);
      bruecke(R, 1660, 330, 2880, 350, 44, 8, 20, 80);
      for (const x of [470, 520, 1940, 2420]) rohr(R, x, -60, x, 580, 26, 12);
      form(R, { ...BLECH, x: 1430, y: 300, b: 130, h: 130, z: 14, d: zahnrad(112, 22, 16, 22, 6) });
    },
  }));
}

/** Vorn: abgebrochene Brücke, herabgestürzte Träger, schwere Ketten. */
function nah(): Ebenen {
  const r = zufall(3230);
  return fertig(panorama({
    seed: 3233, boden: kante(606, [[1300, 260, -60], [2500, 200, -24]], 16, 3231), tiefe: 0.9, ruhe: 0.95, strich: 0.5, bruch: 0.6, dunst: (_x, y) => 0.08 + 0.32 * glatt(120, 600, y),
    mehr: (R) => {
      bruecke(R, -260, 250, 880, 262, 74, 14, 20);
      bruecke(R, 880, 264, 1240, 548, 70, 13, 18);
      for (const x of [260, 2300]) { rohr(R, x, -60, x, 616, 54, 10); rohr(R, x + 74, -60, x + 74, 616, 30, 8); }
      rohr(R, 1700, 96, 2300, 96, 38, 8);
      rohr(R, 1700, 96, 1700, -60, 38, 7);
      for (const [x, y] of [[620, 210], [1500, 330], [1910, 420], [2040, 260], [2620, 380]] as const) kette(R, x, -60, y, 13, 26);
      form(R, { ...BLECH, x: 1910, y: 452, b: 60, h: 50, z: 28, d: kasten(46, 30) });
      for (let i = 0; i < 16; i++) { const x = 1050 + r() * 520, w = (r() - 0.5) * 1.6; traeger(R, x, 600, x + Math.sin(w) * 150, 600 - Math.cos(w) * (50 + 100 * r()), 11, 24 + i); }
    },
  }));
}

export const kalteswerk: Stueck[] = [gegend('werk-fern', fern), gegend('werk-nah', nah)];
