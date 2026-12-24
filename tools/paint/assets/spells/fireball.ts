// Feuerball (Zauberer): `kugel` fliegt nach rechts, Ursprung in ihrer Mitte; `einschlag` steht auf der Gehlinie, Wirkradius 3 Units.
import { Bild, glatt, hash2, strich, type Ebenen, type RGB, type Stueck } from '../../core';
import { funken, glutbrocken, glutnest, hauch, schollen } from './fireBits';
import { glut } from './fireBrush';
import type { Quelle } from './fireFlow';
import { folge, trenne, type Feuerfolge } from './firePaint';
import { ebenen, randweich, TAU, wurf, zauber, type Rahmen } from './sheet';

export const FEUER: RGB = [1, 0.541, 0.204];
const DICHTE = 0.56;

// ---------- Kugel: im eigenen Bezugssystem, der Fahrtwind zieht den Schweif nach links ----------
const K_BILDER = 12, K_FPS = 24, UMLAUF = K_BILDER / K_FPS, FAHRT = 780;
const K_RAHMEN: Rahmen = { x: -270, y: -84, breit: 336, hoch: 168 };
const KUGEL: Feuerfolge = {
  lage: K_RAHMEN, zelle: 1.5, dt: 1 / 120, vor: UMLAUF * 3, wind: -FAHRT, mass: { fein: 0.62, russDeck: 0.8, zug: () => [-120, 0] },
  art: { auftrieb: 300, last: 0, wirbel: 4, kuehl: 0.5, kuehl2: 2.6, russ: 0.9, russWeg: 2.2, stoer: 2600, stoerGr: 26, boden: false, umlauf: UMLAUF },
  quellen: (s) => [{ x: 0, y: 0, r: 11.5 * (0.88 + 0.12 * Math.sin((3 * TAU * s) / UMLAUF)) + 1, hitze: 1.4, vx: -60, vy: 0, dreh: 40 }],
};

/** Funken, die aus dem Schweif wehen; jeder kommt je Umlauf einmal. */
function flugfunken(z: Bild, t: number): void {
  for (let i = 0; i < 30; i++) {
    const p = (t + wurf(i, 1)) % 1, weit = 30 + 210 * p * (0.6 + 0.4 * wurf(i, 2)), seite = (wurf(i, 3) - 0.5) * (16 + 62 * p), x = -K_RAHMEN.x - weit, y = -K_RAHMEN.y + seite + 14 * p * p;
    strich(z, x, y, Math.PI + seite / 260, 2.2 + 4 * wurf(i, 4) * (1 - p), 0.55 + 0.6 * wurf(i, 5), glut(1.05 - 0.6 * p), glatt(0, 0.12, p) * (1 - p) ** 0.7, i, { form: 1, var: 0 });
  }
}

const kugeln = folge(KUGEL, (i) => i / K_FPS);

function kugel(i: number): Ebenen {
  const b = kugeln(i), t = i / K_BILDER;
  flugfunken(b, t);
  const e = trenne(randweich(b, K_RAHMEN, { seite: 40, oben: 14, unten: 200 }));
  hauch(e.glut, -K_RAHMEN.x - 6, -K_RAHMEN.y, [72, 62], FEUER, 0.5, t);
  return ebenen(e.farbe, e.glut, K_RAHMEN, DICHTE);
}

// ---------- Einschlag ----------
const E_BILDER = 28, E_FPS = 20, ENDE = E_BILDER / E_FPS;
const E_RAHMEN: Rahmen = { x: -254, y: -385, breit: 508, hoch: 400 };
/** Zungen: Winkel in Grad (0 = rechts, −90 = oben), Reichweite, Dicke; bewusst sehr ungleich. */
const ZUNGEN: [number, number, number][] = [
  [-177, 146, 13], [-168, 84, 10], [-157, 142, 14], [-147, 70, 9], [-138, 176, 15], [-126, 98, 11], [-117, 128, 17], [-106, 82, 12], [-98, 150, 13],
  [-86, 104, 14], [-75, 186, 20], [-64, 112, 11], [-55, 146, 18], [-43, 78, 10], [-34, 164, 15], [-24, 92, 11], [-14, 130, 13], [-4, 172, 14],
];
/** Brandherde danach: Ort, Radius, Dauer in Sekunden. */
const HERDE: [number, number, number][] = [[-104, 8, 0.7], [-66, 12, 0.95], [-31, 9, 1.15], [6, 13, 1], [44, 9, 1.25], [79, 12, 0.9], [112, 7, 0.7]];

function schlag(s: number): Quelle[] {
  const L: Quelle[] = [];
  if (s < 0.1) L.push({ x: 0, y: -14, r: 32, ry: 25, hitze: 1.35, druck: 85 * (1 - s / 0.1) ** 0.6, zackig: 0.7 });
  else if (s < 0.3) L.push({ x: 0, y: -20, r: 46 - 200 * (s - 0.1), ry: 31 - 130 * (s - 0.1), hitze: 1.3, zackig: 0.9 });
  ZUNGEN.forEach(([grad, lang, dick], i) => {
    const t = s - ((0.012 * i) % 0.05), dauer = 0.12 + 0.1 * hash2(i, 1, 41);
    if (t < 0 || t > dauer) return;
    const w = ((grad + (hash2(i, 2, 41) - 0.5) * 8) * Math.PI) / 180, zeit = 0.075, rest = Math.exp(-t / zeit), v = (lang / zeit) * rest * 0.85;
    L.push({ x: Math.cos(w) * lang * (1 - rest), y: Math.min(-4, Math.sin(w) * lang * (1 - rest) + 90 * t * t), r: dick * (1.25 - (0.85 * t) / dauer), hitze: 1.16 - (0.42 * t) / dauer, vx: Math.cos(w) * v, vy: Math.sin(w) * v });
  });
  for (const [x, r, dauer] of HERDE) {
    const t = s - 0.1 - Math.abs(x) * 0.0009, p = t / dauer;
    if (p < 0 || p > 1) continue;
    const f = 0.72 + 0.28 * Math.sin(s * (13 + (x % 5)) + x);
    L.push({ x: x + Math.sin(s * 9 + x) * 3, y: -r * 0.2, r: r * (1 - 0.6 * p) * f, ry: r * 0.8, hitze: (1.12 - 0.35 * p) * (0.85 + 0.15 * f), vx: Math.sin(s * 7 + x) * 26, vy: -70 * f });
  }
  return L;
}

/** Die Striche streben vom Einschlag nach außen und oben: Wirbel lesen sich als Zungen, nicht als Rosen. */
export const aufwaerts = (radius: number, k: number) => (x: number, y: number): [number, number] => {
  const dy = y - 0.35 * radius, l = Math.hypot(x, dy) || 1;
  return [(x / l) * k, (dy / l) * k - 0.8 * k];
};

const EINSCHLAG: Feuerfolge = {
  lage: E_RAHMEN, zelle: 2, dt: 1 / 90, mass: { fein: 1, zug: aufwaerts(136, 95) }, quellen: schlag,
  art: { auftrieb: 330, last: 4, wirbel: 5, kuehl: 0.4, kuehl2: 1.55, russ: 1.7, russWeg: 1.5, stoer: 2600, stoerGr: 34, bremse: 2.4, fleck: 0.85, ausbrand: 0.8 },
};

/** Weißer Kern des Schlags: ungleiche Strahlen aus der Mitte, nur die ersten Bilder. */
function kern(z: Bild, s: number, x: number, y: number): void {
  for (let i = 0; i < 26; i++) {
    const w = Math.PI * (1 + (i + wurf(i, 2)) / 26), q = 40 + 300 * s + 40 * wurf(i, 4), l = (10 + 34 * wurf(i, 3) ** 2) * (1 - s * 5);
    if (l > 0) strich(z, x + Math.cos(w) * q, y + Math.sin(w) * q * 0.85, w, l, 1.1 + 1.6 * wurf(i, 5), [1.4, 1.3, 1.02], 0.85 * Math.max(0, 1 - s * 7), i, { form: 1 });
  }
}

const schlaege = folge(EINSCHLAG, (i) => (i + 1) / E_FPS);

function einschlag(i: number): Ebenen {
  const b = schlaege(i), s = (i + 1) / E_FPS, x = -E_RAHMEN.x, boden = -E_RAHMEN.y, ruhe = 1 - glatt(ENDE * 0.62, ENDE * 1.1, s);
  glutnest(b, s, { x, y: boden, breit: 142, dauer: ENDE, n: 60, seed: 4 });
  schollen(b, s, { x, y: boden - 4, n: 12, tempo: 430, gross: 7, seed: 2, weg: 0.6 });
  funken(b, s, { x, y: boden - 22, n: 120, tempo: 560, dauer: 1.1, seed: 3, boden });
  glutbrocken(b, s, { x, y: boden - 20, n: 8, tempo: 350, gross: 3.6, seed: 5, boden });
  if (s < 0.15) kern(b, s, x, boden - 14);
  const e = trenne(randweich(b, E_RAHMEN, { seite: 34, oben: 40 }, ruhe));
  hauch(e.glut, x, boden - 56, [230, 150], FEUER, 0.42 * Math.exp(-s * 2.6), s);
  if (s < 0.14) hauch(e.glut, x, boden - 20, [130, 100], [1.3, 1.1, 0.75], 0.7 * (1 - s / 0.14), s);
  randweich(e.glut, E_RAHMEN, { seite: 34, oben: 40 });
  return ebenen(e.farbe, e.glut, E_RAHMEN, DICHTE);
}

export const feuerball: Stueck = zauber('feuerball', DICHTE, {
  kugel: { frames: K_BILDER, fps: K_FPS, male: kugel },
  einschlag: { frames: E_BILDER, fps: E_FPS, male: einschlag },
});
