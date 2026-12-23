// Schaden an Palisaden bis 85 Punkte Höhe, in drei Stufen zum Überlegen: gespaltene Pfähle, herausgeschlagene Lücken mit hellen Splittern, gerissene Seile.
import { Blatt, glied, hash2, hex, klemme, mix, mix3, type Ebenen, type Gl, type Stueck } from '../../core';
import { fertig, holz, SEIL, still, stueck, type P2 } from './common';
import { riss } from './damage';

const FRISCH = hex('#c08c54'), FRISCH_D = hex('#74502f'), LOCH = hex('#1a110c');

/** Spalt längs der Maserung: fast senkrecht, mit kleinen Versätzen. */
function spalt(b: Blatt, [x, y]: P2, lang: number, breite: number, seed: number): void {
  const n = 7, p = Array.from({ length: n + 1 }, (_v, i): P2 => [x + (hash2(i, seed) - 0.5) * 3.4 + (i % 2 ? 0.9 : -0.6), y + (lang * i) / n]);
  riss(b, p, breite, seed, 0.45, FRISCH);
}

/** Heller Splitter, an der Wurzel breit, spitz zulaufend; w = Richtung. */
function splitter(b: Blatt, x: number, y: number, w: number, l: number, d: number, seed: number): void {
  const c = Math.cos(w), s = Math.sin(w), p = (u: number, v: number): P2 => [x + u * c - v * s, y + u * s + v * c];
  b.form([p(0, -d), p(l * 0.55, -d * 0.5), p(l, d * 0.1), p(l * 0.7, d * 0.45), p(0, d)], { f: holz(seed, w, FRISCH, FRISCH_D, hex('#e2b67c')), rund: d * 0.8, ao: 0.5, aoR: 1.4, win: w });
}

/** Lücke, wo ein Pfahl herausgeschlagen ist: dunkel, oben und unten stehen Splitter hinein. */
function luecke(b: Blatt, x: number, oben: number, unten: number, w: number, seed: number): void {
  const n = 4, zacken = (y: number, r: number): P2[] => Array.from({ length: n * 2 + 1 }, (_v, i) => [mix(x - w, x + w, i / (n * 2)), y + (i % 2 ? r : -r) * (0.5 + hash2(i, seed, r > 0 ? 1 : 2))]);
  b.form([...zacken(oben, -4), ...zacken(unten, 4).reverse()], { f: (_x, y) => mix3(LOCH, hex('#35251a'), klemme((y - oben) / (unten - oben)) * 0.6), rund: 2, flach: -1, ao: 0, a: 0.97, lk: 0.25 });
  for (let i = 0; i < n; i++) {
    const u = mix(x - w * 0.8, x + w * 0.8, i / (n - 1)), d = (w / n) * 0.95;
    splitter(b, u, oben - 4.4, 1.57 + (hash2(i, seed + 3) - 0.5) * 0.5, 8 + 9 * hash2(i, seed + 4), d, seed + i);
    splitter(b, u, unten + 4.4, -1.57 + (hash2(i, seed + 5) - 0.5) * 0.6, 8 + 12 * hash2(i, seed + 6), d, seed + 9 + i);
  }
}

/** Gebrochener Querbalken: Kerbe mit abstehenden Fasern. */
function kerbe(b: Blatt, x: number, y: number, seed: number): void {
  b.form([[x - 4, y - 4], [x + 3, y - 4.4], [x + 0.6, y - 0.6], [x + 4, y + 4], [x - 3, y + 4.2], [x - 0.6, y + 0.4]], { f: LOCH, rund: 1.6, flach: -1, ao: 0, a: 0.95, lk: 0.3 });
  for (const [s, v] of [[-1, -2.4], [-1, 1.8], [1, -1.6], [1, 2.6]]) splitter(b, x + s * 5.4, y + v, (s < 0 ? 0 : Math.PI) + (hash2(v, seed) - 0.5) * 0.7, 5.4 + 3 * hash2(v, seed + 1), 1, seed + Math.round(v * 3));
}

/** Loses Seilende, das von der Bindung hängt. */
function seilrest(b: Blatt, x: number, y: number, l: number, s: number): void {
  const p: Gl[] = [[x, y, 1.2], [x + s * 3, y + l * 0.4, 1.1], [x + s * 1.4, y + l * 0.75, 1], [x + s * 4, y + l, 0.7]];
  b.form(glied(p), { f: SEIL, rund: 1, ao: 0.5, aoR: 1.4 });
  for (const w of [-0.5, 0, 0.5]) b.strich([[x + s * 4, y + l - 0.6, 0.5], [x + s * 4 + w * 4, y + l + 3.6, 0.2]], SEIL);
}

/** Abgesplitterter Span der Oberfläche: helles, längliches Feld mit dunklem Rand. */
function span(b: Blatt, x: number, y: number, h: number, w: number, seed: number): void {
  b.form([[x - w * 0.3, y - h], [x + w * 0.5, y - h * 0.8], [x + w, y - h * 0.3], [x + w * 0.7, y - 2], [x + w * 0.1, y], [x - w * 0.8, y - h * 0.24], [x - w, y - h * 0.62]], { f: holz(seed, 1.57, FRISCH, FRISCH_D, hex('#d8a86c')), rund: 1.6, flach: -0.7, ao: 0.7, aoR: 1.6, win: 1.57, a: 0.96 });
}

function schadenHolz(stufe: 1 | 2 | 3): Ebenen {
  const b = new Blatt(120, 98, 6, -60, -88);
  // Pfähle der ersten Mauerstufe stehen bei -33, -22, -6, 5, 17, 28 und 43
  spalt(b, [-6, -66], 46, 1.7, 3);
  spalt(b, [43, -54], 44, 1.5, 7);
  span(b, 17, -36, 15, 2.6, 5);
  if (stufe === 1) {
    span(b, -33, -10, 11, 2.3, 8);
    for (const [x, y, w] of [[-8, -48, -2.4], [44, -34, -0.6], [18.6, -44, -0.9]]) splitter(b, x, y, w, 8, 1.1, Math.round(x + 40));
    return fertig(b);
  }
  luecke(b, -33, -46, -14, 6, 11);
  kerbe(b, 11, -55, 21);
  spalt(b, [5, -64], 54, 1.8, 13);
  seilrest(b, -14, -54, 17, 1);
  if (stufe === 3) {
    luecke(b, 17, -54, -16, 6.8, 31);
    luecke(b, -6, -38, -8, 6.4, 41);
    kerbe(b, -13, -25, 25);
    spalt(b, [28, -46], 42, 1.7, 17);
    seilrest(b, 35, -26, 14, -1);
    // Herausgebrochener Pfahl lehnt schräg davor, Späne liegen am Boden
    b.form(glied([[-34, 4, 4.4], [-10, -24, 4.2], [8, -44, 4]]), { f: holz(51, -0.86, hex('#74533a'), hex('#3e2b20'), hex('#a47c52')), rund: 3.6, ao: 0.7, aoR: 4, win: -0.86 });
    for (const [u, l] of [[-2.8, 9], [0, 14], [2.6, 8]]) splitter(b, 7 + u * 0.7, -43 + u * 0.7, -0.86 + u * 0.05, l, 1.7, Math.round(60 + u));
  }
  for (let i = 0; i < stufe * 5; i++) splitter(b, (hash2(i, 71) - 0.5) * 78, 3 + hash2(i, 72) * 2, (hash2(i, 73) - 0.5) * 1.2 + (i % 2 ? Math.PI : 0), 4 + 6 * hash2(i, 74), 0.9 + hash2(i, 75) * 0.6, 80 + i);
  return fertig(b);
}

export const holzschaden: Stueck[] = ([1, 2, 3] as const).map((s) => stueck(`objekte/riss-holz-${s}`, { idle: still(() => schadenHolz(s)) }));
