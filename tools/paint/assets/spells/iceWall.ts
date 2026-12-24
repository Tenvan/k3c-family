// Eiswall (Zauberer), Wirkradius 3 Units: Reif läuft über das Gras, Kristalle brechen in Folge aus der Wiese (`auf`), Licht wandert durch
// das Eis (`stand`), dann laufen Sprünge und alles birst von rechts nach links (`ab`). Fußpunkt ist die Mitte des Walls.
import { Bild, glatt, halm, hash2, hex, klemme, mix, reihe, strich, type Ebenen, type RGB, type Stueck } from '../../core';
import { ballen, raus } from './bits';
import { Ebene, lichtfleck, trageAuf, trageLichtAuf } from './glow';
import { berste, EIS, maleKristall, zerlege, type Bruch, type Kristall } from './iceCrystal';
import { daempfe, ebenen, TAU, vorrat, zauber, type Rahmen } from './sheet';

const DICHTE = 0.66, FPS = 22, AUF = 16, STAND = 14, STAND_FPS = 10, AB = 16;
const RAHMEN: Rahmen = { x: -176, y: -186, breit: 352, hoch: 220 };
const RAD = 132, REIF = ['#0b2130', '#2c566a', '#79a9b8', '#cbe7ed', '#f9feff'].map(hex), WURF = ['#141d22', '#2c4a4c', '#6fa3ab', '#dcf4f8'].map(hex);
const SCHNEE: RGB[] = [[0.42, 0.58, 0.66], [0.62, 0.78, 0.84], [0.84, 0.94, 0.97], [0.97, 1, 1]], TUERKIS = hex('#7fd6e6');

interface Wall extends Kristall { an: number; ab: number; vorn: boolean }

/** Büschel: Ort, Höhe des Riesen, Zahl, Breite. */
type Bueschel = [number, number, number, number];
const HINTEN: Bueschel[] = [[-72, 118, 7, 56], [10, 150, 8, 62], [92, 96, 7, 40]], VORN: Bueschel[] = [[-92, 34, 3, 40], [10, 30, 3, 70], [118, 38, 2, 14]];

function wald(bueschel: Bueschel[], vorn: boolean): Wall[] {
  const alle = bueschel.flatMap(([ort, h, n, breit], g) => Array.from({ length: n }, (_v, i): Wall => {
    const s = 1000 * g + i + (vorn ? 500 : 0), a = i === 0 ? 0 : (i % 2 ? 1 : -1) * (0.35 + 0.65 * hash2(s, 1)), x = ort + a * breit * (vorn ? 1 : 0.85), hoch = h * (i === 0 ? 1 : mix(0.78, 0.26, Math.abs(a)) * (0.75 + 0.5 * hash2(s, 2)));
    const quer = klemme((x + RAD) / (2 * RAD));
    return {
      x: x - RAHMEN.x, y: (vorn ? 11 : 2) + (hash2(s, 4) - 0.5) * 8 - RAHMEN.y, h: hoch, b: 9 + hoch * (0.15 + 0.09 * hash2(s, 5)), neig: a * 0.5 + (hash2(s, 6) - 0.5) * 0.16 + (i === 0 ? 0.06 * (g - 1) : 0), seed: s + 17,
      hell: 0.45 + 0.3 * (1 - quer), an: 0.1 + quer * 0.3 + (i === 0 ? 0.05 : 0.08 * hash2(s, 3)), ab: 0.1 + (1 - quer) * 0.18 + 0.06 * hash2(s, 7), vorn,
    };
  }));
  return alle.sort((p, q) => q.h - p.h);
}

/** Alle Kristalle von hinten nach vorn, dazwischen der große klare Block. */
const KRISTALLE: Wall[] = [...wald(HINTEN, false), { x: 88 - RAHMEN.x, y: 6 - RAHMEN.y, h: 126, b: 84, neig: 0.05, seed: 407, klar: 0.9, hell: 0.6, an: 0.36, ab: 0.09, vorn: false }, ...wald(VORN, true)];
const brueche = vorrat(() => new Map<Wall, Bruch>(KRISTALLE.map((k) => [k, zerlege(k)])));

/** Schnelles Hervorbrechen mit 12 % Überschwingen. */
const wuchs = (t: number) => (t <= 0 ? 0 : 1 - Math.exp(-t * 9) * Math.cos(t * 12));

/** Überfrorene Halme; `dichte(x)` 0..1 deckt sie von den dicksten her auf. */
function reifhalme(z: Bild, n: number, seed: number, [von, bis]: [number, number], dichte: (x: number) => number): void {
  for (let i = 0; i < n; i++) {
    const H = (k: number) => hash2(i, seed, k), x = (H(1) * 2 - 1) * (RAD + 26), y = mix(von, bis, H(2)), kern = Math.exp(-((x / (RAD + 14)) ** 4)), D = klemme(dichte(x) * kern * 1.7 - H(3) * 0.6);
    if (D <= 0.02) continue;
    const hell = 0.45 + 0.5 * H(5);
    halm(z, x - RAHMEN.x, y - RAHMEN.y, (5 + 11 * H(4)) * D, (H(6) - 0.45) * 9, 1.15, (t) => reihe(REIF, hell * (0.35 + 0.95 * t)), 0.92 * D);
  }
}

/** Erdkrumen, Halme und Eis, die ein Kristall hochreißt oder beim Bersten wegspritzt. */
function spritzer(z: Bild, k: Kristall, t: number, o: { n: number; seed: number; hoch: number; farben: RGB[]; v: number; auf: number }): void {
  for (let i = 0; i < o.n && t > 0; i++) {
    const H = (m: number) => hash2(i, o.seed, m), p = t / (0.6 * (0.55 + 0.7 * H(1)));
    if (p >= 1) continue;
    const w = -Math.PI / 2 + (H(2) - 0.5) * o.auf, v = o.v * (0.35 + 0.85 * H(3)), vy = Math.sin(w) * v + 420 * t, x = k.x + Math.cos(w) * v * t + (H(4) - 0.5) * 14, y = Math.min(k.y + 7, k.y - o.hoch + Math.sin(w) * v * t + 210 * t * t), g = 1.1 * (0.6 + 0.8 * H(5));
    strich(z, x, y, Math.atan2(vy, Math.cos(w) * v), g * 2.4, g * 0.8, reihe(o.farben, 1 - p * 0.75), (1 - p) ** 0.7, i, { form: 1, var: 0 });
  }
}

interface Lage { wuchs: (k: Wall) => number; licht: (k: Wall) => number; riss?: number; bruch?: (k: Wall) => number; reif: (x: number) => number }

/** Malt den Wall als ein Bild; Reif liegt hinter, zwischen und vor den Kristallen. */
function wall(o: Lage): Bild {
  const z = new Bild(RAHMEN.breit, RAHMEN.hoch);
  reifhalme(z, 210, 11, [-6, 3], o.reif);
  let vorn = false;
  for (const k of KRISTALLE) {
    if (k.vorn && !vorn) reifhalme(z, 150, 13, [2, 9], o.reif);
    vorn = k.vorn;
    const weg = o.bruch?.(k) ?? 0, bruch = weg > 0 ? brueche().get(k) : undefined;
    if (bruch) berste(z, bruch, weg);
    else maleKristall(z, k, o.wuchs(k), o.riss ?? 0, o.licht(k));
  }
  reifhalme(z, 230, 14, [8, 19], o.reif);
  return z;
}

/** Anteil der Farbe, der leuchtet; ins Türkise verschoben. */
const EISLICHT: RGB = [0.42, 0.68, 0.74];

/** Eis leuchtet zum guten Teil selbst: Was als Farbe steht, dunkelt nachts ab, die Glut hält es hell. */
function trenneEis(b: Bild, glanz: number): { farbe: Bild; glut: Bild } {
  const farbe = new Bild(b.w, b.h), glut = new Bild(b.w, b.h);
  for (let i = 0; i < b.d.length; i += 4) {
    // Kanten und Spitzen bleiben weiß, nur der Körper wird türkis
    const weiss = b.d[i + 3] > 0.004 ? glatt(0.62, 0.92, b.d[i] / b.d[i + 3]) : 0;
    for (let c = 0; c < 3; c++) {
      farbe.d[i + c] = b.d[i + c] * 0.68;
      glut.d[i + c] = b.d[i + c] * mix(EISLICHT[c], 0.8, weiss) * glanz;
    }
    farbe.d[i + 3] = b.d[i + 3];
  }
  return { farbe, glut };
}

/** Kalter Schneestaub: `u` 0..1 = Alter, zieht am Boden auseinander. */
function schneestaub(e: Ebene, n: number, seed: number, u: (i: number) => number, k: number, hoch: number): void {
  for (let i = 0; i < n; i++) {
    const t = u(i), H = (m: number) => hash2(i, seed, m);
    if (t <= 0 || t >= 1) continue;
    const auf = raus(t, 2.4), x = ((i + 0.5) / n - 0.5) * 2 * RAD * 0.92 + (H(3) - 0.5) * 60 * auf;
    ballen(e, { x, y: 2 - (6 + hoch * H(4)) * auf * (1 - 0.6 * glatt(0.35, 1, t)), r: 20 + 24 * auf, farben: SCHNEE, deck: k * glatt(0, 0.12, t) * (1 - t), seed: seed + i, dreh: t * 0.4, flach: 0.55, fetzen: 1 + 0.4 * t });
  }
}

/** Spitzenglanz und kalter Schein am Fuß. */
function schein(licht: Ebene, stark: (k: Wall) => number, fuss: number, hoch: (k: Wall) => number = () => 1): void {
  for (const k of KRISTALLE) {
    const s = stark(k), w = hoch(k);
    if (k.h > 60 && s > 0.03) lichtfleck(licht, [k.x + RAHMEN.x + Math.sin(k.neig) * k.h * w, k.y + RAHMEN.y - Math.cos(k.neig) * k.h * w + 3], [15, 15], EIS[3], 0.5 * s, { seed: k.seed, faser: 0.8 });
  }
  lichtfleck(licht, [0, -14], [172, 34], TUERKIS, 0.4 * fuss, { seed: 4, faser: 0.8 });
}

function fertige(bild: Bild, dunst: Ebene, licht: Ebene, glanz = 1): Ebenen {
  const e = trenneEis(bild, glanz), nebel = new Bild(bild.w, bild.h);
  trageAuf(nebel, dunst);
  for (let i = 0; i < nebel.d.length; i += 4) {
    const r = 1 - nebel.d[i + 3];
    for (let c = 0; c < 4; c++) e.farbe.d[i + c] = nebel.d[i + c] * 0.95 + e.farbe.d[i + c] * r;
    for (let c = 0; c < 3; c++) e.glut.d[i + c] = nebel.d[i + c] * 0.22 + e.glut.d[i + c] * r;
  }
  trageLichtAuf(e.glut, licht);
  return ebenen(e.farbe, e.glut, RAHMEN, DICHTE);
}

function auf(i: number): Ebenen {
  const s = (i + 0.6) / FPS, front = mix(-RAD - 50, RAD + 60, klemme(s / 0.36) ** 0.85), dunst = new Ebene(RAHMEN), licht = new Ebene(RAHMEN), w = (k: Wall) => wuchs(s - k.an);
  const bild = wall({ wuchs: w, licht: (k) => 0.8 * Math.exp(-Math.max(0, s - k.an) * 5) + 0.1, reif: (x) => glatt(front + 5, front - 30, x) });
  for (const k of KRISTALLE) spritzer(bild, k, s - k.an, { n: 14, seed: k.seed, hoch: 3, farben: WURF, v: 110 + k.h * 0.75, auf: 1.9 });
  if (front < RAD) for (let n = 0; n < 40; n++) {
    const x = front - 64 * hash2(n, 16, i) ** 2, lang = 4 + 15 * hash2(n, 18);
    strich(bild, x - RAHMEN.x, 8 * hash2(n, 17) - lang * 0.6 - RAHMEN.y, -1.05 + (hash2(n, 19) - 0.5) * 0.8, lang, 0.9, reihe(EIS, 0.65 + 0.35 * hash2(n, 20)), 0.8, n, { form: 1, var: 0 });
  }
  schneestaub(dunst, 11, 30, (n) => (s - 0.1 - 0.3 * ((n + 0.5) / 11)) / 0.5, 0.62, 26);
  schein(licht, (k) => Math.min(1, w(k)), glatt(0.1, 0.5, s) * (1 + 0.6 * Math.exp(-(((s - 0.4) / 0.12) ** 2))), w);
  return fertige(bild, dunst, licht, 1 + 0.25 * Math.exp(-(((s - 0.45) / 0.15) ** 2)));
}

/** Lichtwelle, die je Umlauf einmal von links nach rechts durch das Eis läuft. */
function stand(i: number, n: number): Ebenen {
  const t = i / n, dunst = new Ebene(RAHMEN), licht = new Ebene(RAHMEN), ort = (k: Wall) => (k.x + RAHMEN.x + RAD) / (2 * RAD), welle = (k: Wall) => Math.exp(-((((ort(k) - t * 1.6 + 2.1) % 1.6) - 0.5) ** 2) / 0.017);
  const bild = wall({ wuchs: () => 1, licht: (k) => 0.14 + 0.06 * Math.sin(TAU * t + k.seed) + 0.5 * welle(k), reif: () => 1 });
  schneestaub(dunst, 12, 60, (k) => (t + hash2(k, 60, 9)) % 1, 0.34, 8);
  schein(licht, (k) => 0.75 + 0.5 * welle(k), 1 + 0.12 * Math.sin(TAU * t));
  return fertige(bild, dunst, licht);
}

function ab(i: number, n: number): Ebenen {
  const s = (i + 0.4) / FPS, ende = n / FPS, dunst = new Ebene(RAHMEN), licht = new Ebene(RAHMEN), rest = 1 - glatt(0.25, ende * 0.97, s);
  // Die Bruchstücke laufen etwas schneller als im Entwurf, damit der Weg früher frei ist
  const bild = wall({ wuchs: () => 1, licht: () => 0.14 + 0.35 * glatt(0, 0.1, s), riss: glatt(-0.03, 0.12, s), bruch: (k) => (s - k.ab) * 1.75, reif: () => 1.05 * rest });
  for (const k of KRISTALLE) spritzer(bild, k, s - k.ab, { n: k.klar ? 30 : 10, seed: k.seed + 5, hoch: k.h * 0.45, farben: EIS, v: k.klar ? 170 : 125, auf: 5 });
  schneestaub(dunst, 13, 90, (k) => (s - 0.1 - 0.14 * hash2(k, 90, 1)) / 0.5, 0.72, 58);
  schein(licht, (k) => (s < k.ab ? 0.9 : 0), 1.3 * rest * (0.8 + 0.5 * Math.exp(-(((s - 0.24) / 0.1) ** 2))));
  return fertige(daempfe(bild, () => 1 - glatt(ende * 0.72, ende, s)), dunst, licht, 1.1);
}

export const eiswall: Stueck = zauber('eiswall', DICHTE, {
  auf: { frames: AUF, fps: FPS, male: auf },
  stand: { frames: STAND, fps: STAND_FPS, male: stand },
  ab: { frames: AB, fps: FPS, male: ab },
});
