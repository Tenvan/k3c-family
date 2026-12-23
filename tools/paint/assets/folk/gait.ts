// Gangarten: Fußbahn, die im Stand genau mit dem Boden läuft, und daraus die Haltung im Gehen und Laufen.
import { glatt, klemme, mix } from '../../core';
import { BALLEN, FERSE, KNOECHEL, kreuz, STAND, type Haltung, type P2 } from './pose';

const TAU = Math.PI * 2;
/** Schwingung mit n Perioden je Umlauf, Spitze bei Phase v. */
export const welle = (u: number, n = 1, v = 0) => Math.cos(TAU * n * (u - v));

/** weg = Einheiten je Umlauf, stand = Standanteil eines Fußes, vorn = Aufsetzpunkt vor der Hüfte, hub = Fußhub im Schwung. */
export interface Schrittmass { weg: number; stand: number; vorn: number; hub: number; ab: number; auf: number }

/** Knöchel und Sohle zur Lage u im Umlauf (0 = Aufsetzen). Gedreht wird um Ferse (Aufsetzen) oder Ballen (Abstoßen): nichts taucht in den Boden. */
export function fussbahn(u: number, g: Schrittmass): { p: P2; dreh: number } {
  const t0 = ((u % 1) + 1) % 1;
  let x: number, y = 0, dreh: number;
  if (t0 < g.stand) {
    const t = t0 / g.stand;
    x = g.vorn - g.weg * t0;
    dreh = t < 0.16 ? mix(-g.auf, 0, t / 0.16) : g.ab * klemme((t - 0.55) / 0.45) ** 1.6;
  } else {
    const t = (t0 - g.stand) / (1 - g.stand), q = t * t, c = q * t, hinten = g.vorn - g.weg * g.stand, m = -g.weg * (1 - g.stand) * 0.5;
    x = (2 * c - 3 * q + 1) * hinten + (c - 2 * q + t) * m + (3 * q - 2 * c) * g.vorn + (c - q) * m;
    y = -g.hub * Math.sin(Math.PI * t ** 0.82) ** 1.15;
    dreh = mix(g.ab, -g.auf, glatt(0.1, 0.94, t)) + g.ab * 0.55 * Math.sin(Math.PI * klemme(t / 0.6));
  }
  const px = dreh > 0 ? BALLEN : -FERSE, [dx, dy] = kreuz([0, 0], dreh)(-px, -KNOECHEL);
  return { p: [x + px + dx, y + dy], dreh };
}

/** Beine einer Gangart; das ferne Bein läuft einen halben Umlauf versetzt und etwas weiter vorn. */
export function beine(u: number, g: Schrittmass): Pick<Haltung, 'nx' | 'ny' | 'nd' | 'fx' | 'fy' | 'fd'> {
  const n = fussbahn(u, g), f = fussbahn(u + 0.5, { ...g, vorn: g.vorn + 14 });
  return { nx: n.p[0], ny: n.p[1], nd: n.dreh, fx: f.p[0], fy: f.p[1], fd: f.dreh };
}

/** Zügiger Lauf: in der Standmitte tief, dazwischen eine kurze Flugphase; Arme gegengleich zu den Beinen. */
export function lauf(u: number, g: Schrittmass, o: Partial<Haltung> & { tief?: number; wippe?: number } = {}): Haltung {
  const { tief = 25, wippe = 14, ...rest } = o, m = g.stand / 2, k = welle(u, 1, 0.02);
  return {
    ...STAND, hy: tief + wippe * welle(u, 2, m + 0.02), becken: 5, neig: 9 + 1.6 * welle(u, 2, m + 0.1), rund: 5 + 1.5 * welle(u, 2, m + 0.12), kopf: 3 - 2 * welle(u, 2, m + 0.2),
    dehn: 1 - 0.012 * welle(u, 2, m + 0.04), dreh: -20 * k, no: 4 - 44 * k, nu: 78 - 16 * k, fo: 2 + 38 * k, fu: 80 + 10 * k,
    schw: -5 + 5 * welle(u, 2, m + 0.26), weh: -14 + 10 * welle(u, 2, m + 0.3), ...beine(u, g), ...rest,
  };
}

/** Gehen: in der Standmitte am höchsten, immer ein Fuß am Boden. */
export function gang(u: number, g: Schrittmass, o: Partial<Haltung> & { tief?: number; wippe?: number } = {}): Haltung {
  const { tief = 26, wippe = 8, ...rest } = o, m = g.stand / 2, k = welle(u, 1, 0.04);
  return {
    ...STAND, hy: tief - wippe * welle(u, 2, m), becken: 2, neig: 4 + welle(u, 2, 0.05), kopf: 1.5 * welle(u, 2, 0.1), dreh: -12 * k, no: 2 - 20 * k, nu: 20 - 6 * k, fo: 6 + 20 * k, fu: 22 + 8 * k,
    schw: 3 * welle(u, 2, 0.2), weh: 4 * welle(u, 2, 0.24), ...beine(u, g), ...rest,
  };
}
