// Glutschlucht: hier endet das Mauerwerk. Sechskantige Basaltsäulen stehen dicht wie Orgelpfeifen, zwischen ihnen stürzt Lava herab.
import { fbm, glatt, hash2, zufall, type Ebenen, type Stueck } from '../../core';
import type { Relief } from '../cave/relief';
import { fertig, form, gegend, kante, panorama, Schein, VIERTEL, WEIT } from './common';

/** Lavafälle: Mitte, Breite, Oberkante. */
const FAELLE = [[470, 50, 150], [1210, 30, 236], [1880, 62, 120], [2540, 34, 210]] as const;

/** Dichte Reihe von Säulen; `top(x)` = Oberkante, an den Fällen bleibt eine Kerbe. */
function basalt(R: Relief, breite: number, top: (x: number) => number, z: number, seed: number, von = 0, bis = WEIT): void {
  for (let i = 0; von + i * breite < bis; i++) {
    const x = von + (i + 0.5) * breite, st = 26, y = Math.round((top(x) + (hash2(i, seed) - 0.5) * 70) / st) * st + hash2(i, seed + 1) * 9, h = (620 - y) / 2;
    form(R, { rund: breite * 0.24, amp: 2.4, sx: 9, sy: 60, fac: 0.7, x, y: y + h, b: breite, h: h + breite, z: z + hash2(i, seed + 2) * 7, k: 1, seed: seed + i, d: (u, v) => {
      const kopf = -h + Math.abs(u) * 0.18, fuge = Math.abs(((v + h) / (46 + 20 * hash2(i, seed + 3))) % 1 - 0.5) * 60;
      return Math.min(breite * 0.52 - Math.abs(u), v - kopf, fuge * 0.4 + 0.6);
    } });
  }
}

/** Oberkante mit der Lippe jedes Falls: Dort endet die Reihe auf seiner Höhe, dass die Lava über eine Kante läuft. */
const lippe = (x: number, y: number) => FAELLE.reduce((s, [m, b, o]) => (Math.abs(x - m) < b * 1.1 ? o + 14 : Math.abs(x - m) < b * 2.2 ? Math.min(s, o - 26) : s), y);

const kerbe = (x: number) => FAELLE.reduce((s, [m, b]) => s + 460 * glatt(b * 1.05, b * 0.6, Math.abs(x - m)), 0);

function fern(): Ebenen {
  const berg = (x: number) => 200 + (fbm(x / 230, 4, 2, 3301) - 0.5) * 330 * glatt(0, 120, x) * glatt(WEIT, WEIT - 120, x);
  return fertig(panorama({
    seed: 3303, boden: kante(574, [], 10, 3302), tiefe: 0.6, ruhe: 0.95, strich: 0.42, dunst: (_x, y) => 0.24 + 0.36 * glatt(180, 570, y),
    mehr: (R) => { basalt(R, 27, (x) => lippe(x, berg(x)), 4, 3310); basalt(R, 33, (x) => berg(x) + 170 + kerbe(x), 16, 3320); },
  }));
}

/** Vorn hängen Säulen von der Decke, darunter niedrige Stufen. */
function nah(): Ebenen {
  const r = zufall(3330), decke = kante(-30, [[260, 260, 110], [1500, 330, 90], [2340, 220, 130]], 20, 3331);
  return fertig(panorama({
    seed: 3333, boden: kante(608, [], 12, 3332), tiefe: 0.9, ruhe: 0.9, strich: 0.5, dunst: (_x, y) => 0.06 + 0.32 * glatt(120, 600, y),
    mehr: (R) => {
      for (let i = 0; i < WEIT / 40; i++) {
        const x = (i + 0.5) * 40, e = decke[Math.floor(x / 2)] * 2 - 60 + Math.round(r() * 3) * 26, h = (e + 70) / 2;
        if (h > 8) form(R, { rund: 10, amp: 3, sx: 9, sy: 60, fac: 0.7, x, y: -70 + h, b: 40, h: h + 30, z: 10 + r() * 8, k: 1, seed: 3340 + i, d: (u, v) => Math.min(20.5 - Math.abs(u), h - v - Math.abs(u) * 0.4) });
      }
      basalt(R, 44, (x) => 520 - 250 * Math.exp(-(((x - 820) / 200) ** 2)) - 190 * Math.exp(-(((x - 2180) / 170) ** 2)) + kerbe(x) * 0.4, 14, 3350);
    },
  }));
}

/** Lavafälle: heller Kern, roter Hof, Lachen am Fuß; addiert. */
function faelle(): Ebenen {
  const s = new Schein(), r = zufall(3360);
  for (const [x, b, y] of FAELLE) {
    s.fleck(x, 400, b * 6, 360, [1, 0.26, 0.07], 0.55).fleck(x, 570, b * 8, 90, [1, 0.36, 0.1], 0.7);
    for (let k = 0; k < 150; k++) { const t = r(); s.fleck(x + (r() - 0.5) * b * 0.9, y + 40 + t * (560 - y), b * (0.18 + 0.2 * r()), 46, [1, 0.5 + 0.3 * r(), 0.16 + 0.2 * r()], 0.5); }
    for (let k = 0; k < 20; k++) s.fleck(x + (r() - 0.5) * b * 5, 565 - r() * 200, 6, 6, [1, 0.7, 0.3], 0.8);
  }
  return s.fertig();
}

export const glutschlucht: Stueck[] = [gegend('schlucht-fern', fern), gegend('schlucht-nah', nah), gegend('schlucht-lava', faelle, { ...VIERTEL, ring: true })];
