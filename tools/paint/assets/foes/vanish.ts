// Tod der Schattenbrut: Trefferblitz, dann frisst sich eine violette Glutkante vom Herzen nach außen, der Leib vergeht in schwarzem Rauch und Funken.
import { fbm, glatt, hex, klemme, mix, mix3, zufall, type Ebenen, type RGB } from '../../core';
import { wolke } from './dust';
import type { Glut } from './glow';
import { TAU, type P2 } from './rig';
import { MAGENTA, VIOLETT, WEISSGLUT } from './tones';

const RUSS: RGB = hex('#0a0710');
const RAUCH: RGB = hex('#3a2a4a');
const LILA: RGB = hex('#6a3a78');

/** Zeiten in Bildern (`von`, `bis` Zerfall, `schluss` letztes, leeres Bild), `gross` = Höhe der Gestalt in Einheiten, `koerper` = Stellen, aus denen beim Bild i Rauch steigt. */
export interface Ende { fps: number; treffer: P2; von: number; bis: number; schluss: number; gross: number; herz: (i: number) => P2; koerper: (i: number) => P2[]; seed: number }

/** Fortschritt des Zerfalls 0..1 beim Bild i. */
export const fortschritt = (o: Ende, i: number) => klemme((i - o.von) / (o.bis - o.von));

/** Löst Farbe und Normalen auf; am Rand verkohlt der Leib, die Kante glüht. f = Punkte je Einheit. */
export function zerfall(e: Ebenen, l: Glut, o: Ende, i: number): void {
  const d = fortschritt(o, i), glut = l.e.glut;
  if (d <= 0 || !glut) return;
  const { farbe } = e, normal = e.normal ?? farbe, f = l.f, herz = o.herz(i), s = o.gross / 8, T = mix(-0.02, 1.3, d);
  for (let y = 0; y < farbe.h; y++) for (let x = 0; x < farbe.w; x++) {
    const k = (y * farbe.w + x) * 4, a = farbe.d[k + 3];
    if (a <= 0) continue;
    const X = (x + 0.5 - e.fx) / f, Y = (y + 0.5 - e.fy) / f, n = fbm(X / s + 60, Y / (s * 1.25) + 60, 3, o.seed);
    const u = 0.32 + 0.56 * klemme(Math.hypot(X - herz[0], Y - herz[1]) / (o.gross * 0.75)) + (n - 0.5) * 1.05 - T, sicht = klemme(u / 0.04), kohle = mix(0.25, 1, glatt(0.02, 0.24, u));
    const kante = u > 0 && u < 0.11 ? glatt(0.11, 0.02, u) * glatt(0.4, 0.62, fbm(X / (s * 0.6) + 9, Y / (s * 0.6) + 9, 2, o.seed + 1)) * a : 0;
    for (let c = 0; c < 4; c++) {
      normal.d[k + c] *= sicht;
      farbe.d[k + c] *= c < 3 ? sicht * kohle : sicht;
      if (c < 3) glut.d[k + c] = glut.d[k + c] * sicht + [1.05, 0.36, 1][c] * kante;
    }
  }
}

/** Rauch und Funken des Zerfalls beim Bild i. */
export function rauch(e: Ebenen, l: Glut, o: Ende, i: number): void {
  const r = zufall(o.seed * 7 + 5), G = o.gross, N = 46;
  for (let n = 0; n < N; n++) {
    const geburt = mix(o.von - 1, o.bis - 1, (n + r()) / N), leben = Math.min((0.3 + 0.26 * r()) * o.fps, o.schluss - geburt), stellen = o.koerper(geburt), p = stellen[Math.floor(r() * stellen.length)];
    const [z1, z2, z3, z4, z5] = [r(), r(), r(), r(), r()], t = (i - geburt) / leben;
    if (t <= 0 || t >= 1) continue;
    const x = p[0] + (z1 - 0.5) * G * 0.16 + (z2 - 0.4) * G * 0.2 * t, y = Math.min(-G * 0.03, p[1] + (z3 - 0.5) * G * 0.12) - G * (0.1 + 0.2 * z4) * t;
    wolke(e, l.f, { ort: [x, y], r: G * (0.085 + 0.06 * z5) * (0.7 + 1.15 * t), tief: RUSS, hell: mix3(RAUCH, LILA, z2 * 0.7), deck: 0.92 * glatt(0, 0.14, t) * (1 - t) ** 0.8, seed: n + 1, dreh: z1 * TAU + t * 1.6 });
  }
  for (let n = 0; n < N; n++) {
    const geburt = mix(o.von - 0.5, o.bis - 0.5, r()), leben = Math.min((0.22 + 0.24 * r()) * o.fps, o.schluss - geburt), stellen = o.koerper(geburt), p = stellen[Math.floor(r() * stellen.length)];
    const [z1, z2, z3] = [r(), r(), r()], t = (i - geburt) / leben;
    if (t <= 0 || t >= 1) continue;
    const vx = (z1 - 0.5) * G * 0.4, vy = -G * (0.12 + 0.3 * z2);
    l.funke([p[0] + vx * t, p[1] + vy * t], Math.atan2(vy, vx), G * (0.006 + 0.006 * z3), klemme(t * 1.4), (1 - t) ** 0.7, n);
  }
}

/** Blitz des Treffers mit wegspritzenden Funken; `t` = Bilder seit dem Treffer. */
export function blitz(l: Glut, o: Ende, t: number): void {
  if (t < 0 || t >= 3) return;
  const k = 1 - t / 3, r = zufall(o.seed + 8), G = o.gross;
  l.schein(o.treffer, G * 0.26, MAGENTA, 0.8 * k * k).schein(o.treffer, G * 0.1, WEISSGLUT, 1.1 * k * k, 1.4);
  for (let i = 0; i < 12; i++) {
    const w = -1.1 + r() * 2.2 + (i % 4 ? Math.PI : 0), d = G * (0.05 + (1 - k) * (0.16 + 0.24 * r()));
    l.tupf([o.treffer[0] + Math.cos(w) * d, o.treffer[1] + Math.sin(w) * d], w, G * 0.035 * k, G * 0.006, mix3(WEISSGLUT, i % 3 ? MAGENTA : VIOLETT, 1 - k), k, i);
  }
}
