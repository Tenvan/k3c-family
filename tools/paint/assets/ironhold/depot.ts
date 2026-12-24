// Lager am Weg, ein Ort je Galerie: Platten und Barren, Zahnräder, Fässer mit Kohle, ein Drehkran mit Last.
import { glied, mix3, zufall, type Ebenen, type RGB, type Stueck } from '../../core';
import { familie, STOFF } from './common';
import { teil } from './forge';
import { kette, niete, zahnrad } from './iron';
import { block, fels, fleckig, kiste } from './masonry';
import type { Blech } from './sheet';

const { eisen: EI, eisenD: ED, rost: RO } = STOFF, HOLZ: RGB = [0.36, 0.25, 0.17], HOLZ_D: RGB = [0.2, 0.14, 0.11];

/** Stapel aus Eisenplatten und Barren. */
function platten(b: Blech): void {
  const r = zufall(12);
  for (let i = 0; i < 6; i++) {
    const y = -i * 7, k = (r() - 0.5) * 14, w = 52 - i * 2 + r() * 8;
    b.form([[k - w, y], [k + w, y], [k + w + 5, y - 6], [k - w + 6, y - 6.5]], { f: fleckig(mix3(EI, ED, r()), RO, 0.7, i, 18, 6), rund: 2, ao: 0.7, aoR: 4, glanz: 0.6, win: 0 }).neige(0, -0.2, 0.2);
  }
  for (const [x, y] of [[-24, -42], [2, -43], [26, -42], [-10, -52], [15, -53]]) b.form([[x - 12, y], [x + 12, y], [x + 9, y - 9], [x - 9, y - 9]], { f: fleckig(EI, RO, 0.4, x + 40, 8, 6), rund: 2.4, ao: 0.7, aoR: 3, glanz: 1, win: 0 });
}

/** Zahnrad, halb im Pflaster versunken, dahinter ein kleineres. */
function raeder(b: Blech): void {
  zahnrad(b, 34, -70, 34, 12, 0.3, 9, ED);
  zahnrad(b, -14, -44, 52, 16, 0.12, 5);
}

/** Ein stehendes Fass mit drei Reifen; Fuß bei (x, y). */
function fass(b: Blech, x: number, y: number, s: number, seed: number): void {
  const rand = (v: number): number => (17 + 4.5 * Math.sin(Math.PI * v)) * s, h = 50 * s;
  for (let k = 0; k < 5; k++) {
    const seite = (v: number, u: number): [number, number] => [x + rand(v) * Math.sin(((u / 5) * 2 - 1) * 1.45), y - v * h], stufen = [0, 0.25, 0.5, 0.75, 1];
    b.form([...stufen.map((v) => seite(v, k)), ...[...stufen].reverse().map((v) => seite(v, k + 1))], { f: fleckig(HOLZ, HOLZ_D, 0.8, seed + k, 4, 26), rund: 1.6, ao: 0.4, aoR: 2, win: 1.57 }).neige((k - 2) * 0.34, 0, 0.8);
  }
  for (const v of [0.1, 0.5, 0.9]) b.form(kiste(x - rand(v) - 0.6, y - v * h - 3 * s, x + rand(v) + 0.6, y - v * h + 3 * s), { f: fleckig(EI, RO, 0.7, seed + v * 9, 9, 5), rund: 2, ao: 0.6, aoR: 3, glanz: 0.7, win: 0 });
}

/** Drei Fässer, eines voll Kohle, daneben verschüttete Brocken. */
function faesser(b: Blech): void {
  const r = zufall(23);
  fass(b, 14, -5, 0.96, 3);
  for (let i = 0; i < 9; i++) fels(b, 14 + (r() - 0.5) * 30, -54 - r() * 5, 3 + r() * 4, 60 + i);
  fass(b, -28, 0, 1.06, 9);
  fass(b, 50, 0, 0.84, 15);
  for (let i = 0; i < 12; i++) fels(b, 66 + r() * 22, -r() * 4, 1.6 + r() ** 2 * 6, 90 + i);
}

/** Drehkran: Säule auf einem Steinsockel, Ausleger mit Strebe, an der Kette ein Barren. */
function kran(b: Blech): void {
  b.form(block(-58, -20, -8, 2, 5, 4), { f: STOFF.steinD, rund: 5, ao: 0.7, aoR: 6 });
  b.form(kiste(-41, -196, -27, -18), { f: fleckig(EI, RO, 0.7, 4, 7, 40), rund: 5, ao: 0.6, aoR: 6, glanz: 0.7, win: 1.57 });
  b.form(glied([[-32, -118, 4], [30, -178, 3.6]], 3), { f: ED, rund: 3.4, ao: 0.6, aoR: 5, glanz: 0.5 });
  b.form(kiste(-46, -190, 62, -179), { f: fleckig(EI, RO, 0.6, 8, 30, 6), rund: 3.4, ao: 0.6, aoR: 6, glanz: 0.7, win: 0 });
  for (const x of [-34, -6, 22, 50]) niete(b, x, -184.5, 2.2);
  for (const y of [-150, -84, -40]) b.form(kiste(-44, y - 4, -24, y + 4), { f: EI, rund: 2.4, ao: 0.5, aoR: 3, glanz: 0.7, win: 0 });
  kette(b, [[50, -180], [51, -130], [50, -84]], 7);
  b.form([[30, -66], [70, -66], [65, -82], [35, -82]], { f: fleckig(EI, RO, 0.5, 11, 9, 6), rund: 3.4, ao: 0.6, aoR: 4, glanz: 1, win: 0 });
}

const SPIELARTEN: readonly (() => Ebenen)[] = [
  () => teil([-74, -72, 148, 78], platten, 8), () => teil([-72, -112, 148, 118], raeder, 7),
  () => teil([-60, -72, 156, 80], faesser, 9), () => teil([-66, -204, 142, 212], kran, 10),
];
export const lager: Stueck[] = familie('lager', SPIELARTEN, (f) => f());
