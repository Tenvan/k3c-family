// Ferne Burg auf ihrem Hügel, Art „fern“; die Fenster stehen als Glut in einem eigenen Bild. Das Gehölz am Hang ist ein zweites Stück mit
// demselben Fußpunkt, weil es in der Farbreihe des Waldes steht.
import { Bild, fbm, glatt, klemme, lege, strich, zufall, type Ebenen } from '../../core';
import { fernbaum, ferntanne, ruhig } from './farTrees';
import { GEH } from './common';
import { FERNE_UNTEN } from './mountains';
import { pm, Tonbild } from './toneImage';

const W = 1120;
const OBEN = 270;
const H = FERNE_UNTEN - OBEN;
/** Mitte der Burg im Bild, Grundlinie der Mauern und Maßstab. */
const MX = W / 2;
const GRUND = 424 - OBEN;
const S = 1.12;

/** Umriss des Hügels: [x von der Mitte, Bildhöhe]. */
const HUEGEL: [number, number][] = [[-545, 642], [-430, 552], [-310, 494], [-200, 455], [-118, 432], [-66, 409], [-18, 400], [62, 405], [124, 433], [215, 460], [330, 494], [450, 544], [545, 642]];

function huegelkante(x: number): number {
  const u = x - MX;
  let k = 0;
  while (k < HUEGEL.length - 2 && u > HUEGEL[k + 1][0]) k++;
  const [a, b] = [HUEGEL[k], HUEGEL[k + 1]], t = (u - a[0]) / (b[0] - a[0]);
  return a[1] + (b[1] - a[1]) * (t * 0.65 + glatt(0, 1, t) * 0.35) + (fbm(x / 60, 3, 3, 131) - 0.5) * 12 + (fbm(x / 12, 5, 3, 140) - 0.5) * 5 - OBEN;
}

/** Hang mit Grat in der Mitte und Rippen, nach unten im Dunst verloren. */
function huegel(b: Tonbild): void {
  const winkel = new Float32Array(W * H), kante = Float32Array.from({ length: W }, (_v, x) => huegelkante(x));
  b.fuelle((x, y) => {
    const tief = y + 0.5 - kante[x];
    if (tief < 0) return null;
    const seite = x - MX - 4 - (fbm(y / 26, 9, 3, 131) - 0.5) * y * 0.9, lauf = x - Math.sign(seite) * tief * 0.75;
    const rippe = fbm(lauf / 23, y / 95, 3, 133) - 0.5, kant = fbm((lauf + 2.8) / 23, y / 95, 3, 133) - 0.5 - rippe;
    winkel[y * W + x] = klemme(seite / 12, -1, 1) * (0.62 + 0.4 * rippe) + klemme(kant * 5, -0.35, 0.35);
    const licht = (klemme(seite / 24, -1, 1) * 0.24 + klemme(kant * 5, -0.3, 0.3) * 0.7) / 0.45;
    return [0.36 + rippe * 0.5 + Math.exp(-tief / 5) * 0.14, pm(licht), 0.06 + 0.86 * glatt(0, 200, tief), klemme(tief) * glatt(H, H - 110, y)];
  });
  const o = { winkel: (x: number, y: number) => winkel[Math.floor(y) * W + Math.floor(x)], sperre: true, kr: 0.25 };
  b.uebermale({ ...o, abstand: 6, l: 11, b: 2.2, dreh: 0.16, seed: 131, deck: 0.62, ton: 0.1, var: 0.26 });
  b.uebermale({ ...o, abstand: 7, l: 7, b: 1.2, dreh: 0.24, seed: 132, deck: 0.5, ton: 0.18, var: 0.34 });
}

/** Licht einer runden Mauer an der Stelle u (-1..1): zur Seite hin stark, die Kante selbst glüht im Gegenlicht. */
function rundung(u: number): [number, number] {
  const kante = glatt(0.62, 1, Math.abs(u));
  return [0.16 * kante, klemme(Math.sign(u) * (Math.abs(u) * 0.2 + kante * 0.5) * 2.2, -1, 1)];
}

/** Mauer oder Turm: Mitte x und Breite in Burgmaß, Oberkante; mit Zinnen. */
function mauer(b: Tonbild, x: number, breit: number, oben: number, zinnen = true): void {
  const links = MX + x * S - (breit * S) / 2, y0 = GRUND - oben * S;
  for (let y = Math.floor(y0); y < GRUND + 26; y++) for (let i = 0; i < breit * S; i++) {
    if (zinnen && y < y0 + 3 * S && Math.floor(i / (2.6 * S)) % 2) continue;
    const [hell, nx] = rundung((i / (breit * S)) * 2 - 1), stein = (fbm((links + i) / 5, y / 4, 2, 3) - 0.5) * 0.3;
    b.punkt(links + i, y, [klemme(0.14 + hell + stein), pm(nx), 0]);
  }
}

/** Spitzes Dach: Mitte, Breite, Traufhöhe, Höhe. */
function dach(b: Tonbild, x: number, breit: number, unten: number, hoch: number): void {
  const X = MX + x * S, Y = GRUND - unten * S;
  for (let j = 0; j < hoch * S; j++) {
    const halb = ((breit * S) / 2) * (j / (hoch * S)) ** 0.86 + 0.3;
    for (let i = Math.floor(-halb); i <= halb; i++) {
      const [hell, nx] = rundung(i / (halb + 0.5));
      b.punkt(X + i, Y - hoch * S + j, [klemme(0.03 + hell * 0.6 + (fbm((X + i) / 3, j / 5, 2, 6) - 0.5) * 0.14), pm(nx * 0.8), 0], klemme(halb - Math.abs(i) + 0.6));
    }
  }
}

function fahne(b: Tonbild, x: number, hoch: number): void {
  const X = MX + x * S, Y = GRUND - hoch * S;
  b.zug([[X, Y, 0.6], [X, Y - 9, 0.5]], () => [0.05, 0.5, 0]);
  b.zug([[X, Y - 7, 2.2], [X - 6, Y - 6, 1.6], [X - 12, Y - 4, 0.3]], (t) => [0.5 + 0.2 * t, 0.5, 0]);
}

/** Alle Mauern, Türme und Dächer von hinten nach vorn. */
function burgbau(b: Tonbild): void {
  mauer(b, -4, 128, 20);
  mauer(b, -62, 17, 34);
  mauer(b, 62, 19, 30, false);
  dach(b, 62, 24, 30, 13);
  mauer(b, 16, 58, 34);
  mauer(b, 4, 34, 70);
  mauer(b, 17, 11, 88, false);
  dach(b, 17, 15, 88, 17);
  mauer(b, -30, 21, 52, false);
  dach(b, -30, 27, 52, 21);
  mauer(b, 40, 15, 50, false);
  dach(b, 40, 20, 50, 16);
  mauer(b, -12, 24, 28);
  fahne(b, 17, 104);
  fahne(b, -30, 72);
  b.uebermale({ abstand: 3, l: 5, b: 1.7, winkel: () => 1.5, dreh: 0.4, seed: 5, deck: 0.6, ton: 0.07, sperre: true });
  b.stimme(([ton, nx], _x, y) => [ton, nx, 0.06 + 0.5 * glatt(GRUND - 34 * S, GRUND + 16, y)]);
}

/** Gehölz am Hang: zieht sich als Saum hinab, jeder Baum mit Schatten am Fuß. Farbreihe wie `wald-fern`. */
export function burghain(): Ebenen {
  const b = new Tonbild(W, H), r = zufall(66), f = ruhig(4, 0.55);
  for (let i = 0; i < 460; i++) {
    const u = r() + r() - 1, x = MX + 2 + u * 260, y = 446 - OBEN + Math.abs(u) ** 1.2 * 52 + r() * 46, h = 5 + r() * 7 + (y + OBEN - 440) * 0.08;
    if (fbm(x / 40, y / 16, 3, 12) < 0.5 || u > 0.4 || y < huegelkante(x) + 8) continue;
    b.strich(x - 3, y + 1, 0.1, h * 0.8, 1.6, [0.05, 0.5, 0], 0.45, i, { form: 1 });
    if (r() < 0.6) ferntanne(b, x, y, h * 1.35, h * 0.36, f, i);
    else fernbaum(b, x, y, h, f, i);
  }
  b.stimme(([ton, nx], _x, y) => [ton, nx, 0.2 + 0.5 * glatt(165, 290, y)]);
  return { farbe: b.ebene(), fx: MX, fy: GEH - OBEN };
}

/** Fenster der Burg [x, Höhe] in Burgmaß. */
const FENSTER: [number, number][] = [[0, 56], [8, 56], [-30, 42], [40, 40], [-12, 16], [27, 20], [-60, 22], [17, 78]];

/** Warmes Licht in den Fenstern, mit kleinem Hof auf der Mauer. */
function fensterglut(): Bild {
  const g = new Bild(W, H);
  for (const [x, y] of FENSTER) {
    const X = MX + x * S, Y = GRUND - y * S;
    for (let j = -13; j <= 13; j++) for (let i = -13; i <= 13; i++) {
      const a = Math.max(0, 1 - Math.hypot(i, j) / 13) ** 2.6 * 0.42, k = (Math.floor(Y + j) * W + Math.floor(X + i)) * 4;
      for (const [c, f] of [1, 0.56, 0.2].entries()) g.d[k + c] += f * a;
    }
    strich(g, X, Y, 1.57, 2.5, 1.05, [1, 0.8, 0.42], 0.95, 3, { form: 2, var: 0, plus: true });
  }
  return g;
}

export function burg(): Ebenen {
  const b = new Tonbild(W, H), bau = new Tonbild(W, H);
  burgbau(bau);
  huegel(b);
  const z = bau.ebene();
  lege(z, b.ebene(), 0, 0);
  return { farbe: z, glut: fensterglut(), fx: MX, fy: GEH - OBEN };
}
