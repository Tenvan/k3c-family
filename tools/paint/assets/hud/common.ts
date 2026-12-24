// Gemeinsames der Anzeige: Umrisse, Farben, Münzen und das Licht. Über dem Bild leuchtet keine Szene, darum steckt das Licht hier schon in der
// Farbe (von links oben, mit Glanz auf Gold), und ein weicher dunkler Saum hebt jedes Stück vom Himmel ab. Eine Einheit = ein Bildpunkt bei 1080p.
import { backe, Bild, glatt, hex, klemme, mix3, weich, type Bewegung, type Blatt, type Ebenen, type Gl, type Pt, type RGB, type Stueck } from '../../core';

export type P2 = [number, number];
export const GOLD = hex('#e6ab3e'), GOLD_D = hex('#96591c'), GOLD_H = hex('#ffe59c');
export const SILBER = hex('#a9bccb'), SILBER_D = hex('#53657a'), SILBER_H = hex('#eef7ff');
export const DUNKEL = hex('#1b1420');

/** Lage eines Teils im Blatt: verschoben nach (x, y), um w gedreht, s-fach groß. */
export function lage(x: number, y: number, w = 0, s = 1) {
  const c = Math.cos(w) * s, q = Math.sin(w) * s, p = (u: number, v: number): P2 => [x + u * c - v * q, y + u * q + v * c];
  return {
    p,
    pt: (l: Pt[]): Pt[] => l.map(([u, v, e]) => [...p(u, v), e] as Pt),
    gl: (l: Gl[]): Gl[] => l.map(([u, v, b]) => [...p(u, v), b * s] as Gl),
    li: (l: P2[]): P2[] => l.map(([u, v]) => p(u, v)),
  };
}

/** Ellipse als Umriss, um w gedreht. */
export function oval(x: number, y: number, rx: number, ry: number, w = 0, n = 40): P2[] {
  const l = lage(x, y, w);
  return Array.from({ length: n }, (_v, i) => l.p(Math.cos((i / n) * Math.PI * 2) * rx, Math.sin((i / n) * Math.PI * 2) * ry));
}

/** Goldton nach der Höhe zwischen `oben` und `unten`. */
export const goldlauf = (oben: number, unten: number) => (_x: number, y: number): RGB => {
  const t = klemme((y - oben) / (unten - oben));
  return t < 0.45 ? mix3(GOLD_H, GOLD, t / 0.45) : mix3(GOLD, GOLD_D, (t - 0.45) / 0.7);
};

/** Münze mit Rand und vertieftem Feld; `platt` = Höhe zu Breite, `hell` 0..1. */
export function muenze(b: Blatt, x: number, y: number, r: number, platt: number, w: number, hell: number, ao = 0.6): void {
  b.form(oval(x + 0.3, y + r * 0.18, r, r * platt, w), { f: hex('#7c4a18'), rund: r * 0.2, ao, aoR: r * 0.25, glanz: 0.4 });
  b.form(oval(x, y, r, r * platt, w), { f: mix3(hex('#d58f28'), hex('#ffd25c'), hell), rund: r * 0.24, ao: 0, glanz: 1 });
  b.form(oval(x, y, r * 0.68, r * platt * 0.68, w), { f: mix3(hex('#b06c1c'), hex('#eeb040'), hell), rund: r * 0.18, flach: -0.9, ao: 0.2, aoR: r * 0.1, glanz: 0.7 });
}

const norm = (v: number[]) => { const l = Math.hypot(...v); return v.map((q) => q / l); };
/** Hauptlicht von links oben, Glanzrichtung (halb zum Betrachter) und warmer Widerschein von rechts unten. */
const LICHT = norm([-0.55, -0.72, 0.62]), HALB = norm([LICHT[0], LICHT[1], LICHT[2] + 1]), WIDER = norm([0.6, 0.7, 0.35]);
const punktlich = (n: number[], l: number[]) => Math.max(0, n[0] * l[0] + n[1] * l[1] + n[2] * l[2]);

/** Rechnet das Licht aus den Normalen in die Farbe des Blatts ein. */
export function belichte(b: Blatt): void {
  for (let i = 0; i < b.a.length; i++) {
    const a = b.a[i];
    if (a <= 0) continue;
    const nx = b.nx[i] / a, ny = b.ny[i] / a, n = [nx, ny, Math.sqrt(Math.max(0.02, 1 - nx * nx - ny * ny))], lk = b.lk[i], g = b.gl[i] / a;
    const licht = 0.36 + 1.12 * punktlich(n, LICHT) * lk, wider = 0.2 * punktlich(n, WIDER) ** 2, glanz = (0.95 * punktlich(n, HALB) ** 26 + 0.16 * punktlich(n, HALB) ** 6) * g * lk;
    const ton = [licht + wider * 1.2, licht * 0.985 + wider * 0.8, licht * 0.95 + 0.05 + wider * 0.4], hell = [1, 0.95, 0.8];
    for (let c = 0; c < 3; c++) b.alb[i * 3 + c] = Math.min(a, b.alb[i * 3 + c] * ton[c] + hell[c] * glanz * a);
  }
}

/** Weicher dunkler Saum unter dem Bild. */
export function saum(q: Bild, radius: number, k: number): Bild {
  const s = weich(q, radius), o = new Bild(q.w, q.h);
  for (let i = 0; i < q.d.length; i += 4) {
    const a = q.d[i + 3], d = Math.min(1, s.d[i + 3] * 1.5) * k * (1 - a);
    for (let c = 0; c < 3; c++) o.d[i + c] = q.d[i + c] + [0.035, 0.03, 0.06][c] * d;
    o.d[i + 3] = a + d;
  }
  return o;
}

/** Belichtet und backt ein Blatt; `dichte` = Bildpunkte je Einheit, `rand` = Breite des Saums in Einheiten. */
export function fertig(b: Blatt, dichte: number, fuss: P2 = [0, 0], rand = 3, k = 0.62): Ebenen {
  belichte(b);
  const e = backe(b, dichte, fuss);
  return { farbe: rand > 0 ? saum(e.farbe, (rand * dichte) / 2, k) : e.farbe, fx: e.fx, fy: e.fy };
}

/** Stern aus Licht: heller Kern, zwei lange und zwei kurze Strahlen, gerade Farbe mit Deckkraft. */
export function lichtstern(r: number, dichte: number): Ebenen {
  const n = Math.ceil(r * 2 * dichte), m = n / 2;
  const strahl = (u: number, v: number, l: number, b: number) => klemme(1 - Math.abs(u) / l) ** 1.6 * klemme(1 - Math.abs(v) / (b * (1 - Math.abs(u) / l) + 0.02));
  const farbe = new Bild(n, n).fuelle((x, y) => {
    const u = (x + 0.5 - m) / m, v = (y + 0.5 - m) / m, d = Math.hypot(u, v), s = (u + v) * Math.SQRT1_2, t = (u - v) * Math.SQRT1_2;
    const a = klemme(Math.max(strahl(v, u, 1, 0.075), strahl(u, v, 0.78, 0.07), strahl(s, t, 0.42, 0.05), strahl(t, s, 0.42, 0.05)) + glatt(0.3, 0, d) + 0.34 * klemme(1 - d) ** 3);
    const w = glatt(0.55, 0.05, d);
    return a > 0.003 ? [1, 0.86 + 0.13 * w, 0.52 + 0.42 * w, a] : null;
  });
  return { farbe, fx: m, fy: m };
}

/** Bewegung aus einem einzigen Bild. */
export const still = (male: () => Ebenen, punkte?: Record<string, P2>): Bewegung => ({ frames: 1, fps: 1, male, ...(punkte ? { punkte: () => punkte } : {}) });

/** Stück der Anzeige: `dichte` Bildpunkte je Einheit (Bildpunkt bei 1080p); eine Unit der Anzeige hat eine Einheit. */
export const stueck = (name: string, dichte: number, bewegungen: Record<string, Bewegung>): Stueck => ({ id: `anzeige/${name}`, masstab: dichte, bewegungen });
