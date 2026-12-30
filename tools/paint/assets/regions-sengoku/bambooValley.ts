// Bambustal: steile Felsnadeln stehen im Nebel, davor dichter Bambus; am Weg dicke Halme in Bündeln mit hängendem Laub.
import { fbm, glatt, zufall, type Ebenen, type Stueck } from '../../core';
import { fernkiefer } from '../landscape-sengoku/pines';
import { bambuswolke, halm } from '../landscape-sengoku/bamboo';
import { fernpagode } from '../landscape-sengoku/farBuildings';
import { Tonbild } from '../landscape/toneImage';
import { fertig, form, kante, panorama, S, stuecke, WEIT, zeile } from '../shared/region/panorama';
import { BAUM, fern as dunstig, K } from '../shared/region/trees';

const gegend = stuecke('gegend-sengoku');
/** Felsnadeln: Lage, Höhe, halbe Breite, Tiefe (0 hinten). */
const NADELN = [[130, 330, 74, 0], [330, 440, 60, 1], [520, 250, 80, 0], [800, 380, 70, 1], [980, 300, 60, 0], [1240, 480, 84, 1], [1420, 280, 70, 0], [1690, 350, 62, 0], [1880, 420, 72, 1], [2090, 230, 90, 0], [2350, 470, 66, 1], [2520, 330, 82, 0], [2740, 270, 60, 1]] as const;

function nadeln(): Ebenen {
  const b = panorama({
    seed: 7101, boden: kante(586, [], 14, 7102), tiefe: 0.6, ruhe: 0.95, strich: 0.42, moos: 0.5, dunst: (_x, y) => 0.16 + 0.62 * glatt(240, 560, y),
    mehr: (R) => NADELN.forEach(([x, h, w, z], i) => form(R, {
      x, y: 590 - h / 2, b: w * 1.6, h: h / 2, z: z * 22, rund: 22, amp: 16, sx: 16, sy: 46, fac: 0.6, gross: 10, seed: 7110 + i, k: 1,
      d: (u, v) => { const t = 0.5 - v / h; return w * (1.15 - 0.5 * t) * (1 - glatt(0.8, 1.02, t) ** 2) - Math.abs(u + Math.sin(t * 5 + i) * w * 0.16) + (fbm(u / 20, v / 26, 3, 7130 + i) - 0.5) * 26; },
    })),
  });
  const r = zufall(7103);
  NADELN.forEach(([x, h, w, z], i) => { for (let k = 0; k < 5; k++) fernkiefer(b, (x + (r() - 0.5) * w * 1.1) * S, zeile(590 - h + 16 + Math.abs(k - 2) * 14), 17 + 9 * r(), dunstig(z ? 0.2 : 0.32, 0.8), 7150 + i * 5 + k); });
  fernpagode(b, 1240 * S, zeile(590 - 474), 46, dunstig(0.14, 1));
  return fertig(b);
}

function dickicht(): Ebenen {
  const r = zufall(7131), boden = kante(604, [[700, 400, -16], [2100, 380, -20]], 8, 7132);
  const b = panorama({ seed: 7133, boden, tiefe: 0.6, ruhe: 0.6, moos: 0.8, strich: 0.5, bruch: 0, dunst: (_x, y) => 0.14 + 0.2 * glatt(500, 620, y) });
  const fernhalm = (x: number, h: number, d: number, dunst: number, seed: number) => {
    const f = dunstig(dunst, 0.9), neig = (r() - 0.5) * 30, n = Math.round(h / 17);
    b.zug([[x, zeile(612), d], [x + neig * 0.3, zeile(612) - h * 0.6, d * 0.85], [x + neig, zeile(612) - h, 0.6]], () => f(0.6, 0.3));
    for (let i = 1; i < n; i++) b.strich(x + neig * (i / n) ** 1.8, zeile(612) - (h * i) / n, 0, d * 1.1, 0.7, f(0.24, 0), 0.8, seed + i, { form: 1 });
    for (let i = 0; i < 26; i++) { const t = 0.45 + 0.55 * r(), s = r() < 0.5 ? -1 : 1, X = x + neig * t ** 1.8 + s * r() * 16, w = 1.57 - s * (0.5 + r() * 0.6); b.strich(X, zeile(612) - h * t + r() * 6, w, 5 + 3 * r(), 1, f(0.3 + 0.45 * r(), s * 0.5), 0.9, seed + 40 + i, { form: 1 }); }
  };
  for (let i = 0; i < 130; i++) { const x = r() * WEIT; if (fbm(x / 210, 4, 2, 7134) > 0.45) fernhalm(x * S, 120 + 130 * r(), 1.5 + 1.6 * r(), 0.32 - 0.22 * (i / 130), 7200 + i * 70); }
  return fertig(b);
}

/** Bündel dicker Halme: [Versatz am Fuß, halbe Dicke, Versatz der Spitze]. */
const BUENDEL = [[[-34, 11, -60], [-6, 14, 16], [28, 12, 66], [50, 9, 110]], [[-44, 9, -120], [-18, 13, -30], [12, 12, 20], [36, 10, 80]], [[-16, 14, -20], [16, 12, 44]]] as const;
function buendel(halme: (typeof BUENDEL)[number], seed: number): Ebenen {
  const h = Math.ceil(692 * K), w = 300, b = new Tonbild(w, h + 14);
  halme.forEach(([x, d, neig], i) => halm(b, w / 2 + x * K, h, { h: h - 2, dick: d * K, neig: neig * K, seed: seed + i }));
  return { farbe: b.ebene(), fx: w / 2, fy: h - 4 };
}

function laubdach(weit: number, seed: number): Ebenen {
  const w = Math.ceil(weit * K), b = new Tonbild(w * 2 + 330, 420), r = zufall(seed), cx = b.w / 2;
  for (let i = 0; i < 9; i++) { const u = (i + 0.5) / 9 * 2 - 1; bambuswolke(b, cx + u * w, 110 + Math.abs(Math.sin(i * 2.3)) * 80 + r() * 30, 74 + 26 * r(), 9.5, seed + i * 13, -0.02 + 0.05 * r()); }
  return { farbe: b.ebene(), fx: cx, fy: 180 };
}

export const bambustal: Stueck[] = [
  gegend('bambus-fern', nadeln), gegend('bambus-nah', dickicht),
  ...BUENDEL.map((q, i) => gegend(`bambus-${i + 1}`, () => buendel(q, 7301 + i * 9), BAUM)), ...[250, 220].map((w, i) => gegend(`bambusdach-${i + 1}`, () => laubdach(w, 7341 + i * 11), BAUM)),
];
