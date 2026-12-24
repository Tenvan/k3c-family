// Dunkle Rahmenformen ganz vorn, Art „vorn“: Träger und Ketten hängen oben ins Bild, unten stehen Zahnrad, Geländer und Trümmer.
import { glied, halm, weich, zufall, type Ebenen, type RGB, type Stueck } from '../../core';
import { familie, HALB } from './common';
import { gitter, kette, niete, zahnrad } from './iron';
import { block } from './masonry';
import { Blech } from './sheet';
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

const rad = () => umriss([-260, -290, 520, 296], (b) => {
  zahnrad(b, -30, -50, 200, 18, 0.12, 5, EISEN);
  b.form(block(20, -92, 240, 20, 7, 6), { f: STEIN, rund: 14 });
}, [[-160, 90, 180, 24], [190, 60, 120, 18]]);

const gelaender = () => umriss([-330, -330, 660, 336], (b) => {
  for (const [x, h, n] of [[250, 270, -10], [156, 202, 16], [60, 146, -26]]) {
    b.form(glied([[x, 10, 11], [x + n * 0.5, -h * 0.6, 10], [x + n, -h, 9]]), { f: EISEN, rund: 9 });
    b.form(glied([[x + n, -h, 13], [x + n * 1.05, -h - 16, 4]], 4), { f: EISEN, rund: 8 });
    niete(b, x + n, -h + 16, 5);
  }
  b.form(glied([[300, -262, 8], [154, -234, 8], [44, -172, 7], [-6, -90, 5]]), { f: EISEN, rund: 7 });
  kette(b, [[44, -168], [-56, -64], [-186, -34], [-310, -4]], 17);
  b.form(block(-160, -36, 20, 20, 9, 5), { f: STEIN, rund: 12 });
}, [[-190, 120, 100, 34], [190, 100, 210, 28]]);

const truemmer = () => umriss([-280, -150, 560, 156], (b) => {
  b.form(block(-170, -60, 0, 20, 8, 5), { f: STEIN, rund: 12 });
  b.form(block(-40, -96, 110, 20, 11, 6), { f: STEIN, rund: 12 });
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
