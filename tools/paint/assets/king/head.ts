// Kopf des Königs mit vollem Haar und, als eigenes Bild, die Krone darüber.
import { fbm, glatt, hex, klemme, mix3, zufall, type Pt } from '../../core';
import { BART, GOLD, GOLD_HELL, HAAR, HAUT } from './measures';
import { haarAbb, type Haltung } from './pose';
import type { Figurenblatt } from './sheet';

const HAARFORM: Pt[] = [[528, 96], [532, 66], [550, 46], [580, 35], [612, 33], [642, 41], [660, 58], [664, 74], [648, 70], [622, 72], [604, 84], [592, 106], [588, 130], [584, 166], [566, 190], [534, 186], [516, 168], [532, 144]];
const GESICHT: Pt[] = [[590, 62], [636, 52], [660, 62], [664, 84], [663, 94], [684, 116, 1], [670, 124], [669, 134], [674, 142], [658, 168], [616, 168], [592, 134], [584, 92]];
const BARTFORM: Pt[] = [[590, 128], [604, 154], [628, 152], [648, 136], [672, 133], [686, 140], [676, 160], [668, 190], [640, 208], [610, 198], [594, 170]];
const HELLES_HAAR = hex('#6b4530');

export function kopf(b: Figurenblatt, h: Haltung, r: () => number): void {
  if (b.tracht.kopf) return b.tracht.kopf(b, h, r);
  const { TK, rTK } = h, TH = haarAbb(h);
  // Nacken
  b.teil('kopf').flaeche([[546, 66], [590, 44], [618, 52], [597, 82], [588, 126], [584, 166], [566, 190], [534, 186], [516, 168], [534, 146], [532, 104]], TH, { f: HAAR, rund: 22, ao: 0.5, win: 1.7 });
  b.flaeche(GESICHT, TK, {
    f: (X, Y) => {
      const [x, y] = rTK(X, Y);
      return mix3(HAUT, hex('#b9704e'), 0.6 * glatt(96, 118, y) * glatt(612, 640, x) * glatt(140, 124, y));
    }, glanz: 0.9, rund: 16, ao: 0.35, win: 1.3,
  });
  // Ohr, Braue, Auge
  b.flaeche([[588, 100], [600, 110], [598, 126], [586, 120]], TK, { f: [1.05, 0.72, 0.52], rund: 6, ao: 0.15, aoR: 4 });
  b.zug([[632, 86, 1.6], [648, 84, 2.6], [661, 86, 1.4]], TK, HAAR).zug([[643, 97, 2.2], [652, 97, 2.2]], TK, hex('#2a1a16'));
  bart(b, h, r);
  scheitel(b, h, r);
}

function bart(b: Figurenblatt, h: Haltung, r: () => number): void {
  const { TK, rTK } = h;
  b.flaeche(BARTFORM, TK, {
    f: (X, Y) => {
      const [x, y] = rTK(X, Y);
      return mix3(BART, hex('#8a5836'), klemme(fbm(x / 9, y / 26, 2, 3) - 0.2));
    }, rund: 16, ao: 0.12, aoR: 6, win: 1.35,
  });
  b.zug([[642, 134, 5], [668, 134, 5], [682, 144, 1]], TK, hex('#7d5032')).zug([[658, 150, 2.4], [674, 150, 1.6]], TK, hex('#6b3428'));
  for (let i = 0; i < 14; i++) {
    const x = 602 + r() * 62;
    b.zug([[x, 146 + r() * 18, 3], [x + 3, 176 + r() * 14, 2.5], [x + 8 - r() * 6, 200 + r() * 10, 0.7]], TK, mix3(BART, hex('#9a683f'), r() * 0.8));
  }
}

/** Haar über Schädel und Schläfe, nach hinten gekämmt; unter der Krone verdeckt es deren Reif. */
function scheitel(b: Figurenblatt, h: Haltung, r: () => number): void {
  const TH = haarAbb(h), q = zufall(29);
  b.flaeche(HAARFORM, TH, { f: HAAR, rund: 20, ao: 0.25, aoR: 6, win: (X, Y) => (h.rTK(X, Y)[1] < 90 ? 2.9 : 1.7) });
  for (let i = 0; i < 16; i++) {
    const x = 540 + r() * 46;
    b.zug([[x + 6, 70 + r() * 30, 4], [x - 2, 130, 4], [x - 14 + r() * 8, 178 + r() * 16, 0.7]], TH, mix3(HAAR, HELLES_HAAR, r() * 0.7));
  }
  for (let i = 0; i < 20; i++) {
    const t = (i + q()) / 20, x = 656 - t * 80, y = 44 + Math.abs(t - 0.45) * 16 + q() * 20, l = 40 + q() * 24;
    b.zug([[x, y, 3], [x - l * 0.5, y - 6 + q() * 5 + t * 10, 4], [x - l, y + 10 + t * 26, 0.8]], TH, mix3(HAAR, HELLES_HAAR, q() * 0.8));
  }
}

const KRONE: Pt[] = [[542, 78, 1], [534, 28, 1], [560, 50, 1], [575, 10, 1], [598, 44, 1], [620, 2, 1], [634, 43, 1], [662, 18, 1], [659, 70, 1], [602, 84]];
/** Krone samt ihrem Schatten auf Haar und Stirn. */
export function krone(b: Figurenblatt, h: Haltung): void {
  if (b.tracht.krone) return b.tracht.krone(b, h);
  const { TK, rTK } = h;
  b.teil('krone').zug([[541, 80, 3.5], [602, 86, 4], [660, 72, 3.5]], TK, hex('#1a0f0c'), { a: 0.45 });
  b.flaeche(KRONE, TK, {
    f: (X, Y) => {
      const [x, y] = rTK(X, Y);
      return mix3(GOLD, hex('#b97a28'), klemme((y - 30) / 90 + (590 - x) / 260));
    }, rund: 12, ao: 0, glanz: 0.9, win: 1.5,
  }, 5);
  b.zug([[543, 74, 5], [602, 80, 5], [658, 66, 5]], TK, GOLD_HELL, { glanz: 1 });
  for (const [x, y] of [[534, 26], [575, 7], [620, -1], [663, 16]]) b.knopf(x, y, 4.6, TK, hex('#ffe6a0'));
  b.zug([[606, 60, 6], [607, 62, 6]], TK, hex('#b0202c'), { glanz: 1 });
}
