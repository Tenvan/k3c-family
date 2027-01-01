// Felsschlucht: hohe rote Wände mit waagrechten Bändern, in den Fels gehauene Königsbilder neben dunklen Toren; vorn stehen
// Lotossäulen eines Tempels.
import { fbm, glatt, zufall, type Ebenen, type Stueck } from '../../core';
import type { Relief } from '../cave/relief';
import { fertig, form, kante, panorama, stuecke, WEIT, zeile, S, type Form } from '../shared/region/panorama';
import { bogen, kasten, oval, trapez, vereint, bei, type Umriss } from '../shared/region/shapes';

const gegend = stuecke('gegend-nil');
const STEIN: Partial<Form> = { rund: 7, amp: 4, sx: 24, sy: 10, fac: 0.3, k: 1 };

/** Sitzender König: Beine, Leib, Kopftuch mit Krone; Höhe 2 s über dem Fuß. */
const koenig = (s: number): Umriss => vereint(
  bei(0, s * 0.74, kasten(s * 0.42, s * 0.28)), bei(-s * 0.17, s * 0.4, kasten(s * 0.13, s * 0.5)), bei(s * 0.17, s * 0.4, kasten(s * 0.13, s * 0.5)), bei(0, -s * 0.14, trapez(s * 0.42, s * 0.44, s * 0.36)),
  bei(0, -s * 0.62, trapez(s * 0.36, s * 0.2, s * 0.2)), bei(0, -s * 0.94, trapez(s * 0.13, s * 0.17, s * 0.18)),
);

/** Fassade: eingetiefte Fläche, Tor, zwei oder vier Könige. */
function tempel(R: Relief, x: number, y: number, s: number, seiten: readonly number[], z: number): void {
  form(R, { ...STEIN, x, y: y - s * 1.35, b: s * 3.1, h: s * 1.5, z: z - 6, d: trapez(s * 2.9, s * 2.55, s * 1.4), seed: 6401 });
  form(R, { ...STEIN, x, y: y - s * 2.72, b: s * 2.8, h: s * 0.2, z: z + 6, d: kasten(s * 2.68, s * 0.12), seed: 6402 });
  for (const u of seiten) form(R, { ...STEIN, x: x + u * s, y: y - s, b: s * 0.6, h: s * 1.2, z: z + 8, rund: 10, d: koenig(s), seed: 6410 + Math.round(u * 9) });
}

const TEMPEL = [[700, 118, [-1.75, -0.85, 0.85, 1.75]], [2060, 142, [-1.1, 1.1]]] as const;

function wand(): Ebenen {
  // Oberkante der Schlucht: hohe Tafeln mit senkrechten Brüchen, zwei Lücken zum Himmel
  const oben = (x: number) => 128 + (Math.round((fbm(x / 170, 3, 2, 6420) - 0.5) * 9) / 9) * 190 * glatt(0, 90, x) * glatt(WEIT, WEIT - 90, x) + 330 * glatt(170, 90, Math.abs(x - 1400)) + 260 * glatt(130, 60, Math.abs(x - 2680));
  const b = panorama({
    seed: 6421, boden: kante(568, [], 8, 6422), tiefe: 1, ruhe: 1.9, strich: 0.42, bruch: 0.5, dunkel: () => 0.8, dunst: (_x, y) => 0.1 + 0.36 * glatt(260, 570, y),
    mehr: (R) => {
      R.masse((x, y) => Math.min(y - zeile(oben(x / S)), 80) + Math.sin(y / 7) * 3, { rund: 14, amp: 24, sx: 34, sy: 70, fac: 0.7, gross: 16, k: 1, seed: 6423 });
      for (const [x, s, seiten] of TEMPEL) tempel(R, x, 566, s, seiten, 30);
    },
  });
  // Bänder im Fels, Tor in jeder Fassade
  b.stimme((c, x, y) => {
    const X = x / S, Y = y / S - 60, band = Math.sin(Y / 9 + fbm(X / 300, Y / 40, 2, 6424) * 5) * 0.07, t = TEMPEL.some(([m, s]) => bogen(s * 0.3, s * 1.15)(X - m, Y - 566) > 0 && Math.abs(X - m) < s * 0.28);
    return [t ? 0.02 : c[0] + band, c[1], t ? c[2] * 0.6 : c[2]];
  });
  return fertig(b);
}

/** Lotossäule: Basis, gebündelter Schaft, Kelch, Platte. */
function saeule(R: Relief, x: number, y: number, h: number, b: number, z: number, bruch: number): void {
  form(R, { ...STEIN, rund: b * 0.4, x, y: y - h / 2, b: b * 1.9, h: h / 2, z, seed: Math.round(x), d: (u, v) => {
    const t = 0.5 - v / h, w = t > 0.94 ? b * 1.35 : t > 0.8 ? b * (0.9 + 0.75 * glatt(0.8, 0.94, t)) : t > 0.77 ? b * 1.05 : t < 0.03 ? b * 1.5 : b * (1 - 0.12 * t);
    return Math.min(w - Math.abs(u), h / 2 - Math.abs(v), bruch ? h * bruch - (h / 2 - v) + u * 0.5 + (fbm(u / 9, 3, 2, 6430) - 0.5) * 30 : 99);
  } });
  for (const t of [0.25, 0.5, 0.72]) if (!bruch || t < bruch - 0.1) form(R, { ...STEIN, amp: 1, x, y: y - h * t, b: b * 1.2, h: 5, z: z + b * 0.3, d: kasten(b * 1.04, 3) });
}

function saeulen(): Ebenen {
  const boden = kante(608, [[500, 300, -14], [1900, 340, -18]], 8, 6431), r = zufall(6432);
  return fertig(panorama({
    seed: 6433, boden, tiefe: 1, ruhe: 1.9, strich: 0.5, bruch: 0.3, dunkel: () => 0.72, dunst: (_x, y) => 0.06 + 0.26 * glatt(200, 610, y),
    mehr: (R) => {
      for (const [x, h, k] of [[260, 420, 0], [430, 420, 0], [600, 420, 0], [770, 420, 0.62], [1620, 330, 0.4], [1790, 420, 0], [1960, 420, 0], [2560, 300, 0.5]] as const) saeule(R, x, 616, h, 36, 20, k);
      form(R, { ...STEIN, x: 430, y: 178, b: 250, h: 26, z: 24, d: kasten(236, 20) });
      form(R, { ...STEIN, x: 1876, y: 178, b: 150, h: 26, z: 24, d: kasten(136, 20) });
      for (let i = 0; i < 12; i++) form(R, { ...STEIN, amp: 8, x: 700 + r() * 1300, y: 606, b: 50, h: 40, z: 24 + i, d: i % 3 ? kasten(16 + 20 * r(), 12 + 10 * r()) : oval(34, 22), seed: 6440 + i });
    },
  }));
}

export const schlucht: Stueck[] = [gegend('schlucht-fern', wand), gegend('schlucht-nah', saeulen)];
