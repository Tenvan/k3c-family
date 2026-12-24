// Das Loch in der Decke. Von hinten nach vorn: Himmel, Schachtwand mit Gras am Rand, dunkle Lochlippe, Ranken. Alle Teile haben die
// Mitte des Lochs als Fußpunkt und liegen im Spiel genau übereinander.
import { Bild, fbm, glatt, klemme, zufall, type Ebenen, type Stueck } from '../../core';
import { pm, Tonbild } from '../landscape/toneImage';
import { familie, ruhend } from './common';
import { haenger } from './dripstone';
import { alsStamm, maleFels } from './limestone';
import { Relief } from './relief';
import { ranke } from './vines';

/** Eine Öffnung im Fels: Mitte neben der Lochmitte, halbe Achsen, Felsnasen (+) und Kerben (-) als Winkel, Stärke, Breite. */
type Oeffnung = Readonly<{ x: number; rx: number; ry: number; nasen: readonly (readonly [number, number, number])[] }>;

/** Eine Form des Lochs: halbe Bildbreite, Öffnungen, Grasbüschel (Lage, Höhe, Breite) und Bewuchs der Lippe (Winkel, Länge, Dichte). */
type Form = Readonly<{
  seed: number; hb: number; loecher: readonly Oeffnung[]; gras: readonly (readonly [number, number, number])[];
  ranken: readonly (readonly [number, number, number])[]; wurzeln: readonly (readonly [number, number])[];
}>;

/** Rund mit breitem Bewuchs, langer Spalt mit Nebenloch, enger Schacht. */
const FORMEN: readonly Form[] = [
  { seed: 4, hb: 330,
    loecher: [{ x: 0, rx: 144, ry: 56, nasen: [[2.5, 0.3, 0.3], [0.95, 0.26, 0.24], [1.75, 0.14, 0.2], [2.05, -0.2, 0.22], [-0.5, 0.16, 0.3], [0.35, -0.12, 0.2]] }],
    gras: [[-0.86, 24, 22], [-0.5, 11, 26], [-0.3, 8, 18], [0.05, 9, 18], [0.24, 18, 20], [0.55, 9, 20], [0.8, 26, 22]],
    ranken: [[2.72, 90, 1.2], [2.42, 250, 1.9], [2.22, 60, 1], [1.98, 70, 1.1], [1.72, 46, 1], [1.5, 60, 1.2], [1.34, 130, 1.4], [1.12, 170, 1.8], [0.9, 110, 1.3], [0.76, 240, 1.9], [0.5, 80, 1.1], [0.2, 120, 1.3]],
    wurzeln: [[2.6, 120], [1.6, 90], [1.2, 230], [0.98, 250], [0.62, 90]] },
  { seed: 23, hb: 400,
    loecher: [{ x: -50, rx: 178, ry: 46, nasen: [[2.1, 0.34, 0.26], [1.3, 0.2, 0.18], [2.75, -0.16, 0.2], [0.6, 0.18, 0.2]] }, { x: 222, rx: 50, ry: 38, nasen: [[1.9, 0.2, 0.3], [0.4, -0.14, 0.3]] }],
    gras: [[-1.02, 20, 20], [-0.62, 24, 26], [-0.35, 10, 24], [0.02, 8, 26], [0.3, 15, 22]],
    ranken: [[2.85, 190, 1.7], [2.62, 70, 1], [2.3, 110, 1.5], [2.02, 54, 1], [1.82, 170, 1.7], [1.5, 40, 1], [1.24, 76, 1.2], [1.02, 210, 1.9], [0.84, 90, 1.2]],
    wurzeln: [[2.72, 210], [2.12, 90], [1.62, 130], [0.94, 120]] },
  { seed: 41, hb: 300,
    loecher: [{ x: 0, rx: 98, ry: 62, nasen: [[2.2, 0.24, 0.3], [1.1, 0.3, 0.22], [2.9, -0.14, 0.24], [0.2, 0.14, 0.24]] }],
    gras: [[-0.8, 18, 18], [-0.35, 14, 20], [0.12, 8, 16], [0.7, 22, 18]],
    ranken: [[2.8, 60, 1], [2.5, 150, 1.6], [2.2, 80, 1.1], [1.86, 40, 1], [1.4, 100, 1.4], [1.15, 60, 1], [0.86, 270, 2], [0.6, 130, 1.4], [0.3, 70, 1]],
    wurzeln: [[2.66, 260], [2.36, 90], [1.24, 180], [0.72, 190], [0.42, 240]] },
];

const OBEN = -140, UNTEN = 150;
const winkelweite = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

/** Abstand zum Rand einer Öffnung in Punkten, innen negativ. */
function rand(o: Oeffnung, seed: number, x: number, y: number): number {
  const u = (x - o.x) / o.rx, v = y / o.ry, w = Math.atan2(v, u), q = Math.hypot(u, v), c = Math.cos(w), s = Math.sin(w);
  let r = 0.86 + 0.3 * fbm(c * 2.1 + 5, s * 2.1 + seed, 3, seed) + 0.13 * (fbm(c * 9 + 5, s * 9, 2, seed + 1) - 0.5);
  for (const [a, stark, b] of o.nasen) {
    const e = Math.abs(winkelweite(w, a) + 0.12 * (fbm(q * 7 + a, w * 5, 2, seed + 3) - 0.5)) / b;
    r -= stark * Math.max(0, 1 - e * e) ** 1.3;
  }
  return (q - r) * o.ry * 1.3;
}

/** Abstand zum Rand der Decke in Punkten, in jeder Öffnung negativ. */
const lochrand = (f: Form, x: number, y: number): number => Math.min(...f.loecher.map((o) => rand(o, f.seed, x, y)));

/** Abstand zum Rand der äußeren Öffnungen, durch die man den Himmel sieht; außen positiv. */
const himmelrand = (f: Form, x: number, y: number): number => Math.min(...f.loecher.map((o) => {
  const u = (x - o.x) / (o.rx * 0.88), v = (y + o.ry * 0.42) / (o.ry * 0.92), w = Math.atan2(v, u);
  return (Math.hypot(u, v) - 0.8 - 0.36 * fbm(Math.cos(w) * 2.6 + 3, Math.sin(w) * 2.6 + f.seed, 3, f.seed + 6)) * o.ry * 1.1;
}));

/** Unterer Rand des Himmels in der Spalte x. */
function kante(f: Form, x: number): number {
  const { ry } = f.loecher[0];
  let y = -ry * 0.46;
  while (y < ry * 1.3 && himmelrand(f, x, y) < 0) y++;
  return y;
}

/** Punkt auf der Lippe der großen Öffnung im Winkel w, `innen` Punkte neben dem Rand. */
function lippe(f: Form, w: number, innen = 9): [number, number] {
  const o = f.loecher[0];
  let t = 0.5;
  while (t < 1.6 && rand(o, f.seed, o.x + Math.cos(w) * o.rx * t, Math.sin(w) * o.ry * t) < innen) t += 0.01;
  return [o.x + Math.cos(w) * o.rx * t, Math.sin(w) * o.ry * t];
}

/** Himmel im Loch, Art „fern“ mit Reihe `cloud`: nur ruhige Wolkenstriche. */
function himmel(f: Form): Ebenen {
  const w = 2 * Math.max(...f.loecher.map((o) => Math.abs(o.x) + o.rx)) + 60, h = 2 * f.loecher[0].ry + 60, b = new Tonbild(w, h).fuelle((x, y) => {
    const X = x - w / 2, Y = y - h / 2;
    return himmelrand(f, X, Y) > 14 ? null : [0.42 + 0.45 * fbm(X / 34 + 9, Y / 11, 3, f.seed - 2), 0.5, 0, 1];
  });
  b.uebermale({ abstand: 6, l: 15, b: 4, winkel: () => 0.2, dreh: 1, seed: 3, deck: 0.6, ton: 0.08, sperre: true });
  return { farbe: b.ebene(), fx: w / 2, fy: h / 2 };
}

/** Der kleine Mond im Loch, volle Farbe; steht nur nachts am Himmel. */
function mond(): Ebenen {
  const R = 17, b = new Bild(R * 2 + 8, R * 2 + 8), m = R + 4;
  b.fuelle((x, y) => {
    const X = x + 0.5 - m, Y = y + 0.5 - m, a = klemme((R - Math.hypot(X, Y)) * 0.8 + 0.5), t = 0.92 - 0.26 * glatt(0.48, 0.66, fbm(X / 11 + 9, Y / 9, 3, 6));
    return a > 0 ? [t * 0.98, t, t * 0.95, a] : null;
  });
  return { farbe: b, fx: m, fy: m };
}

/** Schachtwand und Decke ringsum. Nach außen läuft der Fels weich in die Decke der Halle aus. */
function fels(f: Form): Ebenen {
  const { hb, seed } = f, w = hb * 2, h = UNTEN - OBEN, X = (x: number) => x - hb, wand = new Relief(w, h, OBEN), decke = new Relief(w, h, OBEN);
  wand.masse((x, y) => Math.min(himmelrand(f, X(x), y), 44 - lochrand(f, X(x), y)), { rund: 7, amp: 24, sx: 34, sy: 46, seed: seed + 2, fac: 0.5, kipp: 0.75 });
  const unten = (x: number) => 104 - 98 * (X(x) / hb) ** 2 + (fbm(x / 40, 2, 3, seed + 4) - 0.5) * 34;
  decke.masse((x, y) => Math.min(lochrand(f, X(x), y), unten(x) - y), { rund: 26, amp: 26, sx: 60, sy: 44, seed: seed + 12, fac: 0.35, gross: 18, k: 12 });
  haenger(decke, new Float32Array(w).map((_v, x) => unten(x)), 60, 70, seed + 27, { frei: (x) => Math.abs(X(x)) > hb - 110 });
  const hinten = maleFels(wand, { seed: seed + 4, moos: 0.5, strich: 0.6, blaettchen: 26, form: 0.6, fuge: 0.3, werte: alsStamm, dunkel: (x, y) => 0.45 + 1.35 * glatt(40, 2, himmelrand(f, X(x), y)) });
  gras(f, hinten);
  const vorn = maleFels(decke, { seed: seed + 14, moos: 0.62, strich: 0.8, blaettchen: 22, form: 0.5, werte: alsStamm, dunkel: (x, y) => 0.5 + 0.55 * glatt(150, 20, lochrand(f, X(x), y)) + 0.7 * glatt(16, 2, lochrand(f, X(x), y)) });
  const bild = hinten.ebene(), v = vorn.ebene();
  for (let i = 0; i < bild.d.length; i += 4) {
    const x = X((i / 4) % w), y = Math.floor(i / 4 / w) + OBEN, aus = glatt(hb - 6, hb - 130, Math.abs(x) + (fbm(x / 30, y / 24, 2, 5) - 0.5) * 60), a = v.d[i + 3] * aus;
    for (let c = 0; c < 4; c++) bild.d[i + c] = v.d[i + c] * aus + bild.d[i + c] * (1 - a);
  }
  return { farbe: bild, fx: hb, fy: -OBEN };
}

/** Wurzeln und Grasbüschel am Rand des Himmels, dazwischen bleibt die Kante blank. */
function gras(f: Form, b: Tonbild): void {
  const r = zufall(f.seed + 9), o = f.loecher[0], weit = o.rx * 0.86, setze = (x: number, y: number): [number, number] => [x + f.hb, y - OBEN];
  for (let i = 0; i < 18; i++) {
    const x = o.x + (r() * 1.7 - 0.85) * weit, [X, Y] = setze(x, kante(f, x) + 2), l = 8 + r() ** 1.6 * 30, s = (r() - 0.5) * 12;
    b.zug([[X, Y, 1.3], [X + s * 0.4, Y + l * 0.5, 0.9], [X + s, Y + l, 0.3]], (t) => [0.3 + 0.4 * (1 - t), pm(0), 0.1]);
  }
  for (const [u, hoch, breit] of f.gras) for (let i = 0; i < breit * 1.9 + 6; i++) {
    const e = r() + r() - 1, x = o.x + u * weit + e * breit * 0.6, y = kante(f, x) + 3, k = 0.3 + 0.4 * r();
    if (lochrand(f, x, y) > 6) continue;
    const [X, Y] = setze(x, y);
    b.halm(X, Y, hoch * (0.45 + 0.7 * r()) * (1 - 0.55 * Math.abs(e)), e * hoch * 0.7 + (r() - 0.5) * 6, 0.8 + hoch * 0.035, (t) => [k * (0.55 + 0.7 * t), pm(e * 0.6), 1], 0.96);
  }
}

/** Ranken und Luftwurzeln an der Lochlippe, Art „blatt“. */
function ranken(f: Form): Ebenen {
  const h = 420, b = new Tonbild(f.hb * 2, h), oben = 30, r = zufall(f.seed + 15);
  for (const [w, l, d] of f.ranken) {
    const [x, y] = lippe(f, w + (r() - 0.5) * 0.08);
    ranke(b, x + f.hb, y + oben, l, d, f.seed + Math.round(w * 100), { hell: 0.42 });
  }
  for (const [w, l] of f.wurzeln) {
    const [x, y] = lippe(f, w);
    ranke(b, x + f.hb, y + oben, l, 1, f.seed + Math.round(w * 90), { hell: 0.3, blatt: 0 });
  }
  return { farbe: b.ebene(), fx: f.hb, fy: oben };
}

export const loch: Stueck[] = [
  ...familie('loch-himmel', FORMEN, himmel), ruhend('loch-mond', mond), ...familie('loch', FORMEN, fels), ...familie('loch-ranken', FORMEN, ranken),
];

/** Lichtbahn aus dem Loch, wird addiert: Alle Strahlen laufen durch einen Punkt hoch über der Decke. Halber Maßstab, Maße im Vorbild. */
const QUELLE = { x: 408, y: -636 }, EIN = 16, TIEFE = 590;

function bahn(f: Form): Ebenen {
  const links = Math.min(...f.loecher.map((o) => o.x - o.rx * 0.83)), rechts = Math.max(...f.loecher.map((o) => o.x + o.rx));
  const weite = [Math.floor(QUELLE.x + (links - QUELLE.x) * 2.02), rechts + 40], w = Math.ceil((weite[1] - weite[0]) / 2), h = TIEFE / 2, b = new Tonbild(w, h).fuelle((i, j) => {
    const x = i * 2 + weite[0], y = j * 2, oben = QUELLE.x + ((x - QUELLE.x) * (EIN - QUELLE.y)) / (y - QUELLE.y), v = oben / 240 + 0.5, e = 14 + 34 * klemme(y / 560);
    const form = Math.max(...f.loecher.map((o) => glatt(-e, e, o.rx * 0.83 - Math.abs(oben - o.x)) * klemme(o.rx / 90)));
    const streif = 0.34 + 0.85 * glatt(0.3, 0.72, fbm(v * 6.5 + 40, 7, 3, f.seed + 3)) - 0.3 * glatt(0.56, 0.7, fbm(v * 19 + 7, 3, 2, f.seed + 7));
    const lang = glatt(-14, 84, y) * (1.1 - 0.45 * klemme(y / 560)) * (1 - glatt(TIEFE - 100, TIEFE - 8, y)), a = klemme(form * streif * lang * (0.72 + 0.56 * fbm(x / 90 + 3, y / 60, 3, 77)));
    return a > 0.003 ? [1, 1, 1, a] : null;
  });
  staub(b, w, h);
  return { farbe: b.ebene(), fx: -weite[0] / 2, fy: 0 };
}

/** Schwebende Pollen, nur wo die Bahn ist. */
function staub(b: Tonbild, w: number, h: number): void {
  const r = zufall(71);
  for (let i = 0; i < 900; i++) {
    const x = r() * w, y = 14 + r() * (h - 60), a = b.ton.d[(Math.floor(y) * w + Math.floor(x)) * 4 + 3], [s, k] = [r(), r()];
    if (a > 0.25 && r() < 0.2) b.strich(x, y, k * 3, 0.5 + s ** 3 * 0.9, 0.45 + s ** 3 * 0.6, [1, 1, 1], (0.3 + 0.6 * k) * a, i, { form: 2, var: 0 });
  }
}

/** Wo die Bahn den Boden trifft: ein unruhiger heller Fleck, wird addiert. */
function fleck(): Ebenen {
  const w = 280, h = 44, b = new Tonbild(w, h).fuelle((x, y) => {
    const u = (x - w / 2) / (w / 2), v = (y - h * 0.5) / (h * 0.5), a = Math.max(0, 1 - Math.hypot(u, v)) ** 1.2 * (0.35 + 1.1 * fbm(x / 13, y / 3.4, 3, 9));
    return a > 0.004 ? [1, 1, 1, klemme(a)] : null;
  });
  return { farbe: b.ebene(), fx: w / 2, fy: h / 2 };
}

const halb = { masstab: 22.65 };
export const licht: Stueck[] = [...familie('lichtbahn', FORMEN, bahn, halb), ruhend('lichtfleck', fleck, halb)];
