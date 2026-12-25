// Wüste der Welt Nil, Art „fern“: Tafelberge mit Felswand und Schutthang (fern), Dünen mit scharfem Kamm (nah).
import { fbm, glatt, klemme, lege, mix, ringfbm, type Ebenen } from '../../core';
import { BREITE, GEH, ringkamm, sanft, spalte } from '../landscape/common';
import { FERNE_UNTEN } from '../landscape/mountains';
import { pm, Tonbild } from '../landscape/toneImage';

/** Tafelbergkette: Kanten als [x, y, Höhe der Felswand], Zittern, Dunst am Kamm. */
interface Tafel { kanten: [number, number, number][]; amp: number; seed: number; dn: number; oben: number; ruhe: number }

/** Stufenlinie: Zwischen zwei Stützpunkten bleibt die Höhe lange gleich und springt dann. */
function stufen(p: [number, number][], seed: number, amp: number, scharf: number): Float32Array {
  const linie = new Float32Array(BREITE), n = p.length;
  for (let x = 0; x < BREITE; x++) {
    let k = 0;
    while (k < n && p[k][0] <= x) k++;
    const [ax, ay] = p[(k + n - 1) % n], [bx, by] = p[k % n], von = k ? ax : ax - BREITE, bis = k < n ? bx : bx + BREITE, t = (x - von) / (bis - von);
    const fein = ringfbm(x, seed, BREITE, 11, 1, 3, seed + 9) - 0.5, grob = ringfbm(x, seed, BREITE, 90, 1, 2, seed) - 0.5;
    linie[x] = mix(ay, by, glatt(0.5 - scharf, 0.5 + scharf, t + fein * 0.1)) + grob * amp + fein * amp * 0.4;
  }
  return linie;
}

/** Ton und Licht an der Wand: senkrechte Rinnen, dazu waagerechte Gesteinsbänder. */
function fels(x: number, tief: number, seed: number): [number, number] {
  // Die Rinnen schwingen und stehen in Gruppen, dazwischen bleibt die Wand glatt.
  const lauf = x + (ringfbm(x, tief, BREITE, 60, 34, 2, seed + 11) - 0.5) * 34, dicht = 0.35 + 0.65 * glatt(0.4, 0.62, ringfbm(x, 1, BREITE, 150, 1, 2, seed + 13)), bei = (X: number) => (ringfbm(X, tief, BREITE, 34, 90, 2, seed) - 0.5) * 1.1 + (ringfbm(X, tief, BREITE, 11, 46, 2, seed + 1) - 0.5) * 0.5 * dicht;
  const rinne = bei(lauf), band = fbm((tief + (lauf - x) * 0.2) / 7, 3, 2, seed + 4) - 0.5;
  return [0.42 + rinne * 0.42 + band * 0.3, klemme((rinne - bei(lauf + 4)) * 5, -0.85, 0.85)];
}

/** Schutthang darunter: Rippen, die sich nach unten auffächern. */
function schutt(x: number, tief: number, seed: number): [number, number] {
  const lauf = x + (ringfbm(x, 1, BREITE, 120, 1, 2, seed + 7) - 0.5) * tief * 1.6, rippe = ringfbm(lauf, tief, BREITE, 26, 120, 3, seed + 2) - 0.5, rechts = ringfbm(lauf + 4, tief, BREITE, 26, 120, 3, seed + 2) - 0.5;
  return [0.46 + rippe * 0.34, klemme((rippe - rechts) * 7, -0.8, 0.8)];
}

function tafelberge(q: Tafel): Tonbild {
  const kamm = stufen(q.kanten.map(([x, y]) => [x, y]), q.seed, q.amp, 0.09), wand = stufen(q.kanten.map(([x, , w]) => [x, w]), q.seed + 1, 8, 0.2), b = new Tonbild(BREITE, FERNE_UNTEN - q.oben, true), win = new Float32Array(b.w * b.h);
  const neig = (x: number) => (kamm[spalte(x + 5)] - kamm[spalte(x - 5)]) / 10;
  b.fuelle((x, j) => {
    const tief = j + q.oben + 0.5 - kamm[x];
    if (tief < 0) return null;
    const w = Math.max(6, wand[x] * (1 - klemme(Math.abs(neig(x)) * 0.5))), u = glatt(w - 5, w + 7, tief), [t1, l1] = fels(x, tief, q.seed), [t2, l2] = schutt(x, tief - w, q.seed), kante = Math.exp(-tief / 3) * 0.2 + Math.exp(-(((tief - w) / 4) ** 2)) * -0.16;
    win[j * b.w + x] = mix(1.5, 0.75 * Math.sign(l2 || 1), u);
    return [klemme(0.4 + (mix(t1, t2, u) - 0.4 + kante) * q.ruhe), pm((mix(l1, l2, u) + klemme(neig(x) * 0.6, -0.5, 0.5)) * q.ruhe), q.dn + (1 - q.dn) * glatt(0, 190, tief) * 0.92, klemme(tief)];
  });
  const winkel = (x: number, y: number) => win[Math.floor(y) * b.w + Math.floor(x)];
  b.uebermale({ winkel, sperre: true, kr: 0.2, abstand: 6, l: 10, b: 2, dreh: 0.2, seed: q.seed, deck: 0.55, ton: 0.12, var: 0.24 });
  return b.uebermale({ winkel, sperre: true, kr: 0.2, abstand: 8, l: 6, b: 1.1, dreh: 0.3, seed: q.seed + 1, deck: 0.45, ton: 0.18, var: 0.3 });
}

export function bergeFern(): Ebenen {
  const oben = 170, z = tafelberge({
    seed: 87, amp: 9, dn: 0.5, oben, ruhe: 0.7,
    kanten: [[0, 372, 26], [220, 330, 50], [470, 330, 52], [620, 398, 20], [880, 356, 44], [1080, 356, 40], [1230, 408, 16], [1500, 346, 52], [1790, 340, 56], [1920, 402, 20], [2160, 362, 38], [2420, 318, 60], [2660, 322, 58], [2800, 392, 24], [3060, 366, 40], [3300, 336, 50], [3520, 340, 46], [3660, 396, 20]],
  }).ebene();
  lege(z, tafelberge({
    seed: 101, amp: 11, dn: 0.18, oben, ruhe: 1,
    kanten: [[0, 432, 20], [150, 392, 46], [390, 388, 52], [500, 446, 14], [760, 452, 12], [900, 414, 40], [1040, 418, 36], [1120, 462, 10], [1390, 466, 10], [1560, 398, 60], [1740, 392, 66], [1850, 440, 24], [2040, 460, 12], [2240, 420, 40], [2460, 414, 44], [2560, 456, 12], [2790, 402, 56], [2960, 398, 60], [3050, 452, 16], [3330, 462, 12], [3480, 410, 48], [3680, 416, 42]],
  }).ebene(), 0, 0);
  return { farbe: z, fx: 0, fy: GEH - oben };
}

/** Dünenzug: Kamm, Dunst; `lauf` = wie weit der Kamm im Bild nach vorn schwingt. */
interface Zug { punkte: [number, number][]; amp: number; seed: number; dn: number; lauf: number }

/** Eine Düne: Der Kamm teilt sie in Sonnen- und Schattenseite, Windrippel laufen am Hang entlang. */
function duene(q: Zug, oben: number): Tonbild {
  const h = sanft(ringkamm(q.punkte, q.amp, q.seed), 12), b = new Tonbild(BREITE, FERNE_UNTEN - oben, true), win = new Float32Array(b.w * b.h);
  b.fuelle((x, j) => {
    const tief = j + oben + 0.5 - h[x];
    if (tief < 0) return null;
    const schwung = (ringfbm(x, tief, BREITE, 180, 90, 2, q.seed + 3) - 0.5) * tief * q.lauf, X = spalte(x + schwung + tief * 0.55), hang = (h[spalte(X + 14)] - h[spalte(X - 14)]) / 28;
    const seite = klemme(hang * 7, -1, 1), rippel = Math.sin((tief * 0.62 + ringfbm(x, tief, BREITE, 40, 12, 2, q.seed + 5) * 9) * 1.35) * 0.035 * glatt(6, 26, tief), koerper = ringfbm(x, tief, BREITE, 120, 26, 3, q.seed + 8) - 0.5;
    win[j * b.w + x] = Math.atan(hang) + 0.32 * seite * glatt(0, 50, tief);
    return [klemme(0.42 + koerper * 0.2 + rippel + Math.exp(-tief / 3.4) * 0.2 - 0.05 * Math.abs(seite)), pm(seite * 0.62 * (1 - 0.5 * glatt(30, 150, tief))), q.dn + (1 - q.dn) * glatt(10, 170, tief) * 0.9, klemme(tief)];
  });
  const winkel = (x: number, y: number) => win[Math.floor(y) * b.w + Math.floor(x)];
  b.uebermale({ winkel, sperre: true, kr: 0.3, abstand: 7, l: 19, b: 2.1, dreh: 0.1, seed: q.seed, deck: 0.5, ton: 0.07, var: 0.18 });
  return b.uebermale({ winkel, sperre: true, kr: 0.3, abstand: 9, l: 12, b: 1, dreh: 0.14, seed: q.seed + 1, deck: 0.4, ton: 0.12, var: 0.22 });
}

const DUENEN: Zug[] = [
  { amp: 10, seed: 131, dn: 0.3, lauf: 1.2, punkte: [[0, 492], [210, 446], [420, 498], [640, 470], [830, 506], [1010, 478], [1210, 512], [1430, 452], [1650, 500], [1860, 460], [2080, 506], [2290, 464], [2500, 510], [2700, 456], [2930, 502], [3140, 476], [3330, 508], [3560, 450], [3720, 490]] },
  { amp: 12, seed: 141, dn: 0.06, lauf: 1.8, punkte: [[0, 520], [180, 540], [400, 496], [610, 544], [860, 520], [1080, 552], [1330, 524], [1540, 548], [1760, 502], [1990, 546], [2200, 522], [2420, 554], [2640, 508], [2850, 548], [3060, 526], [3270, 556], [3470, 514], [3680, 544]] },
];

export function bergeNah(): Ebenen {
  const oben = 370, z = duene(DUENEN[0], oben).ebene();
  lege(z, duene(DUENEN[1], oben).ebene(), 0, 0);
  return { farbe: z, fx: 0, fy: GEH - oben };
}
