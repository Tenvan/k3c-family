// Die Hallen der Schmiedestadt als Panoramen, Art „fern“: ganz hinten Felswand mit Arkaden, davor zwei Reihen gemauerter Gewölbe.
// Was unter den Bögen frei bleibt, zeigt den Lavasee und den Hochofen.
import { Bild, fbm, glatt, kurve, mix, mix3, strich, zufall, type Ebenen, type Pt, type Stueck } from '../../core';
import { halbiert } from '../mine/common';
import { BREITE, familie, GEH, GL, HALB, OBEN, ruhend, STOFF } from './common';
import { schein } from './glow';
import { fleckig, kiste, quader } from './masonry';
import { Blech, type P2 } from './sheet';
import { alsFern, alsTon } from './strokes';
import { bogenfeld, hinten, joch, rahmen, tiefe, type Joch, type Rahmen } from './vault';

const { stein: ST, steinD: SD, bronze: BR, rost: RO } = STOFF;
const HOCH = 700;

/** Eine Reihe Joche: Weiten der Joche (Summe = BREITE), vorderer Rahmen, Verkleinerung nach hinten, Dunst hinten und vorn. */
interface Reihe {
  S: number; weiten: readonly number[]; ys: number; stich: number; p: number; boden: number; f: number; seed: number;
  dunst: readonly [number, number]; grund: number; rippen: readonly (readonly number[])[]; loch: readonly number[]; gerissen: readonly number[]; b: number;
}

/** Joche einer Reihe von links nach rechts; benachbarte teilen sich einen Pfeiler. */
function joche(q: Reihe): Joch[] {
  const r = zufall(q.seed);
  let x = 0;
  return q.weiten.map((weit, i): Joch => {
    const V: Rahmen = { cx: x + weit / 2, w: (weit - q.p) / 2, ys: q.ys + (r() - 0.5) * 14, hh: q.stich * (0.95 + r() * 0.1) * ((weit - q.p) / (q.weiten.reduce((a, c) => a + c) / q.weiten.length - q.p)) ** 0.5, p: q.p, boden: q.boden };
    x += weit;
    return { V, H: hinten(V, q.f, (r() - 0.5) * weit * 0.07), seed: q.seed + i * 11, rippen: q.rippen[i], loch: q.loch[i], gerissen: q.gerissen[i] };
  });
}

/** Wandpfeiler über dem Kämpfer bis zur Decke: Er deckt die Fuge zwischen zwei Bogenfeldern. */
function vorlage(b: Blech, x: number, br: number, ys: number, seed: number): void {
  const r = zufall(seed), h = br * 0.42;
  for (let y = ys; y > OBEN - 20;) {
    const o = y - br * (0.32 + r() * 0.3), v = (r() - 0.5) * br * 0.08;
    b.form(quader(x - h + v, o + 1, x + h + v, y - 1, seed + (y | 0), br * 0.05), { f: fleckig(mix3(ST, SD, r()), RO, 0.3, seed + (y | 0), 16, 12), rund: br * 0.05, ao: 0.6, aoR: br * 0.12, win: 0 });
    y = o;
  }
}

function halle(q: Reihe): Ebenen {
  const b = new Blech({ w: BREITE, h: HOCH, y: OBEN, S: q.S, ring: true }), J = joche(q);
  for (const j of J) joch(b, j);
  for (const j of J) rahmen(b, j.H, j.seed + 1);
  for (const j of J) bogenfeld(b, j.V, j.seed + 2, q.p / 2 + 1);
  for (const j of J) vorlage(b, j.V.cx - j.V.w - q.p / 2, q.p, j.V.ys, j.seed);
  for (const j of J) rahmen(b, j.V, j.seed + 3, { pfeiler: [true, false], dick: 46 });
  const dunst = (x: number, y: number): number => {
    const u = ((x % BREITE) + BREITE) % BREITE, j = J.find((k) => u < k.V.cx + k.V.w + q.p / 2) ?? J[0];
    return mix(q.dunst[0], q.dunst[1], tiefe(j, u, y) ** 0.7) + (fbm(x / 120, y / 46, 3, 15) - 0.5) * 0.3 * glatt(0, 200, u) * glatt(BREITE, BREITE - 200, u) + 0.14 * glatt(430, 590, y);
  };
  return { farbe: alsTon(b, alsFern(dunst, { grund: q.grund }), { l: 9 * q.S + 1, b: 2 * q.S + 0.3, abstand: 4 * q.S + 0.8, rau: 0.55, seed: q.seed }), fx: 0, fy: (GEH - OBEN) * q.S };
}

const FERN: Reihe = {
  S: 0.5, weiten: [930, 760, 1090, 1060], ys: 318, stich: 232, p: 54, boden: 572, f: 0.66, seed: 210, dunst: [0.62, 0.34], grund: 0.2, b: 2,
  rippen: [[0.5, 0.86, 1.3, 1.62, 2.02, 2.52], [0.6, 1.1, 1.66, 2.3], [0.44, 0.8, 1.2, 1.74, 2.2, 2.66], [0.52, 0.9, 1.4, 1.9, 2.5]], loch: [2, -1, 4, -1], gerissen: [4, -1, -1, 2],
};
const NAH: Reihe = {
  S: 1, weiten: [1400, 1130, 1310], ys: 206, stich: 262, p: 84, boden: 606, f: 0.8, seed: 330, dunst: [0.26, 0.08], grund: 0.15, b: 2,
  rippen: [[0.42, 0.74, 1.12, 1.9, 2.28, 2.7], [0.5, 1.02, 1.6, 2.1, 2.6], [0.4, 0.82, 1.3, 1.72, 2.4, 2.74]], loch: [5, -1, 1], gerissen: [-1, 3, -1],
};

/** Öffnungen einer Arkade: Mitte, Fuß, halbe Breite, Höhe. */
type Oeffnung = readonly [number, number, number, number];

/** In den Fels gehauene Arkade: Wand, Gesims, trapezförmige Öffnungen. */
function arkade(b: Blech, x0: number, x1: number, by: number, h: number, seed: number): Oeffnung[] {
  const r = zufall(seed), O: Oeffnung[] = [], w = h * 0.36, H = h * 0.72, n = Math.max(1, Math.floor((x1 - x0) / (w * 1.62))), d = (x1 - x0) / n;
  b.form(kiste(x0, by - h, x1, by + 3), { f: fleckig(ST, SD, 0.7, seed, 16, 20), rund: 3, ao: 0.5, aoR: 8, win: 1.57 });
  b.form(kiste(x0 - 4, by - h - 6, x1 + 4, by - h + 1), { f: mix3(ST, BR, 0.25), rund: 2.4, ao: 0.6, aoR: 6, win: 0 });
  const tor = (x: number, a: number, c: number, hoch: number): P2[] => [[x - w * a, by + 2], [x - w * a, by - H * 0.7], [x - w * c, by - hoch], [x + w * c, by - hoch], [x + w * a, by - H * 0.7], [x + w * a, by + 2]];
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * d;
    if (r() < 0.1) continue;
    b.form(tor(x, 0.62, 0.3, H + 3), { f: mix3(ST, BR, 0.2), rund: 2, ao: 0.4, aoR: 4, win: 1.57 });
    b.form(tor(x, 0.46, 0.2, H - 1), { f: [0.05, 0.055, 0.07], rund: 3, ao: 0, lk: 0.2, win: 1.57 });
    O.push([x, by, w * 0.44, H * 0.8]);
  }
  return O;
}

/** Felsnadeln und Wülste der Höhlenwand; top(x) = Oberkante. */
function felswand(b: Blech, top: (x: number) => number, n: number, breit: number, seed: number): void {
  const r = zufall(seed);
  for (let i = 0; i < n; i++) {
    const x = ((i * 0.618) % 1) * BREITE, w = breit * (0.4 + r() * 1.1), t = top(x) + (r() - 0.35) * 90, h = 566 - t, k = (r() - 0.5) * 40;
    const seite = (s: number) => Array.from({ length: 8 }, (_v, j): Pt => [x + s * w * (0.34 + 0.4 * (j / 7) ** 0.8) + k * (1 - j / 7) + (r() - 0.5) * w * 0.17, t + (j / 7) * h, r() < 0.4 ? 1 : 0]);
    b.form(kurve([...seite(-1), ...seite(1).reverse()], true, 5), {
      f: fleckig([0.4, 0.43, 0.48], [0.3, 0.29, 0.3], 0.8, seed + i, 30, 50), rund: w * 0.24 + 4, ao: 0.42, aoR: w * 0.35 + 6, win: (X, Y) => 1.2 + (fbm(X / 30, Y / 60, 2, seed) - 0.5) * 2.2,
    }).neige((r() - 0.5) * 0.9, (r() - 0.5) * 0.5, 0.15);
  }
}

function fels(): Ebenen {
  const S = 0.5, b = new Blech({ w: BREITE, h: HOCH, y: OBEN, S, ring: true }), welle = (x: number) => Math.sin((x / BREITE) * Math.PI * 6 + 1) + 0.6 * Math.sin((x / BREITE) * Math.PI * 14);
  felswand(b, (x) => 70 + 74 * welle(x), 96, 118, 61);
  const farbe = alsTon(b, alsFern((_x, y) => 0.5 + 0.2 * glatt(300, 560, y), { grund: 0.26, unten: 0.24 }), { l: 6, b: 1.4, abstand: 2.8, rau: 0.8, seed: 62 });
  return { farbe, fx: 0, fy: (GEH - OBEN) * S };
}

/** Häuserzeilen einer Terrasse der Stadt: [links, rechts, Fuß, Höhe], Fuß 0 = Seespiegel. */
type Terrasse = readonly (readonly [number, number, number, number])[];
const STADT: Terrasse[] = [[[-190, 190, 0, 64], [-130, 80, -68, 50]], [[-210, 210, 0, 66], [-160, 130, -70, 50], [-80, 80, -124, 38]], [[-110, 110, 0, 58], [-70, 70, -62, 44]]];

/** Ein Viertel der Schmiedestadt am Fels; in manchen Bögen brennt Licht. */
function stadt(t: Terrasse): Ebenen {
  const S = 0.5, b = new Blech({ x: -230, y: -180, w: 460, h: 190, S }), O = t.flatMap(([x0, x1, y, h], i) => arkade(b, x0, x1, y, h, 70 + i + t.length * 5));
  const farbe = alsTon(b, alsFern((_x, y) => 0.34 + 0.2 * glatt(-120, 0, y), { grund: 0.24, unten: 0.24 }), { l: 5, b: 1.2, abstand: 2.6, rau: 0.6, seed: 64 }), g = new Bild(b.w, b.h), r = zufall(8 + t.length);
  for (const [i, [x, y, w, h]] of O.entries()) {
    if (r() > 0.46) continue;
    const X = (x - b.ox) * S, Y = (y - b.oy) * S;
    strich(g, X, Y - h * 0.42 * S, 1.57, h * 0.46 * S, w * 0.75 * S, [0.78, 0.4, 0.13], 0.7, i, { trocken: 0.4 });
    strich(g, X, Y - h * 0.24 * S, 1.57, h * 0.26 * S, w * 0.5 * S, [1, 0.76, 0.4], 0.6, i, {});
    schein(g, X, Y - h * 0.3 * S, [h * 0.65, h * 0.55], GL, 0.3);
  }
  return { farbe, glut: g, fx: -b.ox * S, fy: -b.oy * S };
}

const halb = { masstab: HALB, ring: true };
export const hallen: Stueck[] = [ruhend('fels', fels, halb), ...familie('stadt', STADT, stadt, { masstab: HALB }), ruhend('halle-fern', () => halle(FERN), halb), ruhend('halle-nah', () => halbiert(halle(NAH)), halb)];
