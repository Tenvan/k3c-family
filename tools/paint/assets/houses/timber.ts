// Holzbau: Balken, Rundhölzer, Bretter- und Blockwände, Seilbünde, Leiter. Jedes Holz bekommt über seinen Seed eine eigene Maserung.
import { glied, klemme, kurve, mix3, zufall, type Form, type Gl, type Pt } from '../../core';
import { DUNKEL, HOLZ, SEIL, SEIL_D, stimme, type Ton } from '../shared/build/materials';
import type { Haus } from './sheet';
import { maser, moosig } from './tones';

/** Strecke [x0, y0, x1, y1]. */
export type Strecke = [number, number, number, number];

/** Behauener Balken mit vier Kanten, `d` = halbe Dicke. */
export function balken(h: Haus, [x0, y0, x1, y1]: Strecke, d: number, s: number, t: Ton = HOLZ, o: Partial<Form> = {}): void {
  const l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l, ny = (x1 - x0) / l, r = zufall(Math.abs(s) * 31 + 7), z = () => d * (0.93 + r() * 0.16), w = Math.atan2(y1 - y0, x1 - x0);
  const seite = (q: number, von: number, bis: number): Pt[] => [von, (von + bis) / 2, bis].map((u) => {
    const b = z() * q;
    return [x0 + (x1 - x0) * u + nx * b, y0 + (y1 - y0) * u + ny * b, 1];
  });
  h.form(kurve([...seite(1, 0, 1), ...seite(-1, 1, 0)], true, 3), { f: maser(s, t, w), rund: Math.max(1.6, d * 0.75), ao: 0.5, aoR: Math.max(2, d), win: w, ...o });
}

/** Rundholz (Stange, Stamm) mit weichen Enden. */
export function stange(h: Haus, p: Gl[], s: number, t: Ton = HOLZ, o: Partial<Form> = {}): void {
  const e = p[p.length - 1], w = Math.atan2(e[1] - p[0][1], e[0] - p[0][0]), dick = Math.max(...p.map((q) => q[2]));
  h.form(glied(p), { f: maser(s, t, w), rund: Math.max(1.4, dick * 0.9), ao: 0.45, aoR: Math.max(2, dick * 0.9), win: w, ...o });
}

export interface Wand { x0: number; x1: number; y0: number; y1: number }

/** Senkrechte Bretter zwischen x0 und x1; `oben` und `unten` als Höhe über x. */
export function bretter(h: Haus, [x0, x1]: [number, number], oben: (x: number) => number, unten: (x: number) => number, s: number, t: Ton = HOLZ, o: Partial<Form> & { breit?: number } = {}): void {
  const r = zufall(s), b = o.breit ?? 8.5, grund: Pt[] = [[x0 + 0.6, unten(x0) - 0.5, 1]];
  for (let i = 0; i <= 8; i++) grund.push([x0 + 0.6 + ((x1 - x0 - 1.2) * i) / 8, oben(x0 + ((x1 - x0) * i) / 8) + 1.2, 1]);
  h.form(kurve([...grund, [x1 - 0.6, unten(x1) - 0.5, 1]], true, 2), { f: stimme(t, -1.4), rund: 2, lk: 0.6, ao: 0.4, aoR: 3 });
  let x = x0;
  while (x < x1 - 0.5) {
    const w = Math.min(x1 - x, b * (0.75 + r() * 0.6)), z = () => (r() - 0.5) * 0.7, m = x + w / 2;
    h.form(kurve([[x + 0.3 + z(), unten(m), 1], [x + 0.3, oben(x) + z(), 1], [x + w - 0.2, oben(x + w) + z(), 1], [x + w - 0.2 + z(), unten(m), 1]], true, 3), {
      f: moosig(maser(s + Math.round(x * 3), t, Math.PI / 2, o.lk ? 0 : 0.22), s, 30, 0.35), rund: 2, ao: 0.3, aoR: 1, win: 1.57, ...o,
    });
    if (r() < 0.35) h.wulst(glied([[m, unten(m) - r() * 20, 0.4], [m + z(), unten(m) - 24 - r() * 26, 0.5]]), -0.7, 0.7, -0.4);
    x += w;
  }
}

/** Blockwand aus liegenden Stämmen; die Köpfe stehen an beiden Seiten vor. */
export function blockwand(h: Haus, w: Wand, s: number, t: Ton = HOLZ, dick = 5.4, vor = 5): void {
  const r = zufall(s);
  for (let y = w.y1 - dick; y > w.y0; y -= dick * 1.86) {
    const a = w.x0 - vor * (0.6 + r() * 0.7), b = w.x1 + vor * (0.6 + r() * 0.7), i = Math.round(y);
    h.form(glied([[a, y, dick], [(a + b) / 2, y + (r() - 0.5) * 1.6, dick * 1.03], [b, y, dick * 0.96]]), { f: moosig(maser(s + i, t, 0), s, 26, 0.4), rund: dick * 0.8, ao: 0.6, aoR: 2, win: 0 });
    for (const x of [a + 1, b - 1]) stirn(h, x, y, dick * 0.86, s + i, t);
  }
}

/** Stirnholz mit Jahresringen und Rindenrand. */
export function stirn(h: Haus, x: number, y: number, r: number, s: number, t: Ton = HOLZ): void {
  const z = zufall(Math.abs(s) + 3), kreis: Pt[] = Array.from({ length: 8 }, (_v, i) => [x + Math.cos(i * 0.785) * r * (0.92 + z() * 0.16), y + Math.sin(i * 0.785) * r * (0.92 + z() * 0.16)]);
  const cx = x + (z() - 0.5) * r * 0.3, cy = y + (z() - 0.5) * r * 0.3, hell = 0.45 + z() * 0.5;
  h.form(kurve(kreis, true, 5), {
    f: (X, Y) => {
      const d = Math.hypot(X - cx, Y - cy) / r;
      return d > 0.86 ? stimme(t, -0.9) : stimme(t, hell + Math.sin(d * r * 2.1 + z.length) * 0.28 - klemme(0.2 - d) * 3);
    },
    rund: Math.max(1.4, r * 0.35), ao: 0.55, aoR: 1.8, win: (X, Y) => Math.atan2(Y - cy, X - cx) + 1.57,
  });
}

/** Seilbund um ein Holz bei (x, y); `d` halbe Breite des Bunds, Winkel quer zum Holz. */
export function seilbund(h: Haus, x: number, y: number, d: number, s: number, w = 0): void {
  const r = zufall(s), c = Math.cos(w), q = Math.sin(w);
  for (let i = -1; i <= 1; i++) {
    const u = i * 2.1, v = r() - 0.5;
    h.strich([[x - c * d - q * u, y - q * d + c * u + v, 1], [x - q * u, y + c * u, 1.2], [x + c * d - q * u, y + q * d + c * u - v, 1]], mix3(SEIL, SEIL_D, r() * 0.7), { ao: 0.4, aoR: 1.3 });
  }
  if (r() < 0.6) h.strich([[x + d * 0.4, y + 3, 0.9], [x + d * 0.6, y + 9, 0.8], [x + d * 0.2, y + 14, 0.3]], SEIL);
}

/** Leiter von unten nach oben, `b` halbe Breite. */
export function leiter(h: Haus, [x0, y0, x1, y1]: Strecke, b: number, s: number, t: Ton = HOLZ): void {
  const l = Math.hypot(x1 - x0, y1 - y0), nx = (-(y1 - y0) / l) * b, ny = ((x1 - x0) / l) * b;
  for (const q of [-1, 1]) stange(h, [[x0 + nx * q, y0 + ny * q, 1.9], [x1 + nx * q, y1 + ny * q, 1.6]], s + q, t);
  for (let i = 1; i * 10 < l; i++) {
    const u = (i * 10) / l, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u;
    stange(h, [[x - nx * 1.25, y - ny * 1.25, 1.35], [x + nx * 1.25, y + ny * 1.25 + 0.5, 1.35]], s + i + 5, t);
  }
}

/** Dunkler Innenraum: oben tief, unten vom Boden her etwas heller. */
export function innen(h: Haus, p: Pt[], t: Ton, warm = 0.5): void {
  const ys = p.map((q) => q[1]), oben = Math.min(...ys), hoch = Math.max(...ys) - oben;
  h.form(kurve(p, true, 4), { f: (_x, y) => mix3(DUNKEL, t.d, klemme(((y - oben) / hoch) * warm + 0.12)), rund: 5, lk: 0.55, ao: 0.4, aoR: 3 });
}
