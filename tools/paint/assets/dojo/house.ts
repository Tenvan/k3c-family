// Ninja-Dojo von Sengoku: niedriges Reetdachhaus mit durchleuchteter Papierwand, Schwertständer davor und kleiner Schmiede am rechten Ende.
// Halle und Schmiede stehen ineinander, damit der Bau höchstens 8 Units breit ist und zwischen zwei Mauern je Seite Platz findet.
import { fbm, glied, kurve, zufall, type Gl, type Pt } from '../../core';
import { rohr, standarte, steinlampe } from '../houses-sengoku/goods';
import { abschluss } from '../houses-sengoku/home';
import { fachwand } from '../houses-sengoku/parts';
import { BAMBUS, BAMBUS_ALT, FELS, INDIGO, LACK, PAPIER, ton, ZEDER } from '../houses-sengoku/stuffs';
import { Haus } from '../houses/sheet';
import { balken } from '../houses/timber';
import { DUNKEL, stimme } from '../shared/build/materials';
import { schleifstein, schmiede, uebungspfahl } from './forge';
import { staender } from './rack';
import { first, reetdach, TRAUFE, VERANDA, W, X } from './roof';

/** Bambus hinter dem Haus: Halme mit hängendem Laub. */
function bambushain(h: Haus, x0: number, x1: number, n: number, hoch: number, seed: number): void {
  const r = zufall(seed), spitzen: [number, number, number][] = [];
  for (let i = 0; i < n; i++) {
    const x = x0 + ((x1 - x0) * (i + 0.3 + r() * 0.4)) / n, l = hoch * (0.74 + r() * 0.3), nx = (r() - 0.35) * 20;
    rohr(h, x, 4, x + nx, -l, 2.3 + r() * 0.9, seed + i, i % 3 ? BAMBUS : ton('#6f8246', '#34461f', '#a9b86c'));
    for (let k = 0; k < 5; k++) spitzen.push([x + nx * (0.5 + k * 0.12) + (r() - 0.5) * 8, -l * (0.55 + k * 0.115), 0.8 + r() * 0.5]);
  }
  spitzen.sort((a, b) => a[1] - b[1]);
  for (const [x, y, g] of spitzen) for (let k = 0; k < 13; k++) {
    const s = r() < 0.5 ? -1 : 1, a = 0.5 + r() * 0.9, l = (8 + r() * 8) * g, px = x + s * r() * 13 * g, py = y + (r() - 0.6) * 12;
    h.strich([[px, py, 0.5], [px + (s * Math.cos(a) * l) / 2, py + (Math.sin(a) * l) / 2, 1.5 * g], [px + s * Math.cos(a) * l, py + Math.sin(a) * l, 0.2]], stimme(ton('#4d7440', '#1c3524', '#a7b862'), (r() - 0.45) * 1.7), { rund: 1, ao: 0.25, aoR: 2 });
  }
}

/** Schattenriss eines knienden Kriegers dicht hinter dem Papier, Kopf 21 hoch wie beim Ninja; unten schneidet die Wandkante ihn ab. Er hält sein neues Schwert prüfend vor sich. */
function kniender(h: Haus, x: number, y: number, kante: number): void {
  const k = 1.46, P = (p: Pt[]): Pt[] => p.map(([a, c, e]) => [x + a * k, Math.min(kante, y + c * k), e]), L = (p: Gl[]): Gl[] => p.map(([a, c, w]) => [x + a * k, y + c * k, w * k]);
  const riss = (p: [number, number][]) => h.form(p, { f: [0.1, 0.04, 0.03], rund: 1, ao: 0, a: 0.97 }).leuchte([0.09, 0.03, 0.012]);
  // Rumpf sitzt auf den Fersen, Knie nach vorn
  riss(kurve(P([[-17, 0, 1], [-18, -6], [-13, -12], [-11, -16], [-12, -24], [-10.6, -30], [-5, -34], [-3, -37], [3.4, -37], [5, -33.6], [9.4, -29.6], [8.4, -20], [10, -13], [20, -10], [25, -4], [24, 0, 1]]), true, 5));
  riss(glied(L([[0, -33, 3.7], [0.4, -39, 3.4]]), 3));
  // Kopf im Profil: Stirn, Nase, Kinn; hinten der hochgebundene Zopf
  riss(kurve(P([[-6, -41], [-6.6, -46.5], [-2.4, -51], [3.2, -50.6], [6, -47.6], [6.2, -45.4], [8, -43, 1], [6.2, -42.2], [6, -39], [3.4, -36.8], [-1, -37]]), true, 5));
  riss(glied(L([[-3.4, -50, 1.3], [-6.6, -52.6, 1.7], [-10.4, -50, 0.5]]), 4));
  // Beide Hände am Griff, die Klinge steigt schräg vor dem Gesicht auf
  riss(glied(L([[3, -29, 3], [10, -25.5, 2.6], [17, -28.4, 2.1]]), 4));
  riss(glied(L([[15, -24, 1.3], [20.8, -32.4, 1.3]]), 3));
  riss(glied(L([[18.9, -33, 0.8], [23.1, -30.6, 0.8]]), 3));
  riss(glied(L([[21, -32.6, 1.05], [26.2, -39, 1.05], [30, -45.4, 0.9], [32, -52, 0.15]]), 5));
}

/** Schiebewand aus Papier, tief bernsteinfarben durchleuchtet; Schatten liegen hinter dem Gitter. */
function lichtwand(h: Haus, x0: number, x1: number, y: number, hoch: number, n: number): void {
  const w = (x1 - x0) / n, lampe: [number, number] = [x0 + (x1 - x0) * 0.36, y - hoch * 0.5];
  h.form([[x0, y], [x0, y - hoch], [x1, y - hoch], [x1, y]], { f: (a, c) => { const v = 0.5 + 0.2 * fbm(a / 7, c / 9, 2, 5); return [v, v * 0.68, v * 0.36]; }, rund: 1, ao: 0.4, aoR: 3, lk: 0.8, win: 0 });
  h.leuchte((a, c) => { const d = Math.hypot((a - lampe[0]) / 74, (c - lampe[1]) / 44), v = 0.3 + 0.62 * Math.exp(-(d ** 1.7)) - 0.1 * fbm(a / 9, c / 12, 2, 7); return [v, v * (0.42 + 0.26 * Math.exp(-d)), v * (0.1 + 0.16 * Math.exp(-d * 1.4))]; });
  kniender(h, x0 + 20, y + 30, y);
  for (let i = 0; i < n; i++) {
    const a = x0 + w * i, holz = stimme(LACK, 0.1);
    for (let k = 1; k < 4; k++) h.strich([[a + (w * k) / 4, y, 0.6], [a + (w * k) / 4, y - hoch, 0.6]], holz);
    for (let k = 1; k < 6; k++) h.strich([[a, y - (hoch * k) / 6, 0.6], [a + w, y - (hoch * k) / 6, 0.6]], holz);
    for (const q of [a + 1.2, a + w - 1.2]) balken(h, [q, y, q, y - hoch], 1.5, 20 + i * 2 + q, LACK);
  }
  for (const v of [0, hoch]) balken(h, [x0 - 2, y - v, x1 + 2, y - v], 2, 30 + v, LACK);
}

/** Türvorhang mit eigenem Zeichen: Mondsichel und Klinge. */
function mondvorhang(h: Haus, x0: number, x1: number, y: number, hoch: number): void {
  const n = 3, w = (x1 - x0) / n, m = (x0 + x1) / 2, c = y + hoch * 0.56, weiss = stimme(PAPIER, 0.3);
  for (let i = 0; i < n; i++) { const a = x0 + w * i; h.form(kurve([[a + 0.3, y, 1], [a + w - 0.3, y, 1], [a + w - 0.6, y + hoch, 1], [a + 0.8, y + hoch - (i % 2), 1]], true, 3), { f: (p, q) => stimme(INDIGO, Math.sin((p - a) * 0.6 + i) * 0.4 - 0.25 + (q > y + hoch - 2.6 ? 0.6 : 0)), rund: 3, ao: 0.5, aoR: 3 }); }
  h.form(kurve([[m + 5, c - 9.5, 1], [m - 4, c - 8], [m - 9, c], [m - 4, c + 8], [m + 5, c + 9.5, 1], [m + 0.5, c + 5], [m - 1.5, c], [m + 0.5, c - 5]], true, 5), { f: weiss, rund: 1, ao: 0 });
  balken(h, [x0 - 4, y - 1, x1 + 4, y - 1], 1.7, 170, BAMBUS_ALT);
}

/** Das fertige Haus mit leerem Ständer. */
export function dojo(): Haus {
  const h = new Haus(356, 224), y = VERANDA;
  bambushain(h, -157, -110, 6, 204, 21);
  bambushain(h, 38, 84, 4, 190, 24);
  standarte(h, 158, 3, 146, 74, 8, 40, INDIGO);
  // Halle mit durchleuchteter Papierwand
  fachwand(h, 4, { x0: X - W, x1: X + W, oben: TRAUFE + 6, unten: y, n: 1, seed: 11, dick: 3 });
  lichtwand(h, X - W + 7, X + W - 46, y - 3, 63, 3);
  h.form([[X + W - 38, y], [X + W - 38, y - 64], [X + W - 5, y - 64], [X + W - 5, y]], { f: DUNKEL, rund: 1, lk: 0.6, ao: 0.4, aoR: 3 }).leuchte((a, c) => { const v = 0.55 * Math.exp(-(((a - X - W + 24) / 20) ** 2) - ((c - y + 22) / 30) ** 2); return [v, v * 0.55, v * 0.22]; });
  for (const q of [X + W - 41, X + W - 3]) balken(h, [q, y, q, TRAUFE + 8], 2.6, 14 + q, LACK);
  mondvorhang(h, X + W - 38, X + W - 6, y - 64, 31);
  // Veranda auf Steinen; das Licht der Wand liegt auf den Bohlen
  h.form([[X - W - 6, 4], [X - W - 6, y + 2], [X + W + 6, y + 2], [X + W + 6, 4]], { f: DUNKEL, rund: 2, lk: 0.4 });
  for (let x = X - W, i = 0; x <= X + W; x += 31, i++) { h.form(kurve([[x - 7, 5], [x - 6, -2], [x, -5], [x + 6, -2], [x + 7, 5]], true, 4), { f: stimme(FELS, (i % 3) * 0.3 - 0.3), rund: 3, ao: 0.5, aoR: 3 }); balken(h, [x, -3, x, y], 2.6, 50 + i, ZEDER); }
  h.form([[X - W - 9, y + 4.5], [X - W - 7, y - 3], [X + W + 7, y - 3], [X + W + 9, y + 4.5]], { f: (a, c) => stimme(ZEDER, 0.25 + (fbm(a / 16, c, 2, 3) - 0.5) * 1.2), rund: 1.6, ao: 0.5, aoR: 4, win: 0 }).neige(0, -0.3).leuchte((a) => { const v = 0.3 * Math.exp(-(((a + 74) / 74) ** 2)); return [v, v * 0.5, v * 0.16]; });
  for (const q of [-1, 1]) balken(h, [X + q * (W + 5), y, X + q * (W + 5), TRAUFE + 12], 3.2, 60 + q, LACK);
  schmiede(h);
  reetdach(h);
  first(h);
  // Vor dem Haus
  h.form(kurve([[X + W - 44, 5, 1], [X + W - 40, -4], [X + W - 22, -6], [X + W - 3, -4], [X + W + 1, 5, 1]], true, 5), { f: (a, c) => stimme(FELS, 0.2 + (fbm(a / 6, c / 3, 2, 8) - 0.5) * 1.2), rund: 4, ao: 0.6, aoR: 4 });
  staender(h);
  schleifstein(h, 156, 5, 14);
  uebungspfahl(h, -168, 4, 60);
  steinlampe(h, -146, 5, 40, 90);
  h.licht(-78, -36, 130, 0.42, undefined, [1, 0.56, 0.2]);
  abschluss(h, 2, { gras: [-172, 170], seed: 95 });
  return h;
}
