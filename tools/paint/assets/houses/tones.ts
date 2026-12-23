// Zusätzliche Stoffe der Häuser über shared/build/materials.ts hinaus und Farbfunktionen für schräge Hölzer, Putz und Blech.
import { fbm, glatt, hex, mix3, type RGB } from '../../core';
import { GRUENSPAN, HOLZ, KUPFER, MOOS, stimme, type Ton } from '../shared/build/materials';

export type Farbe = (x: number, y: number) => RGB;
const ton = (g: string, d: string, h: string): Ton => ({ g: hex(g), d: hex(d), h: hex(h) });

export const ALTHOLZ = ton('#66523f', '#352a23', '#93795a');
export const DUNKELHOLZ = ton('#4a3426', '#241a15', '#76573c');
export const RINDE = ton('#4f3a2a', '#261b15', '#7a5b40');
export const PUTZ = ton('#bda57c', '#8d7858', '#d9c59c');
export const ROT = ton('#8e2f2a', '#4c1a1a', '#bf5140');
export const GRUEN = ton('#4c6a32', '#24351f', '#86a04c');
export const LEDER = ton('#6b4530', '#33211a', '#99694a');
export const BLAUGRUEN = ton('#4f7f78', '#2a4746', '#86b3a6');
export const STAHL = ton('#69727e', '#30363f', '#c0cad5');
export const RUSS: RGB = hex('#17130f');

/** Holz mit Maserung entlang des Winkels `w` (Standard senkrecht); `s` macht jedes Stück eigen. */
export function maser(s: number, t: Ton = HOLZ, w = Math.PI / 2, hell = 0): Farbe {
  const c = Math.cos(w), q = Math.sin(w), eigen = ((((Math.abs(s) * 7919) | 0) % 13) / 13 - 0.46) * 0.5 + hell;
  return (x, y) => {
    const l = x * c + y * q, b = y * c - x * q;
    return stimme(t, ((fbm(b / 2.6 + s, l / 34, 3, s) - 0.5) + (fbm(b / 14, l / 40, 2, s + 4) - 0.5) * 0.6) * 2.1 + eigen);
  };
}

/** Fleckiger Grund (Putz, Tuch, Erde): `gr` Fleckengröße, `k` Kontrast. */
export function fleckig(t: Ton, s: number, gr = 26, k = 1): Farbe {
  return (x, y) => stimme(t, (fbm(x / gr, y / (gr * 0.8), 3, s) - 0.5) * 2.4 * k);
}

/** Moosflecken auf einem Grund, unten dichter; `hoch` = Höhe, bis zu der es reicht. */
export function moosig(f: Farbe, s: number, hoch = 60, k = 0.55): Farbe {
  return (x, y) => mix3(f(x, y), MOOS, k * glatt(0.5, 0.68, fbm(x / 20, y / 24, 3, s + 9) + glatt(-hoch, 0, y) * 0.14));
}

/** Kupferblech mit Grünspan, der in Läufen nach unten zieht. */
export function patina(s: number, k = 1): Farbe {
  return (x, y) => {
    const lauf = fbm(x / 5.5, y / 60, 3, s + 5) * 0.6 + fbm(x / 26, y / 22, 2, s + 8) * 0.4;
    return mix3(stimme(KUPFER, (fbm(x / 9, y / 26, 3, s) - 0.5) * 2.4), GRUENSPAN, k * glatt(0.5, 0.66, lauf));
  };
}

export type Nr = 1 | 2 | 3 | 4 | 5;
/** Gebälk je Stufe: roh und hell am Anfang, später dunkel gebeizt. */
export const GEBAELK: Record<Nr, Ton> = { 1: HOLZ, 2: HOLZ, 3: ton('#6a4630', '#38241a', '#9a6c46'), 4: DUNKELHOLZ, 5: ton('#54392a', '#2a1c16', '#87613f') };
