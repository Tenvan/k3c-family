// Berge der Welt Britannien, Art „fern“: runde Hochlandrücken im Regenlicht. Davor als Wahrzeichen der Hügel mit der Königsburg und dem Steinkreis.
import { Bild, fbm, glatt, klemme, lege, ringfbm, strich, zufall, type Ebenen } from '../../core';
import { BREITE, GEH, ringkamm, sanft, spalte } from '../landscape/common';
import { fernbaum, ruhig, type Toenung } from '../landscape/farTrees';
import { FERNE_UNTEN } from '../landscape/mountains';
import { pm, Tonbild } from '../landscape/toneImage';
import { fernkreis, koenigsburg } from './farBuildings';

/** Kamm, Zittern, Dunst am Kamm, Tiefe bis zum vollen Dunst, Kraft der Töne. */
interface Ruecken { punkte: [number, number][]; amp: number; seed: number; dn: number; tiefe: number; kraft: number; oben: number }

/** Runder Rücken: breite Mulden mit Bachrinnen, darüber Flecken aus Heide und Fels und die Schatten der Wolken. */
function ruecken(q: Ruecken): Tonbild {
  const h = ringkamm(q.punkte, q.amp, q.seed), weich = sanft(h, 26), b = new Tonbild(BREITE, FERNE_UNTEN - q.oben, true), win = new Float32Array(b.w * b.h), hang = (x: number) => (weich[spalte(x + 14)] - weich[spalte(x - 14)]) / 28;
  b.fuelle((x, j) => {
    const tief = j + q.oben + 0.5 - h[x];
    if (tief < 0) return null;
    // Mulden biegen sich mit dem Hang und werden unten breiter
    const s = hang(x), hoehe = (X: number, T: number) => ringfbm(X - s * T * 1.1, T * 0.8, BREITE, 120, 90, 3, q.seed + 2) + ringfbm(X - s * T * 0.8, T, BREITE, 34, 40, 3, q.seed + 3) * 0.34, da = hoehe(x, tief), seite = (hoehe(x + 5, tief) - da) * 9 + s * 0.9, fleck = ringfbm(x, tief * 1.6, BREITE, 46, 22, 4, q.seed + 5) - 0.5, wolke = glatt(0.56, 0.44, ringfbm(x, j, BREITE, 260, 70, 2, q.seed + 7));
    win[j * b.w + x] = s * 0.8 + klemme(seite, -0.5, 0.5);
    return [klemme(0.46 + ((da - 0.67) * 0.8 + fleck * 0.55 - wolke * 0.24 + Math.exp(-tief / 4) * 0.16) * q.kraft), pm(klemme(seite * 1.3, -0.9, 0.9) * q.kraft), q.dn + (1 - q.dn) * glatt(0, q.tiefe, tief + (ringfbm(x, j, BREITE, 160, 40, 2, q.seed + 6) - 0.5) * 60) * 0.92, klemme(tief)];
  });
  b.uebermale({ winkel: (x, y) => win[Math.floor(y) * b.w + Math.floor(x)], sperre: true, kr: 0.25, abstand: 6, l: 13, b: 2.6, dreh: 0.24, seed: q.seed, deck: 0.55, ton: 0.09, var: 0.22 });
  return b;
}

export function bergeFern(): Ebenen {
  const oben = 170, z = ruecken({
    oben, seed: 287, amp: 13, dn: 0.4, tiefe: 290, kraft: 1.15,
    punkte: [[0, 352], [220, 318], [420, 286], [600, 300], [820, 362], [1040, 398], [1300, 384], [1540, 330], [1760, 276], [1930, 268], [2100, 306], [2340, 372], [2600, 348], [2820, 296], [3000, 284], [3180, 320], [3400, 378], [3620, 372]],
  }).ebene();
  lege(z, ruecken({
    oben, seed: 301, amp: 15, dn: 0.08, tiefe: 240, kraft: 1.3,
    punkte: [[0, 424], [180, 382], [360, 366], [540, 392], [760, 448], [1000, 470], [1260, 462], [1460, 420], [1620, 392], [1800, 408], [2020, 452], [2220, 424], [2400, 382], [2560, 390], [2780, 440], [3000, 460], [3200, 418], [3360, 388], [3520, 404], [3700, 436]],
  }).ebene(), 0, 0);
  return { farbe: z, fx: 0, fy: GEH - oben };
}

const W = 1120, OBEN = 270, H = FERNE_UNTEN - OBEN, MX = W / 2, KREIS = MX - 330;

/** Umriss: steiler, oben abgeflachter Burghügel, links eine flache Kuppe für den Steinkreis. */
function huegel(x: number): number {
  const u = Math.abs(x - MX) / 128, berg = 116 * Math.exp(-(Math.max(0, u - 0.62) ** 1.7) * 0.95), kuppe = 50 * Math.exp(-(((x - KREIS) / 120) ** 2));
  return 306 - berg - kuppe + (fbm(x / 34, 6, 3, 181) - 0.5) * 7;
}

/** Hang in alten Terrassen, die um den Hügel laufen. */
function hang(b: Tonbild, f: Toenung): void {
  b.fuelle((x, j) => {
    const tief = j - huegel(x);
    if (tief < 0) return null;
    const stufe = ((tief * 0.9 + (x - MX) * 0.03 + (fbm(x / 50, j / 30, 2, 5) - 0.5) * 9) / 15) % 1, korn = fbm(x / 9, j / 4, 3, 188) - 0.5, [ton, licht] = f(0.42 + korn * 0.3 - (stufe > 0.8 ? 0.2 : 0) + (stufe < 0.14 ? 0.12 : 0), klemme((x - MX) / 180, -0.8, 0.8));
    return [ton, licht, 0.1 + 0.84 * glatt(20, 160, tief), klemme(tief) * glatt(0, 190, x) * glatt(W, W - 230, x) * glatt(H, H - 60, j)];
  });
}

export function burghuegel(): Ebenen {
  const b = new Tonbild(W, H), glut = new Bild(W, H), r = zufall(183), y = huegel(MX) + 6;
  hang(b, (t, l) => [t * 0.8, pm(l), 0]);
  const fenster = koenigsburg(b, MX, y, 0.92, (t, l) => [klemme(t), pm(l), 0.05]);
  for (const [i, [x, Y]] of fenster.entries()) if (r() < 0.86) strich(glut, x, Y, 1.57, 2, 1.05, [1, 0.76, 0.38], 0.95, i, { form: 2, plus: true });
  return { farbe: b.ebene(), glut, fx: MX, fy: GEH - OBEN };
}

/** Grüner Hang mit Eichen und dem Steinkreis; Farbreihe wie die fernen Wälder. */
export function huegelhain(): Ebenen {
  const b = new Tonbild(W, H), r = zufall(185), f = ruhig(4, 0.4), burg = (x: number) => Math.abs(x - MX) < 116;
  const vorn = new Tonbild(W, H);
  hang(vorn, f);
  // Oben bleibt der Fuß der Burg frei
  const z = vorn.ebene();
  for (let j = 0; j < H; j++) for (let x = 0; x < W; x++) { const k = burg(x) ? glatt(18, 30, j - huegel(x)) : 1; for (let c = 0; c < 4; c++) z.d[(j * W + x) * 4 + c] *= k; }
  fernkreis(b, KREIS, huegel(KREIS) + 4, 1.05, (t, l) => [klemme(0.3 + t * 0.7), pm(l), 0.1]);
  for (let i = 0; i < 230; i++) {
    const x = 70 + r() * (W - 140), dicht = fbm(x / 50, 2, 3, 186), y = huegel(x) + 6 + r() * 62;
    if (dicht < 0.46 || Math.abs(x - KREIS) < 62 || (burg(x) && y < huegel(x) + 34)) continue;
    fernbaum(b, x, y, 9 + r() * 9 + klemme(dicht - 0.46) * 44, f, i * 7);
  }
  b.stimme((c, x, j) => [c[0], c[1], Math.max(c[2], klemme(0.1 + glatt(20, 120, j - huegel(x)) * 0.8, 0, 0.92))]);
  lege(z, b.ebene(), 0, 0);
  return { farbe: z, fx: MX, fy: GEH - OBEN };
}
