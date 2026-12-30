// Umrisse für die Panoramen der Gegenden, als Abstand in Punkten: > 0 innen. u nach rechts, v nach unten, beide ab der Mitte.
export type Umriss = (u: number, v: number) => number;

export const kasten = (b: number, h: number): Umriss => (u, v) => Math.min(b - Math.abs(u), h - Math.abs(v));
export const kreis = (r: number): Umriss => (u, v) => r - Math.hypot(u, v);
export const oval = (b: number, h: number): Umriss => (u, v) => (1 - Math.hypot(u / b, v / h)) * Math.min(b, h);
/** Nach oben schmaler: halbe Breite unten und oben, halbe Höhe. */
export const trapez = (unten: number, oben: number, h: number): Umriss => (u, v) => Math.min(oben + ((unten - oben) * (v + h)) / (2 * h) - Math.abs(u), h - Math.abs(v));
export const vereint = (...l: Umriss[]): Umriss => (u, v) => l.reduce((m, f) => Math.max(m, f(u, v)), -1e3);
export const ohne = (a: Umriss, ...l: Umriss[]): Umriss => (u, v) => l.reduce((m, f) => Math.min(m, -f(u, v)), a(u, v));
export const bei = (x: number, y: number, f: Umriss): Umriss => (u, v) => f(u - x, v - y);
export const gedreht = (win: number, f: Umriss): Umriss => {
  const c = Math.cos(win), s = Math.sin(win);
  return (u, v) => f(u * c + v * s, v * c - u * s);
};
/** Bogenöffnung: halbe Breite, Höhe über v = 0. */
export const bogen = (b: number, h: number): Umriss => (u, v) => (v > b - h ? Math.min(b - Math.abs(u), -v) : b - Math.hypot(u, v + h - b));
/** Zahnrad: Halbmesser, Zahl und Tiefe der Zähne, Breite des Kranzes, Speichen, Drehung. */
export function zahnrad(r: number, zaehne: number, tief: number, kranz: number, speichen: number, dreh = 0): Umriss {
  return (u, v) => {
    const d = Math.hypot(u, v), w = Math.atan2(v, u) + dreh, z = Math.sin(w * zaehne), aussen = r + tief * Math.max(-1, Math.min(1, z * 2.6)) * 0.5 - d;
    const nabe = r * 0.2 - d, t = (((w / (2 * Math.PI)) * speichen) % 1) + 1, quer = Math.abs((t % 1) - 0.5) * ((2 * Math.PI) / speichen) * d;
    const speiche = Math.min(r * 0.055 + (r - d) * 0.03 - quer, r - d), rad = Math.max(d - (r - kranz), nabe, speiche);
    return Math.min(aussen, rad, d - r * 0.06);
  };
}
