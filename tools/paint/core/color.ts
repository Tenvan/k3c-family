// Farben und kleine Rechenhelfer der Malbibliothek. Farben sind sRGB-kodiert (0..1), Werte über 1 sind Überstrahlung.
export type RGB = [number, number, number];
export type RGBA = [number, number, number, number];

export const klemme = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const glatt = (a: number, b: number, x: number) => {
  const t = klemme((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const mix3 = (a: RGB, b: RGB, t: number): RGB => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const mal = (a: RGB, b: RGB): RGB => [a[0] * b[0], a[1] * b[1], a[2] * b[2]];
export const heller = (a: RGB, k: number): RGB => [a[0] * k, a[1] * k, a[2] * k];
export const helligkeit = (r: number, g: number, b: number) => 0.299 * r + 0.587 * g + 0.114 * b;

export function hex(s: string): RGB {
  const n = Number.parseInt(s.replace('#', ''), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/** Verlauf über Stützstellen [Lage 0..1, Farbe]. */
export function verlauf(stopps: [number, RGB][], t: number): RGB {
  if (t <= stopps[0][0]) return stopps[0][1];
  for (let i = 1; i < stopps.length; i++) {
    const [a, von] = stopps[i - 1];
    const [b, nach] = stopps[i];
    if (t <= b) return mix3(von, nach, (t - a) / (b - a));
  }
  return stopps[stopps.length - 1][1];
}

/** Farbreihe dunkel nach hell. */
export function reihe(f: RGB[], t: number): RGB {
  const lage = klemme(t) * (f.length - 1);
  const i = Math.min(f.length - 2, Math.floor(lage));
  return mix3(f[i], f[i + 1], lage - i);
}
