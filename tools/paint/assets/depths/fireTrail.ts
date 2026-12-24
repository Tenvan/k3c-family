// Brennender Boden (Flammenspur von Lava-Golem und Schmelz-Titan, Flächenschlag der Bosse): `glutriss` ist die aufgebrochene Kruste,
// genau so breit wie der Schadensbereich, `bodenfeuer` sind einzelne niedrige Flammen darauf. Zeichnen: fx/painted_hazards.rs.
import { Bild, fbm, glatt, hash2, klemme, MASSSTAB, mix, mix3, rausch, strich, zufall, type Ebenen, type RGB, type Stueck } from '../../core';
import { GL, glut, HEISS } from '../ironhold/common';
import { schein } from '../ironhold/glow';
import type { Quelle } from '../spells/fireFlow';
import { folge, trenne, type Feuerfolge } from '../spells/firePaint';
import { ebenen, randweich, TAU, type Rahmen } from '../spells/sheet';

/** Halbmesser in Units, für die der Riss gemalt ist: Golem und Titan (data/bosses.json); andere streckt das Spiel. */
export const RADIEN = { schmal: 1.5, breit: 3 } as const;
/** So weit darf die Kante der Kruste neben dem Schadensbereich liegen, in Punkten; auch gestreckt auf 5 Units (Flächenschlag) unter 0,1 Units. */
export const SPIEL = 2.4;
/** Rand für den Schein und Lage der Gehlinie im Blatt. */
const RAND = 16, GEH = 30, HOCH = 56;
const RISS_BILDER = 8, RISS_FPS = 7, RISS_DICHTE = 0.8;
const KOHLE: RGB = [0.07, 0.05, 0.06], KRUSTE: RGB = [0.2, 0.13, 0.12];

/** Schollen der Kruste: Abstand zur nächsten Fuge (0 = in der Fuge) und Kennung der Scholle. */
function scholle(x: number, y: number, seed: number): [number, number] {
  let a = 9, b = 9, wer = 0;
  const X = Math.floor(x), Y = Math.floor(y);
  for (let j = Y - 1; j <= Y + 1; j++) for (let i = X - 1; i <= X + 1; i++) {
    const d = Math.hypot(i + 0.12 + 0.76 * hash2(i, j, seed) - x, j + 0.12 + 0.76 * hash2(i, j, seed + 1) - y);
    if (d < a) [a, b, wer] = [d, a, hash2(i, j, seed + 2)];
    else if (d < b) b = d;
  }
  return [b - a, wer];
}

/** Kanten der Kruste in der Zeile y: Der Riss endet am Rand des Schadensbereichs, unruhig, aber nie weiter als `SPIEL` daneben. */
const seiten = (y: number, halb: number, seed: number): [number, number] => [-halb + (rausch(y / 5 + 9, 3, seed) - 0.5) * 2 * SPIEL, halb + (rausch(y / 5 + 40, 5, seed) - 0.5) * 2 * SPIEL];
/** Ober- und Unterkante an der Stelle x; zu den Enden hin wird der Riss flacher. */
function hoehen(x: number, halb: number, seed: number): [number, number] {
  const ende = 0.5 + 0.5 * Math.sqrt(klemme((halb - Math.abs(x)) / 26));
  return [-(9 + 13 * rausch(x / 23 + 70, 1, seed) + 6 * rausch(x / 5 + 20, 3, seed)) * ende, (7 + 10 * rausch(x / 19 + 90, 2, seed) + 5 * rausch(x / 6 + 30, 4, seed)) * ende];
}

/** Hitze der Kruste an einer Stelle: glühende Fugen, am heißesten entlang des Hauptrisses; `p` = Umlauf 0 … 1. */
function hitze(x: number, y: number, p: number, seed: number): [number, RGB] {
  const wx = x + (fbm(x / 16, y / 9, 2, seed + 5) - 0.5) * 12, wy = y + (fbm(x / 14, y / 8, 2, seed + 6) - 0.5) * 7, [fuge, wer] = scholle(wx / 19, wy / 9.5, seed);
  const lauf = (rausch(x / 21 + 50, 8, seed) - 0.5) * 13 - 1, nah = Math.abs(y - lauf), puls = 0.5 + 0.5 * Math.sin(TAU * (p + rausch(x / 40, 6, seed + 3) * 2));
  const weit = 1.1 + 4.2 * rausch(x / 13 + 30, 9, seed) ** 1.6 + 0.8 * puls, haupt = glatt(weit, weit * 0.15, nah) * (0.62 + 0.3 * rausch(x / 17 + 80, 11, seed));
  const ader = glatt(0.05 + 0.16 * fbm(x / 22, y / 10, 2, seed + 11), 0.01, fuge) * (0.22 + 0.62 * glatt(0.36, 0.64, fbm(x / 26 + 9, y / 12, 2, seed + 13)) * (0.6 + 0.4 * glatt(18, 3, nah)) + 0.08 * puls);
  const stein = mix3(KOHLE, KRUSTE, klemme(wer * 0.8 + (fbm(x / 4, y / 3, 2, seed + 7) - 0.5) * 0.9 + 0.25 * glatt(6, -16, y)));
  const h = Math.max(haupt * (0.94 + 0.12 * puls), ader);
  return [h, mix3(stein, glut(0.16 + 0.2 * wer), 0.35 * glatt(12, 2, nah))];
}

/** Ein Bild des Risses für den Halbmesser `r` in Units. */
function riss(r: number, seed: number, bild: number): Ebenen {
  const halb = r * MASSSTAB, breit = Math.ceil(halb * 2) + RAND * 2, m = breit / 2, p = bild / RISS_BILDER, lage: Rahmen = { x: -m, y: -GEH, breit, hoch: HOCH };
  const farbe = new Bild(breit, HOCH), licht = new Bild(breit, HOCH);
  farbe.fuelle((X, Y) => {
    const x = X + 0.5 - m, y = Y + 0.5 - GEH, [l, re] = seiten(y, halb, seed), [o, u] = hoehen(x, halb, seed), a = klemme(x - l + 0.5) * klemme(re - x + 0.5) * klemme(y - o + 0.5) * klemme(u - y + 0.5);
    if (a <= 0) return null;
    const [h, stein] = hitze(x, y, p, seed), saum = glatt(7, 0, Math.min(x - l, re - x)), v = klemme(h + 0.3 * saum * (0.6 + 0.4 * fbm(x / 5, y / 4, 2, seed + 9))), c = glut(0.1 + 0.88 * v), i = (Y * breit + X) * 4;
    for (let k = 0; k < 3; k++) licht.d[i + k] = c[k] * v * v * 0.6 * a;
    licht.d[i + 3] = klemme(v * v) * a;
    return [...mix3(stein, c, glatt(0.12, 0.42, v)), a];
  });
  brocken(farbe, [halb, m], seed);
  schein(licht, m, GEH - 3, [m, 27], GL, 0.42);
  for (const k of [-0.62, 0.05, 0.66]) schein(licht, m + k * halb, GEH - 3, [30, 15], HEISS, 0.2 + 0.05 * Math.sin(TAU * (p + k)));
  // Der Schein bleibt am Boden: außerhalb des Schadensbereichs ist nichts Festes, nur dieses Licht
  return ebenen(farbe, licht, lage, RISS_DICHTE);
}

/** Aufgeworfene Brocken am oberen und unteren Rand der Kruste; alle innerhalb des Schadensbereichs. */
function brocken(z: Bild, [halb, m]: [number, number], seed: number): void {
  const r = zufall(seed * 31 + 7), n = Math.round(halb / 5);
  for (let i = 0; i < n; i++) {
    const s = 2 + 3.6 * r() ** 2, x = mix(-halb + s + 3, halb - s - 3, (i + r()) / n), [o, u] = hoehen(x, halb, seed), oben = r() < 0.55, y = oben ? o + s * 0.2 : u - s * 0.4, X = m + x, Y = GEH + y, w = (r() - 0.5) * 0.7;
    strich(z, X, Y + s * 0.3, w, s * 1.1, s * 0.55, glut(0.5), 0.8, i, { form: 2, var: 0 });
    strich(z, X, Y, w, s, s * 0.56, mix3(KOHLE, KRUSTE, 0.3 + 0.7 * r()), 1, i + 40, { form: 2 });
    strich(z, X - s * 0.15, Y - s * 0.24, w, s * 0.55, s * 0.13, [0.44, 0.27, 0.21], 0.75, i + 80, { form: 1 });
  }
}

// ---------- Niedrige Flammen ----------
const F_BILDER = 16, F_FPS = 16, UMLAUF = F_BILDER / F_FPS, F_DICHTE = 0.62;
const F_RAHMEN: Rahmen = { x: -44, y: -86, breit: 88, hoch: 92 };
/** Brandherde je Flamme: Ort, Halbmesser, Umläufe des Flackerns, Versatz. */
type Herd = [number, number, number, number];
const HERDE: Record<string, Herd[]> = {
  a: [[-15, 5.5, 2, 0.1], [-4, 8, 3, 0.4], [7, 6.5, 2, 0.75], [17, 4.5, 3, 0.2]],
  b: [[-17, 4.5, 3, 0.6], [-8, 6, 2, 0.05], [5, 7.5, 3, 0.85], [15, 5.5, 2, 0.45]],
};

const lodern = (herde: Herd[]) => (s: number): Quelle[] => herde.map(([x, r, n, w]) => {
  const f = 0.72 + 0.28 * Math.sin(TAU * ((n * s) / UMLAUF + w));
  return { x: x + 2.4 * Math.sin(TAU * (s / UMLAUF + w * 2)), y: -1.5, r: r * f, ry: r * 0.55, hitze: 0.95 + 0.25 * f, vx: 16 * Math.sin(TAU * ((2 * s) / UMLAUF + w)), vy: -60 * f };
});

function flamme(herde: Herd[]): (i: number) => Ebenen {
  const art: Feuerfolge = {
    lage: F_RAHMEN, zelle: 1.5, dt: 1 / 96, vor: UMLAUF * 2, mass: { fein: 0.52, russDeck: 0.35, zug: () => [0, -70] }, quellen: lodern(herde),
    art: { auftrieb: 330, last: 1, wirbel: 4, kuehl: 0.75, kuehl2: 2.3, russ: 0.25, russWeg: 3.4, stoer: 1500, stoerGr: 20, bremse: 1.6, fleck: 0.6, umlauf: UMLAUF },
  };
  const bilder = folge(art, (i) => i / F_FPS);
  return (i) => {
    const e = trenne(randweich(bilder(i), F_RAHMEN, { seite: 14, oben: 18, unten: 6 }));
    return ebenen(e.farbe, e.glut, F_RAHMEN, F_DICHTE);
  };
}

export const flammenspur: Stueck[] = [
  {
    id: 'effekte/glutriss', masstab: MASSSTAB * RISS_DICHTE,
    bewegungen: Object.fromEntries(Object.entries(RADIEN).map(([name, r], k) => [name, { frames: RISS_BILDER, fps: RISS_FPS, male: (i: number) => riss(r, 21 + k * 20, i) }])),
  },
  { id: 'effekte/bodenfeuer', masstab: MASSSTAB * F_DICHTE, bewegungen: Object.fromEntries(Object.entries(HERDE).map(([name, h]) => [name, { frames: F_BILDER, fps: F_FPS, male: flamme(h) }])) },
];
