// Zauber der Klasse Heiler: HEILUNG am Verbündeten. Die übrigen drei liegen in lightWave.ts, lightDome.ts und lightRise.ts.
// Rezept (Zeiten in s): Drei Lichtfäden, zwei golden, einer hellgrün, sinken aus 3,5 Units Höhe zu den Füßen (0–0,42) und winden sich
// in 1,6 Umläufen (Halbmesser 0,75 Units) über den Kopf (bis 1,8); hinter der Figur schwächer. Dazu Pollen, Funken und Laub bis 2,5.
import { glatt, klemme, mix, type Ebenen, type Stueck } from '../../core';
import { aus, F, fenster, laubflug, pollen, Tafel, TAU, UNIT, wurf, type Feld, type P2 } from './lightBrush';
import { schild } from './lightDome';
import { auferstehung } from './lightRise';
import { gruppenheilung } from './lightWave';

const DICHTE = 30, FPS = 20, BILDER = 38, FELD: Feld = { links: 1.8, rechts: 1.8, oben: 4.1, unten: 0.45 };
/** Im Spiel läuft der Zauber etwas schneller als im Entwurf. */
const TEMPO = 1.25;
/** Ankunft am Boden, Umläufe, Höhe der Windung. */
const DA = 0.42, UMLAUF = 1.6, HOCH = 138, RADIUS = 0.75 * UNIT;

const winkel = (q: number, j: number) => 0.55 + (j * TAU) / 3 + q * TAU * UMLAUF;

/** Bahn eines Fadens: s 0..1 sinkt er im Bogen zu den Füßen, 1..2 windet er sich um die Figur nach oben. */
const bahn = (j: number) => (s: number): P2 => {
  const q = s - 1, w = winkel(Math.max(q, 0) + Math.min(q, 0) * 0.45, j), eng = 1.12 - 0.42 * Math.max(0, q), r = RADIUS * eng * (1 + 0.1 * Math.sin(q * 9 + j));
  const hoch = q >= 0 ? q * HOCH : 158 * (-q) ** 1.7 + 8 * Math.sin(-q * 5 + j);
  return [Math.cos(w) * r, -4 - hoch + Math.sin(w) * r * 0.32];
};

/** Kopf und Ende der Fäden zur Zeit s auf ihrer Bahn 0..2. */
const kopf = (s: number) => klemme(s / DA) ** 1.25 + aus((s - DA) / 1.35);
const ende = (s: number) => klemme((s - 0.3) / 0.75) * 0.98 + glatt(1.1, 2.15, s) * 1.02;

function faeden(t: Tafel, s: number): void {
  const a = klemme(ende(s), 0, 2);
  for (let j = 0; j < 3; j++) {
    const b = Math.max(a, kopf(s) - 0.03 * j), vorn = (u: number) => mix(0.42, 1, glatt(-0.35, 0.15, Math.sin(winkel(u - 1, j))));
    t.licht.faden(bahn(j), [a, b], Math.max(6, Math.round((b - a) * 120)), 3.6, 0.95, 11 + j * 40, j === 1 ? F.gruenH : F.hell, vorn);
  }
}

/** Funken lösen sich von den Fäden und sinken. */
function abrieb(t: Tafel, s: number): void {
  for (let i = 0; i < 46; i++) {
    const t0 = 0.05 + 1.6 * wurf(i, 31), u = (s - t0) / (0.5 + 0.6 * wurf(i, 32));
    if (u <= 0 || u >= 1) continue;
    const [x, y] = bahn(i % 3)(kopf(t0));
    t.licht.funke([x + (wurf(i, 33) - 0.5) * 30 * u, y + 26 * u * (wurf(i, 34) - 0.25)], 1.2, 2, 0.9 + wurf(i, 35), 0.9 * (1 - u), i, i % 4 ? F.gold : F.gruenH);
  }
}

function heilung(i: number): Ebenen {
  const s = ((i + 2) / FPS) * TEMPO, t = new Tafel(FELD, DICHTE), schein = fenster(s, 0.35, 0.95, 1.5, 2.35);
  t.licht.schein([0, -62], 78, 0.5 * schein, 3, F.gold, s * 1.6);
  t.licht.schein([0, -6], 46, 0.45 * schein, 9, F.gruenH, -s);
  faeden(t, s);
  abrieb(t, s);
  pollen(t.licht, (q) => [(wurf(q, 71) - 0.5) * 112, 2], s, { n: 64, von: DA - 0.05, bis: 2, hoch: 150, seed: 70 });
  laubflug(t, (q) => [(wurf(q, 81) - 0.5) * 84, -4], s, { n: 18, von: DA, bis: 2.02, hoch: 140, seed: 80 });
  return t.fertig();
}

export const stuecke: Stueck[] = [
  { id: 'zauber/heilung', masstab: DICHTE, bewegungen: { licht: { frames: BILDER, fps: FPS, male: heilung } } },
  gruppenheilung,
  schild,
  auferstehung,
];
