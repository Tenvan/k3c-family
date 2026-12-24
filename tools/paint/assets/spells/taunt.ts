// Spott (Tank): Der Huf stampft, eine Welle aus Staub und goldblauem Licht läuft 10 Units nach beiden Seiten über den Boden (`ruf`).
// Dazu das Kronenzeichen, das über jedem gebannten Gegner aufglimmt (`krone`, Fußpunkt = Mitte der Krone).
import { Bild, glatt, hash2, klemme, mix, mix3, type Ebenen, type RGB, type Stueck } from '../../core';
import { aufstieg, ballen, funke, funkenwurf, huelle, raus, schlag, staub } from './bits';
import { Ebene, lichtfleck, lichtzug, STIL, trageAuf, trageLichtAuf, type P3 } from './glow';
import { ebenen, UNIT, zauber, type Rahmen } from './sheet';

const DICHTE = 0.62, FPS = 20, RUF = 14, WEIT = 9.2 * UNIT, DAUER = 0.62;
const RAHMEN: Rahmen = { x: -470, y: -92, breit: 940, hoch: 116 };
const { licht: LICHT, kern: KERN, gold: GOLD, tief: TIEF, staub: STAUB } = STIL;
const KOENIGSBLAU: RGB = [0.2, 0.42, 0.95], KAMM: RGB = [1, 0.74, 0.28];

/** Weg der Front 0..1, `d` Sekunden nach dem Stampfen. */
const front = (d: number) => raus(d / DAUER, 2.2);

/** Staub, den die Front aufwirbelt; `vorn` malt die Ballen vor dem Licht. */
function walze(e: Ebene, d: number, dir: 1 | -1, vorn: boolean, stark: number): void {
  for (let i = 0; i < 26; i++) {
    const H = (k: number) => hash2(i, k, dir > 0 ? 5 : 6), nach = (i / 26) ** 1.4 * 0.26, a = (d - nach) / 0.62;
    if (a <= 0 || a >= 1 || H(3) > 0.55 !== vorn) continue;
    const hoch = 12 + 34 * H(2) * (1 - 0.4 * a), x = dir * WEIT * front(d - nach) + (H(1) - 0.5) * 26;
    ballen(e, { x, y: (vorn ? 5 : 0) - hoch * (0.35 + 0.65 * a), r: (15 + 16 * H(4)) * (0.6 + 0.8 * a), farben: STAUB, deck: 0.72 * glatt(0, 0.06, a) * (1 - a) ** 1.4, seed: i + (dir > 0 ? 0 : 50), dreh: d * 0.5, flach: 0.72, hell: 0.2 * stark * (1 - nach * 2), fetzen: 1 + a * 0.6, licht: [-dir * 0.6, 0.5] });
  }
}

/** Ein aufgebogener Zug der Welle; q 0 hinten … 1 am Kamm, `h` seine Höhe. */
function wellenzug(x: number, h: number, q: number, dir: 1 | -1, neig: number): P3[] {
  const x0 = x - dir * 116 * (1 - q);
  return [[x0 - dir * 30, 6, 0.9], [x0 - dir * 4, 3 - h * 0.3, 5.8], [x0 + dir * 11, -h * 0.8, 4.5], [x0 + dir * (27 + neig), -h * 0.92, 0.5]];
}

/** Leib der Welle: deckende Züge, hinten Königsblau, am Kamm Gold; darüber Lichtzüge und der helle Fuß. */
function welle(leib: Ebene, licht: Ebene, d: number, dir: 1 | -1, stark: number): void {
  const x = dir * WEIT * front(d), sd = dir > 0 ? 0 : 30;
  if (stark <= 0) return;
  for (let i = 0; i < 16; i++) {
    const q = i / 15, h = (18 + 50 * Math.sin(Math.PI * (0.12 + 0.74 * q))) * (0.65 + 0.5 * hash2(i, 16, 5 + sd)), ton = mix3(KOENIGSBLAU, KAMM, glatt(0.55, 0.85, q + (hash2(i, 17, 5) - 0.5) * 0.2));
    lichtzug(leib, wellenzug(x, h, q, dir, 6 * Math.sin(d * 21 + i)), (u) => mix3(ton, KERN, 0.25 * (1 - u)), () => (0.45 + 0.5 * q) * Math.min(1, stark * 1.3), { seed: 60 + i + sd, trocken: 0.75, borsten: 4, lauf: d * 3, hart: 0.5, deck: true });
  }
  // Anfangs liegen beide Hälften übereinander, sonst brennt der Schlag weiß aus
  const sanft = stark * mix(0.16, 1, glatt(0.03, 0.2, d));
  for (let i = 0; i < 17; i++) {
    const q = i / 16, h = (20 + 46 * Math.sin(Math.PI * (0.12 + 0.74 * q))) * (0.7 + 0.5 * hash2(i, 6, 5 + sd)), f = q > 0.66 ? GOLD : LICHT;
    lichtzug(licht, wellenzug(x, h, q, dir, 6 * Math.sin(d * 21 + i)), (u) => mix3(f, KERN, 0.5 * (1 - u)), () => (0.2 + 0.62 * q ** 1.3) * sanft, { seed: i + sd, trocken: 0.7, borsten: 4, lauf: d * 3 });
  }
  const schweif = Math.min(260, Math.abs(x));
  lichtzug(licht, [[x - dir * schweif, 5, 0.8], [x - dir * schweif * 0.42, 5, 4.4], [x, 4, 7.5], [x + dir * 16, 3, 0.8]], (u) => mix3(mix3(TIEF, GOLD, 0.25), KERN, u ** 2), (u) => (0.25 + 0.95 * u) * sanft, { seed: 15 + sd, trocken: 0.7, borsten: 5 });
  lichtfleck(licht, [x - dir * 14, -14], [92, 56], mix3(LICHT, GOLD, 0.35), 0.5 * sanft, { unruhe: d, seed: 6 + sd, kern: KERN });
}

/** Stampfen: kurzer Strahlenkranz unter dem Huf. */
function stampfen(e: Ebene, d: number): void {
  lichtfleck(e, [0, -4], [78, 40], mix3(LICHT, GOLD, 0.25), 0.55 * schlag(d, 0, 0.12), { seed: 5, kern: KERN, faser: 1 });
  for (let i = 0; i < 17; i++) {
    const w = -Math.PI * (0.04 + (0.92 * (i + 0.5)) / 17), q = klemme(d / (0.18 + 0.14 * hash2(i, 7))), r = 12 + 72 * raus(q, 2) * (0.7 + 0.5 * hash2(i, 8)), l = 24 * (1 - q);
    const ort = (a: number, b: number): P3 => [Math.cos(w) * a, Math.sin(w) * a * 0.62, b];
    if (q < 1) lichtzug(e, [ort(r, 0.4), ort(r + l * 0.6, 2.2), ort(r + l, 0.3)], () => (i % 3 ? KERN : GOLD), () => 1 - q, { seed: i, trocken: 0.35, borsten: 2 });
  }
}

function ruf(i: number, n: number): Ebenen {
  const d = (i + 0.4) / FPS, stark = 1 - glatt(0.36, 0.68, d), leib = new Ebene(RAHMEN), vorn = new Ebene(RAHMEN), licht = new Ebene(RAHMEN), farbe = new Bild(RAHMEN.breit, RAHMEN.hoch), glut = new Bild(RAHMEN.breit, RAHMEN.hoch);
  staub(leib, d, { x: 0, y: -2, n: 9, weite: 60, gr: 20, farben: STAUB, k: 0.6, seed: 3, dauer: 0.62, hoch: 26 });
  for (const dir of [1, -1] as const) {
    walze(leib, d, dir, false, stark);
    welle(leib, licht, d, dir, stark);
    walze(vorn, d, dir, true, stark);
  }
  trageAuf(farbe, leib);
  // Der Leib der Welle leuchtet mit: sein Farbanteil geht gedämpft in die Glut
  for (let k = 0; k < farbe.d.length; k += 4) for (let c = 0; c < 3; c++) glut.d[k + c] = 0.42 * stark * klemme(farbe.d[k + c] * 1.6 - farbe.d[k + 3] * 0.55);
  trageAuf(farbe, vorn);
  stampfen(licht, d);
  funkenwurf(licht, d, { x: 0, y: -3, n: 40, richtung: -1.57, faecher: 2.7, tempo: 300, farben: [KERN, GOLD, STIL.kupfer], seed: 5, leben: 0.42, schwer: 620, gr: 1.1 });
  for (let k = 0; k < 90; k++) {
    const te = DAUER * hash2(k, 31, 5), x = (k % 2 ? 1 : -1) * WEIT * front(te);
    funkenwurf(licht, d - te, { x, y: -6, n: 1, richtung: -1.35, faecher: 1.5, tempo: 190, farben: [KERN, k % 3 ? GOLD : LICHT, TIEF], seed: 200 + k, leben: 0.3, schwer: 420, gr: 1.05 });
  }
  trageLichtAuf(glut, licht);
  const ende = 1 - glatt(0.7, 1.04, (i + 0.7) / n);
  for (const b of [farbe, glut]) for (let k = 0; k < b.d.length; k++) b.d[k] *= ende;
  return ebenen(farbe, glut, RAHMEN, DICHTE);
}

// ---------- Kronenzeichen ----------
const KRONE = 26, K_FPS = 16, K_RAHMEN: Rahmen = { x: -46, y: -62, breit: 92, hoch: 96 }, BREIT = 40;
const ZACKEN: [number, number][] = [[-1, 0.55], [-1.12, -0.5], [-0.52, 0.06], [-0.28, -0.82], [0, 0], [0.3, -0.92], [0.52, 0.06], [1.12, -0.5], [1, 0.55], [-1, 0.55]];

function krone(i: number): Ebenen {
  const s = (i + 0.5) / K_FPS, k = huelle(s, 0, 0.24, 1.15, 1.5) * (0.88 + 0.12 * Math.sin(s * 9)), b = BREIT * (0.6 + 0.4 * glatt(0, 0.28, s)) + 5 * Math.exp(-Math.max(0, s - 0.1) * 9), y = 6 - 7 * raus(s / 0.4) - 2 * Math.sin(s * 3), licht = new Ebene(K_RAHMEN), farbe = new Bild(K_RAHMEN.breit, K_RAHMEN.hoch), glut = new Bild(K_RAHMEN.breit, K_RAHMEN.hoch);
  const umriss = (dick: number) => ZACKEN.map(([u, v]): P3 => [(u * b) / 2, y + (v * b) / 2, dick]);
  lichtfleck(licht, [0, y], [b * 1.05, b * 0.9], GOLD, 0.5 * k, { unruhe: s * 0.6, seed: 40 });
  for (let m = 0; m < 5; m++) {
    const u = (-0.8 + 0.4 * m) * b * 0.5;
    lichtzug(licht, [[u, y + b * 0.24, b * 0.07], [u * 0.96, y - b * (0.02 + 0.12 * (m % 2)), b * 0.05], [u * 1.02, y - b * (0.1 + 0.22 * (m % 2)), 0.4]], () => GOLD, () => 0.6 * k, { seed: 45 + m, trocken: 0.5, borsten: 2 });
  }
  lichtzug(licht, umriss(4.6), () => STIL.kupfer, () => 0.45 * k, { seed: 41, trocken: 0.5, borsten: 3 });
  lichtzug(licht, umriss(2.1), (t) => mix3(GOLD, KERN, 0.35 + 0.35 * Math.sin(t * 9 + s * 4)), () => 1.35 * k, { seed: 40, trocken: 0.35, borsten: 2, hart: 0.5 });
  for (const [u, v] of [[-1.12, -0.62], [-0.28, -0.96], [0.3, -1.06], [1.12, -0.62]]) funke(licht, [(u * b) / 2, y + (v * b) / 2], [0, 0], 1.1, GOLD, k);
  aufstieg(licht, (m) => (s - 1.05 - 0.2 * hash2(m, 21, 9)) / 0.4, { n: 14, ort: (m) => [(hash2(m, 1, 9) - 0.5) * b, y + (hash2(m, 2, 9) - 0.5) * b * 0.5], farben: [KERN, GOLD, STIL.kupfer], seed: 90, steig: 22, wirbel: 5, gr: 0.95 });
  trageLichtAuf(glut, licht);
  return ebenen(farbe, glut, K_RAHMEN, DICHTE);
}

export const spott: Stueck = zauber('spott', DICHTE, { ruf: { frames: RUF, fps: FPS, male: ruf }, krone: { frames: KRONE, fps: K_FPS, male: krone } });
