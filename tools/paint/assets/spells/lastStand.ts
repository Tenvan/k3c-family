// Letztes Gefecht (Tank): Eine Münze steigt glühend auf und zerspringt, blaugoldene Flammen schlagen um König und Pferd hoch (`auf`),
// brennen, solange der Zauber hält (`stand`), und sinken in Funken zusammen (`ab`). Gehört hinter den König; Fußpunkt unter dem Pferd.
import { Bild, glatt, hash2, klemme, mix, mix3, strich, type Ebenen, type RGB, type Stueck } from '../../core';
import { aufstieg, funkenwurf, raus, schlag, staub, zungen } from './bits';
import { Ebene, lichtfleck, LICHTSTRICH, lichtzug, STIL, trageAuf, trageLichtAuf } from './glow';
import { daempfe, ebenen, TAU, UNIT, zauber, type Rahmen } from './sheet';

const DICHTE = 0.56, FPS = 20, AUF = 17, STAND = 20, AB = 12, UMLAUF = STAND / FPS;
const RAHMEN: Rahmen = { x: -140, y: -318, breit: 272, hoch: 340 };
/** Münze: Zeit, zu der sie zerspringt, und ihr Weg nach oben. */
const LOS = 0.3, VON = -170, BIS = -262, MX = 22;
const { licht: LICHT, kern: KERN, gold: GOLD, tief: TIEF, kupfer: KUPFER } = STIL;
const NACHT: RGB = [0.13, 0.26, 0.72], BLAU: RGB = [0.2, 0.42, 0.98], BLAU_H: RGB = [0.46, 0.7, 1], GOLD_D: RGB = [0.98, 0.64, 0.18], GOLD_H: RGB = [1, 0.86, 0.5];

/** Ansatzpunkte entlang der Rückenlinie des Pferds. */
const ruecken = (n: number, seed: number, tief: number) => Array.from({ length: n }, (_v, i): [number, number] => {
  const u = (i + 0.5 + 0.6 * (hash2(i, 4, seed) - 0.5)) / n;
  return [-84 + 168 * u, -6 - tief * Math.sin(Math.PI * klemme(0.1 + 0.8 * u)) * (0.55 + 0.6 * hash2(i, 5, seed))];
});
const GROSS = ruecken(17, 11, 74), MITTE = ruecken(15, 17, 62);
const FUSS = Array.from({ length: 26 }, (_v, i): [number, number] => [-4 + (hash2(i, 1, 29) + hash2(i, 2, 29) - 1) * 96, -2 - 70 * hash2(i, 3, 29) ** 1.6]);
const HUFE = Array.from({ length: 15 }, (_v, i): [number, number] => [-80 + (160 * (i + 0.5 * hash2(i, 81))) / 14, 7 - 3 * hash2(i, 82)]);

/** Flammen zur Zeit `s` der Schleife, Stärke `k` 0..1, Höhe `hoch`. */
function flammen(farbe: Bild, glut: Bild, s: number, k: number, hoch: number): void {
  const leib = new Ebene(RAHMEN), kern = new Ebene(RAHMEN), t = { umlauf: UMLAUF }, h = UNIT * hoch, lodern = 1 + 0.1 * Math.sin((TAU * 3 * s) / UMLAUF) + 0.06 * Math.sin((TAU * 5 * s) / UMLAUF + 1);
  zungen(leib, s, { ...t, orte: GROSS, h: 3.3 * h, br: 27, farben: [NACHT, BLAU, BLAU_H], k: 0.85 * k, seed: 21, takt: 1.25, wind: -0.17, deck: true });
  zungen(leib, s, { ...t, orte: MITTE, h: 2.5 * h, br: 18, farben: [GOLD_D, GOLD_H], k: 0.85 * k, seed: 51, takt: 1.6, wind: -0.15, deck: true });
  zungen(leib, s, { ...t, orte: FUSS, h: 1.7 * h, br: 9, farben: [BLAU_H, GOLD_H], k: 0.8 * k, seed: 57, takt: 2.2, wind: -0.14, deck: true });
  zungen(leib, s, { ...t, orte: HUFE, h: 0.85 * h, br: 8, farben: [BLAU, GOLD_D, GOLD_H], k: 0.85 * k, seed: 141, takt: 2.3, wind: -0.2, deck: true });
  trageAuf(farbe, leib, { abstand: 3.4, l: 7, b: 1.8, rest: 0.5, winkel: () => -1.45 });
  // Feuer deckt nur halb und leuchtet selbst; den Rest gibt der Kern
  for (let i = 0; i < farbe.d.length; i += 4) {
    for (let c = 0; c < 3; c++) {
      glut.d[i + c] += farbe.d[i + c] * 0.56;
      farbe.d[i + c] *= 0.5;
    }
    farbe.d[i + 3] *= 0.72;
  }
  lichtfleck(kern, [0, -80], [128, 124], mix3(LICHT, GOLD, 0.45), 0.16 * k * lodern, { seed: 8, faser: 0.9 });
  zungen(kern, s, { ...t, orte: GROSS, h: 2.8 * h, br: 13, farben: [TIEF, BLAU, LICHT], k: 0.2 * k * lodern, seed: 21, takt: 1.25, wind: -0.17 });
  zungen(kern, s, { ...t, orte: MITTE, h: 2.1 * h, br: 9, farben: [GOLD_D, GOLD], k: 0.22 * k * lodern, seed: 51, takt: 1.6, wind: -0.15 });
  trageLichtAuf(glut, kern, { ...LICHTSTRICH, winkel: () => -1.5 });
}

/** Funken, die aus den Flammen steigen; jeder läuft je Schleife einmal. */
function glutfunken(e: Ebene, s: number, k: number, alter = (i: number) => (s / UMLAUF + hash2(i, 21, 61)) % 1): void {
  aufstieg(e, alter, { n: 60, ort: (i) => [(hash2(i, 51, 61) - 0.5) * 190, -4 - 130 * hash2(i, 52, 61) ** 1.5], farben: [GOLD_H, GOLD, LICHT, TIEF], seed: 61, steig: 105, wirbel: 16, gr: 1.05, k: 0.8 * k });
}

function fertige(farbe: Bild, glut: Bild, licht: Ebene): Ebenen {
  trageLichtAuf(glut, licht);
  const rand = (x: number, y: number) => glatt(0, 26, Math.min(x, RAHMEN.breit - 1 - x)) * glatt(0, 40, y);
  return ebenen(daempfe(farbe, rand), daempfe(glut, rand), RAHMEN, DICHTE);
}

/** Münze: gewölbte Scheibe mit Rand und Krone im Prägebild, dreht sich um die Hochachse. */
function muenze(z: Bild, x: number, y: number, r: number, dreh: number, k = 1): void {
  const c = Math.cos(dreh), bx = Math.max(0.16, Math.abs(c)) * r;
  for (let j = Math.floor(y - r - 1); j <= y + r + 1; j++) for (let i = Math.floor(x - r - 1); i <= x + r + 1; i++) {
    const u = (i + 0.5 - x) / bx, v = (j + 0.5 - y) / r, d = Math.hypot(u, v), rand = d > 0.8, krone = !rand && Math.abs(u) < 0.56 && v < 0.36 && v > Math.abs((((u + 0.56) / 0.373) % 1) - 0.5) * 1.5 - 0.52;
    const hell = k * (rand ? 1.02 : 0.88) * (0.78 + 0.5 * (-v * 0.6 + u * 0.35 * Math.sign(c)) + (krone ? 0.32 : 0) + 0.5 * Math.max(0, 1 - Math.abs(u * 0.7 + v * 0.7 - Math.sin(dreh) * 1.4) * 3));
    z.punkt(i, j, [hell, 0.72 * hell, 0.26 * hell], klemme((1 - d) * r + 0.5));
  }
}

/** Die Münze steigt und glüht auf, danach zerspringt sie in Strahlen und Funken. */
function muenzflug(farbe: Bild, glut: Bild, e: Ebene, s: number): void {
  const d = s - LOS, u = klemme(s / LOS), y = mix(VON, BIS, raus(u, 2)), heiss = glatt(0.3, 1, u);
  if (d < 0) {
    lichtfleck(e, [MX, y], [38 + 34 * heiss, 38 + 34 * heiss], GOLD, (0.3 + 0.55 * heiss) * glatt(0, 0.15, u), { seed: 4, faser: 0.8 });
    lichtzug(e, [[MX, y + 46 * (1 - u) + 14, 0.5], [MX, y + 6, 4]], (t) => mix3(KUPFER, GOLD, t), (t) => 0.8 * t, { seed: 5, trocken: 0.7 });
    muenze(farbe, MX - RAHMEN.x, y - RAHMEN.y, 12, s * 17, 0.9);
    muenze(glut, MX - RAHMEN.x, y - RAHMEN.y, 12, s * 17, 0.3 + 0.35 * heiss);
    return;
  }
  lichtfleck(e, [MX, BIS], [84, 78], GOLD, 0.75 * schlag(s, LOS, 0.09), { seed: 6, kern: KERN, faser: 1 });
  funkenwurf(e, d, { x: MX, y: BIS, n: 46, richtung: 1.57, faecher: 5.6, tempo: 330, farben: [GOLD, [1, 0.62, 0.2], KUPFER], seed: 5, leben: 0.6, schwer: 460, gr: 1.15 });
  for (let i = 0; i < 18; i++) {
    const w = (i / 18) * TAU + 0.2, q = klemme(d / (0.2 + 0.16 * hash2(i, 7))), r = 8 + 52 * raus(q, 2) * (0.6 + 0.6 * hash2(i, 8)), l = 24 * (1 - q), ort = (a: number, b: number): [number, number, number] => [MX + Math.cos(w) * a, BIS + Math.sin(w) * a, b];
    if (q < 1) lichtzug(e, [ort(r, 0.5), ort(r + l * 0.6, 2.8), ort(r + l, 0.4)], () => (i % 3 ? GOLD_D : GOLD_H), () => 0.8 * (1 - q), { seed: i, trocken: 0.35, borsten: 2 });
  }
}

/** Steinchen heben vom Boden ab; `h` 0..1 = wie weit, `s` lässt sie in der Schleife zittern. */
function steinchen(z: Bild, h: number, s: number, deck: number): void {
  for (let i = 0; i < 16 && deck > 0.01; i++) {
    const H = (k: number) => hash2(i, k), x = (H(74) - 0.5) * 230 - RAHMEN.x, y = 5 - (10 + 38 * H(71)) * h - 2.5 * Math.sin((TAU * s) / UMLAUF + i) * h - RAHMEN.y, g = 2.1 + 2.2 * H(75);
    strich(z, x, y, Math.sin((TAU * s) / UMLAUF + i * 2) * 0.6 + i, g * 1.2, g, STIL.erde[1 + (i % 2)], 0.95 * deck, i, { form: 2 });
    strich(z, x - 0.4, y - g * 0.5, 0.2, g * 0.8, 0.8, STIL.erde[3], 0.8 * deck, i, { form: 1 });
  }
}

const leer = () => new Bild(RAHMEN.breit, RAHMEN.hoch);

function auf(i: number, n: number): Ebenen {
  const s = (i + 0.4) / FPS, d = s - LOS, farbe = leer(), glut = leer(), licht = new Ebene(RAHMEN), dunst = new Ebene(RAHMEN), k = glatt(0, 0.2, d), zeit = (i - n) / FPS + 2 * UMLAUF;
  // Die Flammen laufen schon im Takt der Schleife, damit `stand` nahtlos anschließt
  if (k > 0) flammen(farbe, glut, zeit, k, (0.35 + 0.65 * raus(d / 0.42, 2)) * (1 + 0.25 * Math.exp(-(((d - 0.2) / 0.1) ** 2))));
  staub(dunst, d, { x: 0, y: -3, n: 14, weite: 104, gr: 22, farben: STIL.staub, k: 0.6, seed: 3, dauer: 0.62, hoch: 24 });
  trageAuf(farbe, dunst);
  if (k > 0) glutfunken(licht, zeit, k);
  muenzflug(farbe, glut, licht, s);
  steinchen(farbe, glatt(0.02, 0.5, d), zeit, glatt(0, 0.1, d));
  return fertige(farbe, glut, licht);
}

function stand(i: number): Ebenen {
  const s = i / FPS + UMLAUF, farbe = leer(), glut = leer(), licht = new Ebene(RAHMEN);
  flammen(farbe, glut, s, 1, 1);
  glutfunken(licht, s, 1);
  steinchen(farbe, 1, s, 1);
  return fertige(farbe, glut, licht);
}

function ab(i: number, n: number): Ebenen {
  const t = (i + 0.7) / n, s = i / FPS + UMLAUF, farbe = leer(), glut = leer(), licht = new Ebene(RAHMEN), k = 1 - glatt(0.1, 0.72, t);
  if (k > 0.01) flammen(farbe, glut, s, k, 1 - 0.6 * glatt(0, 0.75, t));
  glutfunken(licht, s, 1, (m) => {
    const alter = ((s / UMLAUF + hash2(m, 21, 61)) % 1);
    return alter < (s - UMLAUF) / UMLAUF && t > 0.45 ? 0 : alter;
  });
  daempfe(licht.b, () => 1 - glatt(0.7, 1.3, t));
  steinchen(farbe, Math.max(0, 1 - 2.4 * t * t), s, 1 - glatt(0.6, 0.95, t));
  return fertige(farbe, glut, licht);
}

export const letztesGefecht: Stueck = zauber('letztes-gefecht', DICHTE, {
  auf: { frames: AUF, fps: FPS, male: auf },
  stand: { frames: STAND, fps: FPS, male: stand },
  ab: { frames: AB, fps: FPS, male: ab },
});
