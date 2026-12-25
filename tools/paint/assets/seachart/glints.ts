// Wellenglanz: eine in beide Richtungen nahtlose Kachel voller Lichtfunken auf den Wellen, als Schleife. Das Spiel legt sie in Bahnen übers Meer.
import { Bild, klemme, mix3, zufall, type Ebenen } from '../../core';

export const KACHEL: [number, number] = [512, 256];

const FUNKEN = (() => {
  const r = zufall(71);
  return Array.from({ length: 210 }, (_v, i) => ({ x: r() * KACHEL[0], y: r() * KACHEL[1], l: 3 + r() * 8, takt: r(), hell: 0.35 + r() * 0.65, stern: i % 9 === 0 }));
})();

export function maleGlanz(t: number): Ebenen {
  const [w, h] = KACHEL, m = new Bild(w, h);
  for (const f of FUNKEN) {
    const an = Math.max(0, Math.sin((t + f.takt) * 6.28318)) ** 1.7 * f.hell, l = f.l * (0.6 + an * 0.6), cx = f.x + Math.sin((t + f.takt) * 6.28318) * 2.4;
    if (an < 0.04) continue;
    for (let j = -7; j <= 7; j++) for (let i = -14; i <= 14; i++) {
      const strich = klemme(1 - Math.abs(i) / l) * klemme(1.25 - Math.abs(j) / 1.1), stern = f.stern ? klemme(1 - Math.abs(j) / 7) ** 2 * klemme(1.1 - Math.abs(i) / 1.2) * 0.8 : 0, a = Math.max(strich, stern) * an;
      if (a > 0.01) m.punkt((Math.floor(cx + i) + w) % w, (Math.floor(f.y + j) + h) % h, mix3([1, 0.74, 0.42], [1, 0.97, 0.86], a), a);
    }
  }
  // Der Packer beschneidet auf Sichtbares: zwei fast unsichtbare Eckpunkte halten die Kachel auf voller Größe
  for (const [x, y] of [[0, 0], [w - 1, h - 1]]) if (m.d[(y * w + x) * 4 + 3] < 0.02) m.punkt(x, y, [1, 0.9, 0.7], 0.02);
  return { farbe: m, fx: 0, fy: 0 };
}
