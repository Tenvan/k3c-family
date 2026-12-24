// Schildstoß (Tank): Der Kronenschild schießt vor, trifft und zerspringt, Druckbögen laufen nach rechts, Funken und Staub.
// Fußpunkt ist die Trefferstelle auf der Gehlinie; der König steht etwa zwei Units links davon.
import { Bild, glatt, hash2, hex, klemme, mix, mix3, rausch, type Ebenen, type RGB, type Stueck } from '../../core';
import { funkenwurf, huelle, raus, schlag, staub } from './bits';
import { bogenzug, Ebene, lichtfleck, lichtzug, STIL, trageAuf, trageLichtAuf } from './glow';
import { ebenen, zauber, type Rahmen } from './sheet';
import { kronenschild, lichtsaum, setzeSchild } from './shield';

const DICHTE = 0.68, BILDER = 18, FPS = 24, RAHMEN: Rahmen = { x: -118, y: -216, breit: 282, hoch: 242 };
/** Zeit des Treffers in Sekunden, Höhe der Schildmitte. */
const TREFFER = 0.15, HOCH = -88;
const { licht: LICHT, kern: KERN, gold: GOLD, tief: TIEF } = STIL;

/** Der Schild: kommt klein vom Arm, wächst im Vorstoß und löst sich nach dem Treffer in Splitter auf. */
function schild(farbe: Bild, glut: Bild, licht: Ebene, s: number): void {
  const vor = raus(s / TREFFER, 2), weg = klemme((s - TREFFER - 0.05) / 0.26), blitz = schlag(s, TREFFER, 0.1), da = glatt(0, 0.07, s);
  if (weg >= 1) return;
  const lage = { x: -56 + 56 * vor + 26 * weg, y: HOCH + 12 * vor - 12, h: mix(62, 136, vor) + 24 * weg, bx: mix(0.7, 0.62, vor), w: 0.05, sch: -0.1 };
  const zerspringt = (u: number, v: number) => da * (weg > 0 ? klemme((rausch(u * 9, v * 12, 4) * 0.7 + rausch(u * 26, v * 34, 5) * 0.3 - weg * 1.15 + 0.12) * 7) : 1), bild = kronenschild('schild', 170);
  setzeSchild(farbe, RAHMEN, bild, { ...lage, licht: 1.1, zu: zerspringt });
  setzeSchild(glut, RAHMEN, bild, { ...lage, zu: (u, v) => { const g = zerspringt(u, v); return g * (0.45 + 0.4 * vor + 0.4 * blitz) + 2.4 * g * (1 - g) * da; } }, 0.72);
  lichtsaum(licht, { ...lage, h: lage.h * 1.03 }, 0.55 * vor * (1 - weg) * da, { rand: KERN, flaeche: LICHT, gold: GOLD }, 40);
}

/** Drei Druckbögen und Strahlen, die mit ihnen hinauslaufen; `d` = Sekunden seit dem Treffer. */
function druck(e: Ebene, d: number): void {
  const u = klemme(d / 0.5), r = 24 + 112 * raus(u, 2.4), k = (1 - u) ** 1.3, mitte: [number, number] = [-34, HOCH + 4];
  const hauptton = (_t: number, v: number): RGB => (v > 0 ? mix3(KERN, TIEF, v) : mix3(KERN, LICHT, -v));
  bogenzug(e, mitte, r, [0.04, 1.02], 15 * (1 - 0.45 * u), hauptton, 1.5 * k, { seed: 11, trocken: 0.55 });
  bogenzug(e, mitte, r * 0.8, [0.02, 0.92], 11 * (1 - 0.4 * u), () => LICHT, 0.75 * k, { seed: 17, trocken: 0.9, borsten: 7 });
  bogenzug(e, mitte, r * 1.12, [0.05, 0.8], 5, () => GOLD, 0.7 * k, { seed: 23, trocken: 0.95, borsten: 8 });
  for (let i = 0; i < 26; i++) {
    const w = (hash2(i, 5, 3) - 0.5) * 2, q = klemme(d / (0.22 + 0.28 * hash2(i, 6, 3))), r0 = 26 + (r + 22) * raus(q, 2) * (0.55 + 0.5 * hash2(i, 7, 3)), l = 7 + 26 * (1 - q);
    if (q >= 1) continue;
    const ort = (a: number, b: number): [number, number, number] => [mitte[0] + Math.cos(w) * a, mitte[1] + Math.sin(w) * a, b];
    lichtzug(e, [ort(r0, 0.4), ort(r0 + l * 0.6, 1.8), ort(r0 + l, 0.3)], () => (i % 4 ? KERN : GOLD), () => (1 - q) * 0.95, { seed: i, trocken: 0.3, borsten: 2 });
  }
}

function stoss(i: number, n: number): Ebenen {
  const s = (i + 0.7) / FPS, d = s - TREFFER, farbe = new Bild(RAHMEN.breit, RAHMEN.hoch), glut = new Bild(RAHMEN.breit, RAHMEN.hoch), dunst = new Ebene(RAHMEN), licht = new Ebene(RAHMEN), ende = 1 - glatt(0.7, 1, (i + 1) / n);
  staub(dunst, d, { x: -26, y: -2, n: 13, weite: 84, gr: 24, farben: STIL.staub, k: 0.6 * ende, seed: 3, dauer: 0.75, wind: 0.6, hoch: 26 });
  trageAuf(farbe, dunst);
  schild(farbe, glut, licht, s);
  if (d < 0.02) lichtfleck(licht, [-56 + 56 * raus(s / TREFFER, 2), HOCH], [64, 72], LICHT, 0.35 * huelle(s, 0, 0.1, 0.16, 0.2), { seed: 3 });
  if (d > -0.02) {
    lichtfleck(licht, [14, HOCH + 4], [104, 90], LICHT, 0.34 * schlag(s, TREFFER, 0.09), { seed: 5, kern: KERN, faser: 1 });
    if (d > 0) druck(licht, d);
  }
  const garbe = { x: -20, y: HOCH + 4, boden: 6 };
  funkenwurf(licht, d, { ...garbe, n: 58, richtung: 0, faecher: 2.4, tempo: 520, farben: [KERN, GOLD, hex('#c8781e')], seed: 5, leben: 0.5, schwer: 560, gr: 1.05 });
  funkenwurf(licht, d, { ...garbe, n: 26, richtung: -0.2, faecher: 2.7, tempo: 380, farben: [KERN, LICHT, TIEF], seed: 8, leben: 0.55, schwer: 260, gr: 1 });
  trageLichtAuf(glut, licht);
  return ebenen(farbe, glut, RAHMEN, DICHTE);
}

export const schildstoss: Stueck = zauber('schildstoss', DICHTE, { stoss: { frames: BILDER, fps: FPS, male: stoss } });
