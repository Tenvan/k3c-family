// Das Kristallherz, die Sonne der Halle: eine Druse auf fernen Türmen, dazu Hof, Lichtbahnen, ferner See und Glanzbahn auf dem Fluss.
// Alle Teile haben die Mitte des Herzens als Fußpunkt; das Spiel lässt Hof, Bahnen und Glanz mit dem Herzschlag atmen.
import { Bild, fbm, glatt, hex, klemme, mix, mix3, reihe, strich, zufall, type Ebenen, type RGB, type Stueck } from '../../core';
import { halbiert } from '../mine/common';
import { Grund, HALB, ruhend } from './common';
import { LICHT, schein } from './glow';
import { p, prisma, prismen, type Malweise } from './prism';

/** Größe des Herzens; der Fuß der Druse liegt R/2 unter seiner Mitte. */
const R = 88;
/** Kristalle der Druse: Neigung, Länge, Breite (in R), Seed. Zwei große lehnen sich auseinander. */
const DRUSE: [number, number, number, number][] = [
  [-1.16, 0.96, 0.34, 5], [1.2, 0.9, 0.34, 6], [-1.95, 0.5, 0.22, 7], [2.05, 0.44, 0.22, 8], [-1.52, 0.72, 0.2, 16], [1.6, 0.66, 0.2, 17], [2.7, 0.36, 0.18, 18], [-2.6, 0.4, 0.18, 19], [-0.9, 1.24, 0.36, 10], [0.94, 1.32, 0.38, 11], [-0.02, 1.02, 0.36, 9],
  [-0.52, 1.6, 0.52, 1], [0.44, 1.84, 0.56, 2], [0.2, 1.24, 0.34, 12], [-0.2, 1, 0.3, 13], [-0.72, 0.8, 0.3, 14], [0.74, 0.84, 0.3, 15],
];
const FARBEN = ['#1b7192', '#2c90ac', '#8bcfdc', '#b8eaee', '#dcfaf8', '#ffffff'].map(hex);

/** Volle Farbe aus Ton und Normale eines Kristalls, der sein Licht aus der Mitte der Druse bekommt. */
function faerbe(z: Bild, q: Bild, seite: number): void {
  for (let i = 0; i < q.d.length; i += 4) {
    const a = q.d[i + 3];
    if (a <= 0) continue;
    const n = ((q.d[i + 1] / a) * 2 - 1) * seite, c = reihe(FARBEN, q.d[i] / a + 0.18 * n + 0.2 * glatt(0.5, 0.96, n));
    for (let k = 0; k < 3; k++) z.d[i + k] = c[k] * a + z.d[i + k] * (1 - a);
    z.d[i + 3] = a + z.d[i + 3] * (1 - a);
  }
}

function herz(): Ebenen {
  const w = 300, h = 290, M: Malweise = { l: 9, br: 1.6, saum: 0.95, hell: 1.1, dritte: 1, durch: 0.12 }, farbe = new Bild(w, h), glut = new Bild(w, h), fy = R * 0.5;
  for (const [n, lang, breit, s] of DRUSE) {
    const g = new Grund(w, h, -w / 2, -205);
    prisma(g, p(Math.sin(n) * R * 0.12, fy - Math.cos(n) * R * 0.1, lang * R * 1.12, breit * R * 1.15, n, 400 + s, { glut: 0.3, gv: 0.12, gf: s % 4 === 1 ? 'rosa' : undefined, art: 'spitz', stern: s === 2 ? 12 : undefined }), M);
    faerbe(farbe, g.ton, n > 0 ? -1 : 1);
    for (let i = 0; i < glut.d.length; i++) glut.d[i] = i % 4 === 3 ? 0 : g.glut.d[i] + glut.d[i] * (1 - 0.8 * g.ton.d[(i & ~3) + 3]);
  }
  schein(glut, w / 2, 205 + fy - R * 0.32, R * 1.15, mix3([1, 1, 1], LICHT.rosa, 0.5), 0.3);
  schein(glut, w / 2, 205 + fy - R * 0.3, R * 0.5, [0.95, 1, 1], 0.75);
  return { farbe, glut, fx: w / 2, fy: 205 };
}

/** Türme, auf denen das Herz ruht, Art „fern“ im halben Maßstab. */
function sockel(): Ebenen {
  const z = new Grund(190, 222, -95, 0), F = 392 / 2, M: Malweise = { l: 9, br: 1.7, saum: 0.6, hell: 0.5, dritte: (_x, y) => klemme(0.3 + 0.55 * glatt(60, F, y)), durch: 0.12, flach: 0.8 };
  prismen(z, [p(0, F, 176, 24, 0.01, 24), p(-16, F, 124, 15, 0.05, 25), p(17, F, 108, 14, -0.07, 26), p(-29, F, 59, 11, 0.12, 27), p(31, F, 50, 10, -0.16, 28), p(-44, F, 34, 9, -0.1, 29), p(46, F, 28, 8, 0.12, 30)], M);
  return z.ebenen(0, 0, false);
}

/** Lichthof: eisblau, außen ein zarter rosiger Ring. Viertel des Maßstabs, denn er ist nur weich. */
function hof(): Ebenen {
  const n = 280, b = new Bild(n, n), m = n / 2;
  b.fuelle((x, y) => {
    const X = (x + 0.5 - m) * 4, Y = (y + 0.5 - m) * 4, d = Math.hypot(X, Y), aus = glatt(556, 300, d), wolke = 0.7 + 0.6 * fbm(X / 120 + 9, Y / 90, 3, 71);
    const eis = (0.34 * Math.exp(-((d / 120) ** 1.3)) + 0.16 * Math.exp(-((d / 300) ** 1.6))) * aus, ro = 0.075 * Math.exp(-(((d - 205) / 105) ** 2)) * aus * wolke;
    const c: RGB = [0, 1, 2].map((k) => LICHT.hell[k] ** 1.25 * eis + LICHT.rosa[k] ** 1.6 * ro) as RGB, a = klemme(Math.max(...c));
    return a > 0.002 ? [c[0] / a, c[1] / a, c[2] / a, a] : null;
  });
  return { farbe: b, fx: m, fy: m };
}

/** Bahnen vom Herzen in die Halle: ganz weich, darum im Viertel des Maßstabs. Sie sind an wenigen Winkeln breit und hell und lösen sich im Dunst auf. */
const BAHNEN = [[2.62, 0.13, 1], [2.36, 0.05, 0.4], [2.05, 0.035, 0.42], [1.78, 0.05, 0.3], [1.42, 0.03, 0.34], [1.12, 0.06, 0.4], [0.86, 0.03, 0.3], [0.5, 0.1, 0.78], [0.2, 0.03, 0.26], [3.02, 0.05, 0.4], [-0.5, 0.07, 0.22], [-1.0, 0.05, 0.16], [-2.1, 0.06, 0.16], [-2.66, 0.07, 0.24], [3.6, 0.03, 0.18]] as const;

function bahnen(): Ebenen {
  const w = 800, h = 350, ox = -800, oy = -250, b = new Bild(w, h).fuelle((i, j) => {
    const x = i * 2 + ox, y = j * 2 + oy, d = Math.hypot(x, y), win = Math.atan2(y, x);
    let k = 0;
    for (const [m, breit, stark] of BAHNEN) {
      const u = Math.atan2(Math.sin(win - m), Math.cos(win - m)) / breit;
      if (Math.abs(u) < 1.6) k += stark * Math.exp(-((u / 0.8) ** 4)) * (0.55 + 0.75 * glatt(0.32, 0.7, fbm(u * 2.6 + m * 9 + 40, 3, 3, 33)));
    }
    const aus = glatt(R * 0.75, R * 2.2, d) * Math.exp(-((d / 600) ** 2)) * glatt(-248, -190, y) * glatt(446, 350, y) * glatt(796, 640, Math.abs(x)), a = klemme(k * aus * (0.65 + 0.7 * fbm(x / 80 + 20, y / 60, 3, 77)));
    return a > 0.003 ? [1, 1, 1, a] : null;
  });
  return { farbe: b, fx: -ox / 2, fy: -oy / 2 };
}

/** Ferner See im Dunst unter dem Herzen: waagerechte helle Züge, werden addiert. Fußpunkt ist die Mitte der Wasserfläche. */
function fernsee(): Ebenen {
  const w = 760, h = 40, b = new Bild(w, h), r = zufall(77);
  for (let i = 0; i < 620; i++) {
    const t = r(), g = r() + r() + r() - 1.5, x = w / 2 + g * (170 + 80 * t), nah = Math.exp(-(((x - w / 2) / 90) ** 2));
    strich(b, x, 5 + t * 30, 0, (8 + 26 * r()) * (0.5 + t), 0.5 + 1.1 * t * r(), [1, 1, 1], (0.1 + 0.5 * nah) * r(), i, { form: 1, var: 0 });
  }
  return { farbe: b, fx: w / 2, fy: h / 2 };
}

/** Glanzbahn auf dem Fluss: flache Striche, vorn breiter und weiter auseinander; oben am Ufer schmal. Liegt über dem Wasser. */
function glanzbahn(): Ebenen {
  const w = 520, h = 376, b = new Bild(w, h), r = zufall(303);
  for (let i = 0; i < 330; i++) {
    const t = r() ** 1.25, breit = 50 + 120 * t, g = (r() + r() + r() - 1.5) / 1.5, x = w / 2 + g * breit * 1.35, y = 6 + t * (h - 14), a = Math.exp(-g * g * 2.4) * (1 - 0.5 * t) * glatt(h - 4, h - 70, y);
    strich(b, x, y, 0, (4 + 24 * t) * (0.4 + r()), 0.6 + 1.7 * t * r(), [1, 1, 1], a * (0.35 + 0.55 * r()), i, { form: 1, var: 0 });
  }
  return { farbe: b, fx: w / 2, fy: 0 };
}

/** Gebrochene Bahn: Licht tritt aus einer Kristallspitze und fächert sich in Grün, Eis und Rosa auf. Halber Maßstab, volle Farbe. */
type Bruch = readonly [dx: number, breit: number, stark: number, seed: number];
const BRUCH: Bruch[] = [[298, 84, 0.55, 5], [-190, 58, 0.45, 8], [120, 66, 0.4, 14]];

function bruchbahn([dx, breit, stark, seed]: Bruch): Ebenen {
  const hoch = 522, w = Math.abs(dx) / 2 + 130, h = hoch / 2 + 10, links = Math.min(0, dx) / 2 - 65, l = Math.hypot(dx, hoch), ux = dx / l, uy = hoch / l, b = new Bild(w, h).fuelle((i, j) => {
    const x = (i + links) * 2, y = j * 2, t = (x * ux + y * uy) / l, br = mix(7, breit, t), q = (-x * uy + y * ux) / br;
    if (t < 0 || t > 1.05 || Math.abs(q) > 1.3) return null;
    const streif = 0.55 + 0.75 * glatt(0.35, 0.7, fbm(q * 3.4 + seed, 1, 3, seed)), a = Math.exp(-((q / 0.72) ** 4)) * streif * glatt(0, 0.05, t) * (1 - glatt(0.8, 1.02, t)) * (1 - 0.35 * t) * stark * (0.72 + 0.5 * fbm(x / 60, y / 50, 3, seed + 5));
    const f = mix3(mix3(LICHT.hell, [LICHT.gruen[0] * 0.6, LICHT.gruen[1], LICHT.gruen[2] * 0.85], klemme(-q * 1.7 - 0.2) * 0.85), [LICHT.rosa[0], LICHT.rosa[1] * 0.76, LICHT.rosa[2] * 0.96], klemme(q * 1.7 - 0.2) * 0.75);
    return a > 0.003 ? [f[0], f[1], f[2], klemme(a)] : null;
  });
  return { farbe: b, fx: -links, fy: 0 };
}

const halb = { masstab: HALB };
export const herzteile: Stueck[] = [
  ruhend('herz', herz), ruhend('herz-sockel', sockel, halb), ruhend('herz-hof', hof, { masstab: HALB / 2 }), ruhend('herz-bahnen', () => halbiert(bahnen()), { masstab: HALB / 2 }), ruhend('fernsee', fernsee), ruhend('glanzbahn', glanzbahn),
  ...BRUCH.map((q, i) => ruhend(`bruchbahn-${i + 1}`, () => bruchbahn(q), halb)),
];
