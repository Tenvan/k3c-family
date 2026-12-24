// Zombie: wankender Stand, schlurfender Gang mit nachgezogenem Bein, Hackenschlag über den Kopf, Tod.
import { glatt, klemme, mix } from '../../core';
import { gangfuss, stuetzen, welle, type Stuetze } from '../foes/keys';
import { bewaffnet, schritt } from '../foes/skeleton';
import { BLATT } from './miner';
import { MASS, type Zombiehaltung } from './zombieBody';

const K = MASS.knoechel;
/** Länge des Stiels von der Hand bis zum Blatt, wenn die Hacke schleift. */
const LANG = 505;
export const STAND: Zombiehaltung = {
  hx: -4, hy: -442, pw: 8, bw: 30, dehn: 1, tw: 0, kx: 112, ky: -200, kw: -20, maul: 0.45, ohr: 0, nx: 0, ny: 0, vx: 470, vy: -452,
  anx: -96, any: -K, and: 0, afx: 92, afy: -K, afd: 0, schw: 0, weh: 0, kwi: -44, kvorn: 1, aw: 0, al: 322, zwei: 0, keule: 1, lx: 0, ly: 0, gl: LANG, schleif: 1, steckt: 0,
};
/** Höhe der Blattmitte über dem Boden, wenn eine Spitze aufliegt. */
const LIEGT = 108;
/** Winkel des Stiels, bei dem die vordere Spitze eine Handbreit im Boden steckt; `nah` wählt die Umdrehung. */
function einschlag(ny: number, gl: number, nah: number): number {
  const w = ((Math.atan2(BLATT, gl - 66) + Math.acos(klemme((8 - ny) / Math.hypot(BLATT, gl - 66), -1, 1))) * 180) / Math.PI;
  return w + 360 * Math.round((nah - w) / 360);
}
/** Setzt die Hände; schleift oder steckt die Hacke, folgt der Stiel der Höhe der Hand. */
function fertig(h: Zombiehaltung): Zombiehaltung {
  const o = { ...bewaffnet(h, MASS, 96), gl: h.gl, schleif: h.schleif, steckt: h.steckt }, liegt = (-Math.acos(klemme((-o.ny - LIEGT) / h.gl, -1, 1)) * 180) / Math.PI;
  return { ...o, kwi: mix(mix(h.kwi, liegt, klemme(h.schleif)), einschlag(o.ny, h.gl, h.kwi), klemme(h.steckt)) };
}

/** Stand: Er wankt um die Füße, der Kopf rollt nach, der Kiefer mahlt, die Klaue tastet. */
export function steht(u: number): Zombiehaltung {
  const w = welle(u), n = welle(u, 1, 0.17), ruck = Math.max(0, welle(u, 1, 0.62)) ** 6;
  return fertig({
    ...STAND, hx: STAND.hx + 12 * n, hy: STAND.hy + 11 - 11 * w, bw: STAND.bw - 3.2 * w, dehn: 1 + 0.024 * w, tw: 8 * welle(u, 1, 0.3), ky: STAND.ky - 7 * n, kx: STAND.kx + 5 * welle(u, 1, 0.4), kw: STAND.kw + 6.5 * welle(u, 1, 0.32) - 7 * ruck,
    maul: 0.4 + 0.18 * welle(u, 1, 0.25) + 0.3 * ruck, vx: STAND.vx + 20 * welle(u, 1, 0.45) + 22 * ruck, vy: STAND.vy + 24 * welle(u, 1, 0.3) - 18 * ruck, aw: STAND.aw + 3 * n, schw: 4 * welle(u, 1, 0.42),
  });
}

/** Gang: Das nahe Bein tritt, das ferne schleift auf der Stiefelspitze nach; bei jedem Tritt sackt der Leib ein. */
export function lauf(u: number, weg: number): Zombiehaltung {
  const n = gangfuss(u, schritt(MASS, { weg, stand: 0.56, hub: 58, vorn: 178 })), f = gangfuss(u + 0.47, schritt(MASS, { weg, stand: 0.5, hub: 13, vorn: 128 })), k = welle(u, 1, 0.04), sack = Math.max(0, welle(u, 1, 0.1));
  return fertig({
    ...STAND, hx: 6 + 10 * welle(u, 1, 0.3), hy: -434 + 12 * welle(u, 2, 0.08) + 24 * sack ** 2, pw: 9 + 5 * k, bw: 33 + 7 * welle(u, 1, 0.14) + 3 * welle(u, 2, 0.12), tw: -26 * k, ky: STAND.ky + 12 * welle(u, 1, 0.22), kw: -22 + 9 * welle(u, 1, 0.26) + 3 * welle(u, 2, 0.2),
    maul: 0.45 + 0.25 * welle(u, 1, 0.2), vx: 474 + 34 * welle(u, 1, 0.55), vy: -452 + 34 * welle(u, 1, 0.22) + 8 * welle(u, 2, 0.2), aw: -3 - 9 * k, al: 326, anx: n.x, any: n.y, and: n.dreh, afx: f.x, afy: f.y, afd: f.dreh, schw: 6 + 9 * welle(u, 1, 0.3) + 5 * welle(u, 2, 0.3),
  });
}

/** Die Hacke schlägt auf Bild 7 ein. */
export const HIEB = 7;
export const HIEBBILDER = 16;
const HIEBWEG: Stuetze<Zombiehaltung>[] = [
  [0, {}],
  // Er bückt sich und greift mit beiden Händen zu
  [1, { hx: -26, hy: -408, bw: 42, pw: 14, kw: 0, aw: -2, al: 330, zwei: 0.9, maul: 0.2, tw: -8, schw: -4, kwi: -62, gl: 470, vx: 150, vy: -380 }],
  // Aus den Knien hebt er sie an: Das Blatt steht auf Hüfthöhe hinter ihm
  [2, { hx: -40, hy: -400, bw: 32, pw: 11, kw: -8, aw: 26, al: 318, zwei: 1, schleif: 0, kwi: -94, gl: 440, tw: 4, maul: 0.4, schw: 4 }],
  // Der Stiel liegt über der Schulter, das ferne Bein hebt ab
  [3, { hx: -54, hy: -438, bw: 11, pw: 3, kw: -12, aw: 84, al: 316, kwi: -121, tw: 14, maul: 0.7, schw: 10, afx: 94, afy: -86, afd: -11 }],
  [3.9, { hx: -62, hy: -450, bw: -2, pw: -2, kw: -15, aw: 138, al: 342, kwi: -138, kvorn: 0, maul: 0.9, tw: 21, schw: 6, afx: 108, afy: -116, afd: -15 }],
  [5, { hx: -66, hy: -454, bw: -9, pw: -5, kw: -17, aw: 152, al: 350, kwi: -146, gl: 430, maul: 1, tw: 24, schw: 3, afx: 118, afy: -128, afd: -16 }, 'aus'],
  [6, { hx: -26, hy: -446, bw: 6, pw: 2, kw: -10, aw: 156, al: 356, kwi: -176, maul: 1, afx: 178, afy: -104, afd: -14, schw: -8 }],
  [HIEB, { hx: 78, hy: -356, bw: 60, pw: 24, kx: 96, ky: -190, kw: -34, aw: 58, al: 352, kwi: -283, kvorn: 1, gl: 430, steckt: 1, tw: 30, maul: 0.75, afx: 238, afy: -K, afd: 0, and: 26, any: -88, anx: -92, schw: -16 }, 'gerade'],
  [8, { hy: -336, bw: 62, aw: 56, kwi: -281, kw: -26, schw: 13, maul: 0.5 }, 'aus'],
  [9.4, { hy: -342, bw: 58, kw: -36, schw: -2, maul: 0.3 }],
];
/** Nach dem Einschlag: Er hebelt die Spitze frei, fasst kurz und lässt die Hacke wieder hinter sich sinken. */
const ZURUECK: Stuetze<Zombiehaltung>[] = [
  [9.4, { hx: 72, hy: -346, bw: 58, pw: 24, kx: 96, ky: -190, kw: -36, aw: 57, al: 352, kwi: 78, gl: 430, zwei: 1, tw: 30, maul: 0.3, schleif: 0, steckt: 1, afx: 238, and: 26, any: -88, anx: -92, schw: -2, vx: 330, vy: -420 }],
  [10.8, { hx: 44, hy: -392, steckt: 0.2, bw: 40, pw: 16, kw: -20, aw: 60, al: 330, kwi: 92, gl: 380, maul: 0.8, schw: 9 }],
  [12.4, { hx: 20, hy: -424, steckt: 0, bw: 28, pw: 9, kw: -6, aw: 44, al: 318, kwi: 28, gl: 300, zwei: 0.1, tw: 6, afx: 190, afy: -88, afd: -10, and: 6, any: -62, anx: -94, maul: 0.4, vx: 300, vy: -500 }],
  [14.2, { hx: 2, hy: -438, bw: 28, kw: -12, aw: 16, al: 320, kwi: -40, gl: 420, zwei: 0, schleif: 0.5, tw: -6, afx: 100, afy: -K - 8, afd: -3, and: 0, any: -K, anx: -96, schw: -6, vx: 440, vy: -440 }],
  [16, { ...STAND }, 'aus'],
];
export function schlaegt(i: number): Zombiehaltung {
  const h = i < 9.4 ? stuetzen(HIEBWEG, STAND, i) : stuetzen(ZURUECK, STAND, i), z = Math.sin(i * 8) * (glatt(3.6, 4.4, i) * glatt(5.8, 5.2, i) + 1.5 * glatt(7.1, 7.6, i) * glatt(10, 8, i));
  return fertig({ ...h, kwi: h.kwi + 1.6 * z, kw: h.kw + 2.4 * z });
}

const STERBEN: Stuetze<Zombiehaltung>[] = [
  [0, { bw: 34 }],
  [1.4, { hx: -52, hy: -438, bw: 2, pw: -8, kw: -38, maul: 1, aw: 30, al: 330, vx: 330, vy: -760, afx: 120, afy: -100, afd: -18, schw: 18, tw: 22, schleif: 0, kwi: -37, gl: 480 }, 'aus'],
  [3.6, { hx: -86, hy: -410, bw: 22, pw: 6, kw: 4, maul: 0.7, vx: 270, vy: -470, afx: 60, afy: -K, afd: 0, anx: -170, schw: -8, tw: -6, kwi: -56 }],
  // Die Knie brechen ein, er fällt vornüber auf Hände und Helm
  [6.4, { hx: -92, hy: -282, bw: 34, pw: 14, kw: 16, anx: -290, any: -100, and: 62, afx: -70, afy: -98, afd: 56, vx: 200, vy: -190, aw: 40, al: 300, schw: 14 }, 'wucht'],
  [8.8, { hx: -62, hy: -222, anx: -420, bw: 74, pw: 40, kw: 10, dehn: 0.9, vx: 300, vy: -62, aw: 24, al: 232, maul: 0.3, schw: -8 }, 'wucht'],
  [10.4, { hy: -212, bw: 80, kw: 4 }, 'aus'],
  [16, { hy: -208, bw: 82 }],
];
const roh = (i: number) => fertig(stuetzen(STERBEN, STAND, i));
/** Beim Taumeln entgleitet ihm die Hacke; sie bleibt auf Knauf und einer Spitze liegen. */
const LOS = 3;
export function stirbt(i: number): Zombiehaltung {
  const h = roh(i);
  if (i <= LOS) return h;
  const m = roh(LOS), fall = klemme((i - LOS) / 3), auf = klemme((i - LOS - 3) / 2.4);
  return { ...h, keule: 0, kvorn: 0, gl: m.gl, kwi: mix(m.kwi, -108, fall ** 1.4) + 4 * Math.sin(Math.PI * auf), lx: m.nx - 60 * fall - 24 * auf, ly: mix(m.ny, -36, fall * fall) - 26 * Math.sin(Math.PI * auf) };
}
