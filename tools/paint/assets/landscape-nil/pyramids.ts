// Gegenstück der fernen Burg: Pyramiden auf ihrer Hochfläche, Art „fern“. Davor als eigenes Stück ein Palmengürtel mit Tempel (Reihe des Waldes).
import { Bild, fbm, glatt, klemme, strich, zufall, type Ebenen } from '../../core';
import { GEH } from '../landscape/common';
import { ruhig } from '../landscape/farTrees';
import { FERNE_UNTEN } from '../landscape/mountains';
import { pm, Tonbild } from '../landscape/toneImage';
import { fernpalme } from './palms';

const W = 1120;
const OBEN = 270;
const H = FERNE_UNTEN - OBEN;
const MX = W / 2;

/** Pyramide: Mitte, Grundlinie, halbe Breite, Höhe; `kappe` = Rest der glatten Hülle (Anteil der Höhe), `grat` = Lage der vorderen Kante. */
interface Pyramide { x: number; y: number; halb: number; h: number; kappe: number; grat: number; seed: number; dunst: number }

const GRUPPE: Pyramide[] = [
  { x: 186, y: 474, halb: 122, h: 152, kappe: 0.2, grat: 0.3, seed: 5, dunst: 0.2 }, { x: -168, y: 486, halb: 116, h: 146, kappe: 0.26, grat: 0.26, seed: 6, dunst: 0.12 },
  { x: 6, y: 500, halb: 164, h: 204, kappe: 0.13, grat: 0.28, seed: 7, dunst: 0 }, { x: 306, y: 498, halb: 44, h: 52, kappe: 0, grat: 0.3, seed: 8, dunst: 0.14 },
  { x: 372, y: 502, halb: 38, h: 40, kappe: 0, grat: 0.32, seed: 9, dunst: 0.14 }, { x: -318, y: 504, halb: 40, h: 46, kappe: 0, grat: 0.24, seed: 10, dunst: 0.12 },
];

/** Steinlagen als Treppe, oben die glatte Hülle; links und rechts der Vorderkante liegen Licht und Schatten. */
function pyramide(b: Tonbild, q: Pyramide): void {
  const y0 = q.y - q.h - OBEN;
  for (let j = 0; j < q.h + 14; j++) {
    const t = j / q.h, lagen = q.h / 5.4, nr = Math.floor(t * lagen), stufe = t < q.kappe ? t : (nr + 0.9) / lagen, rau = t < q.kappe ? 0 : (fbm(nr * 1.7, 3, 2, q.seed) - 0.5) * 5;
    const halb = q.halb * Math.min(t + 0.01, 1.1) * 0.5 + q.halb * stufe * 0.5 + rau, kante = q.x + MX + q.halb * q.grat * t, auf = t * lagen - nr;
    for (let x = Math.floor(MX + q.x - halb); x <= MX + q.x + halb; x++) {
      const rechts = x > kante, a = klemme(halb + 0.5 - Math.abs(x + 0.5 - MX - q.x)) * glatt(q.h + 14, q.h - 2, j), stein = fbm((x + nr * 13) / 6, nr * 2, 2, q.seed) - 0.5, glattung = t < q.kappe ? 0.3 : 1;
      const saum = t > q.kappe && t < q.kappe + 0.03 ? -0.14 : 0, ton = 0.44 + (stein * 0.42 + (auf < 0.3 ? 0.1 : -0.03)) * glattung + saum + (t < q.kappe ? 0.08 : 0) + (fbm(x / 34, j / 26, 3, q.seed + 2) - 0.5) * 0.2;
      b.punkt(x, y0 + j, [klemme(ton), pm((rechts ? 0.85 : -0.85) + stein * 0.4), klemme(q.dunst + 0.5 * glatt(0.55, 1.05, t))], a);
    }
  }
}

/** Kante der Hochfläche im Bild. */
const flaeche = (x: number) => 492 - 8 * Math.cos((x - MX) / 170) + (Math.abs(x - MX) / 560) ** 3 * 74 + (fbm(x / 50, 4, 3, 31) - 0.5) * 14;

/** Felsige Hochfläche unter den Pyramiden, nach unten im Dunst verloren. */
function hochflaeche(b: Tonbild): void {
  b.fuelle((x, j) => {
    const i = (j * W + x) * 4, a = b.ton.d[i + 3], tief = j + OBEN - flaeche(x);
    if (tief < 0) return a > 0 ? [b.ton.d[i] / a, b.rest.d[i + 1] / a, b.rest.d[i + 2] / a, a] : null;
    const rinne = fbm(x / 12, tief / 60, 3, 33) - 0.5, rechts = fbm((x + 3) / 12, tief / 60, 3, 33) - 0.5;
    return [klemme(0.44 + rinne * 0.5 + Math.exp(-tief / 4) * 0.16), pm(klemme((rinne - rechts) * 6, -0.8, 0.8)), 0.12 + 0.84 * glatt(0, 110, tief), Math.max(a, klemme(tief)) * glatt(H, H - 100, j) * glatt(0, 90, x) * glatt(W, W - 90, x)];
  });
}

export function pyramiden(): Ebenen {
  const b = new Tonbild(W, H), glut = new Bild(W, H);
  for (const q of GRUPPE) pyramide(b, q);
  hochflaeche(b);
  b.uebermale({ winkel: (x) => (x > MX + 40 ? 0.05 : -0.05), sperre: true, kr: 0.2, abstand: 6, l: 8, b: 1.6, dreh: 0.2, seed: 12, deck: 0.42, ton: 0.1, var: 0.24 });
  const gross = GRUPPE[2], y = gross.y - gross.h - OBEN;
  strich(glut, MX + gross.x, y + 5, 1.57, 5, 3, [1, 0.78, 0.36], 0.9, 1, { form: 2, plus: true });
  const r = zufall(77);
  for (let i = 0; i < 16; i++) strich(glut, MX - 260 + r() * 520, flaeche(MX) - OBEN + 6 + r() * 16, 0, 1.5, 1.2, [1, 0.68, 0.3], 0.85, i, { form: 2 });
  return { farbe: b.ebene(), glut, fx: MX, fy: GEH - OBEN };
}

/** Palmen und ein kleiner Tempel am Fuß der Hochfläche. */
export function palmenguertel(): Ebenen {
  const b = new Tonbild(W, H), r = zufall(61), f = ruhig(4, 0.45), linie = (x: number) => 548 - OBEN + (Math.abs(x - MX) / 560) ** 2 * 34 + (fbm(x / 60, 8, 3, 62) - 0.5) * 12;
  b.fuelle((x, j) => {
    const tief = j - linie(x);
    return tief < 0 ? null : [0.2 + 0.2 * fbm(x / 20, j / 6, 3, 4), 0.5, klemme(0.1 + tief / 90, 0, 0.95), klemme(tief) * glatt(0, 120, x) * glatt(W, W - 120, x) * glatt(H, H - 60, j)];
  });
  for (let i = 0; i < 190; i++) {
    const x = 60 + r() * (W - 120), dichte = fbm(x / 70, 2, 3, 63);
    if (dichte < 0.44 || Math.abs(x - MX + 130) < 62) continue;
    fernpalme(b, x, linie(x) + r() * 14, 20 + r() * 22 + (dichte - 0.44) * 50, f, i * 7 + 3);
  }
  tempel(b, MX - 130, linie(MX - 130) + 6);
  b.stimme((c, x, j) => [c[0], c[1], Math.max(c[2], klemme(0.12 + glatt(20, 80, j - linie(x) + 34) * 0.8, 0, 0.95))]);
  return { farbe: b.ebene(), fx: MX, fy: GEH - OBEN };
}

/** Säulenhalle: Pylonpaar, Architrav und sechs Säulen, als kleine helle Form zwischen den Palmen. */
function tempel(b: Tonbild, x: number, y: number): void {
  const klotz = (x0: number, x1: number, h: number, schraeg: number, ton: number) => {
    for (let j = 0; j < h; j++) for (let X = Math.floor(x0 + (j / h) * schraeg); X < x1 - (j / h) * schraeg; X++) b.punkt(X, y - j, [klemme(ton + (fbm(X / 4, j / 3, 2, 5) - 0.5) * 0.2 + (j > h - 3 ? 0.15 : 0)), pm(X > (x0 + x1) / 2 ? 0.5 : -0.5), 0]);
  };
  klotz(x - 48, x + 48, 6, 0, 0.5);
  for (let i = 0; i < 7; i++) klotz(x - 42 + i * 13, x - 36 + i * 13, 28, 0.5, 0.62);
  klotz(x - 47, x + 47, 0, 0, 0.5);
  for (let j = 28; j < 35; j++) for (let X = x - 48; X < x + 48; X++) b.punkt(X, y - j, [0.6 + (fbm(X / 6, j, 2, 8) - 0.5) * 0.2, 0.5, 0]);
  klotz(x - 78, x - 48, 48, 4, 0.56);
  klotz(x + 48, x + 78, 48, 4, 0.6);
}
