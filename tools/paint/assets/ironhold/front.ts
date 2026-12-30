// Dunkle Rahmenformen ganz vorn, Art „vorn“: Träger und Ketten hängen oben ins Bild, unten stehen Zahnrad, Geländer und Trümmer.
import { glied, halm, weich, zufall, type Ebenen, type RGB, type Stueck } from '../../core';
import { familie, HALB } from './common';
import { gitter, kette, niete, zahnrad } from './iron';
import { Blech, type P2 } from './sheet';
import { alsTon } from './strokes';

const EISEN: RGB = [0.4, 0.43, 0.48], STEIN: RGB = [0.35, 0.36, 0.39];
/** Halme davor: Mitte, halbe Breite, Höhe, Zahl. */
type Halme = readonly (readonly [number, number, number, number])[];

/** Formenblatt als dunkler Umriss mit wenig Zeichnung, unscharf; (0, 0) ist der Fußpunkt. */
function umriss([x, y, w, h]: readonly [number, number, number, number], male: (b: Blech) => void, gras: Halme = []): Ebenen {
  const S = 0.5, b = new Blech({ x, y, w, h, S }), r = zufall(90 + w);
  male(b);
  const t = alsTon(b, (q) => {
    const v = (0.16 + 0.5 * q.hell + 0.4 * Math.max(0, -q.ny)) * (0.4 + 0.6 * q.lk);
    return [v, v, v];
  }, { l: 6, b: 1.4, abstand: 3, rau: 0.5, seed: 9, zuwachs: true });
  for (const [m, br, hoch, n] of gras) for (let i = 0; i < n; i++) {
    const s = r() * 2 - 1, hh = hoch * (0.4 + r() * 0.6) * (1 - s * s * 0.4) * S, k = 0.2 + r() * 0.25;
    halm(t, (m + s * br - x) * S, (4 - y) * S, hh, (r() - 0.45) * hh * 0.8, (1.6 + r() * 2.2) * S, (u) => [k * u, k * u, k * u]);
  }
  return { farbe: weich(t, 1), fx: -x * S, fy: -y * S };
}

/**
 * Gestürzte Steine als Haufen: Mitte, halbe Breite, Höhe. Er läuft zu den Seiten aus; eine stehende Mauer stünde im
 * geteilten Bild als Rechteck mit harten Kanten am unteren Rand.
 */
function haufen(b: Blech, mx: number, breit: number, hoch: number, seed: number): void {
  const r = zufall(seed);
  for (const [n, lage] of [[5, 0.62], [7, 0.12]]) for (let i = 0; i < n; i++) {
    const s = ((i + 0.5) / n) * 2 - 1 + (r() - 0.5) * 0.16, x = mx + s * breit * (lage > 0.3 ? 0.62 : 1), y = 6 - hoch * lage * (1 - s * s * 0.6);
    const g = hoch * (0.44 - 0.2 * Math.abs(s)) * (0.85 + r() * 0.3), dreh = (r() - 0.5) * 0.9 + s * 0.5;
    b.form(brocken(x, y - g * 0.4, g * 1.25, g, dreh, r), { f: STEIN, rund: 12 });
  }
}

/** Kantiger Stein: sechs ungleiche Ecken um die Mitte. */
function brocken(x: number, y: number, a: number, h: number, dreh: number, r: () => number): P2[] {
  const c = Math.cos(dreh), s = Math.sin(dreh);
  return [[-1, -0.35], [-0.6, -0.95], [0.5, -1], [1, -0.3], [0.85, 0.8], [-0.8, 0.9]].map(([u, v]) => {
    const p = u * a * (0.85 + r() * 0.25), q = v * h * (0.85 + r() * 0.25);
    return [x + p * c - q * s, y + p * s + q * c];
  });
}

const rad = () => umriss([-260, -290, 520, 296], (b) => {
  zahnrad(b, -30, -50, 200, 18, 0.12, 5, EISEN);
  haufen(b, 95, 125, 96, 7);
}, [[-160, 90, 180, 24], [190, 60, 120, 18]]);

const gelaender = () => umriss([-330, -330, 660, 336], (b) => {
  for (const [x, h, n] of [[250, 270, -10], [156, 202, 16], [60, 146, -26]]) {
    b.form(glied([[x, 10, 11], [x + n * 0.5, -h * 0.6, 10], [x + n, -h, 9]]), { f: EISEN, rund: 9 });
    b.form(glied([[x + n, -h, 13], [x + n * 1.05, -h - 16, 4]], 4), { f: EISEN, rund: 8 });
    niete(b, x + n, -h + 16, 5);
  }
  b.form(glied([[300, -262, 8], [154, -234, 8], [44, -172, 7], [-6, -90, 5]]), { f: EISEN, rund: 7 });
  kette(b, [[44, -168], [-56, -64], [-186, -34], [-310, -4]], 17);
  haufen(b, -70, 120, 48, 9);
}, [[-190, 120, 100, 34], [190, 100, 210, 28]]);

const truemmer = () => umriss([-280, -150, 560, 156], (b) => {
  haufen(b, -10, 200, 100, 11);
  b.form(glied([[-230, 6, 9], [-40, -104, 9], [150, -128, 8]]), { f: EISEN, rund: 8 });
}, [[-200, 70, 110, 30], [170, 90, 130, 34]]);

/** Oben: schräger Träger mit Kette. (0, 0) = Oberkante des Bilds. */
const traeger = () => umriss([-420, -20, 840, 240], (b) => {
  // Läuft zu beiden Enden in den Bildrand aus, sonst hinge das Ende frei in der Luft
  b.form([[-410, -30], [410, -30], [300, 14], [250, 24], [-190, 16], [-250, 6]], { f: EISEN, rund: 10, win: 0 });
  for (let x = -230; x < 300; x += 58) niete(b, x, 2 + x * 0.015, 6);
  kette(b, [[290, 10], [205, 62], [90, 70], [-20, 12]], 25);
  kette(b, [[210, 40], [214, 120], [208, 196]], 20);
});
const ketten = () => umriss([-190, -20, 380, 330], (b) => {
  kette(b, [[-150, -20], [-60, 96], [50, 112], [160, -20]], 24);
  kette(b, [[70, -20], [76, 130], [70, 270]], 20);
});
const mastkopf = () => umriss([-90, -20, 180, 330], (b) => {
  gitter(b, 0, 84, [250, -40], 7);
  kette(b, [[0, 230], [4, 260], [0, 300]], 15);
});

const halb = { masstab: HALB };
export const vorn: Stueck[] = [...familie('vorn-unten', [rad, gelaender, truemmer], (f) => f(), halb), ...familie('vorn-oben', [traeger, ketten, mastkopf], (f) => f(), halb)];
