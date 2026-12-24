// Wischer der Höhlengegner: eine helle Sichel, die der Waffe folgt und nach hinten dünn ausläuft. Ein Teil leuchtet selbst, sonst verschluckt ihn das Dunkel der Höhle.
import { fbm, glatt, hex, klemme, mix, type Bild, type Ebenen, type RGB } from '../../core';
import type { Glut } from '../foes/glow';
import type { P2 } from '../foes/rig';

/** `bahn(q)` = innerer und äußerer Punkt, q = Bilder zurück (0 = jetzt); `lang` = Länge der Spur in Bildern, `k` = Deckung an der Waffe, `glut` = Anteil, der selbst leuchtet, `hinter` = der Leib verdeckt die Spur, `weich` = auch der Außenrand läuft aus. */
export interface Sichel { bahn: (q: number) => [P2, P2]; lang: number; k: number; glut?: number; farbe?: RGB; hinter?: boolean; weich?: boolean }

/** Deckung je Bildpunkt; Überlappungen zählen nur einmal. */
function spur(e: Ebenen, f: number, o: Sichel): Map<number, number> {
  const { w, h } = e.farbe, aus = new Map<number, number>(), N = 480;
  // Die Bahn darf vorn spitz sein: Die breiteste Stelle bestimmt, wie fein quer gemalt wird
  const breit = Math.ceil(Math.max(...[0, 0.5, 1].map((q) => o.bahn(q * o.lang)).map(([i, a]) => Math.hypot(a[0] - i[0], a[1] - i[1]))) * f * 2);
  for (let i = 0; i < N; i++) {
    const s = i / N, [a, b] = o.bahn(s * o.lang), alt = (1 - s) ** 1.05 * glatt(0, 0.05, s), innen = 0.86 * s ** 0.7;
    for (let j = 0; j <= breit; j++) {
      const t = mix(innen, 1, j / breit), x = Math.floor(e.fx + mix(a[0], b[0], t) * f), y = Math.floor(e.fy + mix(a[1], b[1], t) * f);
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const d = alt * glatt(0, 0.55, j / breit) * glatt(1, o.weich ? 0.45 : 0.93, j / breit) * (0.6 + 0.65 * fbm(t * 11 + 5, s * 1.6 + 5, 2, 23));
      if (d > (aus.get(y * w + x) ?? 0)) aus.set(y * w + x, d);
    }
  }
  return aus;
}

const lege = (z: Bild, i: number, ton: RGB, a: number) => {
  for (let c = 0; c < 4; c++) z.d[i + c] = (c < 3 ? ton[c] : 1) * a + z.d[i + c] * (1 - a);
};

export function sichel(e: Ebenen, l: Glut, o: Sichel): void {
  if (o.k <= 0) return;
  const farbe = o.farbe ?? hex('#f2f3ea'), glut = l.e.glut;
  for (const [p, d] of spur(e, l.f, o)) {
    const i = p * 4, a = klemme(d * o.k) * (o.hinter ? 1 - klemme(e.farbe.d[i + 3]) : 1);
    lege(e.farbe, i, farbe, a);
    if (e.normal) lege(e.normal, i, [0.5, 0.3, 0.8], a);
    if (glut) for (let c = 0; c < 3; c++) glut.d[i + c] += farbe[c] * a * (o.glut ?? 0.3);
  }
}
