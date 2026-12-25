// Zierstücke der Karte: Umrisse, Gold und Tuch mit eingemaltem Licht von links oben und weichem dunklem Saum. Eine Einheit = ein Bildpunkt.
import { backe, Bild, fbm, hex, klemme, kurve, mix, mix3, skaliere, weich, type Blatt, type Ebenen, type Form, type Pt, type RGB } from '../../core';

export type P2 = [number, number];
export const GOLD = hex('#e2a63c'), GOLD_D = hex('#8d541c'), GOLD_H = hex('#ffe7a8');
export const KOENIGSBLAU = hex('#27488c'), NACHTBLAU = hex('#101c38'), PURPUR = hex('#a02c2c'), ELFENBEIN = hex('#efe2c4');

export const oval = (x: number, y: number, rx: number, ry = rx, n = 48): P2[] => Array.from({ length: n }, (_v, i) => [x + Math.cos((i / n) * 6.28318) * rx, y + Math.sin((i / n) * 6.28318) * ry]);

/** Gehämmertes Gold: Ton nach Höhe zwischen `o` und `u`, feine Flecken. */
export const goldton = (o: number, u: number) => (x: number, y: number): RGB => {
  const t = klemme((y - o) / (u - o) + (fbm(x / 7, y / 7, 2, 3) - 0.5) * 0.3);
  return t < 0.45 ? mix3(GOLD_H, GOLD, t / 0.45) : mix3(GOLD, GOLD_D, (t - 0.45) / 0.75);
};
export const tuchton = (f: RGB, wild = 0.35) => (x: number, y: number): RGB => { const k = 1 + (fbm(x / 16, y / 26, 3, 5) - 0.5) * 2 * wild; return [f[0] * k, f[1] * k, f[2] * k]; };

const einheit = (v: number[]) => { const l = Math.hypot(...v); return v.map((q) => q / l); };
const LICHT = einheit([-0.6, -0.66, 0.6]), HALB = einheit([LICHT[0], LICHT[1], LICHT[2] + 1]);
const teil = (n: number[], l: number[]) => Math.max(0, n[0] * l[0] + n[1] * l[1] + n[2] * l[2]);

/** Rechnet das Licht in die Farbe des Blatts, backt es und legt den Saum darunter. */
export function praege(b: Blatt, fuss: P2 = [0, 0], saum = 3, k = 0.6, dichte = 1): Ebenen {
  for (let i = 0; i < b.a.length; i++) {
    const a = b.a[i];
    if (a <= 0) continue;
    const nx = b.nx[i] / a, ny = b.ny[i] / a, n = [nx, ny, Math.sqrt(Math.max(0.02, 1 - nx * nx - ny * ny))], g = b.gl[i] / a;
    const licht = 0.38 + 1.1 * teil(n, LICHT) * b.lk[i], glanz = (0.9 * teil(n, HALB) ** 24 + 0.18 * teil(n, HALB) ** 6) * g * b.lk[i];
    for (let c = 0; c < 3; c++) b.alb[i * 3 + c] = Math.min(a, b.alb[i * 3 + c] * licht * [1.03, 1, 0.94][c] + [1, 0.93, 0.76][c] * glanz * a);
  }
  const e = backe(b, dichte, fuss), klar = skaliere(new Bild(b.w, b.h).fuelle((x, y) => { const i = y * b.w + x, a = b.a[i]; return a > 0 ? [b.alb[i * 3] / a, b.alb[i * 3 + 1] / a, b.alb[i * 3 + 2] / a, a] : null; }), e.farbe.w, e.farbe.h);
  // halb Strich, halb Vorlage: So kleine Stücke fransen sonst aus
  for (let i = 0; i < klar.d.length; i++) e.farbe.d[i] = mix(klar.d[i], e.farbe.d[i], 0.42);
  if (!saum) return { farbe: e.farbe, fx: e.fx, fy: e.fy };
  const s = weich(e.farbe, saum * dichte), o = new Bild(e.farbe.w, e.farbe.h);
  for (let i = 0; i < o.d.length; i += 4) {
    const a = e.farbe.d[i + 3], d = Math.min(1, s.d[i + 3] * 1.6) * k * (1 - a);
    for (let c = 0; c < 3; c++) o.d[i + c] = e.farbe.d[i + c] + [0.03, 0.03, 0.06][c] * d;
    o.d[i + 3] = a + d;
  }
  return { farbe: o, fx: e.fx, fy: e.fy };
}

/** Goldene Form mit Standardwölbung. */
export const gold = (o: number, u: number, zusatz: Partial<Form> = {}): Form => ({ f: goldton(o, u), rund: 3, ao: 0.4, aoR: 3, glanz: 0.9, ...zusatz });

/** Krone mit drei Zacken und Kugeln um (x, y), Breite 2·r. */
export function krone(b: Blatt, x: number, y: number, r: number): void {
  const p = (u: number, v: number, e = 1): Pt => [x + u * r, y + v * r, e], g = gold(y - r * 0.8, y + r * 0.6, { rund: r * 0.14, ao: 0.5, aoR: r * 0.2 });
  b.form(kurve([p(-0.86, 0.5), p(-1, -0.42), p(-0.52, 0.02), p(0, -0.72), p(0.52, 0.02), p(1, -0.42), p(0.86, 0.5)], true, 5), g);
  b.form(kurve([p(-0.88, 0.34), p(0.88, 0.34), p(0.84, 0.66), p(-0.84, 0.66)], true, 4), g);
  for (const [u, v, k] of [[-1, -0.5, 0.13], [0, -0.82, 0.16], [1, -0.5, 0.13]]) b.form(oval(x + u * r, y + v * r, k * r, k * r, 14), g);
  for (const u of [-0.5, 0, 0.5]) b.form(oval(x + u * r, y + 0.5 * r, 0.09 * r, 0.09 * r, 12), { f: u ? KOENIGSBLAU : PURPUR, rund: 2, glanz: 1, ao: 0.4, aoR: 2 });
}
