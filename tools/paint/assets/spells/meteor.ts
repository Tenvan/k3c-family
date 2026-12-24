// Meteor (Zauberer): `brocken` fliegt nach rechts, Ursprung in der Mitte des Gesteins; `einschlag` ist die Feuerwand, im Bild auf rund
// 10 Units zusammengerückt (Wirkradius im Spiel 15). Fußpunkt ist der Einschlag auf der Gehlinie.
import { Bild, glatt, hash2, hex, klemme, mix, rausch, reihe, strich, type Ebenen, type RGB, type Stueck } from '../../core';
import { aufwaerts, FEUER } from './fireball';
import { funken, glutbrocken, glutnest, hauch, schollen } from './fireBits';
import { glut } from './fireBrush';
import type { Quelle } from './fireFlow';
import { folge, trenne, type Feuerfolge } from './firePaint';
import { daempfe, ebenen, randweich, TAU, wurf, zauber, type Rahmen } from './sheet';

const DICHTE = 0.44, STEIN = ['#0a0c11', '#171b22', '#2b3038', '#49515a', '#77838b'].map(hex);

// ---------- Gestein ----------
/** Schollenkeime auf der Scheibe, spiralig verteilt. */
const KEIME = Array.from({ length: 15 }, (_v, i): [number, number] => {
  const w = wurf(i, 211) * TAU + i * 2.4, q = Math.sqrt((i + 0.5) / 15) * 0.98;
  return [Math.cos(w) * q, Math.sin(w) * q];
});

/** Abstand zum kantigen Umriss: 0 Mitte, 1 Rand. */
function umriss(u: number, v: number): number {
  const a = Math.atan2(v, u) + 9, k = TAU / 8, e = ((a + 0.35 * Math.sin(a * 2)) % k) - k / 2;
  return Math.hypot(u, v) / ((Math.cos(k / 2) / Math.cos(e)) * (0.94 + 0.17 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 7)));
}

/** Rissiger Brocken mit glühenden Fugen; `stirn` heizt die rechte Seite auf (Flug), `bis` schneidet am Boden ab. */
function fels(z: Bild, [x, y]: [number, number], r: number, dreh: number, o: { hitze: number; stirn: number; deck?: number; bis?: number }): void {
  const c = Math.cos(dreh), s = Math.sin(dreh);
  for (let Y = Math.max(0, Math.floor(y - r * 1.15)); Y < Math.min(z.h, y + r * 1.15, o.bis ?? 1e9); Y++) for (let X = Math.max(0, Math.floor(x - r * 1.15)); X < Math.min(z.w, x + r * 1.15); X++) {
    const gx = (X + 0.5 - x) / r, gy = (Y + 0.5 - y) / (r * 0.9), u = gx * c + gy * s, v = -gx * s + gy * c, q = umriss(u, v);
    if (q >= 1.02) continue;
    const uu = u + (rausch(u * 5 + 29, v * 5 + 20, 3) - 0.5) * 0.24, vv = v + (rausch(u * 5 + 20, v * 5 + 29, 4) - 0.5) * 0.24;
    let nah = 9, zweit = 9, nr = 0;
    KEIME.forEach(([kx, ky], i) => {
      const d = Math.hypot(uu - kx, vv - ky);
      if (d < nah) [zweit, nah, nr] = [nah, d, i];
      else zweit = Math.min(zweit, d);
    });
    const [kx, ky] = KEIME[nr], fuge = zweit - nah, licht = (kx * c - ky * s) * 0.6 - (kx * s + ky * c) * 0.8, ton = 0.4 + 0.34 * (wurf(nr, 212) - 0.5) + 0.26 * licht + 0.16 * (rausch(X / 2.2, Y / 5, 6) - 0.5) + 0.12 * glatt(0.75, 1, q);
    const riss = glatt(0.13, 0.012, fuge) * (1 - 0.45 * q) * (0.72 + 0.4 * rausch(nr * 3.7, 2, 8)), hof = Math.exp(-fuge * 8.5) * 0.42 * (1 - 0.45 * q), vorn = o.stirn * glatt(0.28, 0.95, gx) * 1.05 * (0.75 + 0.35 * rausch(X / 6, Y / 6, 9));
    const hz = o.hitze * Math.max(riss, hof, vorn), m = glatt(0.08, 0.42, hz), g = glut(0.12 + hz * 0.95), e = reihe(STEIN, ton), al = klemme((1 - q) * r * 0.9 + 0.2) * (o.deck ?? 1), i = (Y * z.w + X) * 4;
    for (let k = 0; k < 3; k++) z.d[i + k] = mix(e[k], g[k], m) * al + z.d[i + k] * (1 - al);
    z.d[i + 3] = al + z.d[i + 3] * (1 - al);
  }
}

// ---------- Brocken im Flug: eigenes Bezugssystem, der Fahrtwind zieht den Schweif nach links ----------
const B_BILDER = 14, B_FPS = 20, UMLAUF = B_BILDER / B_FPS;
const B_RAHMEN: Rahmen = { x: -500, y: -130, breit: 600, hoch: 260 };
const FLUG: Feuerfolge = {
  lage: B_RAHMEN, zelle: 3, dt: 1 / 120, vor: UMLAUF * 3, wind: -1080, mass: { fein: 1.7, russDeck: 1.2, zug: () => [-260, 0] },
  art: { auftrieb: 0, last: 0, wirbel: 4, kuehl: 0.7, kuehl2: 1.5, russ: 1.3, russWeg: 0.9, stoer: 3000, stoerGr: 58, fleck: 0.5, boden: false, umlauf: UMLAUF },
  quellen: (s) => {
    const p = (TAU * s) / UMLAUF, L: Quelle[] = [{ x: 4, y: 0, r: 46 + 4 * Math.sin(p * 4), ry: 37, hitze: 1.5, vx: -160, vy: 0 }];
    for (let i = 0; i < 5; i++) {
      const q = Math.sin(p * (2 + i) + i * 2);
      L.push({ x: -34 - 12 * i, y: (i - 2) * 11 + q * 9, r: 11 + 6 * hash2(i, 5, 41), hitze: 1.25, vx: -820, vy: (i - 2) * 26 + q * 95 });
    }
    return L;
  },
};
const fluege = folge(FLUG, (i) => i / B_FPS);

function brocken(i: number): Ebenen {
  const b = fluege(i), t = i / B_BILDER, x = -B_RAHMEN.x, y = -B_RAHMEN.y;
  // Ein Umlauf je Schleife: Das Gestein taumelt
  fels(b, [x + 26, y], 45, t * TAU, { hitze: 1.1, stirn: 0 });
  for (let k = 0; k < 40; k++) {
    const p = (t + wurf(k, 81)) % 1, seite = (wurf(k, 82) - 0.5) * (60 + 110 * p);
    strich(b, x - 40 - 400 * p, y + seite, Math.PI + seite / 420, 4 + 9 * wurf(k, 84) * (1 - p), 1.1 + 1.5 * wurf(k, 85), glut(1 - p * 0.6), glatt(0, 0.1, p) * (1 - p) ** 0.7, k, { form: 1 });
  }
  // Der Schweif reißt in Fahnen ab statt an einer Kante
  daempfe(b, (X, Y) => glatt(0, 150, X - 130 * rausch(Y / 19, 3, 6)));
  const e = trenne(randweich(b, B_RAHMEN, { seite: 20, oben: 14, unten: 400 }));
  hauch(e.glut, x + 6, y, [98, 118], FEUER, 0.5, t);
  return ebenen(e.farbe, e.glut, B_RAHMEN, DICHTE);
}

// ---------- Einschlag ----------
const E_BILDER = 30, E_FPS = 20, ENDE = E_BILDER / E_FPS;
const E_RAHMEN: Rahmen = { x: -296, y: -446, breit: 592, hoch: 460 };
const h = (i: number, k: number) => hash2(i, k, 41);

/** Schlag, 24 ungleiche Zungen, zwei Glutwalzen am Boden, danach Brandherde über die ganze Breite. */
function wand(s: number): Quelle[] {
  const L: Quelle[] = [];
  if (s < 0.15) L.push({ x: 0, y: -34, r: 92, ry: 72, hitze: 1.5, druck: 58 * (1 - s / 0.15) ** 0.6, zackig: 0.7 });
  else if (s < 0.5) L.push({ x: 0, y: -42, r: 18 + 74 * ((0.5 - s) / 0.35), ry: 12 + 60 * ((0.5 - s) / 0.35), hitze: 1.3, zackig: 0.9 });
  for (let i = 0; i < 24; i++) {
    const w = ((-176 + (172 * (i + 0.2 + 0.6 * h(i, 21))) / 24) * Math.PI) / 180, lang = (150 + 215 * h(i, 22) ** 1.4) * (1 - 0.3 * Math.abs(Math.cos(w))), dick = 17 + 20 * h(i, 23), t = s - 0.05 * h(i, 24), dauer = 0.17 + 0.18 * h(i, 25);
    if (t < 0 || t > dauer) continue;
    const zeit = 0.11, rest = Math.exp(-t / zeit), v = (lang / zeit) * rest * 0.85;
    L.push({ x: Math.cos(w) * lang * (1 - rest), y: Math.min(-10, Math.sin(w) * lang * (1 - rest) + 220 * t * t), r: dick * (1.3 - (0.85 * t) / dauer), hitze: 1.14 - (0.42 * t) / dauer, vx: Math.cos(w) * v, vy: Math.sin(w) * v });
  }
  walzen(L, s);
  for (let i = 0; i < 18; i++) {
    const x = -205 + (410 * (i + h(i, 41))) / 18, t = s - 0.1 - Math.abs(x) / 1400, dauer = (0.35 + 0.65 * h(i, 42)) * (1 - 0.6 * glatt(80, 210, Math.abs(x))), p = t / dauer;
    if (p < 0 || p > 1) continue;
    const f = 0.7 + 0.3 * Math.sin(s * (11 + (i % 5)) + i * 2.3), r = (11 + 18 * h(i, 43) ** 2) * (1 - 0.6 * p) * f;
    L.push({ x: x + Math.sin(s * 6 + i) * 6, y: -r * 0.2, r, ry: r * 0.85, hitze: (1.18 - 0.4 * p) * (0.85 + 0.15 * f), vx: Math.sin(s * 5 + i) * 50, vy: -130 * f });
  }
  return L;
}

function walzen(L: Quelle[], s: number): void {
  const t = s - 0.05, rest = Math.exp(-t / 0.17), takt = Math.floor(s * 30);
  if (t < 0 || t > 0.45) return;
  for (const [seite, weit] of [[-1, 190], [1, 205]]) for (let k = 0; k < 3; k++) {
    L.push({ x: seite * (weit * (1 - rest) - k * 30), y: -20 - 26 * k * h(k + takt, 31), r: (38 - 14 * (1 - rest)) * (1 - 0.18 * k), ry: (34 - 10 * (1 - rest)) * (1 - 0.1 * k), hitze: 1.14 - 0.3 * (1 - rest), vx: seite * (weit / 0.17) * rest * 0.6, vy: -170 - 170 * h(k + takt, 32) });
  }
}

const WAND: Feuerfolge = {
  lage: E_RAHMEN, zelle: 2.5, dt: 1 / 90, mass: { fein: 1.5, russDeck: 1.35, zug: aufwaerts(300, 130) }, quellen: wand,
  art: { auftrieb: 520, last: 5, wirbel: 6, kuehl: 0.6, kuehl2: 1.45, russ: 1.8, russWeg: 0.95, stoer: 4200, stoerGr: 74, bremse: 1.9, fleck: 0.75, ausbrand: 0.55 },
};
const waende = folge(WAND, (i) => (i + 1) / E_FPS);
const ERDE: RGB[] = [[0.05, 0.05, 0.06], [0.13, 0.11, 0.1], [0.27, 0.2, 0.15]];

/** Der Brocken liegt halb versunken zwischen aufgeworfener Erde und glüht aus. */
function krater(z: Bild, s: number, x: number, boden: number, k: number): void {
  if (k <= 0.01) return;
  fels(z, [x - 4, boden - 14], 36, 1.12, { hitze: 0.45 + 0.6 * Math.exp(-s * 1.1), stirn: 0, deck: k, bis: boden + 2 });
  for (let i = 0; i < 120; i++) {
    const u = wurf(i, 61) * 2 - 1, v = wurf(i, 62) ** 0.8, hoch = (9 + 17 * Math.exp(-(((Math.abs(u) - 0.62) / 0.22) ** 2))) * (0.75 + 0.45 * rausch(u * 5 + 20, 2, 6)), innen = klemme(1 - Math.abs(u) * 1.3) * v, e = reihe(ERDE, 0.1 + 0.35 * v + 0.4 * wurf(i, 63)), g = glut(0.52), m = innen * 0.6 * Math.exp(-s);
    strich(z, x + u * 86, boden + 6 - hoch * v, u * 0.8 + (wurf(i, 64) - 0.5) * 1.2, 5 + 7 * wurf(i, 65), 2.2 + 2.8 * wurf(i, 66), [mix(e[0], g[0], m), mix(e[1], g[1], m), mix(e[2], g[2], m)], 0.92 * k, i, { var: 0.3, trocken: 0.3 });
  }
}

function einschlag(i: number): Ebenen {
  const b = waende(i), s = (i + 1) / E_FPS, x = -E_RAHMEN.x, boden = -E_RAHMEN.y, ruhe = 1 - glatt(ENDE * 0.7, ENDE * 1.07, s);
  krater(b, s, x, boden, glatt(0.12, 0.35, s));
  glutnest(b, s, { x, y: boden, breit: 210, dauer: ENDE * 1.1, n: 90, seed: 7 });
  schollen(b, s, { x, y: boden - 8, n: 34, tempo: 660, gross: 13, seed: 12, weg: 0.5 });
  funken(b, s, { x, y: boden - 34, n: 190, tempo: 1050, dauer: 1.4, seed: 13, boden, dick: 1.7, schwer: 420 });
  glutbrocken(b, s, { x, y: boden - 28, n: 6, tempo: 560, gross: 6, seed: 15, boden, von: -1.5, bis: -0.75, lang: 0.26, schwer: 1000 });
  glutbrocken(b, s, { x, y: boden - 28, n: 5, tempo: 520, gross: 5.4, seed: 35, boden, von: -2.4, bis: -1.62, lang: 0.26, schwer: 1000 });
  const e = trenne(randweich(b, E_RAHMEN, { seite: 46, oben: 50 }, ruhe));
  hauch(e.glut, x, boden - 90, [285, 260], FEUER, 0.5 * Math.exp(-s * 2), s);
  if (s < 0.17) hauch(e.glut, x, boden - 60, [270, 220], [1.3, 1.12, 0.78], 0.55 * (1 - s / 0.17), s);
  randweich(e.glut, E_RAHMEN, { seite: 46, oben: 50 });
  return ebenen(e.farbe, e.glut, E_RAHMEN, DICHTE);
}

export const meteor: Stueck = zauber('meteor', DICHTE, {
  brocken: { frames: B_BILDER, fps: B_FPS, male: brocken },
  einschlag: { frames: E_BILDER, fps: E_FPS, male: einschlag },
});
