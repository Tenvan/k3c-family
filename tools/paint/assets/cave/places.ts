// Orte der Höhle, je Chunk-Art einer: Felsbogen im Gewölbe, Abgrund mit Steg, Nester aus blassem Kristall. Alles liegt hinter den
// Figuren und bleibt schmal, damit Bauplätze und Rohstoffe daneben Platz haben.
import { fbm, glatt, klemme, mix, mix3, reihe, hex, zufall, type Ebenen, type Gl, type RGB, type Stueck } from '../../core';
import { Bau } from '../shared/build/sheet';
import { Tonbild } from '../landscape/toneImage';
import { familie, GEH, ruhend } from './common';
import { haenger, steher } from './dripstone';
import { alsStamm, maleFels, type Stelle } from './limestone';
import { Relief } from './relief';

/** Felsbogen: halbe Weite und Höhe außen, dasselbe für die Öffnung, Lage der Öffnung, Steher [Versatz, Höhe]. */
interface Bogen { b: number; h: number; weit: number; hoch: number; dx: number; seed: number; steher: readonly (readonly [number, number])[] }
const BOEGEN: readonly Bogen[] = [
  { b: 226, h: 318, weit: 134, hoch: 214, dx: 14, seed: 911, steher: [[-196, 70], [-86, 34], [104, 52], [206, 92]] },
  { b: 206, h: 262, weit: 118, hoch: 176, dx: -22, seed: 932, steher: [[-190, 88], [70, 40], [176, 60]] },
];

function bogen(q: Bogen): Ebenen {
  const fuss = GEH + 6, oben = GEH - q.h - 40, w = q.b * 2 + 60, m = w / 2, R = new Relief(w, fuss - oben + 4, oben);
  const rund = (x: number, y: number, b: number, h: number) => (1 - Math.hypot(Math.abs(x / b) ** 1.25, Math.max(0, fuss - y) / h)) * Math.min(b, h);
  const rand = (x: number, y: number) => (fbm(x / 52, y / 60, 4, q.seed) - 0.5) * 64 + (fbm(x / 13, y / 15, 2, q.seed + 1) - 0.5) * 9;
  const innen = (x: number, y: number) => rund(x - m - q.dx, y, q.weit, q.hoch) + rand(x + 300, y) * 0.6;
  for (const [e, k] of [[-1, 0.62], [1, 0.52]] as const) steher(R, m + e * q.b * 0.86, fuss, q.h * k, 34, q.seed + 5 + e, -4);
  R.masse((x, y) => Math.min(rund(x - m, y, q.b, q.h) + rand(x, y), -innen(x, y), fuss - y), { rund: 40, amp: 34, sx: 70, sy: 84, seed: q.seed + 2, fac: 0.3, gross: 22, k: 22 });
  // Sturz der Öffnung: dort hängen die Zapfen
  const kante = new Float32Array(w).map((_v, x) => {
    let y = fuss - 1;
    while (y > oben && innen(x + 0.5, y) > 0) y--;
    return y;
  });
  haenger(R, kante, 40, 74, q.seed + 3, { frei: (x) => Math.abs(x - m - q.dx) > q.weit * 0.8, z: 14 });
  for (const [dx, l] of q.steher) steher(R, m + dx, fuss, l, l * 0.2 + 3, q.seed + Math.round(l), 20);
  const bild = maleFels(R, { seed: q.seed + 7, moos: 0.6, blaettchen: 22, strich: 0.75, form: 0.65, fuge: 0.15, dunkel: (_x, y) => 1.05 - 0.25 * glatt(oben, fuss, y), werte: alsStamm });
  return { farbe: bild.ebene(), fx: m, fy: GEH - oben };
}

/** Kluft: Seed, Versatz der stehen gebliebenen Felsnadeln und ihre halbe Breite. Alle sind gleich weit, damit der Steg passt. */
interface Kluft { seed: number; nadeln: readonly (readonly [dx: number, b: number])[] }
const KLUEFTE: readonly Kluft[] = [{ seed: 951, nadeln: [] }, { seed: 957, nadeln: [[-46, 19], [71, 9]] }];
const SPALT = { b: 158, oben: 588 } as const;

/** Abgrund im Weg: gezackte Öffnung mit heller Bruchkante hinten und Schwärze darin. Art „ufer“. */
function kluft({ seed, nadeln }: Kluft): Ebenen {
  const { b: halb, oben } = SPALT, w = halb * 2 + 70, m = w / 2, R = new Relief(w, 640 - oben, oben), r = zufall(seed);
  const loch = (x: number, y: number) => {
    const t = klemme((y - oben) / 50), zacke = (fbm(x / 19, y / 9, 3, seed) - 0.5) * 34;
    const frei = Math.min(...nadeln.map(([dx, b]) => Math.abs(x - m - dx - zacke * 0.2) - b * (0.55 + 0.7 * t)), 99);
    return Math.min(frei, mix(halb * 0.72, halb, t) - Math.abs(x - m - (t - 0.5) * 18) + zacke, (y - 601 - (fbm(x / 23, 4, 3, seed + 1) - 0.5) * 12) * 1.6, 46);
  };
  R.masse((x, y) => Math.min(loch(x, y) + 13, y - 592 - (fbm(x / 30, 9, 2, seed + 4) - 0.5) * 7), { rund: 5, amp: 12, sx: 24, sy: 9, seed: seed + 2, fac: 0.8, kipp: 0.4 });
  for (let i = 0; i < 26; i++) {
    const e = r() < 0.5 ? -1 : 1, s = 3 + r() ** 2 * 9;
    R.stein(m + e * (halb * (0.8 + 0.2 * r()) + 8 + r() * 12), 600 + r() * 34, s * 1.3, s * 0.8, seed + 20 + i, 24);
  }
  const bild = maleFels(R, { seed: seed + 3, moos: 0.35, strich: 0.5, zuwachs: true, fuge: 0.2, werte: (q: Stelle) => {
    const tief = glatt(0, 5, loch(q.x, q.y)), wand = glatt(16, 0, q.y - 602) * 0.35, k = 1 - tief * (1 - wand * 0.5);
    return [klemme(q.ton * 0.62) * k, klemme(q.ton * 0.4 + klemme(0.4 - 0.75 * q.ny) * 0.4 * klemme(q.ao)) * k * (1 - tief * 0.5), 0.75];
  } });
  return { farbe: bild.ebene(), fx: m, fy: GEH - oben };
}

/** Felshörner hinter der Kluft: [Versatz, Höhe, Breite]. Dazwischen liegt der Rand tief und fast schwarz, daraus steigt der Dunst. */
interface Hoerner { seed: number; hoerner: readonly (readonly [dx: number, h: number, b: number])[]; mitte: number }
const HOERNER: readonly Hoerner[] = [
  { seed: 971, hoerner: [[-196, 196, 44], [-150, 96, 34], [186, 138, 48], [226, 74, 30]], mitte: 34 },
  { seed: 983, hoerner: [[-206, 92, 36], [-166, 128, 34], [168, 218, 50], [214, 118, 36]], mitte: 46 },
];

function hoerner(q: Hoerner): Ebenen {
  const fuss = GEH + 4, hoch = Math.max(...q.hoerner.map((h) => h[1])), oben = fuss - hoch - 24, w = 540, m = w / 2, R = new Relief(w, fuss - oben + 4, oben);
  const rand = (x: number, y: number) => (fbm(x / 34, y / 42, 4, q.seed) - 0.5) * 30 + (fbm(x / 9, y / 12, 2, q.seed + 1) - 0.5) * 7;
  const horn = (x: number, y: number, [dx, h, b]: readonly [number, number, number]) => {
    const t = (fuss - y) / h;
    return b * Math.max(0, 1 - t) ** 0.6 * (1 + 0.35 * Math.max(0, 1 - t * 2)) - Math.abs(x - m - dx - (dx > 0 ? -1 : 1) * 16 * t * t) - Math.max(0, t - 1) * 60;
  };
  const wall = (x: number, y: number) => Math.min(y - (fuss - q.mitte), (214 - Math.abs(x - m)) * 0.5);
  R.masse((x, y) => Math.min(Math.max(wall(x, y), ...q.hoerner.map((h) => horn(x, y, h))) + rand(x, y) * 0.6, fuss - y), { rund: 26, amp: 24, sx: 44, sy: 60, seed: q.seed + 2, fac: 0.4, gross: 14, k: 14 });
  const dunkel = (x: number, y: number) => 1 - 0.9 * glatt(168, 116, Math.abs(x - m)) * glatt(fuss - q.mitte - 14, fuss - q.mitte + 12, y);
  const bild = maleFels(R, { seed: q.seed + 7, moos: 0.5, blaettchen: 16, strich: 0.75, form: 0.65, fuge: 0.2, dunkel, werte: alsStamm });
  return { farbe: bild.ebene(), fx: m, fy: GEH - oben };
}

/** Kalter Dunst, der aus dem Abgrund steigt; halber Maßstab, wird addiert. */
function dunst(): Ebenen {
  const w = 210, h = 190, b = new Tonbild(w, h).fuelle((i, j) => {
    const x = (i + 0.5 - w / 2) / (w / 2), t = 1 - (j + 0.5) / h, weit = 0.72 + 0.24 * t, a = glatt(weit, weit * 0.2, Math.abs(x + (fbm(t * 3, 2, 2, 963) - 0.5) * 0.4 * t)) * (1 - t) ** 1.7 * glatt(0, 0.12, t);
    const q = klemme(a * (0.3 + 0.9 * fbm(i / 26, j / 34 + 7, 4, 964)) * 0.8);
    return q > 0.004 ? [0.3, 0.78, 0.76, q] : null;
  });
  return { farbe: b.ebene(), fx: w / 2, fy: h - 6 };
}

const HOLZ = '#1d1712 #3a2e22 #5d4b38 #887256 #b9a482'.split(' ').map(hex), SEIL: RGB = [0.4, 0.33, 0.23];

/** Steg über den Abgrund: Bohlen auf zwei Balken, vier Pfosten, durchhängende Seile. */
function steg(): Ebenen {
  const b = new Bau(400, 84, 12), r = zufall(971), m = 176;
  const holz = (p: [number, number][], hell: number, quer: boolean, s: number) => b.form(p, { f: (x, y) => reihe(HOLZ, hell + (fbm(quer ? x / 2.2 : x / 26, quer ? y / 20 : y / 2, 3, s) - 0.5) * 0.7), rund: 2.4, ao: 0.5, aoR: 5 });
  const pfosten = (x: number, h: number, s: number) => {
    holz([[x - 5, 6], [x - 4, -h], [x + 1, -h - 5], [x + 5, -h + 1], [x + 5.5, 6]], 0.45, true, s);
    for (const k of [0, 1, 2]) b.strich([[x - 5.6, -h * 0.78 + k * 3, 1.5], [x + 5.8, -h * 0.78 + k * 3 + 1, 1.5]], SEIL, { ao: 0.4, aoR: 3 });
  };
  const seil = (y: number, d: number) => b.strich(Array.from({ length: 13 }, (_v, i): Gl => [-m + (i / 12) * 2 * m, y + d * (1 - (i / 6 - 1) ** 2), 1.3]), SEIL, { ao: 0.2, aoR: 2 });
  pfosten(-m, 58, 1);
  pfosten(m, 62, 2);
  seil(-46, 17);
  seil(-24, 11);
  for (let i = 1; i < 8; i++) b.strich([[-m + i * 44, -46 + 17 * (1 - (i / 4 - 1) ** 2), 0.8], [-m + i * 44 + 1, -2, 0.8]], SEIL);
  holz([[-m - 12, 6], [m + 12, 5], [m + 12, 10], [-m - 12, 11]], 0.3, false, 3);
  for (let x = -m - 14; x < m + 10; x += 12.6) {
    const s = r() * 1.6, fehlt = r() < 0.05;
    if (!fehlt) holz([[x + 3, -7 + s], [x + 14, -7 + s * 0.6], [x + 11.4, 8 - s], [x, 8 - s * 0.7]], 0.5 + (r() - 0.5) * 0.3, true, Math.floor(x) + 400);
  }
  return b.fertig();
}

const EIS = '#0a2028 #154850 #2f8284 #74c0b4 #d6f6ea'.split(' ').map(hex);
/** Kristall: Fuß, Höhe, halbe Breite, Neigung in Punkten. */
type Kristall = readonly [x: number, h: number, b: number, neig: number];

/** Ein Kristall aus drei Flächen: Schattenseite, Front, Lichtseite; innen glimmt er. */
function kristall(b: Bau, [x, h, d, n]: Kristall, seed: number): void {
  const P = (u: number, t: number): [number, number] => [x + n * t + u * d * (1 - 0.16 * t), 6 - h * t], kante = 0.74 + 0.1 * ((seed * 7) % 10) / 10, spitze: [number, number] = [x + n * 1.02 + d * 0.12, 6 - h];
  const flaeche = (u0: number, u1: number, ton: number, nx: number, k0: number, k1: number) => {
    b.form([P(u0, 0), P(u0, k0), spitze, P(u1, k1), P(u1, 0)], { f: (X, Y) => reihe(EIS, ton + (fbm(X / 5 - Y / 40, Y / 34, 3, seed) - 0.5) * 0.5 + 0.18 * klemme(-Y / h)), rund: 1.2, ao: 0.35, aoR: 5, glanz: 0.9 }).neige(nx, -0.25);
    b.leuchte((X, Y) => mix3([0.02, 0.1, 0.1], [0.3, 0.86, 0.78], klemme(0.1 + 0.55 * Math.exp(-(((Y - 6) / h + 0.3) ** 2) * 14) * (0.4 + fbm(X / 7, Y / 9, 2, seed + 2)))), 0.26);
  };
  flaeche(-1, -0.3, 0.26, -0.7, kante - 0.08, kante);
  flaeche(0.42, 1, 0.36, 0.7, kante, kante - 0.12);
  flaeche(-0.32, 0.46, 0.6, 0.08, kante, kante);
  for (const u of [-0.31, 0.44]) b.strich([[...P(u, 0.04), 0.5], [...P(u, kante), 0.8], [...spitze, 0.4]], EIS[4], { glanz: 0.9 });
}

const NESTER: readonly (readonly Kristall[])[] = [
  [[-34, 62, 9, -22], [30, 74, 10, 20], [-14, 108, 13, -14], [12, 132, 15, 8], [44, 38, 7, 20], [-46, 30, 6, -16], [2, 48, 9, 2]],
  [[-22, 84, 11, -18], [16, 66, 10, 12], [-4, 96, 12, 2], [34, 34, 7, 16], [-38, 28, 6, -12]],
  [[-12, 46, 8, -10], [10, 58, 9, 8], [26, 26, 5, 10], [-26, 22, 5, -8]],
];

function nest(liste: readonly Kristall[]): Ebenen {
  const hoch = Math.max(...liste.map((k) => k[1])), b = new Bau(170, hoch + 20, 14), r = zufall(liste.length * 31);
  liste.forEach((k, i) => kristall(b, k, 980 + i * 3 + liste.length * 40));
  for (let i = 0; i < 16; i++) {
    const x = (r() * 2 - 1) * 58, s = 4 + r() * 8 * (1 - Math.abs(x) / 90);
    b.form(Array.from({ length: 7 }, (_v, j): [number, number] => [x + Math.cos(j * 0.9) * s * (1 + 0.3 * r()), 7 - s * 0.35 + Math.sin(j * 0.9) * s * 0.62]), { f: (X, Y) => reihe('#1c2422 #34423d #56685d #83937e'.split(' ').map(hex), 0.4 + (fbm(X / 5, Y / 5, 3, i) - 0.5) * 0.9), rund: s * 0.4, ao: 0.5, aoR: 5 });
  }
  b.licht(0, -hoch * 0.35, 90, 0.5, undefined, [0.36, 0.95, 0.86]);
  return b.fertig();
}

export const orte: Stueck[] = [
  ...familie('felsbogen', BOEGEN, bogen), ...familie('kluft', KLUEFTE, kluft), ...familie('kluftfels', HOERNER, hoerner), ruhend('abgrund-dunst', dunst, { masstab: 22.65 }), ruhend('steg', steg), ...familie('kristallnest', NESTER, nest),
];
