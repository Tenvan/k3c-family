// Tagebau: Die Mine ist nach oben offen. Helle Stufen fallen von beiden Seiten in einen weiten Kessel, darüber steht freier Himmel;
// auf den Stufen stehen Kräne, Buden und Fachwerktürme. Der getreppte Umriss gehört nur dieser Gegend.
import { fbm, glatt, zufall, type Ebenen, type Stueck } from '../../core';
import type { Relief } from '../cave/relief';
import { balken, fertig, form, gegend, GLATT, hoeheAuf, kante, panorama, S, turm, WEIT, zeile } from './common';
import { kasten, trapez, vereint } from '../shared/region/shapes';

const MITTE = 1440;
/** Abstand zur Mitte des Kessels, auf dem Ring. */
const weit = (x: number) => Math.abs(((x - MITTE + WEIT * 1.5) % WEIT) - WEIT / 2);

/** Oberkante einer Stufe: Je höher die Stufe, desto weiter außen beginnt sie. */
const stufe = (i: number, n: number, tal: number, berg: number) => (x: number) => {
  const beginn = 250 + (i / n) * 960 + (fbm(x / 210, i, 2, 2100 + i) - 0.5) * 120, y = tal - ((i + 1) / n) * (tal - berg), w = weit(x);
  return y + glatt(beginn + 34, beginn - 26, w) * 900 + (fbm(x / 60, i * 3, 3, 2110 + i) - 0.5) * 12;
};

/** Kran mit Ausleger und Last. */
function kran(R: Relief, x: number, y: number, h: number, seite: number, z: number): void {
  turm(R, x, y, y - h, h * 0.13, h * 0.09, h * 0.035, z);
  balken(R, x - seite * h * 0.3, y - h * 0.94, x + seite * h * 0.72, y - h * 1.24, h * 0.045, z + 3);
  balken(R, x, y - h, x + seite * h * 0.1, y - h * 1.36, h * 0.04, z + 2);
  balken(R, x + seite * h * 0.1, y - h * 1.36, x + seite * h * 0.7, y - h * 1.24, h * 0.014, z + 1);
  balken(R, x + seite * h * 0.7, y - h * 1.24, x + seite * h * 0.7, y - h * 0.66, h * 0.014, z + 1);
  form(R, { ...GLATT, x: x + seite * h * 0.7, y: y - h * 0.6, b: h * 0.09, h: h * 0.07, z: z + 3, d: trapez(h * 0.055, h * 0.08, h * 0.06) });
}

/** Bude mit Satteldach. */
function bude(R: Relief, x: number, y: number, b: number, z: number): void {
  form(R, { ...GLATT, x, y: y - b * 0.35, b, h: b * 0.5, z, d: kasten(b * 0.8, b * 0.42) });
  form(R, { ...GLATT, x, y: y - b * 1.02, b: b * 1.2, h: b * 0.5, z: z + 2, d: trapez(b * 1.12, b * 0.1, b * 0.36) });
}

function fern(): Ebenen {
  const n = 7, boden = kante(560, [], 14, 2101), r = zufall(2102);
  const stufen = Array.from({ length: n }, (_v, i) => stufe(i, n, 556, 118));
  return fertig(panorama({
    seed: 2103, boden, tiefe: 0.6, ruhe: 0.85, strich: 0.42, bruch: 0.4, dunkel: (_x, y) => 0.9 + 0.16 * glatt(560, 160, y),
    dunst: (x, y) => 0.4 + 0.16 * glatt(300, 560, y) + 0.1 * glatt(900, 200, weit(x)),
    mehr: (R) => {
      for (let i = n - 1; i >= 0; i--) {
        R.masse((x, y) => y - zeile(stufen[i](x / S)), { rund: 7, amp: 13, sx: 26, sy: 60, seed: 2120 + i, fac: 0.6, gross: 7, kipp: 0.9, z: (n - i) * 5, k: 1 });
      }
      for (let i = 0; i < 26; i++) {
        const k = Math.floor(r() * (n - 1)), s = r() < 0.5 ? -1 : 1, x = MITTE + s * (330 + (k / n) * 960 + r() * 90), y = stufen[k](x) + 3;
        if (i % 3 === 0) kran(R, x, y, 44 + 30 * r(), -s, 60);
        else if (i % 3 === 1) bude(R, x, y, 13 + 9 * r(), 60);
        else turm(R, x, y, y - 40 - 34 * r(), 13, 10, 3.4, 60);
      }
    },
  }));
}

/** Vorn: Schutthalden und zwei hohe Fördertürme mit Laufbrücke; dazwischen bleibt der Blick in den Kessel frei. */
function nah(): Ebenen {
  const boden = kante(606, [[260, 230, -120], [760, 160, -40], [1500, 260, -26], [2120, 200, -96], [2560, 180, -52]], 20, 2130);
  return fertig(panorama({
    seed: 2131, boden, tiefe: 1, ruhe: 0.85, strich: 0.5, bruch: 0.5, dunst: (_x, y) => 0.1 + 0.26 * glatt(200, 600, y),
    mehr: (R) => {
      const t = (x: number, h: number, b: number) => turm(R, x, hoeheAuf(boden, x) + 16, hoeheAuf(boden, x) - h, b, b * 0.7, 11, 30);
      t(300, 330, 58); t(640, 210, 44); t(2140, 380, 62);
      const y = hoeheAuf(boden, 300) - 214;
      balken(R, 300, y, 660, hoeheAuf(boden, 640) - 206, 13, 34);
      for (let i = 1; i < 9; i++) balken(R, 300 + i * 40, y + i * 3, 300 + i * 40, y + i * 3 - 26, 4, 33);
      balken(R, 300, y - 24, 660, hoeheAuf(boden, 640) - 232, 5, 34);
      kran(R, 2140, hoeheAuf(boden, 2140) - 372, 120, -1, 40);
      // Förderrad auf dem linken Turm
      const oben = hoeheAuf(boden, 300) - 330;
      form(R, { ...GLATT, x: 300, y: oben - 40, b: 64, h: 64, z: 38, d: (u, v) => { const d = Math.hypot(u, v), w = Math.atan2(v, u) * 4; return Math.max(6 - Math.abs(d - 50), Math.min(4 - Math.abs(Math.sin(w)) * d * 0.25, 52 - d), 9 - d); } });
      bude(R, 1120, hoeheAuf(boden, 1120) + 6, 40, 30);
      form(R, { ...GLATT, x: 1700, y: hoeheAuf(boden, 1700) - 20, b: 130, h: 60, z: 28, d: vereint(trapez(120, 20, 44)) , amp: 12, sx: 14, sy: 12, fac: 0.6 });
    },
  }));
}

export const tagebau: Stueck[] = [gegend('tagebau-fern', fern), gegend('tagebau-nah', nah)];
