// Reisterrassen: steile grüne Hänge in Stufen, jede mit einem Streifen Wasser, in dem der Himmel steht; vorn Gehöfte und Scheunen.
import { fbm, glatt, hash2, klemme, mix, ringfbm, zufall, type Ebenen, type Stueck } from '../../core';
import { fernbaum, ferntanne } from '../landscape/farTrees';
import { pm, Tonbild } from '../landscape/toneImage';
import { bauernhaus } from '../landscape-sengoku/farBuildings';
import { fertig, GEH, hoeheAuf, kante, S, stuecke, WEIT, zeile } from '../shared/region/panorama';
import { fern as dunstig } from '../shared/region/trees';

const gegend = stuecke('gegend-sengoku'), B = WEIT * S;

/** Ein Hang: Kante, Höhe der obersten Stufe in Bildpunkten, wie schnell sie nach vorn wachsen, Tiefe des Walds am Kamm, Dunst. */
interface Hang { k: Float32Array; stufe: number; wuchs: number; wald: number; dunst: (tief: number) => number; seed: number }

/** Terrassen: Die Ränder folgen dem Gelände; je Stufe erst die Böschung, dann das Wasser mit jungem Reis. */
function terrassen(b: Tonbild, q: Hang): void {
  for (let x = 0; x < B; x++) for (let y = Math.max(0, Math.floor(q.k[x])); y < b.h; y++) {
    const tief = y - q.k[x], krumm = (ringfbm(x, y * 0.5, B, 90, 40, 2, q.seed) - 0.5) * q.stufe * 5 + (ringfbm(x, y, B, 22, 16, 2, q.seed + 1) - 0.5) * q.stufe * 1.1, v = Math.log1p(Math.max(0, tief + krumm) / q.wuchs) * (q.wuchs / q.stufe), nr = Math.floor(v), t = v - nr;
    const feld = Math.floor((x / B) * 34 + hash2(nr, 3, q.seed) * 9), art = hash2(feld % 34, nr, q.seed + 5), korn = ringfbm(x, y * 3, B, 6, 4, 2, q.seed + 7) - 0.5;
    const bord = 0.34 + korn * 0.3 + t * 0.4, wasser = 0.86 - glatt(0.42, 1, t) * 0.16 + korn * 0.1, reis = 0.5 + 0.2 * art + korn * 0.5, grund = art > 0.62 ? reis : mix(wasser, reis, glatt(0.55, 0.75, fbm(x / 9, y / 2, 2, q.seed + 9)) * 0.7);
    const oben = glatt(q.wald + 5, q.wald - 5, tief + korn * 8), ton = mix(mix(bord, grund, glatt(0.32, 0.46, t)), 0.24 + korn * 0.5, oben);
    b.punkt(x, y, [klemme(ton), pm(t < 0.36 ? 0.3 : 0), klemme(q.dunst(tief))], klemme(tief + 0.6));
  }
}

/** Wald am Kamm und in Zungen den Hang hinab. */
function saum(b: Tonbild, q: Hang, n: number, gross: number, dunst: number): void {
  const r = zufall(q.seed + 40);
  for (let i = 0; i < n; i++) {
    const x = r() * B, zunge = glatt(0.52, 0.7, fbm(x / 40, 3, 2, q.seed + 41)), y = q.k[Math.floor(x)] + 3 + r() * (q.wald + zunge * q.wald * 2.4), g = gross * (0.7 + 0.6 * r());
    if (r() < 0.45) ferntanne(b, x, y, g * 1.2, g * 0.32, dunstig(dunst, 0.8), q.seed + i);
    else fernbaum(b, x, y, g, dunstig(dunst, 0.8), q.seed + i);
  }
}

function berge(): Ebenen {
  const b = new Tonbild(B, zeile(GEH + 14), true);
  const hinten: Hang = { k: kante(500, [[420, 380, -150], [1500, 420, -210], [2440, 360, -130]], 20, 7501), stufe: 5, wuchs: 60, wald: 34, dunst: (t) => 0.42 + 0.3 * glatt(20, 120, t), seed: 7502 };
  const vorn: Hang = { k: kante(560, [[960, 360, -120], [2100, 420, -150], [60, 260, -70]], 14, 7503), stufe: 7, wuchs: 50, wald: 12, dunst: (t) => 0.16 + 0.24 * glatt(30, 110, t), seed: 7504 };
  terrassen(b, hinten);
  saum(b, hinten, 420, 13, 0.4);
  terrassen(b, vorn);
  saum(b, vorn, 170, 16, 0.2);
  return fertig(b);
}

function felder(): Ebenen {
  const b = new Tonbild(B, zeile(GEH + 14), true), k = kante(590, [[520, 420, -84], [1900, 460, -104], [1180, 200, 16]], 8, 7511), r = zufall(7512);
  const q: Hang = { k, stufe: 12, wuchs: 60, wald: 0, dunst: (t) => 0.06 + 0.1 * glatt(20, 60, t), seed: 7513 };
  terrassen(b, q);
  for (const [x, s] of [[430, 24], [530, 19], [640, 22], [1790, 26], [1900, 20], [2030, 23], [2480, 18]]) bauernhaus(b, x * S, zeile(hoeheAuf(k, x) + 12 + r() * 8), s, dunstig(0.05, 1));
  for (let i = 0; i < 44; i++) { const x = r() * WEIT; if (fbm(x / 150, 5, 2, 7514) > 0.48) fernbaum(b, x * S, zeile(hoeheAuf(k, x) + 6 + r() * 12), 22 + 18 * r(), dunstig(0.07, 0.8), 7520 + i); }
  return fertig(b);
}

export const reisterrassen: Stueck[] = [gegend('reis-fern', berge), gegend('reis-nah', felder)];
