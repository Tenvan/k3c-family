// Lava auf dem Weg: eine geborstene Rinne quer über das Pflaster, genau so breit wie die Schadenszone der Simulation (8 Units). Zwei Stücke:
// `lava-weg` liegt vor den Figuren auf dem Weg, `lava-ufer` läuft über die Kaimauer in den Fluss. Zeichnen: world/painted/lava.rs.
import { Bild, fbm, glatt, klemme, MASSSTAB, mix, mix3, rausch, strich, zufall, type Ebenen, type RGB, type Stueck } from '../../core';
import { bewegt, GEH, GL, glut, HEISS, ruhend, STOFF } from './common';
import { schein } from './glow';
import { block, fels, fleckig, quader } from './masonry';
import { niete } from './iron';
import { Blech, type P2 } from './sheet';
import { alsKoerper } from './strokes';

/** Breite der Zone in Units (Biom `ironhold`, `lava.widthUnits`) und in Punkten: Die glühende Fläche reicht genau so weit. */
export const ZONE_UNITS = 8;
export const ZONE = ZONE_UNITS * MASSSTAB;
/** Rand um die Fläche für Schein und Spritzer. */
export const RAND = 30;
const B = Math.ceil(ZONE) + RAND * 2, MITTE = B / 2, L = MITTE - ZONE / 2, R = MITTE + ZONE / 2;
const DUNKEL: RGB = [0.1, 0.065, 0.075];

/** Seitenkanten der glühenden Fläche in der Bildzeile y (Punkte ab Gehlinie): unruhig, aber nie weiter als 3 Punkte (0,07 Units) neben der Zone. */
const kanten = (y: number): P2 => [L + (rausch(y / 7 + 9, 3, 3) - 0.5) * 6, R + (rausch(y / 7 + 40, 5, 3) - 0.5) * 6];
/** Deckung der Fläche an der Stelle x zwischen den Kanten. */
const deckt = (x: number, [l, r]: P2): number => klemme(x + 1 - l) * klemme(r - x);

/** Helligkeit der Fläche: heiße Adern zwischen treibenden Schollen; `p` = Umlauf 0 … 1, je Lage um ganze Muster verschoben. */
function hitze(x: number, y: number, p: number): number {
  const a = rausch(y / 9 - p * 4 + 40, x / 34 + 0.6 * fbm(x / 60, y / 14, 2, 4), 21, 4), wx = x + (fbm(x / 40, y / 12, 2, 5) - 0.5) * 30, wy = y + (fbm(x / 30, y / 16, 2, 6) - 0.5) * 12;
  const ader = 1 - Math.abs(fbm(wx / 38, wy / 11, 3, 7) - 0.5) * 5.5;
  return 0.5 + 0.34 * ader + (a - 0.5) * 0.16 + 0.07 * Math.sin(p * Math.PI * 2 + x / 40);
}

/** Schollen treiben auf der Stelle, atmen in der Helligkeit und kippen nicht: Lage je Seed fest, Fuge glüht. */
function schollen(z: Bild, [y0, y1]: P2, p: number, seed: number): void {
  const r = zufall(seed);
  for (let i = 0; i < 46; i++) {
    const u = (r() + p) % 1, y = mix(y0 + 3, y1 - 3, (i * 0.618) % 1), t = (y - y0) / (y1 - y0), x = L + 12 + r() * (ZONE - 24) + (u - 0.5) * 16, l = (5 + 16 * r()) * (0.6 + t), b = (1 + 2.2 * r()) * (0.6 + t), a = Math.sin(Math.PI * u) ** 0.5;
    if (x - l < L + 3 || x + l > R - 3) continue;
    strich(z, x, y + b * 0.8, 0, l * 1.04, b * 0.9, glut(0.92), 0.8 * a, i, { form: 1 });
    strich(z, x, y, 0, l, b, mix3(DUNKEL, glut(0.24), r() * 0.6), 0.94 * a, i + 60, { form: 1 });
  }
}

/** Blasen, die aufsteigen und zerplatzen. */
function blasen(z: Bild, [y0, y1]: P2, p: number): void {
  const r = zufall(77);
  for (let i = 0; i < 12; i++) {
    const u = (r() + p) % 1, x = L + 20 + r() * (ZONE - 40), y = mix(y0 + 6, y1 - 4, r()), s = 2.2 + r() * 3;
    if (u < 0.7) strich(z, x, y - s * 0.4, 0, s * (0.4 + u), s * 0.6 * (0.4 + u), glut(0.96), 0.9, i, { form: 2, var: 0 });
    else for (const k of [-1, 0, 1]) strich(z, x + k * (u - 0.7) * 26, y - 3 - (u - 0.7) * 34 * (1 - k * k * 0.4), 1.57 + k * 0.6, 2.4, 1, glut(0.9), (1 - u) * 3.3, i, { form: 2, var: 0 });
  }
}

/** Die Fläche auf dem Weg: innen heiß, zu den Seiten erkaltet sie zu Kruste mit glühenden Rissen, hinten begrenzt von der Kante des Wegs. */
const flaeche = (z: Bild, [y0, y1]: P2, p: number): void => {
  z.fuelle((x, y) => {
    if (y < y0 || y > y1) return null;
    const k = kanten(y - 66), a = deckt(x, k), t = (y - y0) / (y1 - y0), nah = Math.min(x - k[0], k[1] - x) + (fbm(x / 18, y / 9, 2, 15) - 0.5) * 34, kalt = glatt(46, 2, nah);
    if (a <= 0) return null;
    const riss = glatt(0.09, 0.0, Math.abs(fbm(x / 15, y / 7, 3, 16) - 0.5)), kruste = 0.2 + 0.62 * riss + 0.05 * Math.sin(p * Math.PI * 2 + x / 9), h = hitze(x, y, p) + 0.08 * (1 - t);
    return [...glut(mix(h, kruste, 0.85 * kalt)), a * klemme(y - y0 + 0.5)];
  });
};

const WEG: P2 = [594, 646];
/** Streifen auf dem Weg, Fuß = Gehlinie, Mitte = Mitte der Zone. */
function weg(i: number, n: number): Ebenen {
  const y0 = 560, z = new Bild(B, 92), p = i / n, lage: P2 = [WEG[0] - y0, WEG[1] - y0], g = new Bild(B, 92);
  flaeche(z, lage, p);
  schollen(z, lage, p, 11);
  blasen(z, lage, p);
  schein(g, MITTE, 58, [MITTE, 44], GL, 0.3);
  for (const k of [0.2, 0.5, 0.8]) schein(g, mix(L, R, k), 52, [90, 40], HEISS, 0.16);
  return { farbe: z, glut: g, fx: MITTE, fy: GEH - y0 };
}

/** Ströme über die Mauer: Mitte 0 … 1 der Zone, halbe Breite oben, wie weit sie reichen (1 = bis ins Wasser). */
const STROEME = [[0.035, 8, 0.8], [0.13, 17, 1], [0.235, 7, 0.55], [0.33, 24, 1], [0.45, 9, 0.75], [0.555, 19, 1], [0.655, 6, 0.5], [0.76, 26, 1], [0.875, 9, 0.7], [0.955, 13, 1]] as const;

/** Verkohlte Mauer hinter den Strömen: Fugen und Risse glimmen, oben heller vom Überlauf. */
function mauergrund(x: number, y: number, u: number): RGB {
  const lage = Math.floor((y + 3) / 19), fuge = Math.min(Math.abs(((y + 3) / 19) % 1) * 19, Math.abs((((x + lage * 31) / 47) % 1) * 47)), glimm = glatt(3.2, 0, fuge + (fbm(x / 6, y / 6, 2, 18) - 0.5) * 2) * (0.35 + 0.65 * fbm(x / 40, y / 30, 2, 19));
  return mix3(mix3([0.075, 0.06, 0.07], [0.17, 0.09, 0.075], fbm(x / 9, y / 6, 3, 17)), glut(0.62 - 0.2 * u), klemme(glimm * 0.9 + 0.5 * glatt(0.22, 0, u)));
}

/** Lauf über die Kaimauer: einzelne Ströme über verkohltem Stein, unten erstarren sie im Fluss zu Brocken. */
function ufer(i: number, n: number): Ebenen {
  const y0 = 636, h = 92, z = new Bild(B, h), g = new Bild(B, h), p = i / n, r = zufall(31), yo = 641 - y0, yw = 704 - y0;
  z.fuelle((x, y) => {
    if (y < yo - 3 + 5 * rausch(x / 11, 4, 14)) return null;
    const u = klemme((y - yo) / (yw - yo)), a = deckt(x, kanten(y + 10)) * klemme((yw + 3 - y) / 2);
    if (a <= 0) return null;
    let heiss = 0;
    for (const [k, [m, b, l]] of STROEME.entries()) {
      const mitte = L + m * ZONE + (rausch(u * 2.2, k * 7, 9) - 0.5) * 16, halb = b * (1.25 - 0.55 * u) * (0.85 + 0.3 * rausch(u * 5 - p * 5 + 20, k, 10, 5)) * glatt(l + 0.06, l - 0.16, u * (l < 1 ? 1 : 0.8));
      if (halb > 0.5) heiss = Math.max(heiss, glatt(1, 0.72, Math.abs(x - mitte) / halb) * (1 - 0.35 * Math.abs(x - mitte) / halb));
    }
    const lippe = glatt(8 + 9 * rausch(x / 13, 2, 12), 1, y - yo + 2) * 0.8, wander = rausch(u * 4 - p * 4 + 12, x / 7, 5, 4), k = Math.max(heiss, lippe);
    return [...mix3(mauergrund(x, y, u), glut(0.43 + 0.37 * k + (wander - 0.5) * 0.34 - 0.1 * u), klemme(k * 1.6)), a];
  });
  for (let k = 0; k < 90; k++) {
    const u = (r() + p) % 1, x = mix(L + 12, R - 12, r());
    strich(z, x, yw + 1 + r() * 13 * u, 0, 4 + r() * 11, 1.2 + 1.8 * r(), r() < 0.5 ? DUNKEL : glut(0.86 - 0.3 * u), 0.85 * Math.sin(Math.PI * u) ** 0.5, k, { form: 1 });
  }
  brocken(z, yw);
  schein(g, MITTE, yw - 8, [MITTE, 40], GL, 0.34);
  for (const [m, b, l] of STROEME) if (l === 1) schein(g, L + m * ZONE, yw, [b * 2.2, 16], HEISS, 0.3);
  return { farbe: z, glut: g, fx: MITTE, fy: GEH - y0 };
}

/** Erstarrte Brocken an der Wasserlinie, glühend an der Unterkante. */
function brocken(z: Bild, yw: number): void {
  const r = zufall(53);
  for (let k = 0; k < 26; k++) {
    const x = mix(L + 10, R - 10, (k + r()) / 26), s = 3 + r() ** 2 * 8, y = yw - 1 + r() * 4;
    strich(z, x, y + s * 0.35, 0, s * 1.15, s * 0.5, glut(0.7), 0.9, k, { form: 2 });
    strich(z, x, y, (r() - 0.5) * 0.4, s, s * 0.55, mix3(DUNKEL, [0.2, 0.13, 0.12], r()), 1, k + 40, { form: 2 });
    strich(z, x - s * 0.2, y - s * 0.25, 0, s * 0.5, s * 0.14, [0.42, 0.26, 0.2], 0.7, k + 80, { form: 1 });
  }
}

const RUSS = (seed: number) => fleckig([0.26, 0.25, 0.27], [0.1, 0.09, 0.1], 0.9, seed, 12, 8);

/** Einfassung auf dem Weg: geborstene, geschwärzte Randsteine und ein Warnpfosten. Innenkante bei x = 0, links davon. */
function rand(): Ebenen {
  const seed = 41, b = new Blech({ x: -92, y: 540, w: 96, h: 110 }), r = zufall(seed);
  for (const [y0, y1, w] of [[594, 602, 14], [601, 612, 18], [611, 626, 24], [625, 647, 31]]) {
    b.form(quader(-w - r() * 6, y0, r() * 5 - 2, y1, seed + y0, 4.5), { f: RUSS(seed), rund: 3, ao: 0.6, aoR: 4, win: 0 }).neige(0.2, -0.4, 0.4);
  }
  for (let k = 0; k < 9; k++) fels(b, -20 - r() * 60, 606 + r() * 34, 2 + r() ** 2 * 7, seed * 9 + k);
  // Pfosten mit gelb-schwarzem Band: das Zeichen, das man aus der Entfernung liest
  b.form([[-48, 628], [-46, 552], [-34, 552], [-32, 628]], { f: fleckig(STOFF.eisen, STOFF.rost, 0.6, seed, 9, 20), rund: 5, ao: 0.6, aoR: 6, glanz: 0.5, win: 1.57 });
  b.form(block(-54, 620, -26, 632, seed, 2), { f: STOFF.steinD, rund: 4, ao: 0.6 });
  for (let k = 0; k < 4; k++) b.form([[-47, 566 + k * 8], [-33, 560 + k * 8], [-33, 566 + k * 8], [-47, 572 + k * 8]], { f: k % 2 ? [0.08, 0.08, 0.09] : [0.95, 0.66, 0.16], rund: 1, ao: 0, nur: true, win: -0.4 });
  niete(b, -40, 556, 3.4);
  return alsKoerper(b, [0, GEH], { l: 5, b: 1.4, abstand: 2.8, rau: 0.6, seed });
}

/** Dasselbe an der Kaimauer: verbrannte Quader bis zum Wasser. */
function mauer(): Ebenen {
  const seed = 57, b = new Blech({ x: -44, y: 638, w: 48, h: 72 }), r = zufall(seed);
  for (let y = 642, k = 0; y < 698; k++) {
    const hoch = 14 + r() * 7;
    b.form(quader(-18 - r() * 18, y, r() * 5 - 2, Math.min(703, y + hoch) - 1, seed + k * 7, 2.6), { f: RUSS(seed), rund: 3, ao: 0.6, aoR: 4, win: 0 });
    y += hoch;
  }
  return alsKoerper(b, [0, GEH], { l: 5, b: 1.4, abstand: 2.8, rau: 0.6, seed });
}

export const lava: Stueck[] = [bewegt('lava-weg', 8, 6, weg), bewegt('lava-ufer', 8, 7, ufer), ruhend('lava-rand', rand), ruhend('lava-mauer', mauer)];
