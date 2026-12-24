// Eisenwall (Tank): Fünf Kronenplatten schlagen nacheinander in den Boden (`auf`), stehen mit wanderndem Schimmer (`stand`) und zerfallen
// von oben nach unten zu Licht (`ab`). Fußpunkt ist die Mitte der Wand; sie steht vor dem König, Blick nach rechts.
import { Bild, glatt, hash2, klemme, mix, rausch, type Ebenen, type RGB, type Stueck } from '../../core';
import { ebenen, TAU, zauber, type Rahmen } from './sheet';
import { aufstieg, ballen, funkenwurf, krumen, mischfarbe, schlag, staub } from './bits';
import { DECKSTRICH, Ebene, lichtfleck, LICHTSTRICH, lichtzug, STIL, trageAuf, trageLichtAuf } from './glow';
import { kronenschild, setzeSchild } from './shield';

const DICHTE = 0.66, FPS = 22, AUF = 20, STAND = 12, STAND_FPS = 10, AB = 14;
const RAHMEN: Rahmen = { x: -128, y: -300, breit: 268, hoch: 332 };
/** Platten: Zahl, Höhe in Punkten, Fallhöhe, Fallzeit, Abstand der Einschläge in Sekunden. */
const N = 5, HOCH = 172, FALL = 112, FALLZEIT = 0.13, TAKT = 0.1, ERSTER = 0.12;
const { licht: LICHT, kern: KERN, gold: GOLD, tief: TIEF } = STIL;

/** Stand der Platte i: Mitte unten und Zeit des Einschlags; nach rechts versetzt und ein Stück nach hinten. */
const platz = (i: number) => ({ x: (i - 2) * 27, y: 10 - i * 5.5, t: ERSTER + i * TAKT });
const wandlicht = (z: number): RGB => mischfarbe(LICHT, GOLD, z);

interface Zustand { s: number; faellt: boolean; schimmer: (i: number, u: number, v: number) => number; zerfall: number }

/** Deckung einer Platte: Die Spitze steckt mit krummem Rand im Boden, beim Zerfall frisst sich das Rauschen von oben hinunter. */
function deckung(i: number, boden: number, zerfall: number): (u: number, v: number) => number {
  const zu = zerfall * 1.5 - 0.25 + i * 0.02;
  return (u, v) => {
    const g = v < boden ? 1 : klemme(1 - (v - boden) * HOCH * 0.5 - (rausch(u * 9, i, 3) - 0.5) * 2);
    return zerfall > 0 ? g * klemme((v + (rausch(u * 7, v * 16, 11 + i) - 0.5) * 0.5 - zu) * 9) : g;
  };
}

function platte(farbe: Bild, glut: Bild, zug: Ebene, i: number, z: Zustand): void {
  const p = platz(i), d = z.faellt ? z.s - p.t : 9, f = klemme((d + FALLZEIT) / FALLZEIT);
  if (f <= 0) return;
  const nach = d > 0 ? -5 * Math.sin(Math.min(d * 26, Math.PI)) * Math.exp(-d * 7) : 0, y = p.y + 27 - HOCH / 2 - FALL * (1 - f ** 2.1) + nach, da = glatt(0, 0.55, f);
  const zu = deckung(i, (p.y + 1 - (y - HOCH / 2)) / HOCH, z.zerfall), bild = kronenschild('platte', HOCH), lage = { x: p.x, y, h: HOCH, bx: 0.66, w: 0.012 * (i - 2), sch: -0.09 };
  setzeSchild(farbe, RAHMEN, bild, { ...lage, licht: 1.12 - 0.05 * i, zu: (u, v) => da * zu(u, v) });
  // Was vorn steht, verdeckt auch das Leuchten dahinter: Die Glut wird darum genauso übereinandergelegt
  const heiss = d > 0 ? 0.75 * Math.exp(-d * 6) : 0.75;
  const leuchten = (u: number, v: number) => {
    const g = zu(u, v), rand = z.zerfall > 0 && v < 0.8 ? 5 * g * (1 - g) : 0;
    return da * g * (0.3 + heiss + 0.32 * z.schimmer(i, u, v) + rand);
  };
  setzeSchild(glut, RAHMEN, bild, { ...lage, zu: leuchten }, 0.62);
  if (d < 0.25) {
    const k = d < 0 ? f : Math.exp(-d * 11);
    lichtzug(zug, [[p.x, y - HOCH / 2 - 62, 3], [p.x, y - HOCH / 2 - 24, 13], [p.x, y - 20, 17]], (u) => mischfarbe(TIEF, KERN, u), (u) => glatt(0, 0.35, u) * u * 0.7 * k, { seed: 5 + i, trocken: 0.85, borsten: 7 });
  }
  if (z.zerfall > 0) splitter(zug, i, y, z.zerfall);
}

/** Lichtsplitter, die sich an der Zerfallskante lösen und nach oben wegziehen. */
function splitter(e: Ebene, i: number, y: number, zerfall: number): void {
  for (let m = 0; m < 12; m++) {
    const u = hash2(m, i, 31) - 0.5, v = 0.04 + 0.8 * hash2(m, i, 32), t = (zerfall * 1.5 - 0.25 + i * 0.02 - v) / 0.24;
    if (t <= 0 || t >= 1) continue;
    const x = platz(i).x + u * 50 + 7 * Math.sin(m * 3 + t * 4), hoehe = y + (v - 0.5) * HOCH - 34 * t, lang = 4 + 9 * hash2(m, i, 33);
    lichtzug(e, [[x, hoehe + lang, 0.4], [x + 1.5, hoehe, 1.9], [x + 3 * u, hoehe - lang, 0.3]], () => (m % 3 ? KERN : GOLD), () => (1 - t) ** 0.7, { seed: m, trocken: 0.4, borsten: 2 });
  }
}

/** Wand mit Erdwulst am Fuß; `erde` 0..1 lässt ihn einsinken. */
function wand(z: Zustand, erde: number): { farbe: Bild; glut: Bild; licht: Ebene } {
  const farbe = new Bild(RAHMEN.breit, RAHMEN.hoch), glut = new Bild(RAHMEN.breit, RAHMEN.hoch), licht = new Ebene(RAHMEN), vorn = new Ebene(RAHMEN);
  if (z.faellt) {
    const hinten = new Ebene(RAHMEN);
    for (let i = 0; i < N; i++) staub(hinten, z.s - platz(i).t, { x: platz(i).x + 4, y: platz(i).y - 5, n: 5, weite: 46, gr: 19, farben: STIL.staub, k: 0.5, seed: 40 + i * 9, dauer: 0.62, wind: 0.2, hoch: 20 });
    trageAuf(farbe, hinten);
  }
  for (let i = N - 1; i >= 0; i--) platte(farbe, glut, licht, i, z);
  for (let i = 0; i < N; i++) {
    const p = platz(i), da = (z.faellt ? glatt(0, 0.06, z.s - p.t) : 1) * erde;
    for (let m = 0; m < 5; m++) ballen(vorn, { x: p.x + (m - 2) * 11, y: p.y + 5 - 2.5 * (2 - Math.abs(m - 2)), r: 8.5 + 3 * hash2(m, i, 5), farben: STIL.erde, deck: 0.85 * da, seed: i * 7 + m, flach: 0.62, fetzen: 0.45 });
    if (z.faellt) {
      staub(vorn, z.s - p.t, { x: p.x, y: p.y + 5, n: 4, weite: 38, gr: 12, farben: STIL.staub, k: 0.42, seed: 60 + i * 9, dauer: 0.5, hoch: 9 });
      krumen(vorn, z.s - p.t, { x: p.x, y: p.y + 2, n: 9, breit: 34, tempo: 290, seed: 21 + i, farben: STIL.erde });
    }
  }
  const boden = new Bild(farbe.w, farbe.h);
  trageAuf(boden, vorn, { ...DECKSTRICH, abstand: 3, l: 5, b: 1.8 });
  verdecke(farbe, glut, boden);
  return { farbe, glut, licht };
}

/** Legt Deckendes vor die Wand und nimmt dort auch das Leuchten weg. */
function verdecke(farbe: Bild, glut: Bild, q: Bild): void {
  for (let i = 0; i < q.d.length; i += 4) {
    const r = 1 - q.d[i + 3];
    for (let c = 0; c < 4; c++) farbe.d[i + c] = q.d[i + c] + farbe.d[i + c] * r;
    for (let c = 0; c < 3; c++) glut.d[i + c] *= r;
  }
}

function fertige(farbe: Bild, glut: Bild, licht: Ebene): Ebenen {
  trageLichtAuf(glut, licht, { ...LICHTSTRICH, winkel: () => 1.5 });
  return ebenen(farbe, glut, RAHMEN, DICHTE);
}

function auf(i: number): Ebenen {
  const s = (i + 0.5) / FPS, { farbe, glut, licht } = wand({ s, faellt: true, zerfall: 0, schimmer: () => 0 }, 1);
  for (let n = 0; n < N; n++) {
    const p = platz(n), d = s - p.t;
    lichtfleck(licht, [p.x, p.y - 4], [58, 34], LICHT, 0.7 * schlag(s, p.t, 0.06), { seed: 9 + n, kern: KERN, faser: 1 });
    funkenwurf(licht, d, { x: p.x, y: p.y - 3, n: 13, richtung: -1.57, faecher: 2.2, tempo: 300, farben: [KERN, wandlicht(n % 2), TIEF], seed: 70 + n, leben: 0.3, schwer: 620, gr: 0.85, boden: p.y + 6 });
  }
  return fertige(farbe, glut, licht);
}

/** Schimmer: ein schräger Lichtstreif wandert je Umlauf einmal über die Wand, dazu ruhiges Atmen. */
function stand(i: number, n: number): Ebenen {
  const t = i / n, z: Zustand = {
    s: 0, faellt: false, zerfall: 0,
    schimmer: (p, u, v) => {
      const lage = ((p + u + (v - 0.5) * 0.9) / 7 + 1 - t) % 1;
      return 1.5 * Math.exp(-(((lage - 0.5) / 0.055) ** 2)) + 0.35 * (0.5 + 0.5 * Math.sin(TAU * t + p * 1.3));
    },
  };
  const { farbe, glut, licht } = wand(z, 1);
  aufstieg(licht, (k) => (t + hash2(k, 21, 5)) % 1, { n: 14, ort: (k) => [(hash2(k, 5, 5) - 0.5) * 150, -40 - 120 * hash2(k, 6, 5)], farben: [KERN, LICHT, TIEF], seed: 5, steig: 40, gr: 0.6, k: 0.8 });
  return fertige(farbe, glut, licht);
}

function ab(i: number, n: number): Ebenen {
  const t = (i + 0.6) / n, s = i / FPS, { farbe, glut, licht } = wand({ s, faellt: false, zerfall: t * 0.94, schimmer: () => 0.7 * (1 - t) }, glatt(1, 0.55, t));
  const ort = (k: number): [number, number] => [platz(k % N).x + (hash2(k, 5, 77) - 0.5) * 50, -150 + 150 * (hash2(k, 6, 77) * 0.35 + 0.65 * hash2(k, 21, 77))];
  aufstieg(licht, (k) => (t - 0.66 * hash2(k, 21, 77)) / mix(0.3, 0.38, hash2(k, 22, 77)), { n: 80, ort, farben: [KERN, LICHT, GOLD, TIEF], seed: 77, steig: 62, wirbel: 10, gr: 0.85 });
  return fertige(farbe, glut, licht);
}

export const eisenwall: Stueck = zauber('eisenwall', DICHTE, {
  auf: { frames: AUF, fps: FPS, male: auf },
  stand: { frames: STAND, fps: STAND_FPS, male: stand },
  ab: { frames: AB, fps: FPS, male: ab },
});
