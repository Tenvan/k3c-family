// Akzente zwischen zwei Löchern: schmale Lichtspalten in der Decke und eine nahe Quelle, die aus einer Felszunge fällt.
import { fbm, glatt, klemme, zufall, type Ebenen, type Stueck } from '../../core';
import { Tonbild } from '../landscape/toneImage';
import { familie, GEH, ruhend } from './common';
import { wasserfall } from './distance';
import { haenger } from './dripstone';
import { alsStamm, maleFels } from './limestone';
import { Relief } from './relief';

/** Spalt: Risse als Lage und halbe Breite an der Decke; die Strahlen laufen so schräg wie die Bahn unter dem Loch. */
interface Spalt { seed: number; risse: readonly (readonly [number, number, number])[] }

const SPALTE: readonly Spalt[] = [
  { seed: 5, risse: [[-34, 9, 0.9], [4, 15, 1], [44, 6, 0.6]] },
  { seed: 12, risse: [[-18, 6, 0.7], [16, 11, 1]] },
];

/** Neigung der Strahlen in x je Punkt nach unten und Tiefe des Bildes; halber Maßstab, Maße im Vorbild. */
const NEIGUNG = -0.5, TIEFE = 640, LINKS = -470, RECHTS = 90;

/** Licht aus einem Spalt, wird addiert: oben scharf und hell, nach unten breiter und schwächer. */
function spalt(q: Spalt): Ebenen {
  const w = (RECHTS - LINKS) / 2, h = TIEFE / 2, b = new Tonbild(w, h).fuelle((i, j) => {
    const x = i * 2 + LINKS, y = j * 2, t = y / TIEFE, oben = x - y * NEIGUNG;
    const riss = q.risse.reduce((s, [m, breit, k]) => s + k * glatt(breit * (1 + 1.5 * t) + 4 + 14 * t, breit * (0.6 + 0.7 * t), Math.abs(oben - m)), 0);
    const lang = (1 - 0.6 * t ** 0.7) * (1 - glatt(0.8, 0.98, t)), a = klemme(riss * lang * (0.55 + 0.6 * fbm(x / 60 + 3, y / 70, 3, q.seed)));
    // Der Riss selbst: ein gezacktes helles Band dicht unter der Decke
    const zacke = (fbm(x / 9, 2, 2, q.seed + 1) - 0.5) * 16, band = klemme(riss) * glatt(38, 8, y + zacke) * 0.8;
    return a + band > 0.004 ? [1, 1, 1, klemme(a * 0.8 + band)] : null;
  });
  const r = zufall(q.seed + 40);
  for (let i = 0; i < 500; i++) {
    const [x, y, s, k] = [r() * w, 14 + r() * (h - 70), r(), r()], a = b.ton.d[(Math.floor(y) * w + Math.floor(x)) * 4 + 3];
    if (a > 0.18 && r() < 0.3) b.strich(x, y, k * 3, 0.5 + s ** 3 * 0.8, 0.45 + s ** 3 * 0.5, [1, 1, 1], (0.4 + 0.6 * k) * klemme(a * 1.6), i, { form: 2, var: 0 });
  }
  return { farbe: b.ebene(), fx: -LINKS / 2, fy: 0 };
}

/** Felszunge der Quelle: hängt von der Decke, Unterkante läuft zur Lippe zusammen; Fußpunkt ist der Fuß des Wassers. */
const ZUNGE = { b: 420, oben: -60, lippe: 196, seed: 84 } as const;

function zunge(): Ebenen {
  const { b: w, oben, lippe, seed } = ZUNGE, h = lippe - oben + 90, R = new Relief(w, h, oben), m = w / 2;
  const kante = new Float32Array(w).map((_v, x) => lippe - 250 * Math.min(1.05, (Math.abs(x - m) / 190) ** 1.25) + (fbm(x / 34, 2, 3, seed) - 0.5) * 34);
  R.masse((x, y) => kante[klemme(Math.floor(x), 0, w - 1)] - y, { rund: 34, amp: 24, sx: 54, sy: 46, seed, fac: 0.35, gross: 18, k: 12 });
  // Lippe, über die das Wasser läuft
  R.masse((x, y) => 13 - Math.hypot((x - m) * 0.36, y - lippe + 8), { rund: 12, amp: 7, sx: 22, sy: 12, seed: seed + 1, fac: 0.2, z: 14, k: 9 });
  haenger(R, kante, 46, 74, seed + 2, { frei: (x) => Math.abs(x - m) < 34 });
  const bild = maleFels(R, { seed: seed + 3, moos: 0.62, blaettchen: 34, strich: 0.72, form: 0.7, fuge: 0.15, dunkel: (_x, y) => 0.75 + 0.4 * glatt(oben, lippe, y), werte: alsStamm });
  return { farbe: bild.ebene(), fx: m, fy: GEH - 4 - oben };
}

export const akzente: Stueck[] = [
  ...familie('lichtspalt', SPALTE, spalt, { masstab: 22.65 }),
  ruhend('quellstein', zunge), wasserfall('quelle', { hoch: GEH - 4 - ZUNGE.lippe, weit: 210, breit: 19, striche: 3600, seed: 57 }),
];
