// Kleine Bäume der Ferne: Tannen und runde Laubbäume aus wenigen Blattstrichen, in der Art „fern“ (Rot Ton, Grün Seite zum Licht).
import { blattstriche, klemme, rausch, zufall } from '../../core';
import { pm, type Tonbild, type Werte } from './toneImage';

/** Drückt Ton und Licht zusammen, damit ferne Wälder ruhig bleiben. */
export type Toenung = (ton: number, licht: number) => Werte;

/** Tanne mit dem Fuß auf (x, y): Reihen hängender Zweige, die Spitzen fangen das Licht. */
export function ferntanne(b: Tonbild, x: number, y: number, h: number, breit: number, f: Toenung, seed: number): void {
  const r = zufall(seed), n = Math.max(8, Math.round(h / 2.1)), schief = (r() - 0.5) * h * 0.05, luecke = r() * 6;
  b.zug([[x, y, Math.max(0.7, h * 0.016)], [x + schief, y - h, 0.35]], () => f(0, 0));
  for (let i = 0; i < n; i++) {
    const t = (i + r() * 0.6) / n, w = breit * (1 - t) ** 0.92 * (0.62 + 0.62 * rausch(t * 9, luecke, seed)) + 0.6, yy = y - h * (0.07 + t * 0.9), X = x + schief * t;
    for (let k = 0; k < 6; k++) {
      const s = k < 3 ? -1 : 1, spitze = k % 3 === 2, q = 0.5 + r() * 0.5, ton = klemme(0.05 + (r() - 0.45) * 0.2 + (spitze ? 0.2 : 0) + t * 0.1);
      const wi = 0.3 + r() * 0.4 - t * 0.25, l = Math.min(w * (spitze ? 0.3 : 0.55) * q, 13), d = spitze ? w * 0.82 * q : l;
      const dick = klemme(h * 0.013 + r() * 0.5, 0.65, 2.1);
      b.strich(X + s * Math.cos(wi) * d, yy + Math.sin(wi) * d, s > 0 ? wi : Math.PI - wi, l + 0.8, dick, f(ton, s * (spitze ? 0.62 : 0.24)), 0.95, seed + i * 7 + k, { form: 1, var: 0.2 });
    }
  }
}

/** Runder Laubbaum aus drei bis fünf Ballen; das Himmelslicht von oben steckt schon im Ton. */
export function fernbaum(b: Tonbild, x: number, y: number, h: number, f: Toenung, seed: number): void {
  const r = zufall(seed), n = 3 + Math.floor(r() * 3), gr = Math.max(1.6, h * 0.05);
  b.zug([[x, y, h * 0.035 + 0.5], [x + (r() - 0.5) * 4, y - h * 0.5, h * 0.02 + 0.4]], () => f(0, 0));
  for (let i = 0; i < n; i++) {
    const lage: [number, number, number, number] = [x + (r() - 0.5) * h * 0.5, y - h * (0.42 + (0.42 * i) / n + r() * 0.08), h * (0.24 + r() * 0.1), h * (0.18 + r() * 0.07)];
    for (const s of blattstriche(lage, 30 + h * 2.2, gr, seed + i * 31)) {
      const grund = s.grund - 0.07 - s.uy * 0.275, k = (s.kern ? 0.82 : 1) * (0.12 + s.t * 0.88) * 0.85;
      if (s.t > 0.45 && grund < s.t * 0.62 - 0.29) continue;
      b.strich(s.x, s.y, s.win, s.l, s.b, f(klemme(grund * k + s.rest), klemme(s.ux * k * 1.22, -1, 1)), 0.95, s.seed, { form: s.kern ? 0 : 1, var: 0.2, trocken: 0.35 });
    }
  }
}

/** Tönung: Töne rücken um `ruhe` auf den zweiten Ton einer Farbreihe mit `farben` Farben zusammen. */
export function ruhig(farben: number, ruhe: number): Toenung {
  const mitte = 1 / (farben - 1);
  return (ton, licht) => [mitte + (ton - mitte) * (ton > mitte ? 1 - ruhe : 1 - ruhe * 0.4), pm(licht * (1 - ruhe * 0.75)), 0];
}
