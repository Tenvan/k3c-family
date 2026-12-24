// Gewittersturm (Zauberer), Wirkradius 5 Units, Wolkenunterkante 8 Units über dem Boden: `wolke` mit Wetterleuchten, `regen` darunter,
// drei Blitze und ihr Einschlag. Fußpunkt ist die Mitte auf der Gehlinie, bei Blitz und Einschlag die Trefferstelle.
import { Bild, glatt, hash2, strich, type Ebenen, type RGB, type Stueck } from '../../core';
import { ballen } from './bits';
import { Ebene, lichtfleck, trageAuf, trageLichtAuf } from './glow';
import { boegen, funkenflug, glimmen, kranz, maleBlitz, nachleuchten, setzeBlitz } from './bolt';
import { daempfe, ebenen, TAU, UNIT, vorrat, zauber, type Rahmen } from './sheet';
import { malWolke, regen, setzeWolke, type Wolkenstueck } from './stormCloud';

const DICHTE = 0.5, UNTEN = -Math.round(8 * UNIT);

// ---------- Wolke ----------
const WOLKE = 14, WOLKE_FPS = 8, W_RAHMEN: Rahmen = { x: -262, y: UNTEN - 206, breit: 524, hoch: 246 };
interface Teil { stueck: Wolkenstueck; x: number; y: number; phase: number }
/** Stücke von hinten nach vorn: Ort zur Wolkenmitte, halbe Breite, Höhe, Aufhellung. */
const STUECKE: [number, number, number, number, number][] = [[-28, -84, 118, 58, 0.08], [-150, -40, 74, 36, 0.04], [152, -44, 78, 40, 0.04], [-92, -52, 122, 62, 0.03], [98, -56, 124, 66, 0.03], [2, -30, 158, 74, 0], [-66, -10, 106, 42, -0.03], [72, -8, 112, 46, -0.03]];
const teile = vorrat(() => STUECKE.map(([x, y, b, h, ton], i): Teil => ({ stueck: malWolke(b, h, 31 + i, [-60 - x, -150 - y], ton), x, y, phase: hash2(31 + i, 1) * TAU })));

/** Wetterleuchten: drei Stellen glimmen nacheinander auf, dazu ein ruhiger Schein im Bauch. */
const LEUCHTEN: [number, number, number, number][] = [[-70, -40, 0.2, 0.7], [84, -26, 0.52, 0.85], [6, -58, 0.84, 0.6]];

function wolke(i: number, n: number): Ebenen {
  const t = i / n, farbe = new Bild(W_RAHMEN.breit, W_RAHMEN.hoch), glut = new Bild(W_RAHMEN.breit, W_RAHMEN.hoch), mx = -W_RAHMEN.x, my = UNTEN - W_RAHMEN.y;
  const herde = LEUCHTEN.map(([x, y, wann, stark]) => {
    const d = (t - wann + 1) % 1;
    return { x: mx + x, y: my + y, weit: 74, k: stark * (glatt(0, 0.06, d) * Math.exp(-d * 9) + glatt(0.93, 1, d) * 0.3) };
  });
  herde.push({ x: mx, y: my - 20, weit: 130, k: 0.16 + 0.04 * Math.sin(TAU * t) });
  for (const q of teile()) setzeWolke(farbe, glut, q.stueck, mx + q.x + 4 * Math.sin(TAU * t + q.phase), my + q.y + 2.5 * Math.cos(TAU * t + q.phase), herde);
  return ebenen(farbe, glut, W_RAHMEN, DICHTE);
}

// ---------- Regen: nur Farbe, er leuchtet nicht ----------
const REGEN = 8, REGEN_FPS = 20, R_RAHMEN: Rahmen = { x: -240, y: UNTEN + 4, breit: 480, hoch: -UNTEN + 12 };

function regenbild(i: number, n: number): Ebenen {
  const z = new Bild(R_RAHMEN.breit, R_RAHMEN.hoch), mitte = -R_RAHMEN.x;
  // Schleier aus breiten trockenen Zügen, darin die Tropfen
  for (let k = 0; k < 22; k++) {
    const x = mitte + ((k + 0.5) / 11 - 1) * 205, dicht = 0.09 + 0.07 * (0.5 + 0.5 * Math.sin((TAU * i) / n + k * 1.9));
    strich(z, x, R_RAHMEN.hoch * 0.5, Math.atan2(1, -0.2), 172, 13 + 10 * hash2(k, 4), [0.42, 0.58, 0.68], dicht, k, { trocken: 1, var: 0.1 });
  }
  regen(z, i / n, { mitte, radius: 222, oben: 6, boden: R_RAHMEN.hoch - 11, n: 340 });
  const e = ebenen(z, new Bild(1, 1), R_RAHMEN, DICHTE);
  return { farbe: e.farbe, fx: e.fx, fy: e.fy };
}

// ---------- Blitze ----------
const BLITZ = 9, BLITZ_FPS = 22, B_RAHMEN: Rahmen = { x: -140, y: UNTEN - 34, breit: 280, hoch: -UNTEN + 60 };

/** Zwei Bilder volle Kraft, dann ruhig abklingend: kein Nachflackern. */
function blitz(seed: number, von: number, dick: number) {
  const gemalt = vorrat(() => maleBlitz(seed, [von - B_RAHMEN.x, UNTEN - 12 - B_RAHMEN.y], [-B_RAHMEN.x, -2 - B_RAHMEN.y], [B_RAHMEN.breit, B_RAHMEN.hoch], dick));
  return (i: number, n: number): Ebenen => {
    const glut = new Bild(B_RAHMEN.breit, B_RAHMEN.hoch), b = gemalt(), stark = [1, 0.85, 0.36, 0.12][i] ?? 0, t = i / BLITZ_FPS;
    if (stark) setzeBlitz(glut, b, stark);
    if (i > 1) nachleuchten(glut, b, 0.95 * (1 - glatt(0.12, 1.2, i / n)), t);
    // Oben verschwindet er in der Wolke
    daempfe(glut, (_x, y) => glatt(10, 60, y));
    return ebenen(new Bild(glut.w, glut.h), glut, B_RAHMEN, DICHTE);
  };
}

// ---------- Einschlag ----------
const EINSCHLAG = 16, E_FPS = 22, E_RAHMEN: Rahmen = { x: -128, y: -140, breit: 256, hoch: 162 };
const RAUCH: RGB[] = [[0.1, 0.15, 0.21], [0.24, 0.33, 0.41], [0.42, 0.54, 0.62], [0.62, 0.74, 0.8]];

function einschlag(i: number, n: number): Ebenen {
  const t = (i + 0.4) / E_FPS, u = (i + 0.4) / n, licht = new Ebene(E_RAHMEN), dunst = new Ebene(E_RAHMEN), farbe = new Bild(E_RAHMEN.breit, E_RAHMEN.hoch), glut = new Bild(E_RAHMEN.breit, E_RAHMEN.hoch), ort: [number, number] = [-E_RAHMEN.x, 2 - E_RAHMEN.y], ende = 1 - glatt(0.55, 1, u);
  for (let k = 0; k < 18; k++) {
    const q = hash2(k, 5, 1) * 2 - 1;
    strich(farbe, ort[0] + q * 27, ort[1] + 3 * hash2(k, 5, 2) - 1, (hash2(k, 5, 3) - 0.5) * 0.4, 8 + 8 * hash2(k, 5, 4), 1.5 + 1.8 * hash2(k, 5, 5), [0.04, 0.05, 0.07], 0.55 * glatt(0, 0.04, t) * ende * (1 - Math.abs(q) * 0.6), k, { trocken: 0.7 });
  }
  for (let k = 0; k < 7; k++) {
    const p = (t - 0.04 - k * 0.045) / 0.5;
    if (p <= 0 || p >= 1) continue;
    ballen(dunst, { x: (hash2(k, 5, 31) - 0.5) * 24 - 26 * p * p, y: -8 - 72 * p ** 0.8 * (0.6 + 0.5 * hash2(k, 5, 32)), r: 13 + 26 * p, farben: RAUCH, deck: 0.75 * glatt(0, 0.15, p) * (1 - p) ** 1.1, seed: 5 + k, dreh: p * 0.4, fetzen: 1 + 0.5 * p });
  }
  trageAuf(farbe, dunst);
  lichtfleck(licht, [0, -4], [120, 84], [0.5, 0.78, 1.15], 1.05 * Math.exp(-t * 11), { seed: 3, faser: 0.9 });
  trageLichtAuf(glut, licht);
  glimmen(glut, ort, Math.exp(-t * 2.6) * ende, t, 5);
  if (t < 0.2) kranz(glut, ort, 1 - t / 0.2, 5);
  if (t < 0.34) boegen(glut, ort, 112, 9, 1 - t / 0.34, Math.floor(t * 15), 5, 0.16);
  funkenflug(glut, [ort[0], ort[1] - 4], 70, t, 8, ort[1] + 5);
  return ebenen(farbe, glut, E_RAHMEN, DICHTE);
}

export const gewitter: Stueck = zauber('gewitter', DICHTE, {
  wolke: { frames: WOLKE, fps: WOLKE_FPS, male: wolke },
  regen: { frames: REGEN, fps: REGEN_FPS, male: regenbild },
  ...Object.fromEntries(([[3, 31, 0.9], [8, -46, 1], [33, 58, 0.9]] as const).map(([seed, von, dick], i) => [`blitz-${i + 1}`, { frames: BLITZ, fps: BLITZ_FPS, male: blitz(seed, von, dick) }])),
  einschlag: { frames: EINSCHLAG, fps: E_FPS, male: einschlag },
});
