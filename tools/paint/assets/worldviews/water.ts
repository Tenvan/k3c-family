// Wasser: Spiegelbild der fertigen Welt, von Wellen verzogen, darüber waagrechte Striche und Glanz unter den Lichtern.
import { Bild, fbm, glatt, helligkeit, klemme, lege, mix, mix3, strich, zufall, type RGB } from '../../core';
import { an } from './land';
import { H, W } from './stage';

export interface Lichtbahn { x: number; f: RGB; k: number; b: number }
/** `linie` = Uferlinie je Spalte, `farbe` = Eigenfarbe, `k` = ihr Anteil am Ufer, `tief` = Anteil am unteren Bildrand. */
export interface Wasser { linie: Float32Array; farbe: RGB; k: number; tief: number; glanz: RGB; bahnen: Lichtbahn[]; seed: number; ruhig?: number; streck?: number; bis?: number }

export function wasser(z: Bild, welt: Bild, q: Wasser): void {
  const r = zufall(q.seed), ruhe = 1 - (q.ruhig ?? 0), bis = q.bis ?? H, oben = Math.floor(Math.min(...q.linie));
  const eben = q.linie.map((_v, x) => { let s = 0; for (let i = -12; i <= 12; i++) s += an(q.linie, x + i * 30); return s / 25; });
  const tiefe = (x: number, y: number) => klemme((y - an(q.linie, x)) / (H - oben));
  // Am Ufer spiegelt die Wasserlinie, weiter draußen eine ruhige Gerade, sonst kippte das Spiegelbild mit
  const quelle = (x: number, y: number) => { const a = an(q.linie, x), m = mix(a, an(eben, x), glatt(0, 70, y - a)); return Math.min(a - 1, m - (y - m) * (q.streck ?? 1.25) - 1); };
  const lies = (x: number, y: number): RGB => { const X = klemme(Math.round(x), 0, W - 1), i = (klemme(Math.round(y), 0, H - 1) * W + X) * 4; return [welt.d[i], welt.d[i + 1], welt.d[i + 2]]; };
  const ton = (c: RGB, x: number, y: number): RGB => {
    const t = tiefe(x, y), l = helligkeit(...c), k = mix(q.k, q.tief, t) * (1 - klemme((l - 0.72) * 2.2) * 0.8), d = 0.97 - 0.22 * t;
    return [0, 1, 2].map((e) => mix(c[e] * d, q.farbe[e] * (0.5 + l), k)) as RGB;
  };
  const s = new Bild(W, H).fuelle((x, y) => {
    const n = y - q.linie[x] + 0.5;
    if (n <= 0 || y > bis) return null;
    const t = tiefe(x, y), dx = (fbm(x / (40 + 90 * t), y / (3 + 9 * t), 3, 21 + q.seed) - 0.5) * (6 + 46 * t) * ruhe, dy = (fbm(x / 60, y / (3 + 5 * t), 2, 22 + q.seed) - 0.5) * (3 + 22 * t) * ruhe;
    const summe: RGB = [0, 0, 0];
    for (let k = -1; k <= 1; k++) lies(x + dx + k * (1 + 5 * t), quelle(x, y) + dy + k * 3 * t).forEach((c, e) => { summe[e] += (c / 3) * (1 - 0.42 * Math.exp(-n / 5)); });
    return [...ton(summe, x, y), klemme(n * 0.5)] as [number, number, number, number];
  });
  lege(z, s, 0, 0);
  for (let i = 0; i < 15000; i++) {
    const t = r() ** 1.15, x = r() * W, y = an(q.linie, x) + 3 + t * (H - an(q.linie, x)), l = (7 + 46 * t) * (0.5 + r()), b = 0.7 + 3.1 * t * (0.6 + r() * 0.6);
    if (y > bis || y < an(q.linie, x - l) + 1 || y < an(q.linie, x + l) + 1) continue;
    const c = ton(lies(x + (r() - 0.5) * (8 + 60 * t) * ruhe, quelle(x, y) + (r() - 0.5) * (8 + 50 * t) * ruhe), x, y), g = 0.93 + r() * 0.16;
    strich(z, x, y, (r() - 0.5) * 0.03, l, b, [c[0] * g, c[1] * g, c[2] * g], 0.5, i, { form: r() < 0.7 ? 1 : 0, var: 0.08, trocken: 0.8 });
  }
  glitzern(z, q, r, bis);
  for (let i = 0; i < 520; i++) {
    const t = r() ** 1.2, x = r() * W, y = an(q.linie, x) + 8 + t * (H - an(q.linie, x));
    if (y > bis || fbm(x / 170, y / 22, 3, 44) < 0.55) continue;
    strich(z, x, y, 0, (5 + 24 * t) * (0.5 + r()), 0.5 + 0.9 * t, mix3(lies(x, quelle(x, y)), q.glanz, 0.5), 0.3 + 0.2 * r(), i, { form: 1, var: 0 });
  }
}

/** Glanzstriche, dicht in den Lichtbahnen. */
function glitzern(z: Bild, q: Wasser, r: () => number, bis: number): void {
  for (const bahn of q.bahnen) for (let i = 0; i < 330 * bahn.k; i++) {
    const t = r() ** 1.35, g = (r() + r() + r() - 1.5) / 1.5, x = bahn.x + g * bahn.b * (0.5 + 1.5 * t) * 1.5, u = an(q.linie, x), y = u + 6 + t * (H - u - 5);
    if (y > bis) continue;
    strich(z, x, y, 0, (4 + 26 * t) * (0.4 + r()), 0.6 + 1.7 * t * r(), bahn.f, Math.exp(-g * g * 2.4) * (1 - 0.45 * t) * 0.85, i, { form: 1, var: 0 });
  }
}
