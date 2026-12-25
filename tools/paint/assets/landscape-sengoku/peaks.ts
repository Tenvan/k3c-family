// Berge der Welt Sengoku, Art „fern“: steile Kegel mit senkrechten Falten im Nebel, Kiefern auf den Graten. Davor als Wahrzeichen der Schneeberg mit der Burg.
import { Bild, fbm, glatt, klemme, lege, ringfbm, strich, zufall, type Ebenen } from '../../core';
import { BREITE, GEH, ringkamm, sanft, spalte } from '../landscape/common';
import { ruhig } from '../landscape/farTrees';
import { FERNE_UNTEN } from '../landscape/mountains';
import { pm, Tonbild } from '../landscape/toneImage';
import { festung } from './farBuildings';
import { fernkiefer } from './pines';

/** Kamm, Zittern, Dunst am Kamm und Tiefe bis voll, Ruhe der Töne, Größe der Kiefern. */
export interface Kette { punkte: [number, number][]; amp: number; seed: number; dn: number; tiefe: number; ruhe: number; oben: number; kiefer: number }

export function kette(q: Kette): Tonbild {
  const h = ringkamm(q.punkte, q.amp, q.seed), weich = sanft(h, 16), b = new Tonbild(BREITE, FERNE_UNTEN - q.oben, true), win = new Float32Array(b.w * b.h), hang = (x: number) => (weich[spalte(x + 12)] - weich[spalte(x - 12)]) / 24;
  b.fuelle((x, j) => {
    const tief = j + q.oben + 0.5 - h[x];
    if (tief < 0) return null;
    // Falten laufen vom Grat ab und fächern nach unten auf.
    const s = hang(x), lauf = x - s * tief * 0.62 + (ringfbm(x, tief, BREITE, 70, 50, 2, q.seed + 4) - 0.5) * 26, bei = (X: number) => ringfbm(X, tief, BREITE, 30, 150, 3, q.seed + 2) - 0.5, falte = bei(lauf), kante = falte - bei(lauf + 4);
    const seite = klemme(s * 0.9, -1, 1) * glatt(150, 0, tief);
    win[j * b.w + x] = Math.atan2(1, s * 0.62 + 0.001) + klemme(kante * 3, -0.3, 0.3);
    return [klemme(0.42 + (falte * 0.5 + Math.exp(-tief / 5) * 0.14) * q.ruhe), pm(klemme(seite * 0.7 + kante * 7, -0.95, 0.95) * q.ruhe), q.dn + (1 - q.dn) * glatt(10, q.tiefe, tief + (ringfbm(x, j, BREITE, 160, 40, 2, q.seed + 6) - 0.5) * 70) * 0.95, klemme(tief)];
  });
  const winkel = (x: number, y: number) => win[Math.floor(y) * b.w + Math.floor(x)];
  b.uebermale({ winkel, sperre: true, kr: 0.3, abstand: 6, l: 14, b: 2.2, dreh: 0.14, seed: q.seed, deck: 0.55, ton: 0.1, var: 0.24 });
  const r = zufall(q.seed + 9), f = ruhig(4, 0.3);
  for (let x = 0; q.kiefer && x < BREITE; x += 9 + r() * 20) {
    if (ringfbm(x, 7, BREITE, 110, 1, 2, q.seed + 12) < 0.5) continue;
    const y = h[spalte(x)] - q.oben + 3 + r() * r() * 46;
    fernkiefer(b, x, y, q.kiefer * (0.6 + r() * 0.8), (t, l) => { const [a, c] = f(t * 0.6, l); return [a * 0.6, c, klemme(q.dn * 1.15 + 0.12 + (y - h[spalte(x)] + q.oben) / q.tiefe)]; }, Math.floor(x * 7));
  }
  return b;
}

export function bergeFern(): Ebenen {
  const oben = 170, z = kette({
    oben, seed: 187, amp: 16, dn: 0.5, tiefe: 210, ruhe: 0.75, kiefer: 13,
    punkte: [[0, 330], [160, 262], [230, 250], [330, 344], [470, 392], [640, 300], [720, 216], [790, 228], [900, 330], [1080, 420], [1260, 436], [1420, 384], [1560, 268], [1640, 212], [1700, 236], [1810, 340], [1980, 396], [2130, 300], [2220, 238], [2330, 330], [2480, 410], [2650, 330], [2760, 236], [2830, 224], [2930, 320], [3080, 412], [3260, 344], [3380, 252], [3450, 262], [3570, 372], [3720, 398]],
  }).ebene();
  lege(z, kette({
    oben, seed: 201, amp: 20, dn: 0.16, tiefe: 170, ruhe: 1, kiefer: 19,
    punkte: [[0, 420], [150, 366], [270, 300], [330, 292], [430, 380], [570, 452], [760, 474], [980, 482], [1200, 480], [1400, 448], [1520, 372], [1610, 306], [1680, 318], [1790, 412], [1940, 456], [2120, 440], [2260, 350], [2340, 286], [2420, 330], [2560, 430], [2760, 474], [2960, 464], [3110, 380], [3200, 312], [3280, 330], [3400, 424], [3560, 462], [3720, 446]],
  }).ebene(), 0, 0);
  return { farbe: z, fx: 0, fy: GEH - oben };
}

const W = 1120, OBEN = 270, H = FERNE_UNTEN - OBEN, MX = W / 2;

/** Umriss des Schneebergs: flacher Kraterrand, hohle Flanken, weit auslaufend. */
const flanke = (x: number): number => {
  const u = Math.abs(x - MX - 10), d = klemme((u - 34) / 505);
  return 26 + 268 * (1 - (1 - d) ** 2.15) + (u < 38 ? Math.cos((x - MX - 10) / 6.5) * 2.4 : 0) + (fbm(x / 40, 3, 3, 71) - 0.5) * 9 * Math.min(1, d * 5 + 0.25);
};

function schneeberg(b: Tonbild): void {
  const win = new Float32Array(W * H);
  b.fuelle((x, j) => {
    const tief = j + 0.5 - flanke(x);
    if (tief < 0) return null;
    // Rinnen strahlen vom Krater aus; Schnee liegt als Zungen darin.
    const u = x - MX - 10, w = Math.atan2(u, j + 34), rinne = fbm(w * 13, j / 90, 3, 72) - 0.5, rechts = fbm((w + 0.02) * 13, j / 90, 3, 72) - 0.5, grenze = 74 + (fbm(w * 17, 2, 3, 73) - 0.5) * 118, schnee = glatt(grenze + 9, grenze - 9, j - 26 + Math.abs(u) * 0.1);
    win[j * W + x] = 1.57 - w;
    const seite = klemme(u / 60, -1, 1) * 0.42;
    return [klemme(0.3 + rinne * 0.44 + schnee * (0.44 - Math.abs(rinne) * 0.35)), pm(klemme(seite + (rinne - rechts) * 9, -0.9, 0.9)), 0.05 + 0.9 * glatt(120, 285, j), klemme(tief) * glatt(0, 60, x) * glatt(W, W - 60, x) * glatt(H, H - 70, j)];
  });
  b.uebermale({ winkel: (x, y) => win[Math.floor(y) * W + Math.floor(x)], sperre: true, kr: 0.2, abstand: 5, l: 11, b: 1.8, dreh: 0.14, seed: 74, deck: 0.6, ton: 0.08, var: 0.22 });
}

/** Bewaldeter Hügel, auf dem die Burg steht. */
const huegel = (x: number) => 198 + 78 * (1 - Math.exp(-(((x - MX + 190) / 120) ** 2))) + (fbm(x / 40, 6, 3, 81) - 0.5) * 12 + (Math.abs(x - MX) / 560) ** 3 * 50;

export function schneebergMitBurg(): Ebenen {
  const b = new Tonbild(W, H), glut = new Bild(W, H), r = zufall(83);
  schneeberg(b);
  // Burghügel unter den Mauern, unten im Dunst
  b.fuelle((x, j) => {
    const tief = j - huegel(x) + 2 - 5 * Math.exp(-(((x - MX + 190) / 66) ** 2));
    return tief < 0 ? null : [0.2 + (fbm(x / 9, j / 7, 3, 88) - 0.5) * 0.3, pm(klemme((x - MX + 190) / 160, -0.7, 0.7)), 0.12 + 0.8 * glatt(6, 74, tief), klemme(tief) * glatt(0, 200, x) * glatt(W, W - 300, x) * glatt(H, H - 60, j)];
  });
  const fenster = festung(b, MX - 190, huegel(MX - 190) + 3, 1.15);
  for (const [i, [x, y]] of fenster.entries()) if (r() < 0.75) strich(glut, x, y, 1.57, 1.7, 1.1, [1, 0.74, 0.36], 0.9, i, { form: 2, plus: true });
  return { farbe: b.ebene(), glut, fx: MX, fy: GEH - OBEN };
}

/** Kiefern am Hügel der Burg und am Strand; Farbreihe wie die fernen Wälder. */
export function kieferngurt(): Ebenen {
  const b = new Tonbild(W, H), r = zufall(85), f = ruhig(4, 0.45);
  b.fuelle((x, j) => {
    const tief = j - huegel(x);
    return tief < 0 ? null : [0.2 + 0.22 * fbm(x / 16, j / 7, 3, 4), 0.5, klemme(0.12 + tief / 80, 0, 0.95), klemme(tief) * glatt(0, 130, x) * glatt(W, W - 130, x) * glatt(H, H - 60, j)];
  });
  for (let i = 0; i < 260; i++) {
    const x = 70 + r() * (W - 140), dichte = fbm(x / 60, 2, 3, 86), nah = Math.abs(x - MX + 190);
    if (dichte < 0.42 && nah > 130) continue;
    const y = huegel(x) + 2 + r() * 34;
    if (nah < 62 && y < huegel(x) + 12) continue;
    fernkiefer(b, x, y, 12 + r() * 14 + klemme(dichte - 0.42) * 40, f, i * 7);
  }
  b.stimme((c, x, j) => [c[0], c[1], Math.max(c[2], klemme(0.1 + glatt(0, 90, j - huegel(x)) * 0.85, 0, 0.95))]);
  return { farbe: b.ebene(), fx: MX, fy: GEH - OBEN };
}
