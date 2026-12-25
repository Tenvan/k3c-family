// Bauten auf den Inseln: Mauern, Türme, Burg, Häuser, Leuchtturm. Alles klein, darum kräftige Formen und wenige klare Farben.
import { fbm, hex, klemme, mix3, type RGB } from '../../core';
import type { Stoff, Szene } from './mesh';

const FENSTER: RGB = hex('#ffcf6e');

/** Mauerwerk mit Lagen und Flecken. */
export function mauerstoff(hell: string, dunkel: string, lage = 2.4): Stoff {
  const a = hex(dunkel), b = hex(hell);
  return ([x, y, z], _n, keim) => {
    const reihe = Math.floor(y / lage), quer = Math.floor((x + z) / (lage * 1.7) + (reihe % 2) * 0.5), fuge = klemme((Math.abs(((y / lage) % 1) - 0.5) - 0.36) * 6);
    return { f: mix3(b, a, klemme(0.18 + (fbm(quer * 3.7 + keim, reihe * 5.1, 1, 4) - 0.5) * 0.7 + (fbm(x / 9, (y + z) / 9, 2, 7) - 0.5) * 0.7 + fuge * 0.35)) };
  };
}
/** Dachdeckung in Reihen. */
export function dachstoff(hell: string, dunkel: string, lage = 1.9): Stoff {
  const a = hex(dunkel), b = hex(hell);
  return ([x, y, z], _n, keim) => ({ f: mix3(b, a, klemme((((y / lage) % 1) + 1) % 1 * 0.55 + fbm(x / 3 + keim, (y + z) / 3, 2, 5) * 0.7 - 0.18)) });
}
export const glatterStoff = (f: string, wild = 0.25): Stoff => {
  const c = hex(f);
  return ([x, y, z], _n, keim) => { const k = 1 + (fbm(x / 4 + keim, (y + z) / 4, 2, 9) - 0.5) * 2 * wild; return { f: [c[0] * k, c[1] * k, c[2] * k] }; };
};
export const LICHT: Stoff = () => ({ f: FENSTER, glut: 1 });
export const TUER = glatterStoff('#3a2619');
export const BURGSTEIN = mauerstoff('#c9bda6', '#7f7468');
export const SCHIEFER = dachstoff('#4f7098', '#22375a');
export const ZIEGEL = dachstoff('#c06a42', '#6e3222');
export const STROHDACH = dachstoff('#c9a563', '#75552e', 1.4);
export const GOLDSTOFF = glatterStoff('#f0b84a', 0.15);
export const FACHWERK: Stoff = ([x, y, z]) => ({ f: ((((x + z) / 4.6) % 1) + 1) % 1 < 0.2 || ((y / 6) % 1) < 0.16 ? hex('#5a3d28') : hex('#e2d3b2') });

/** Wimpel an der Stange, weht nach rechts. */
export function fahne(s: Szene, x: number, y: number, z: number, h: number, f: Stoff, l = 9): void {
  s.stoff(TUER).stab([x, y, z], [x, y + h, z], 0.45);
  s.stoff(GOLDSTOFF).ballen(x, y + h, z, 0.9, 0.9, 3, 0, 6);
  s.stoff(f).flaeche(6, 2, (u, v) => [x + u * l, y + h - 1 - v * 4.4 * (1 - u * 0.75) - u * 1.2 + Math.sin(u * 6) * 0.7, z + Math.sin(u * 7) * 1.2]);
}
export const ROT = glatterStoff('#b8342a'), BLAUTUCH = glatterStoff('#3d63b0'), WEISSTUCH = glatterStoff('#efe6d2');

/** Zinnenkranz auf rundem Turm. */
function kranz(s: Szene, r: number, y: number): void {
  s.rund(0, 0, [[y - 3, r], [y - 1, r * 1.22], [y + 2.2, r * 1.22], [y + 2.2, 0]], 14);
  for (let i = 0; i < 9; i++) { const w = (i / 9) * 6.283; s.kasten(Math.cos(w) * r * 1.08, Math.sin(w) * r * 1.08, 2.1, 2.1, y + 2, y + 4.6); }
}

/** Runder Turm: Halbmesser, Höhe, Dachhöhe (0 = Zinnen). */
export function turm(s: Szene, x: number, y: number, z: number, r: number, h: number, dach: number, stein: Stoff = BURGSTEIN, deck: Stoff = SCHIEFER): void {
  s.mit({ x, y, z }, () => {
    s.stoff(stein, x).rund(0, 0, [[-8, r * 1.15], [2, r * 1.04], [h, r]], 14);
    if (dach) {
      s.rund(0, 0, [[h - 2, r], [h, r * 1.16], [h + 2, r * 1.16]], 14);
      s.stoff(deck, x).rund(0, 0, [[h + 1, r * 1.42], [h + 1 + dach * 0.35, r * 0.82], [h + 1 + dach, 0.1]], 14);
      s.stoff(GOLDSTOFF).stab([0, h + dach - 1, 0], [0, h + dach + 4, 0], 0.4);
    } else kranz(s, r, h);
    s.stoff(LICHT);
    for (const [w, u] of [[1.2, 0.72], [1.9, 0.42], [1.5, 0.86]]) if (h * u > 9) s.kasten(Math.cos(w) * r * 0.98, Math.sin(w) * r * 0.98, 1.5, 1.5, h * u - 1.6, h * u + 1.6);
  });
}

/** Mauerstück zwischen zwei Punkten mit Zinnen. */
export function mauer(s: Szene, a: [number, number, number], b: [number, number, number], h: number, dick = 3.4, stein: Stoff = BURGSTEIN): void {
  const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz);
  s.mit({ x: a[0], y: Math.min(a[1], b[1]), z: a[2], dreh: -Math.atan2(dz, dx) }, () => {
    s.stoff(stein, l).kasten(l / 2, 0, l, dick, -9, h);
    for (let i = 0; i < l / 4.2; i++) s.kasten(2 + i * 4.2, dick * 0.32, 2.2, 1.3, h, h + 2.4);
  });
}

/** Wohnhaus: Fachwerk oder Stein mit Satteldach, Licht im Fenster. */
export function haus(s: Szene, x: number, y: number, z: number, dreh: number, g = 1, wand: Stoff = FACHWERK, deck: Stoff = ZIEGEL): void {
  s.mit({ x, y, z, dreh, s: g }, () => {
    s.stoff(wand, x).kasten(0, 0, 12, 8, -5, 6.4);
    s.stoff(deck, z).giebel(0, 0, 12, 8, 6, 6.4, 1.4);
    s.stoff(wand, x).tri([6, 6, 4], [6, 6, -4], [6, 12, 0]);
    s.stoff(LICHT).kasten(-3, 3.9, 2, 0.8, 1.8, 4.4).kasten(2.6, 3.9, 2, 0.8, 1.8, 4.4);
    s.stoff(TUER).kasten(-0.2, 3.9, 1.7, 0.7, -2, 3.2).kasten(3, -1.6, 1.6, 1.6, 8, 14);
  });
}

/** Bergfried mit Palas und Ringmauer, die große Burg der Waldinseln. `g` = Größe. */
export function burg(s: Szene, x: number, y: number, z: number, g = 1, stein: Stoff = BURGSTEIN, deck: Stoff = SCHIEFER, tuch: Stoff = ROT): void {
  s.mit({ x, y, z, s: g }, () => {
    const ecken: [number, number, number][] = [[-34, 0, 14], [-14, 0, 24], [16, 0, 24], [36, 0, 12], [30, 0, -16], [-28, 0, -16]];
    for (let i = 0; i < ecken.length; i++) mauer(s, ecken[i], ecken[(i + 1) % ecken.length], 13, 3.4, stein);
    for (const [i, [a, , c]] of ecken.entries()) turm(s, a, 0, c, i === 1 || i === 2 ? 5.4 : 4.8, i === 1 || i === 2 ? 23 : 19, i === 1 || i === 2 ? 0 : 13, stein, deck);
    s.stoff(TUER).kasten(1, 25.4, 8, 2.2, -4, 9);
    s.stoff(stein, 5).kasten(1, 23.6, 14, 5, 9, 17).kasten(-4, -2, 34, 16, -4, 24);
    s.stoff(deck, 2).giebel(-4, -2, 34, 16, 24, 14, 2);
    s.stoff(LICHT);
    for (let i = 0; i < 5; i++) s.kasten(-17 + i * 6.4, 6.2, 2, 0.9, 13, 18);
    turm(s, 17, 0, -4, 8, 50, 25, stein, deck);
    turm(s, -23, 0, -6, 6, 36, 20, stein, deck);
    turm(s, 3, 0, -12, 5, 42, 19, stein, deck);
    fahne(s, 17, 75, -4, 11, tuch, 13);
    fahne(s, -14, 26, 24, 9, tuch, 9);
    fahne(s, 16, 26, 24, 9, tuch, 9);
  });
}

/** Leuchtturm mit brennendem Licht. */
export function leuchtturm(s: Szene, x: number, y: number, z: number, g = 1): void {
  s.mit({ x, y, z, s: g }, () => {
    for (let i = 0; i < 4; i++) s.stoff(i % 2 ? ROT : WEISSTUCH).rund(0, 0, [[i * 9 - (i ? 0 : 6), 6.2 - i * 0.6], [i * 9 + 9, 5.6 - i * 0.6]], 14);
    s.stoff(BURGSTEIN).rund(0, 0, [[36, 4], [36.6, 5.6], [38, 5.6], [38, 0]], 14);
    s.stoff(LICHT).rund(0, 0, [[38, 2.8], [44, 2.8]], 10);
    s.stoff(ROT).rund(0, 0, [[43.6, 4.6], [49.6, 0.1]], 12);
  });
}

/** Windmühle mit vier Flügeln. */
export function muehle(s: Szene, x: number, y: number, z: number, g = 1): void {
  s.mit({ x, y, z, s: g }, () => {
    s.stoff(WEISSTUCH).rund(0, 0, [[-5, 8.4], [22, 5.4]], 10);
    s.stoff(STROHDACH).rund(0, 0, [[21, 7], [26, 5], [31, 0.2]], 10);
    s.stoff(TUER).kasten(0, 7.6, 3, 1.6, -3, 6).stab([0, 24, 0], [0, 24, 9], 0.9);
    for (let i = 0; i < 4; i++) {
      const w = i * 1.5708 + 0.5, c = Math.cos(w), q = Math.sin(w);
      s.stoff(TUER).stab([0, 24, 8.6], [c * 21, 24 + q * 21, 8.6], 0.5);
      s.stoff(WEISSTUCH).vier([c * 5, 24 + q * 5, 8.8], [c * 20, 24 + q * 20, 8.8], [c * 20 - q * 5, 24 + q * 20 + c * 5, 8.2], [c * 5 - q * 5, 24 + q * 5 + c * 5, 8.2]);
    }
    s.stoff(LICHT).kasten(-2.6, 7, 1.6, 1.4, 11, 14);
  });
}
