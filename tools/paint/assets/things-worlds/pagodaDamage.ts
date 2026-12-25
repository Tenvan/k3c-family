// Schaden an der Pagode in drei Stufen zum Überlegen, Fuß und Mitte wie beim Bau: eingeschlagene Dächer, zerrissenes Fensterpapier, gespaltene
// Pfosten, Ruß und Pfeile. `stand` passt auf die erste Ausbaustufe, `idle` auf alle weiteren (Geschosse liegen dort höchstens 4 Punkte auseinander).
import { Blatt, fbm, glied, hash2, hex, klemme, mix3, type Ebenen, type Gl, type Stueck } from '../../core';
import { fertig, holz, still, stueck, type P2 } from '../things/common';
import { riss } from '../things/damage';
import { lageGeschoss, type Nr } from './pagoda';
import { schwungform, type Schwungdach } from './pagodaRoof';

const LOCH = hex('#17100d'), INNEN = hex('#3a271c'), RUSS = hex('#15110f'), FRISCH = hex('#c79560'), FRISCH_D = hex('#74502f'), PAPIER = hex('#d9c79c');
const latte = (seed: number, w: number) => holz(seed, w, hex('#8a6242'), hex('#4a3222'), hex('#b98a5c'));

/** Heller Splitter von (x, y) in Richtung w, spitz zulaufend. */
function splitter(b: Blatt, x: number, y: number, w: number, l: number, d: number, seed: number): void {
  const c = Math.cos(w), s = Math.sin(w), p = (u: number, v: number): P2 => [x + u * c - v * s, y + u * s + v * c];
  b.form([p(0, -d), p(l * 0.55, -d * 0.5), p(l, d * 0.1), p(l * 0.7, d * 0.45), p(0, d)], { f: holz(seed, w, FRISCH, FRISCH_D, hex('#ecc48a')), rund: d * 0.8, ao: 0.5, aoR: 1.4, win: w });
}

/** Ruß: weiche Zungen, die von der Stelle nach oben ziehen. */
function russ(b: Blatt, x: number, y: number, w: number, h: number, seed: number): void {
  for (let i = 0; i < 9; i++) {
    const u = (hash2(i, seed) - 0.5) * 2, l = h * (0.45 + 0.55 * hash2(i, seed + 1)) * (1 - 0.4 * Math.abs(u)), q = x + u * w;
    b.strich([[q, y, 1.6], [q + u * 1.5, y - l * 0.5, 2.6], [q + u * 2 + 1, y - l, 0.5]], RUSS, { a: 0.3, lk: 0.7 });
  }
}

/** Eingeschlagenes Dach: gezacktes Loch auf der Dachfläche (u quer, v First bis Traufe), darin Sparren und gebrochene Latten. */
function dachloch(b: Blatt, d: Schwungdach, [u, v]: P2, [ru, rv]: P2, seed: number): void {
  const f = schwungform(d), n = 15, rand = (k: number): P2[] => Array.from({ length: n }, (_v, i) => {
    const w = (i / n) * Math.PI * 2, q = k * (i % 2 ? 0.7 : 1.04) * (0.74 + 0.5 * hash2(i, seed));
    return f.ort(klemme(u + Math.cos(w) * ru * q, -0.9, 0.9), klemme(v + Math.sin(w) * rv * q, 0.05, 0.93));
  });
  b.form(rand(1.22), { f: LOCH, rund: 2, ao: 0, a: 0.38, lk: 0.6 });
  b.form(rand(1), { f: (x, y) => mix3(LOCH, INNEN, klemme((y - d.y + d.h * (1 - v)) / 12 + 0.35 + 0.5 * (fbm(x / 5, y / 5, 2, seed) - 0.5))), rund: 2.4, flach: -1.2, ao: 0, a: 0.97, lk: 0.35 });
  // Sparren liegen im Schatten des Lochs, darüber hängen Reste der Lattung, die nur vom Rand hereinragen
  const sparren = Math.max(2, Math.round(ru * 8));
  for (let i = 0; i < sparren; i++) {
    const q = u - ru + (2 * ru * (i + 0.5 + 0.3 * (hash2(i, seed + 2) - 0.5))) / sparren, p = [v - rv, v, v + rv].map((t): Gl => [...f.ort(q, klemme(t, 0.04, 0.95)), 1.7]);
    b.form(glied(p), { f: mix3(hex('#5a3d29'), INNEN, 0.3 * hash2(i, seed + 3)), rund: 1.5, ao: 0.3, aoR: 2, lk: 0.55, win: 1.4, nur: true, a: 0.9 });
  }
  for (let i = 0; i < 4; i++) {
    const t = v + rv * ((i - 1.5) * 0.46 + 0.2 * (hash2(i, seed + 4) - 0.5)), s = i % 2 ? 1 : -1, lang = ru * (0.45 + 0.6 * hash2(i, seed + 5)), [ax, ay] = f.ort(klemme(u - s * ru * 0.96, -0.9, 0.9), t), [ex, ey] = f.ort(u + s * (lang - ru), t + rv * (0.1 + 0.3 * hash2(i, seed + 6)));
    b.strich([[ax, ay, 1.3], [ex, ey, 1.1]], mix3(hex('#8a6242'), hex('#6d4a31'), hash2(i, seed + 8)), { ao: 0.6, aoR: 1.8, lk: 0.9 });
    splitter(b, ex, ey, Math.atan2(ey - ay, ex - ax) + (hash2(i, seed + 7) - 0.5) * 0.5, 4, 1, seed + i);
  }
}

/** Zerrissenes Papierfenster: dunkles Loch, geknickte Gitterstäbe, hängende Fetzen. */
function fenster(b: Blatt, x: number, y: number, w: number, h: number, seed: number): void {
  const n = 11, rand = Array.from({ length: n }, (_v, i): P2 => { const a = (i / n) * Math.PI * 2, q = (i % 2 ? 0.7 : 1.02) * (0.86 + 0.28 * hash2(i, seed)); return [x + klemme(Math.cos(a) * q, -0.96, 0.96) * w, y - h / 2 + klemme(Math.sin(a) * q, -0.96, 0.96) * h * 0.5]; });
  b.form(rand, { f: (_x, Y) => mix3(LOCH, INNEN, klemme((Y - y + h) / h) * 0.7), rund: 1.6, flach: -1, ao: 0, a: 0.96, lk: 0.3 });
  const s = hash2(seed, 3) - 0.5;
  b.strich([[x - w * 0.7, y - h * 0.68, 0.7], [x + w * 0.1, y - h * (0.6 + s * 0.2), 0.7]], hex('#6a3a2a'));
  b.strich([[x + w * 0.35, y - h * 0.95, 0.7], [x + w * (0.45 + s * 0.4), y - h * 0.42, 0.6]], hex('#6a3a2a'));
  for (const [q, l] of [[-0.62, 0.34], [0.5, 0.26]]) {
    const X = x + q * w, Y = y - h * 0.36;
    b.form([[X - w * 0.24, Y - 1], [X + w * 0.24, Y - 0.4], [X + w * 0.16, Y + h * l * 0.7], [X - w * 0.04, Y + h * l]], { f: (_u, v) => mix3(PAPIER, FRISCH_D, klemme(0.25 + (v - Y) / (h * 0.7))), rund: 1.2, ao: 0.6, aoR: 1.6, a: 0.95 });
  }
}

/** Gespaltener Pfosten: heller Bruch mit abstehenden Fasern. */
function pfosten(b: Blatt, x: number, y: number, seed: number): void {
  b.form([[x - 2.7, y - 3], [x + 0.4, y - 5.4], [x + 2.7, y - 2.4], [x + 2.7, y + 3], [x - 0.6, y + 1.2], [x - 2.7, y + 4.4]], { f: LOCH, rund: 1.4, flach: -1, ao: 0, a: 0.94, lk: 0.35 });
  for (const [s, q] of [[-1, -1.7], [1, 0.4], [-1, 1.4]]) splitter(b, x + q, y + s * 5, s < 0 ? 1.5 + q * 0.12 : -1.6 - q * 0.12, 6 + 3 * hash2(q * 5, seed), 0.95, seed + Math.round(q * 9));
}

/** Ausgeplatzter Putz: das Lattenwerk kommt zum Vorschein. */
function putz(b: Blatt, x: number, y: number, rx: number, ry: number, seed: number): void {
  const n = 11, p = Array.from({ length: n }, (_v, i): P2 => { const a = (i / n) * Math.PI * 2, q = 0.75 + 0.45 * hash2(i, seed); return [x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q]; });
  b.form(p, { f: (u, v) => mix3(hex('#6d5237'), hex('#3b2a1e'), klemme(fbm(u / 3, v / 3, 2, seed) * 1.2 - 0.1)), rund: 1.5, flach: -1, ao: 0, a: 0.96, lk: 0.7 });
  for (let i = -1; i <= 1; i++) b.strich([[x - rx * 0.8, y + i * ry * 0.5, 0.6], [x + rx * 0.8, y + i * ry * 0.5 + 0.5, 0.6]], hex('#a5814f'), { nur: true });
}

/** Steckender Pfeil: Schaft schräg nach links oben, dunkles Gefieder. */
function pfeil(b: Blatt, x: number, y: number, w: number, l: number): void {
  const c = Math.cos(w), s = Math.sin(w), p = (u: number, v: number): P2 => [x + u * c - v * s, y + u * s + v * c];
  b.strich([[...p(0, 0), 1.1], [...p(l, 0), 1]], hex('#d0ab72'), { ao: 0.5, aoR: 1.5 });
  for (const v of [-1, 1]) b.form([p(l - 7, 0), p(l - 5, v * 2.6), p(l + 1.6, v * 2.8), p(l, 0)], { f: v < 0 ? hex('#4a4440') : hex('#2d2927'), rund: 1, ao: 0, win: w });
}

/** Trümmer auf der Treppe: Dachlatten und Splitter. */
function boden(b: Blatt, stufe: number): void {
  for (let i = 0; i < stufe * 5; i++) splitter(b, (hash2(i, 71) - 0.5) * 104, 3 + hash2(i, 72) * 3, (hash2(i, 73) - 0.5) * 0.9 + (i % 2 ? Math.PI : 0), 5 + 7 * hash2(i, 74), 1 + hash2(i, 75) * 0.7, 80 + i);
}

/** Schwerer Schaden: große Löcher, alle Fenster offen, ein Balken lehnt quer vor der Tür. */
function schwer(b: Blatt, nr: Nr): void {
  const [e, m, o] = [0, 1, 2].map((i) => lageGeschoss(nr, i));
  if (e.dach) dachloch(b, e.dach, [-0.36, 0.56], [0.4, 0.42], 31);
  if (m.dach) dachloch(b, m.dach, [0.4, 0.62], [0.26, 0.28], 37);
  for (const q of [-1, 1]) { russ(b, q * 28, e.unten - 32, 6, 13, 60 + q); fenster(b, q * 28.4, e.unten - 11, 7.3, 22, 40 + q); }
  fenster(b, m.breit * 0.66, m.dach ? m.oben + 28 : 0, 6.2, 18, 47);
  fenster(b, 0, o.unten - 23, 9, 23, 49);
  putz(b, -o.breit * 0.68, o.oben + 17, 5, 6, 53);
  pfosten(b, e.breit, e.unten - 24, 55);
  pfosten(b, -o.breit * 0.38, o.unten - 36, 57);
  b.form(glied([[-31, 4, 3.3], [-9, -20, 3.2], [15, -50, 3]]), { f: latte(51, -0.95), rund: 2.8, ao: 0.6, aoR: 3, win: -0.95 });
  for (const [u, l] of [[-2, 8], [0, 12], [2, 7]]) splitter(b, 15 + u * 0.7, -49 + u * 0.7, -0.95 + u * 0.06, l, 1.3, 61 + u);
}

function schaden(stufe: 1 | 2 | 3, nr: Nr): Ebenen {
  const b = new Blatt(168, 262, 4, -84, -252), e = lageGeschoss(nr, 0), m = lageGeschoss(nr, 1);
  if (e.dach) dachloch(b, e.dach, [0.5, 0.55], stufe === 1 ? [0.15, 0.2] : [0.25, 0.3], 21);
  if (stufe > 1 && m.dach) dachloch(b, m.dach, [-0.45, 0.5], stufe === 2 ? [0.2, 0.25] : [0.27, 0.3], 27);
  if (stufe < 3) { if (stufe === 2) russ(b, 28, e.unten - 32, 6, 12, 60); fenster(b, 28.4, e.unten - 11, 7.3, 22, 41); }
  riss(b, [[-39, e.oben + 9], [-34, e.oben + 13], [-36, e.oben + 19], [-31, e.oben + 24], [-33, e.oben + 31]], 1.1, 5);
  pfosten(b, -e.breit * 0.38, e.unten - 32, 25);
  if (stufe > 1) {
    fenster(b, 0, m.oben + 29, 9, 20, 43);
    if (e.dach) pfeil(b, -30, e.dach.y - 8, -2.5, 17);
    if (m.dach) pfeil(b, 24, m.dach.y - 13, -2.2, 16);
    pfeil(b, 17, e.unten - 30, -2.7, 15);
  }
  if (stufe === 3) schwer(b, nr);
  boden(b, stufe);
  return fertig(b);
}

export const pagodenschaden: Stueck[] = ([1, 2, 3] as const).map((s) => stueck(`objekte/riss-pagode-${s}`, { stand: still(() => schaden(s, 1)), idle: still(() => schaden(s, 3)) }));
