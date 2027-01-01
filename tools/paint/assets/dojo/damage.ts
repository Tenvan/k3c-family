// Schaden am Ninja-Dojo in drei Stufen zum Überlegen, Fuß und Mitte wie beim Haus: Löcher im Reet, zerrissenes Papier, gespaltene Pfosten, Ruß,
// Pfeile und Trümmer.
import { Blatt, fbm, hash2, hex, kurve, mix3, type Ebenen, type Pt, type Stueck } from '../../core';
import { fertig, holz, still, stueck, type P2 } from '../things/common';
import { riss } from '../things/damage';
import { ort, TRAUFE, VERANDA, W, X } from './roof';

const LOCH = hex('#120d0b'), INNEN = hex('#33241a'), RUSS = hex('#15110f'), HALM = hex('#c2a86e'), HALM_D = hex('#4c4030');
const FRISCH: [ReturnType<typeof hex>, ReturnType<typeof hex>, ReturnType<typeof hex>] = [hex('#c79560'), hex('#74502f'), hex('#ecc48a')];

/** Heller Splitter von (x, y) in Richtung w, spitz zulaufend. */
function splitter(b: Blatt, x: number, y: number, w: number, l: number, d: number, seed: number): void {
  const c = Math.cos(w), s = Math.sin(w), p = (u: number, v: number): P2 => [x + u * c - v * s, y + u * s + v * c];
  b.form([p(0, -d), p(l * 0.55, -d * 0.5), p(l, d * 0.1), p(l * 0.7, d * 0.45), p(0, d)], { f: holz(seed, w, ...FRISCH), rund: d * 0.8, ao: 0.5, aoR: 1.4, win: w });
}

/** Eingeschlagenes Reet: dunkles Loch um (u, v) auf dem Dach, darin gebrochene Sparren, am Rand hängende Halme. */
function dachloch(b: Blatt, [u, v]: P2, [ru, rv]: P2, seed: number): void {
  const n = 18, rand = (k: number): Pt[] => Array.from({ length: n }, (_v, i) => { const w = (i / n) * Math.PI * 2, q = k * (0.7 + 0.5 * hash2(i, seed)); return [...ort(u + Math.cos(w) * ru * q, Math.max(0.04, v + Math.sin(w) * rv * q)), 1] as Pt; });
  b.form(kurve(rand(1.12), true, 2), { f: (x, y) => mix3(HALM_D, HALM, fbm(x / 2, y / 9, 2, seed)), rund: 3, ao: 0.3, aoR: 4 });
  b.form(kurve(rand(0.94), true, 2), { f: (x, y) => mix3(LOCH, INNEN, 0.7 * fbm(x / 7, y / 7, 2, seed)), rund: 3, flach: -1, ao: 0.5, aoR: 3, lk: 0.3 });
  for (let i = 0; i < 4; i++) {
    const q = u - ru * 0.7 + (i * ru * 1.4) / 3, [x, y] = ort(q, v + rv * 0.75), [x1, y1] = ort(q * 0.96, v - rv * 0.6), l = 0.45 + 0.5 * hash2(i, seed + 3), w = Math.atan2(y1 - y, x1 - x);
    splitter(b, x, y, w + (hash2(i, seed + 5) - 0.5) * 0.3, Math.hypot(x1 - x, y1 - y) * l, 1.7, seed + i);
  }
  for (let i = 0; i < 70; i++) {
    const w = Math.PI * (1.02 + 0.96 * hash2(i, seed + 7)), q = 0.9 + 0.25 * hash2(i, seed + 8), [x, y] = ort(u + Math.cos(w) * ru * q, Math.max(0.03, v + Math.sin(w) * rv * q)), l = 5 + 8 * hash2(i, seed + 9);
    b.strich([[x, y, 0.8], [x + (hash2(i, seed + 6) - 0.5) * 4, y + l, 0.3]], mix3(HALM_D, HALM, hash2(i, seed + 2)), { a: 0.95, ao: 0.2, aoR: 1.2 });
  }
}

/** Zerrissenes Papierfeld: dunkle Öffnung, Fetzen und geknickte Leisten. */
function papier(b: Blatt, x: number, y: number, r: number, hoch: number, seed: number): void {
  const n = 14, p: Pt[] = Array.from({ length: n }, (_v, i) => { const w = (i / n) * Math.PI * 2, q = 0.62 + 0.55 * hash2(i, seed); return [x + Math.cos(w) * r * q, y + Math.sin(w) * hoch * q, 1]; });
  b.form(kurve(p, true, 1), { f: (a, c) => mix3(LOCH, INNEN, 0.6 * fbm(a / 6, c / 6, 2, seed)), rund: 2, flach: -1, ao: 0.4, aoR: 2, lk: 0.35 });
  for (let i = 0; i < 6; i++) { const [a, c] = p[(i * 2 + 1) % n], q = (hash2(i, seed + 2) - 0.5) * 6; b.form([[a - 3, c - 1], [a + 3, c - 2], [a + q, c + 6 + 5 * hash2(i, seed + 4)]], { f: mix3(hex('#b58f56'), hex('#e6cd96'), hash2(i, seed + 3)), rund: 0.8, ao: 0.4, aoR: 1.4 }); }
  for (const q of [-0.45, 0.4]) splitter(b, x + q * r, y + hoch * 0.8, -1.57 + q * 0.7, hoch * 1.1, 1, seed + 9);
}

/** Ruß: weiche Zungen, die von der Stelle nach oben ziehen. */
function russ(b: Blatt, x: number, y: number, w: number, h: number, seed: number): void {
  for (let i = 0; i < 12; i++) {
    const u = (hash2(i, seed) - 0.5) * 2, l = h * (0.45 + 0.55 * hash2(i, seed + 1)) * (1 - 0.4 * Math.abs(u)), q = x + u * w;
    b.strich([[q, y, 2.2], [q + u * 1.5, y - l * 0.5, 3.6], [q + u * 2 + 1, y - l, 0.6]], RUSS, { a: 0.3, lk: 0.7 });
  }
}

/** Gespaltener Pfosten bei (x, y): Riss und abstehende Späne. */
function pfosten(b: Blatt, x: number, y: number, seed: number): void {
  riss(b, [[x - 1, y - 15], [x + 1, y - 7], [x - 1.4, y], [x + 0.6, y + 8], [x - 0.6, y + 16]], 1.7, seed);
  for (const [v, w, l] of [[-4, -0.9, 9], [3, 0.6, 8], [-1, 2.5, 7]]) splitter(b, x, y + v, w, l, 1.2, seed + v);
}

/** Steckender Pfeil; Spitze bei (x, y), Schaft in Richtung w. */
function pfeil(b: Blatt, x: number, y: number, w: number, l: number): void {
  const c = Math.cos(w), s = Math.sin(w), p = (u: number, v: number): P2 => [x + u * c - v * s, y + u * s + v * c];
  b.strich([[...p(0, 0), 1.1], [...p(l, 0), 1]], hex('#d0ab72'), { ao: 0.5, aoR: 1.5 });
  for (const v of [-1, 1]) b.form([p(l - 7, 0), p(l - 5, v * 2.6), p(l + 1.6, v * 2.8), p(l, 0)], { f: hex(v < 0 ? '#4a4440' : '#2d2927'), rund: 1, ao: 0, win: w });
}

/** Loch im Ziegeldach der Schmiede. */
function ziegelloch(b: Blatt, x: number, y: number, r: number, seed: number): void {
  b.form(kurve(Array.from({ length: 11 }, (_v, i): Pt => { const w = (i / 11) * Math.PI * 2, q = r * (0.7 + 0.5 * hash2(i, seed)); return [x + Math.cos(w) * q * 1.3, y + Math.sin(w) * q * 0.7, 1]; }), true, 1), { f: LOCH, rund: 2, flach: -1, ao: 0.5, aoR: 2.4, lk: 0.3 });
  for (const q of [-0.7, 0, 0.6]) splitter(b, x + q * r, y + r * 0.6, -1.7 + q * 0.4, r * 1.1, 1.3, seed + q * 10);
}

function schaden(stufe: 1 | 2 | 3): Ebenen {
  const b = new Blatt(376, 184, 3, -188, -170), wand = VERANDA - 34;
  dachloch(b, [-0.46, 0.6], stufe === 1 ? [0.13, 0.17] : [0.2, 0.26], 21);
  riss(b, [[60, -58], [64, -50], [61, -42], [67, -33], [64, -24]], 1.3, 5);
  papier(b, X + 14, wand + 8, stufe === 1 ? 9 : 14, stufe === 1 ? 11 : 17, 41);
  if (stufe > 1) {
    dachloch(b, [0.42, 0.5], stufe === 2 ? [0.13, 0.18] : [0.26, 0.28], 27);
    ziegelloch(b, 118, -84, stufe === 2 ? 8 : 12, 33);
    pfosten(b, X - W - 5, wand + 4, 25);
    for (const [x, y, w] of [[X - 70, -118, -2.4], [X + 6, -112, -2.1], [84, -88, -2.3]]) pfeil(b, x, y, w, 17);
  }
  if (stufe === 3) {
    dachloch(b, [-0.02, 0.82], [0.17, 0.2], 37);
    papier(b, X - 72, wand - 2, 13, 21, 47);
    for (const [x, y, w, h] of [[X - 40, TRAUFE - 26, 13, 26], [X + 46, TRAUFE - 24, 14, 30], [X - 70, wand - 14, 9, 20]]) russ(b, x, y, w, h, 60 + x);
    pfosten(b, X + W - 3, wand + 2, 55);
    splitter(b, -10, 5, -0.98, 74, 3.2, 51);
    pfeil(b, X + 28, wand - 8, -2.7, 16);
  }
  for (let i = 0; i < stufe * 9; i++) splitter(b, (hash2(i, 71) - 0.5) * 320, 3 + hash2(i, 72) * 3, (hash2(i, 73) - 0.5) * 0.9 + (i % 2 ? Math.PI : 0), 6 + 9 * hash2(i, 74), 1.1 + hash2(i, 75) * 0.8, 80 + i);
  return fertig(b);
}

export const dojoschaden: Stueck[] = ([1, 2, 3] as const).map((s) => stueck(`objekte/riss-dojo-${s}`, { idle: still(() => schaden(s)) }));
