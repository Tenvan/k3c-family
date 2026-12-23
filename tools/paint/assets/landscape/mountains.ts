// Berge als Panorama: Von jedem Gipfel und jeder Schulter läuft ein Grat hinab, links und rechts davon liegen Licht- und Schattenseite,
// dazu Rippen. Das ferne Panorama staffelt zwei Ketten, die hintere tiefer im Dunst.
import { fbm, glatt, klemme, lege, ringfbm, type Ebenen } from '../../core';
import { BREITE, GEH, ringkamm, ringweg, sanft, spalte } from './common';
import { pm, Tonbild } from './toneImage';

/** Unterkante der fernen Panoramen im Bild; darunter verdeckt sie die Wiese. */
export const FERNE_UNTEN = 640;

/** Kammlinie, Zittern, Dunst (dn am Kamm, voll nach `tiefe` Punkten), Strichmaß, Licht gedämpft um `ruhe`, oberste Bildzeile. */
interface Kette { punkte: [number, number][]; amp: number; seed: number; dn: number; tiefe: number; l: number; b: number; ruhe: number; oben: number }
interface Grat { x: number; y: number; linie: Float32Array }

/** Stellen, an denen `h` im Umkreis von `weit` Spalten am höchsten liegt. */
function hochpunkte(h: Float32Array, weit: number): number[] {
  const o: number[] = [];
  for (let x = 0; x < BREITE; x++) {
    let frei = true;
    for (let k = -weit; k <= weit && frei; k++) frei = h[spalte(x + k)] >= h[x];
    if (frei && !o.some((g) => Math.abs(ringweg(x, g)) < 6)) o.push(x);
  }
  return o;
}

/** Gipfel und Schultern: Schultern sind Stellen, an denen der Kamm deutlich über seinem eigenen Mittel liegt. */
function grate(h: Float32Array, k: Kette): Grat[] {
  const mittel = sanft(h, 34), buckel = h.map((v, x) => v - mittel[x]), gipfel = hochpunkte(h, 26);
  const schultern = hochpunkte(buckel, 24).filter((x) => buckel[x] < -2.2 && gipfel.every((g) => Math.abs(ringweg(x, g)) > 30));
  return [...gipfel, ...schultern].map((x) => ({
    x, y: h[x], linie: new Float32Array(FERNE_UNTEN - k.oben).map((_v, j) => x + (fbm((j + k.oben) / 26, x, 3, k.seed) - 0.5) * (j + k.oben - h[x]) * 1.1),
  }));
}

interface Hang { seite: number; rippe: number; kante: number }

/** Lage eines Punkts zum nächsten Grat, dazu die Rippe an dieser Stelle und ihre Kante. */
function hang(x: number, y: number, tief: number, alle: Grat[], k: Kette): Hang {
  let nah = 1e9, zweite = 1e9, dx1 = 0;
  for (const g of alle) {
    const dx = ringweg(x, g.linie[y - k.oben]), weit = Math.abs(dx) + Math.max(0, g.y - y) * 9;
    if (weit < nah) [zweite, nah, dx1] = [nah, weit, dx];
    else if (weit < zweite) zweite = weit;
  }
  // Im Tal zwischen zwei Graten laufen Licht- und Schattenseite weich ineinander
  const seite = dx1 * klemme((zweite - nah) / 22), laeuft = x - Math.sign(seite) * tief * 0.75, rippe = ringfbm(laeuft, y, BREITE, 23, 95, 3, k.seed + 2) - 0.5;
  return { seite, rippe, kante: ringfbm(laeuft + 2.8, y, BREITE, 23, 95, 3, k.seed + 2) - 0.5 - rippe };
}

function kette(k: Kette): Tonbild {
  const h = ringkamm(k.punkte, k.amp, k.seed), alle = grate(h, k), b = new Tonbild(BREITE, FERNE_UNTEN - k.oben, true), winkel = new Float32Array(b.w * b.h);
  b.fuelle((x, j) => {
    const y = j + k.oben, tief = y + 0.5 - h[x];
    if (tief < 0) return null;
    const { seite, rippe, kante } = hang(x, y, tief, alle, k);
    winkel[j * b.w + x] = klemme(seite / 12, -1, 1) * (0.62 + 0.4 * rippe) + klemme(kante * 5, -0.35, 0.35);
    const ton = 0.4 + (rippe * 0.55 + Math.exp(-tief / 5) * 0.16) * k.ruhe, licht = ((klemme(seite / 16, -1, 1) * 0.24 + klemme(kante * 5, -0.3, 0.3) * 0.7) / 0.45) * k.ruhe;
    return [ton, pm(licht), k.dn + (1 - k.dn) * glatt(0, k.tiefe, tief) * 0.92, klemme(tief)];
  });
  const strich = { winkel: (x: number, y: number) => winkel[Math.floor(y) * b.w + Math.floor(x)], sperre: true, kr: 0.25 };
  b.uebermale({ ...strich, abstand: 6, l: k.l, b: k.b, dreh: 0.16, seed: k.seed, deck: 0.62, ton: 0.1, var: 0.26 });
  return b.uebermale({ ...strich, abstand: 8, l: k.l * 0.6, b: k.b * 0.5, dreh: 0.24, seed: k.seed + 1, deck: 0.5, ton: 0.18, var: 0.34 });
}

/** Legt Ketten mit gleicher oberster Zeile übereinander, die erste hinten. */
function berge(ketten: Kette[]): Ebenen {
  const oben = ketten[0].oben, z = kette(ketten[0]).ebene();
  for (const k of ketten.slice(1)) lege(z, kette(k).ebene(), 0, 0);
  return { farbe: z, fx: 0, fy: GEH - oben };
}

const FERN = { amp: 26, tiefe: 230, l: 14, b: 2.6, oben: 170 };

export const bergeFern = () => berge([
  {
    ...FERN, seed: 87, dn: 0.52, ruhe: 0.72, amp: 20,
    punkte: [[0, 300], [180, 352], [330, 268], [470, 330], [590, 262], [740, 356], [900, 306], [1060, 372], [1190, 398], [1330, 356], [1450, 282], [1560, 330], [1700, 236],
      [1800, 296], [1950, 268], [2090, 350], [2210, 318], [2330, 244], [2430, 300], [2580, 262], [2760, 290], [2890, 340], [3040, 304], [3170, 376], [3290, 330], [3420, 254],
      [3560, 330], [3700, 262]],
  },
  {
    ...FERN, seed: 101, dn: 0.2, ruhe: 1,
    punkte: [[0, 342], [120, 268], [205, 318], [300, 352], [440, 236], [510, 262], [620, 352], [730, 296], [850, 376], [960, 344], [1100, 408], [1250, 436], [1390, 402],
      [1500, 338], [1625, 262], [1690, 292], [1780, 352], [1880, 300], [2010, 376], [2120, 340], [2240, 398], [2380, 312], [2510, 218], [2590, 296], [2700, 262], [2790, 312],
      [2900, 384], [2990, 408], [3100, 366], [3210, 426], [3340, 392], [3450, 322], [3540, 282], [3620, 330], [3750, 372]],
  },
]);

export const bergeNah = () => berge([{
  punkte: [[0, 412], [200, 390], [420, 450], [620, 420], [800, 468], [990, 436], [1120, 462], [1260, 476], [1400, 456], [1560, 412], [1700, 446], [1890, 398],
    [2060, 452], [2210, 428], [2390, 474], [2560, 448], [2720, 404], [2900, 458], [3060, 482], [3230, 440], [3400, 462], [3560, 418], [3700, 450]],
  amp: 18, seed: 131, dn: 0.06, tiefe: 200, l: 11, b: 2.2, ruhe: 1, oben: 370,
}]);
