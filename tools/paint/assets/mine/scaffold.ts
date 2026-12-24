// Gerüsttürme im Schacht: Stiele, Riegel, Streben, Leitern und Galerien, dazu Seile zwischen den Türmen. Art „fern“, im Dunst.
import { klemme, zufall, type Ebenen, type Stueck } from '../../core';
import { Bau } from '../shared/build/sheet';
import { alsFerne, familie, HALB, halbiert } from './common';
import { licht } from './lantern';
import { balken, leiter, seil } from './timber';

interface Turm { x: number; w: number; oben: number; etage: number; d: number; seed: number; unten?: number }

/** Turm aus zwei Stielen je Seite; `unten` = Fuß in Punkten über der Gehlinie. */
export function turm(b: Bau, q: Turm): void {
  const { x, w, d, seed } = q, r = zufall(seed), yu = -(q.unten ?? 0), n = Math.max(1, Math.round((yu - q.oben) / q.etage)), e = (yu - q.oben) / n, h = w / 2;
  for (let i = 0; i < n; i++) {
    const a = yu - i * e, c = a - e, s = i % 2 ? 1 : -1;
    if (r() < 0.8) balken(b, [x - h + d, a - d], [x + h - d, c + d], d * 0.55, { seed: seed + i * 7, lk: 0.7, ao: 0.2 });
    if (r() < 0.55) balken(b, [x + h - d, a - d], [x - h + d, c + d], d * 0.55, { seed: seed + i * 7 + 1, lk: 0.8, ao: 0.2 });
    leiter(b, [x - s * w * 0.2, a - 1], [x + s * w * 0.12, c - d], d * 1.7, d * 0.36, { seed: seed + 200 + i * 9 });
  }
  for (const s of [-1, 1]) balken(b, [x + s * h, yu], [x + s * h, q.oben - d * 1.6], d, { seed: seed + 31 + s, ao: 0.3 });
  for (let i = 1; i <= n; i++) {
    const y = yu - i * e, u = d * (1 + r() * 2.4);
    balken(b, [x - h - u, y], [x + h + u, y], d * 0.9, { seed: seed + 50 + i, ao: 0.3 });
    balken(b, [x - h - u * 1.4, y - d * 0.9], [x + h + u * 1.4, y - d * 0.9], d * 0.4, { seed: seed + 80 + i, ao: 0 });
    if (i % 2 === 0 || i === n) licht(b, x + (r() < 0.5 ? -1 : 1) * (h + u * 0.7), y - e * 0.32, d * 0.55);
    if (r() < 0.7) balken(b, [x - h - u, y - e * 0.32], [x + h + u, y - e * 0.32], d * 0.32, { seed: seed + 90 + i, ao: 0 });
  }
}

/** Galerie zwischen zwei Türmen: Bohlenweg mit Geländer. */
function galerie(b: Bau, x0: number, x1: number, y: number, d: number, seed: number): void {
  balken(b, [x0, y], [x1, y + 2], d, { seed, ao: 0.2 });
  balken(b, [x0, y - 34], [x1, y - 32], d * 0.45, { seed: seed + 1, ao: 0 });
  for (let x = x0 + 14; x < x1; x += 38) balken(b, [x, y], [x, y - 36], d * 0.4, { seed: seed + Math.round(x), ao: 0 });
}

/** Gruppe aus Türmen mit Galerien und Seilen; die Spitze eines Seils endet an der Decke. */
interface Gruppe { breit: number; tuerme: readonly Turm[]; wege: readonly (readonly [number, number, number])[]; seile: readonly (readonly [number, number, number, number, number])[] }
const GRUPPEN: readonly Gruppe[] = [
  { breit: 470, tuerme: [{ x: -110, w: 50, oben: -420, etage: 57, d: 4.4, seed: 71 }, { x: 72, w: 46, oben: -290, etage: 52, d: 4, seed: 82 }], wege: [[-240, -84, -254], [-90, 98, -252]], seile: [[-86, -424, 70, -294, 16], [-230, -396, -132, -396, 2], [94, -292, 236, -200, 22]] },
  { breit: 380, tuerme: [{ x: 20, w: 58, oben: -520, etage: 62, d: 5, seed: 94 }, { x: 130, w: 40, oben: -330, etage: 46, d: 3.6, seed: 107 }], wege: [[44, 190, -304]], seile: [[-180, -340, 0, -518, 10], [40, -520, 180, -440, 14]] },
  { breit: 300, tuerme: [{ x: -30, w: 54, oben: -350, etage: 56, d: 4.8, seed: 118 }], wege: [[-150, 110, -238], [-8, 148, -124]], seile: [[-6, -352, 140, -470, -10]] },
];

/** Lange Laufstege mit Leitern, Hängeseilen und Laternen für die Stufe zwischen naher Wand und Spielebene. */
const STEGE: readonly Gruppe[] = [
  { breit: 860, tuerme: [{ x: -300, w: 60, oben: -380, etage: 64, d: 5.4, seed: 131 }, { x: 40, w: 48, oben: -250, etage: 60, d: 5, seed: 144 }, { x: 320, w: 52, oben: -470, etage: 66, d: 5.2, seed: 157 }], wege: [[-300, 330, -248], [-420, -290, -376], [40, 420, -372]], seile: [[-300, -384, 320, -474, 46], [320, -474, 424, -540, 6], [-420, -376, -424, -200, 0], [180, -250, 184, -90, 0]] },
  { breit: 700, tuerme: [{ x: -200, w: 56, oben: -500, etage: 66, d: 5.4, seed: 163 }, { x: 210, w: 50, oben: -310, etage: 62, d: 5, seed: 176 }], wege: [[-330, 230, -306], [-200, 60, -178]], seile: [[-200, -504, 210, -314, 40], [-330, -306, -334, -120, 0], [210, -314, 340, -420, 12]] },
];

const gruppe = (q: Gruppe): Ebenen => {
  const b = new Bau(q.breit + 20, 560, 10);
  for (const [x0, y0, x1, y1, t] of q.seile) seil(b, [x0, y0], [x1, y1], t, 0.9);
  for (const [x0, x1, y] of q.wege) galerie(b, x0, x1, y, 4, Math.round(x0 * 3 + y) + 2000);
  for (const t of q.tuerme) turm(b, t);
  return halbiert(alsFerne(b.fertig(), (y) => klemme(0.5 + 0.36 * (1 + y / 460)), 0.8));
};

export const tuerme: Stueck[] = [...familie('geruest', GRUPPEN, gruppe, { masstab: HALB }), ...familie('laufsteg', STEGE, gruppe, { masstab: HALB })];
