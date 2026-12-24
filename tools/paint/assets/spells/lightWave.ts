// Zauber der Klasse Heiler: GRUPPENHEILUNG. Vom König laufen zwei Lichtwellen flach übers Gras bis 10 Units nach links und rechts,
// vorn schnell, hinten ausrollend (1,15 s). Die Welle ist blassgold und grün, nie orange, sonst sieht sie nach Feuer aus. Hinter
// ihr glühen die Halme nach, Blumen gehen auf und schließen sich zum Ende wieder, Pollen lösen sich.
import { glatt, hex, klemme, mix, mix3, type Ebenen, type RGB, type Stueck } from '../../core';
import { aus, F, Tafel, TAU, UNIT, wurf, type Lichtschicht, type P2 } from './lightBrush';

const DICHTE = 21, BILDER = 36, FPS = 18, R = 9.7 * UNIT, LAUF = 1.15, POTENZ = 1.9;

/** Weg der Front zur Zeit s und umgekehrt der Zeitpunkt, zu dem sie x erreicht. */
const weg = (s: number) => R * aus(s / LAUF, POTENZ);
const wann = (x: number) => LAUF * (1 - (1 - klemme(Math.abs(x) / R, 0, 0.999)) ** (1 / POTENZ));
const wiesenton = (q: number): RGB => mix3(F.hell, F.gruenH, q);

/** Eine Front: Ort, Laufrichtung, Höhe, Stärke, Zeit, Seed; `lang` staucht den Schleier dahinter. */
export interface Front { x: number; seite: 1 | -1; hoch: number; k: number; s: number; seed: number; lang?: number }

/** Schleier aus flachen Zügen und geneigte Halme hinter dem Kamm. */
function schleier(l: Lichtschicht, { x, seite: r, hoch, k, s, seed, lang = 1 }: Front): void {
  for (let i = 0; i < 84; i++) {
    const q = wurf(i, seed) ** 1.5, p: P2 = [x - r * q * 210 * lang + r * 6, -19 + 34 * wurf(i, seed + 1)];
    l.zug(p, (wurf(i, seed + 2) - 0.5) * 0.22 - r * 0.06, [(13 + 24 * wurf(i, seed + 3)) * lang, 1 + 2.4 * (1 - q) * wurf(i, seed + 4)], wiesenton(0.2 + 0.7 * wurf(i, seed + 5)), k * 0.24 * (1 - q) ** 1.5, i);
  }
  for (let i = 0; i < 74; i++) {
    const q = wurf(i, seed + 6) ** 1.5 * 0.8, h = hoch * (0.22 + 0.34 * wurf(i, seed + 8)) * (1 - 0.6 * q), w = -1.57 + r * (0.85 - 0.8 * q + 0.3 * (wurf(i, seed + 20) - 0.5) + 0.16 * Math.sin(s * 9 + i * 1.7));
    const p: P2 = [x - r * q * 120 * lang + r * 8 + Math.cos(w) * h * 0.5, -17 + 33 * wurf(i, seed + 7) + Math.sin(w) * h * 0.5];
    l.zug(p, w, [h * 0.6, 0.9 + 0.7 * wurf(i, seed + 9)], i % 4 ? wiesenton(wurf(i, seed + 10)) : F.kern, k * 0.6 * (1 - q), i, 1, r * 0.4);
  }
}

/** Kamm: Lichtfäden steigen von hinten an und rollen sich vorn ein. */
function kamm(l: Lichtschicht, { x, seite: r, hoch, k, s, seed, lang = 1 }: Front): void {
  for (let j = 0; j < 6; j++) {
    const h = hoch * (0.62 + 0.42 * wurf(j, seed + 11)) * (0.92 + 0.08 * Math.sin(s * 9 + j)), X = x - r * j * 7 * wurf(j, seed + 12), Y = -12 + 5 * j, rolle = h * 0.28;
    const bahn = (v: number): P2 => {
      if (v < 0.62) return [X - r * mix((118 - 9 * j) * lang, 0, v / 0.62), Y - h * (v / 0.62) ** 2.1];
      const b = (v - 0.62) / 0.38, w = b * 4.4, q = rolle * (1 - 0.5 * b);
      return [X + r * (h * 0.1 * b + q * Math.sin(w)), Y - h * 0.72 - q * Math.cos(w)];
    };
    l.faden(bahn, [0.12, 1], 34, 2.4 - 0.18 * j, k * 0.6, seed + j * 9, mix3(F.hell, F.gruenH, 0.25 + 0.1 * j));
  }
}

/** Front einer Lichtwelle, die flach über das Gras rollt, mit Funken über dem Kamm. */
export function front(l: Lichtschicht, f: Front): void {
  if (f.k <= 0.01) return;
  schleier(l, f);
  kamm(l, f);
  for (let i = 0; i < 30; i++) {
    const u = (f.s * 1.5 + wurf(i, f.seed + 13)) % 1, p: P2 = [f.x - f.seite * u * 90 + (wurf(i, f.seed + 14) - 0.5) * 34, -8 - f.hoch * (0.4 + 0.85 * wurf(i, f.seed + 15)) * aus(u)];
    l.funke(p, -1.57 - f.seite * 0.8, 2.6, 0.9 + wurf(i, f.seed + 16), f.k * (1 - u) * 0.9, i, i % 2 ? F.gruenH : F.gold);
  }
}

/** Halme glühen nach, wo die Welle vorbeikam. */
function nachglut(l: Lichtschicht, s: number, k: number): void {
  for (let i = 0; i < 380; i++) {
    const x = mix(-R, R, wurf(i, 5)), seit = s - wann(x), a = seit > 0 ? Math.min(1, seit * 9) * Math.exp((-seit / 0.5) * (0.7 + 0.7 * wurf(i, 6))) * k : 0, h = 5 + 8 * wurf(i, 8);
    if (a > 0.02) l.zug([x, -19 + 34 * wurf(i, 7) - h * 0.4], -1.57 + (wurf(i, 9) - 0.5) * 0.7, [h, 0.9 + 0.6 * wurf(i, 10)], i % 3 ? mix3(F.gold, F.gruenH, 0.35 * wurf(i, 11)) : F.gruenH, a, i, 1);
  }
}

const BLUETE = [hex('#f0ecd6'), hex('#efb656'), hex('#a9c4e2'), hex('#e6da8a')], MITTE = hex('#e0a83c'), STIEL = hex('#4c7a3c'), STIEL_H = hex('#78a850'), ROST = hex('#a8562c');
/** Blütenblätter je Art: Versatz, Winkel, halbe Länge und Breite, Farbe. */
type Blatt = [number, number, number, number, number, RGB];

function blaetter(art: number): Blatt[] {
  const f = BLUETE[art];
  if (art === 1) return [[-1.2, -1.2, -1.95, 2.5, 1, mix3(f, ROST, 0.35)], [1.2, -1.2, -1.2, 2.5, 1, mix3(f, ROST, 0.2)], [0, -1.4, -1.57, 2.7, 1.15, f]];
  if (art === 2) return [0, 1, 2].map((i): Blatt => [1.5 - i * 0.4 + (i % 2 ? -2.4 : 0), i * 2.5 - 0.6, 1.3 + (i % 2 ? 0.6 : 0), 1.9 - 0.2 * i, 1.05, f]);
  const n = art ? 7 : 6, kranz = Array.from({ length: n }, (_v, i): Blatt => {
    const w = art ? -Math.PI + (i / 6) * Math.PI : (i / 6) * TAU;
    return [Math.cos(w) * 2, Math.sin(w) * (art ? 1.6 : 0.95), Math.atan2(Math.sin(w) * 0.5, Math.cos(w)), art ? 1 : 1.9, 0.85, f];
  });
  return art ? kranz : [...kranz, [0, -0.3, 0, 1.1, 0.9, MITTE]];
}

/** Kleine Wiesenblume aus Farbtupfern; g = wie weit sie offen ist, gr = Größe, licht = Zauberlicht darauf. */
function blume(t: Tafel, [x, y]: P2, art: number, g: number, h: number, gr: number, licht: number): void {
  const hell = 0.68 + 0.4 * licht, f = (c: RGB): RGB => [Math.min(1, c[0] * hell), Math.min(1, c[1] * hell), Math.min(1, c[2] * hell * 0.96)], offen = 0.45 + 0.55 * glatt(0.4, 1, g), Y = y - h * g;
  t.strich([x, (y + Y) / 2], -1.57, [(h * g) / 2 + 0.8, 0.9], f(STIEL), 0.9, 1, { trocken: 0, var: 0 });
  t.strich([x + 1.8, y - h * g * 0.32], -0.75, [3.4 * g * gr, 0.95 * gr], f(STIEL_H), 0.85, 2, { form: 1, var: 0 });
  t.strich([x - 1.8, y - h * g * 0.46], -2.35, [3.1 * g * gr, 0.9 * gr], f(STIEL), 0.85, 3, { form: 1, var: 0 });
  blaetter(art).forEach(([dx, dy, w, l, b, c], i) => t.strich([x + dx * gr * offen, Y + dy * gr * offen], w, [Math.max(0.7, l * gr * offen), Math.max(0.6, b * gr * offen)], f(c), 0.95, i + 40, { form: 1, var: 0.2 }));
}

function wiese(t: Tafel, s: number, ende: number): void {
  for (let i = 0; i < 120; i++) {
    const x = ((i + wurf(i, 3)) / 60 - 1) * (R - 8), tief = wurf(i, 4), seit = s - wann(x) - 0.03 - 0.08 * wurf(i, 5), auf = klemme(seit / 0.4), zu = 1 - glatt(ende - 0.36, ende - 0.01, s + 0.1 * wurf(i, 6));
    const g = seit <= 0 ? 0 : (auf < 1 ? 1.12 * aus(auf) - 0.12 * auf : 1) * zu;
    if (g > 0.03) blume(t, [x, -18 + 32 * tief], Math.floor(wurf(i, 8) * 4), g, (10 + 8 * wurf(i, 7)) * (0.8 + 0.5 * tief), 1.3 + 0.7 * tief, Math.exp(-seit / 0.6));
  }
}

function pollen(l: Lichtschicht, s: number): void {
  for (let i = 0; i < 110; i++) {
    const x = (wurf(i, 22) * 2 - 1) * (R - 10), u = (s - wann(x) - 0.03 - 0.4 * wurf(i, 23)) / (0.55 + 0.45 * wurf(i, 24));
    if (u > 0 && u < 1) l.funke([x + Math.sin(u * 6 + i) * 8, 2 - 82 * aus(u) * (0.35 + 0.6 * wurf(i, 25))], -1.57 + Math.cos(u * 6 + i) * 0.6, 2.6, 1 + 1.1 * wurf(i, 26), 0.95 * Math.min(1, u * 7) * (1 - u) ** 0.8, i, i % 3 ? F.gold : F.gruenH);
  }
}

function welle(i: number, n: number): Ebenen {
  const s = (i + 1) / FPS, ende = (n + 1) / FPS, t = new Tafel({ links: 10.4, rechts: 10.4, oben: 1.92, unten: 0.5 }, DICHTE), r = weg(s), k = 0.8 * (1 - glatt(LAUF - 0.3, LAUF + 0.2, s));
  t.licht.schein([0, -14], 80, 1.6 * (1 - glatt(0, 0.35, s)), 6, F.hell);
  nachglut(t.licht, s, 0.62 * (1 - glatt(ende - 0.4, ende, s)));
  for (const seite of [-1, 1] as const) front(t.licht, { x: seite * r, seite, hoch: 46 * (0.72 + 0.28 * k), k: k * glatt(0, 90, r), s, seed: seite > 0 ? 40 : 140, lang: klemme(r / 230, 0.2, 1) });
  pollen(t.licht, s);
  wiese(t, s, ende);
  return t.fertig({ hof: 0.65, rad: 8, ton: 0.6 });
}

export const gruppenheilung: Stueck = { id: 'zauber/gruppenheilung', masstab: DICHTE, bewegungen: { welle: { frames: BILDER, fps: FPS, male: welle } } };
