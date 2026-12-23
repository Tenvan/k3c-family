// Zeichen der Anzeige: Geldsack, gekreuzte Schwerter, Signalhorn und die Siegel der Schwierigkeit. Die Anzeige legt sie ohne Szenenlicht auf, darum helle Farben.
import { Blatt, fbm, glied, hash2, hex, klemme, kurve, MASSSTAB, mix3, type Ebenen, type Gl, type RGB, type Stueck } from '../../core';
import { fertig, FEIN, GOLD, GOLD_H, lage, LEDER, oval, still, stueck, type P2 } from './common';
import { schwert } from './gearIcons';
import { Glut } from './glow';
import { beutel, muenze } from './purse';

/** Eigenlicht wie bei den anderen Zeichen, damit die Farben auch in der Szene nachts stehen. */
const LICHT = 0.24;

/** Geldsack: derselbe Beutel wie am Gürtel des Königs, die Münzen schauen heraus. */
function geldsack(): Ebenen {
  const b = new Blatt(72, 82, 8, -36, -74);
  beutel(b, () => {
    for (let i = 0; i < 22; i++) { const t = i / 22, x = (hash2(i, 3) * 2 - 1) * (15 - 7 * (1 - t)), y = -58.6 + 9 * t + Math.abs(x) * 0.2; muenze(b, x, y, 5.6, 0.5 + 0.4 * hash2(i, 5), (hash2(i, 4) - 0.5) * 1.5, 0.35 + 0.65 * hash2(i, 6)); }
  });
  const e = fertig(b, FEIN);
  new Glut(e, FEIN).eigen(LICHT, [1, 0.9, 0.66]).eigenGold(0, -50, 26, 0.24);
  return e;
}

/** Zwei gekreuzte Schwerter, in der Mitte von einem roten Band gehalten. */
function schwerter(): Ebenen {
  const b = new Blatt(66, 62, 10, -33, -56);
  schwert(b, 13.4, -12, -0.76, 1.14);
  schwert(b, -13.4, -12, 0.76, 1.14);
  for (const d of [-2, 0.4]) b.strich([[-4.6, -26 + d, 1.2], [0, -24.6 + d, 1.4], [4.6, -26 + d, 1.2]], hex('#c4303a'), { ao: 0.6, aoR: 1.4 });
  b.strich([[3.6, -24, 1.3], [6.4, -18, 1.4], [5, -13, 0.6]], hex('#c4303a'), { ao: 0.5, aoR: 1.2 }).strich([[1.6, -23.6, 1.2], [1.8, -17, 1.3], [0, -12.6, 0.5]], hex('#9c2430'), { ao: 0.5, aoR: 1.2 });
  const e = fertig(b, FEIN);
  new Glut(e, FEIN).eigen(LICHT);
  return e;
}

/** Signalhorn mit Goldbeschlag und Riemen; löst an der Zahlstelle den Angriff aus. */
function horn(): Ebenen {
  const b = new Blatt(62, 60, 10, -31, -53), leib: Gl[] = [[-20.6, -36, 1.7], [-18, -22, 3.4], [-8, -10.6, 5.6], [5.6, -12.4, 8], [14, -27, 10.4]], l = lage(16.6, -31.4, 0.62);
  b.strich([[-19, -31, 1.1], [-12, -40, 1.2], [0, -41.6, 1.2], [9, -36, 1.1]], LEDER, { ao: 0.4, aoR: 1 });
  b.form(glied(leib), { f: (x, y) => mix3(mix3(hex('#f7ecd2'), hex('#c39c62'), klemme((x + 16) / -10 + 0.3)), hex('#a07a4a'), klemme((Math.sin((x - y) * 0.8) - 0.35) * 0.4 + (y + 14) / 26)), rund: 5.4, glanz: 0.7, win: (x) => 0.5 + x * 0.04 });
  b.form(kurve(l.pt([[-12, 0], [0, -4.8], [12, 0], [0, 4.8]])), { f: (x) => mix3(GOLD, GOLD_H, klemme(0.5 - (x - 16) / 18)), rund: 1.8, ao: 0.5, aoR: 1.6, glanz: 1 });
  b.form(kurve(l.pt([[-9.4, 0], [0, -3.3], [9.4, 0], [0, 3.3]])), { f: hex('#3a2418'), rund: 1.6, flach: -1, ao: 0, lk: 0.6 });
  for (const [x, y, w, r] of [[-17.4, -20.6, 1.1, 4.3], [0, -10, -0.1, 7.6]] as [number, number, number, number][]) b.strich(lage(x, y, w + 1.57).gl([[-r, 0, 1.5], [0, 0.4, 1.7], [r, 0, 1.5]]), GOLD, { glanz: 1, ao: 0.6, aoR: 1.4 });
  b.strich([[-20.8, -38, 2.4], [-20.3, -35, 2.4]], GOLD_H, { glanz: 1, ao: 0.4, aoR: 1 });
  const e = fertig(b, FEIN);
  new Glut(e, FEIN).eigen(LICHT);
  return e;
}

interface Siegel { f: RGB; tief: RGB; hell: RGB; punkte: P2[] }
const DREI: P2[] = [[0, -5.4], [-5.2, 3.6], [5.2, 3.6]], FUENF: P2[] = [[0, 0], [0, -7], [7, 0], [0, 7], [-7, 0]];
const GRADE: Record<string, Siegel> = {
  easy: { f: hex('#3fa65c'), tief: hex('#1a5434'), hell: hex('#8fe09a'), punkte: [[0, 0]] },
  normal: { f: hex('#e2a52e'), tief: hex('#8a5414'), hell: hex('#ffe08a'), punkte: [[-5, 0], [5, 0]] },
  hard: { f: hex('#cf3530'), tief: hex('#6e1420'), hell: hex('#ff9080'), punkte: DREI },
  ultra: { f: hex('#8e46c0'), tief: hex('#42185f'), hell: hex('#d9a0f4'), punkte: FUENF },
};

/** Wachssiegel: unruhiger Rand, eingedrücktes Feld, je Grad ein bis fünf erhabene Goldperlen. */
function siegel({ f, tief, hell, punkte }: Siegel, seed: number): Ebenen {
  const b = new Blatt(54, 54, 10, -27, -48), y = -21, n = 34, wachs = (u: number, v: number): RGB => { const k = fbm(u / 6 + seed, v / 6, 3, seed) - 0.5; return mix3(f, k > 0 ? hell : tief, klemme(Math.abs(k) * 1.1 + 0.05)); };
  b.form(kurve(Array.from({ length: n }, (_v, i): [number, number] => { const w = (i / n) * Math.PI * 2, r = 19.4 + 1.5 * Math.sin(w * 3 + seed) + 1.1 * Math.sin(w * 7 + seed * 2) + hash2(i, seed) * 0.8; return [Math.cos(w) * r, y + Math.sin(w) * r]; })), { f: wachs, rund: 4, glanz: 0.8, win: (u) => u * 0.05 });
  b.form(oval(0, y, 15.4, 15.4, 0, 40), { f: (u, v) => mix3(wachs(u, v), tief, 0.42), rund: 1.8, flach: -1, ao: 0.5, aoR: 1.4, glanz: 0.6 });
  b.form(oval(0, y, 13.4, 13.4, 0, 40), { f: (u, v) => mix3(wachs(u, v), hell, 0.16), rund: 1.6, ao: 0.3, aoR: 1, glanz: 0.6 });
  const r = punkte.length > 3 ? 3 : punkte.length > 1 ? 3.9 : 5.2;
  for (const [u, v] of punkte) {
    b.form(oval(u, y + v, r, r, 0, 24), { f: (p, q) => mix3(hex('#fff3cf'), GOLD, klemme((p - u + q - y - v) / (r * 2) + 0.35)), rund: r * 0.7, ao: 0.9, aoR: 1.8, glanz: 1 });
    b.strich([[u - r * 0.3, y + v - r * 0.35, r * 0.22], [u - r * 0.1, y + v - r * 0.45, r * 0.2]], [1.1, 1.08, 1], { glanz: 1 });
  }
  b.strich([[-13, y - 11.6, 0.6], [-6, y - 16.6, 0.9], [2, y - 17.4, 0.5]], hell, { glanz: 1, a: 0.8 });
  const e = fertig(b, FEIN);
  new Glut(e, FEIN).eigen(LICHT);
  return e;
}

/** Kleiner gezeigt als gemalt: der Beutel ist 60 Einheiten hoch, das Zeichen 45. */
const SACK_MASS = (MASSSTAB * FEIN * 62) / 45;
export const anzeigezeichen: Stueck[] = [
  { id: 'icons/geldsack', masstab: SACK_MASS, bewegungen: { idle: still(geldsack) } },
  stueck('icons/icon-schwerter', { idle: still(schwerter) }, FEIN),
  stueck('icons/zahlstelle-ausloeser', { idle: still(horn) }, FEIN),
  ...Object.entries(GRADE).map(([n, g], i) => stueck(`icons/siegel-${n}`, { idle: still(() => siegel(g, i + 2)) }, FEIN)),
];
