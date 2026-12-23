// Holzwerk: Balken, Bohlenwände, angespitzte Pfähle und Seilbünde, jedes Stück mit eigener Maserung, Rissen und schiefen Kanten.
// Gemalt wird mit Punkten in Einheiten des Blatts; `ton` tauscht das Holz (HOLZ, HOLZ_FRISCH, zier der Stufe 1).
import { glied, hash2, klemme, kurve, mix3, zufall, type Gl, type Pt } from '../../../core';
import { bemoost, HOLZ, HOLZ_FRISCH, maserung, SEIL, SEIL_D, stimme, type Ton } from './materials';
import type { Bau } from './sheet';

/** Rundholz oder Balken von A nach B, `d` halbe Dicke. `lk` < 1 legt es in Schatten. */
export function balken(b: Bau, [x0, y0]: [number, number], [x1, y1]: [number, number], d: number, seed: number, o: { ton?: Ton; lk?: number; ao?: number } = {}): void {
  const w = Math.atan2(y1 - y0, x1 - x0), c = Math.cos(w), s = Math.sin(w), t = o.ton ?? HOLZ, biege = (hash2(seed, 3) - 0.5) * d * 0.7, l = Math.hypot(x1 - x0, y1 - y0);
  const f = maserung(seed, t), k = o.lk ?? 1;
  b.form(glied([[x0, y0, d * 0.96], [(x0 + x1) / 2 - s * biege, (y0 + y1) / 2 + c * biege, d * 1.04], [x1, y1, d * 0.92]]), {
    f: (x, y) => { const q = f((y - y0) * c - (x - x0) * s, (x - x0) * c + (y - y0) * s); return [q[0] * k, q[1] * k, q[2] * k]; }, rund: d * 0.85, ao: o.ao ?? 0.5, aoR: d * 1.1, win: w, lk: k,
  });
  for (let i = 0; i < l / 45; i++) {
    const u = 0.1 + hash2(seed, 10 + i) * 0.6, v = (hash2(seed, 20 + i) - 0.5) * d, lang = 0.08 + hash2(seed, 30 + i) * 0.14, p = (q: number): Gl => [x0 + (x1 - x0) * q - s * v, y0 + (y1 - y0) * q + c * v, 0.5];
    b.wulst(glied([p(u), p(u + lang)], 4), -0.9, 0.8, -0.45);
  }
}

/** Seilbund um eine Kreuzung: mehrere Windungen, ab und zu ein loses Ende. */
export function seilbund(b: Bau, x: number, y: number, d: number, seed: number, neig = 0.4): void {
  const r = zufall(seed), n = Math.max(2, Math.round(d * 0.7));
  for (let k = 0; k < n; k++) {
    const q = x + (k - (n - 1) / 2) * 1.9;
    b.strich([[q - d * neig * 0.5, y - d, 0.95], [q + (r() - 0.5), y, 1.2], [q + d * neig * 0.5, y + d, 0.95]], mix3(SEIL, SEIL_D, r() * 0.75), { ao: 0.45, aoR: 1.2 });
  }
  if (r() < 0.45) b.strich([[x, y + d, 0.8], [x + 1 + r() * 2, y + d * 2, 0.7], [x - 1, y + d * 2.8, 0.3]], SEIL);
}

export interface Pfahl { x: number; w: number; h: number; neig: number; seed: number; bruch?: boolean; fuss?: number; ton?: Ton; spitze?: number }

/** Angespitzter Pfahl, unten im Boden; `bruch` = abgebrochen und zersplittert. */
export function pfahl(b: Bau, p: Pfahl): void {
  const { x, w, neig: n, seed } = p, r = zufall(seed), H = p.h, fuss = p.fuss ?? 6, sp = p.spitze ?? 9 + r() * 9, kn = (r() - 0.5) * 2, k = seed % 97, t = p.ton ?? HOLZ;
  const ganz: Pt[] = [[x - w, fuss, 1], [x - w * 0.96 + n * 0.45 + kn, -H * 0.5], [x - w * 0.86 + n, -H + sp, 1], [x - w * 0.14 + n * 1.05, -H, 1], [x + w * 0.2 + n * 1.05, -H + 1.2, 1], [x + w * 0.88 + n, -H + sp * 0.9, 1], [x + w * 0.96 + n * 0.45 + kn, -H * 0.5], [x + w, fuss, 1]];
  const bruch: Pt[] = [[x - w, fuss, 1], [x - w * 0.9 + n * 0.5, -H + 4, 1], [x - w * 0.4 + n * 0.5, -H - 6, 1], [x - w * 0.1 + n * 0.5, -H + 3, 1], [x + w * 0.4 + n * 0.5, -H - 12, 1], [x + w * 0.9 + n * 0.5, -H + 7, 1], [x + w, fuss, 1]];
  const holz = bemoost(maserung(k, t), k, -34, 0);
  b.form(kurve(p.bruch ? bruch : ganz), { f: (X, Y) => (!p.bruch && Y < -H + sp ? mix3(maserung(k, t)(X, Y), HOLZ_FRISCH.g, 0.45) : holz(X, Y)), rund: w * 0.75, ao: 0.55, aoR: 3, win: 1.55 });
  for (let q = 0; q < 3; q++) {
    const a = x - w * 0.5 + r() * w, y = -r() * H * 0.8;
    b.wulst(glied([[a, y, 0.5], [a + n * 0.12, y - 10 - r() * 14, 0.7], [a + n * 0.2, y - 28, 0.2]]), -0.9, 0.9, -0.5);
  }
}

export interface Bohlen { x0: number; x1: number; oben: number; unten: number; seed: number; ton?: Ton; breite?: number; lk?: number; schief?: number; ungleich?: number }

/** Wand oder Brüstung aus stehenden Bohlen; `ungleich` = wie verschieden hoch die Bretter enden. */
export function bohlenwand(b: Bau, o: Bohlen): void {
  const r = zufall(o.seed), br = o.breite ?? 7, un = o.ungleich ?? 0, sch = o.schief ?? 0;
  for (let x = o.x0, i = 0; x < o.x1 - 1; i++) {
    const w = klemme(br * (0.75 + r() * 0.5), 2, o.x1 - x), y = o.oben - r() * un, n = (r() - 0.5) * sch, t = o.ton ?? HOLZ, dunkel = (o.lk ?? 1) * (0.86 + r() * 0.2), f = maserung(o.seed + i * 5, t);
    b.form(kurve([[x, o.unten, 1], [x + n, y + (r() - 0.5) * 2, 1], [x + w / 2 + n, y - (un ? 1.5 : 0), un ? 0 : 1], [x + w - 0.5 + n, y + (r() - 0.5) * 2, 1], [x + w - 0.5, o.unten, 1]], true, 3), {
      f: (X, Y) => { const c = f(X, Y); return [c[0] * dunkel, c[1] * dunkel, c[2] * dunkel]; }, rund: 1.6, ao: 0.45, aoR: 1.4, win: 1.57, lk: o.lk ?? 1,
    });
    if (r() < 0.6) b.strich([[x + w / 2 + n * 0.8, y + 4, 0.55], [x + w / 2 + n * 0.8, y + 4.8, 0.55]], stimme(t, -1));
    x += w;
  }
}
