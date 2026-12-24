// Wischer der Kristallwesen: eine helle Sichel, die der Klinge folgt und nach hinten dünn ausläuft. Ein Teil leuchtet selbst, sonst verschluckt ihn das Dunkel.
import { fbm, glatt, hex, klemme, mix, type Bild, type Ebenen, type RGB } from '../../core';
import type { Glut } from '../foes/glow';
import type { P2 } from '../foes/rig';

/** `bahn(q)` = innerer und äußerer Punkt vor q Bildern (0 = jetzt); `lang` = Länge der Spur in Bildern, `k` = Deckung an der Klinge, `glut` = Anteil, der selbst leuchtet, `kern` = Farbe des Schweifs an der Klinge, `alt` = wie schnell die Spur verblasst. */
export interface Sichel { bahn: (q: number) => [P2, P2]; lang: number; k: number; glut?: number; farbe?: RGB; kern?: RGB; alt?: number }

/** Deckung und Alter je Bildpunkt; Überlappungen zählen nur einmal. */
function spur(e: Ebenen, f: number, o: Sichel): Map<number, P2> {
  const { w, h } = e.farbe, aus = new Map<number, P2>(), N = 560, breit = Math.ceil(Math.max(...[0, 0.5, 1].map((q) => o.bahn(q * o.lang)).map(([i, a]) => Math.hypot(a[0] - i[0], a[1] - i[1]))) * f * 2);
  for (let i = 0; i < N; i++) {
    const s = i / N, [a, b] = o.bahn(s * o.lang), alt = (1 - s) ** (o.alt ?? 1.05) * glatt(0, 0.04, s), innen = 0.86 * s ** 0.7;
    for (let j = 0; j <= breit; j++) {
      const t = mix(innen, 1, j / breit), x = Math.floor(e.fx + mix(a[0], b[0], t) * f), y = Math.floor(e.fy + mix(a[1], b[1], t) * f);
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const d = alt * glatt(0, 0.55, j / breit) * glatt(1, 0.9, j / breit) * (0.6 + 0.65 * fbm(t * 11 + 5, s * 1.6 + 5, 2, 23));
      if (d > (aus.get(y * w + x)?.[0] ?? 0)) aus.set(y * w + x, [d, s]);
    }
  }
  return aus;
}
const lege = (z: Bild, i: number, ton: RGB, a: number) => {
  for (let c = 0; c < 4; c++) z.d[i + c] = (c < 3 ? ton[c] : 1) * a + z.d[i + c] * (1 - a);
};

/** Malt den Wischer hinter die Figur: Die Klinge selbst bleibt frei. */
export function sichel(e: Ebenen, l: Glut, o: Sichel): void {
  if (o.k <= 0) return;
  const farbe = o.farbe ?? hex('#d6efff'), kern = o.kern ?? hex('#ffffff'), glut = l.e.glut;
  for (const [p, [d, alter]] of spur(e, l.f, o)) {
    const i = p * 4, a = klemme(d * o.k) * (1 - klemme(e.farbe.d[i + 3])), hell = glatt(0.45, 0, alter), ton = [0, 1, 2].map((c) => mix(farbe[c], kern[c], hell)) as RGB;
    lege(e.farbe, i, ton, a);
    if (e.normal) lege(e.normal, i, [0.5, 0.3, 0.8], a);
    if (glut) for (let c = 0; c < 3; c++) glut.d[i + c] += ton[c] * a * (o.glut ?? 0.35);
  }
}
