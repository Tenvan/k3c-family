// Große Tannen für den Vordergrund, Art „laub“: Äste in Stockwerken, unten dunkle Nadeln, oben helle, die Spitzen fangen das Licht.
import { klemme, rausch, zufall, type Ebenen, type Stueck } from '../../core';
import { ruhend } from './common';
import { pm, Tonbild } from './toneImage';

/** Höhe, halbe Breite unten als Anteil der Höhe, Lücken zwischen den Ästen 0..1. */
interface Tanne { h: number; schlank: number; luecken: number; seed: number }

/** Ein Ast nach der Seite s: hängt leicht durch, die Spitze hebt sich. */
export function ast(b: Tonbild, x: number, y: number, s: number, w: number, gr: number, r: () => number): void {
  const n = Math.max(4, Math.round(w / (gr * 0.5))), neig = 0.2 + r() * 0.26, hell = r() * 0.07;
  const lage = (u: number): [number, number] => [x + s * w * u, y + w * (u * neig - u ** 3 * 0.14)];
  const nadel = (u: number, tief: number, wi: number, ton: number, ny: number) => {
    const [px, py] = lage(u);
    b.strich(px, py + tief * gr, s > 0 ? wi : Math.PI - wi, gr * (0.75 + r() * 0.55), Math.max(0.8, gr * (0.13 + r() * 0.06)), [klemme(ton), pm(s * (0.15 + 0.6 * u)), pm(ny)], 0.95, Math.floor(r() * 4096), { form: 1, var: 0.2 });
  };
  for (let k = 0; k < n * 2; k++) nadel(r(), 0.15 + r() * 0.75, 0.55 + r() * 0.75, 0.02 + r() * 0.09, 0.3);
  for (let k = 0; k < n; k++) {
    const u = (k + r()) / n;
    nadel(u, 0.1 - r() * 0.3, 0.2 + r() * 0.5, 0.1 + u * 0.15 + hell + r() * 0.09, -0.35);
    if (u > 0.45) nadel(u, -0.1 - r() * 0.25, -0.1 + r() * 0.45, 0.17 + u * 0.15 + hell + r() * 0.08, -0.6);
  }
}

/** Zweige, die auf den Betrachter zu hängen: kurze Fächer vor dem Stamm. */
function vorne(b: Tonbild, x: number, y: number, w: number, gr: number, r: () => number): void {
  const n = Math.round(3 + (w / gr) * 1.1);
  for (let k = 0; k < n; k++) {
    const v = (r() * 2 - 1) * 0.62, wi = Math.PI / 2 - v * 0.9 + (r() - 0.5) * 0.5, spitze = r();
    b.strich(x + v * w, y + spitze * gr * 0.9, wi, gr * (0.7 + r() * 0.5), Math.max(0.8, gr * 0.15), [klemme(0.05 + spitze * 0.16 + r() * 0.08), pm(v * 0.9), pm(0.1 - 0.5 * spitze)], 0.95, k, { form: 1, var: 0.2 });
  }
}

function tanne(q: Tanne): Ebenen {
  const halb = q.h * q.schlank, w = Math.ceil(halb * 2.7) + 40, h = q.h + 34, b = new Tonbild(w, h), r = zufall(q.seed), fx = w / 2, fy = h - 16;
  const gr = 5.5 + q.h * 0.012, stufen = Math.round(q.h / (gr * 1.05)), schief = (r() - 0.5) * q.h * 0.04, X = (t: number) => fx + schief * t * t;
  b.zug([[fx, fy - 4, q.h * 0.018 + 1.5], [X(0.5), fy - q.h * 0.5, q.h * 0.01 + 1], [X(1), fy - q.h, 0.5]], () => [0.07, 0.5, 0.5]);
  for (let i = 0; i < stufen; i++) {
    const t = i / stufen, y = fy - q.h * (0.05 + t * 0.94), breit = halb * (1 - t) ** 0.88 * (0.66 + 0.62 * rausch(t * 8, q.seed, q.seed)) + gr * 0.4;
    for (const s of r() < 0.5 ? [-1, 1] : [1, -1]) if (r() > q.luecken * 0.4) ast(b, X(t), y + (r() - 0.5) * gr, s, breit * (0.78 + r() * 0.34), gr * (1 - t * 0.35), r);
    vorne(b, X(t), y, breit, gr * (1 - t * 0.35), r);
  }
  b.strich(X(1), fy - q.h - 2, -Math.PI / 2, gr * 1.2, 1.3, [0.18, 0.5, pm(-0.5)], 1, 1, { form: 1 });
  return { farbe: b.ebene(), fx, fy };
}

const TANNEN: Tanne[] = [
  { h: 180, schlank: 0.2, luecken: 0.2, seed: 901 }, { h: 260, schlank: 0.19, luecken: 0.35, seed: 902 }, { h: 340, schlank: 0.18, luecken: 0.25, seed: 913 },
  { h: 440, schlank: 0.165, luecken: 0.5, seed: 904 }, { h: 560, schlank: 0.155, luecken: 0.35, seed: 905 },
];

export const tannen: Stueck[] = TANNEN.map((q, i) => ruhend(`tanne-${i + 1}`, () => tanne(q)));
