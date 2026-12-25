// Gangarten: Fußbahn, die im Stand genau mit dem Boden läuft, und daraus die Haltung im Gehen, schnellen Gehen und Laufen.
import { glatt, klemme, mix } from '../../core';
import { BALLEN, FERSE, KNOECHEL, kreuz, STAND, type Haltung, type P2 } from './pose';

const TAU = Math.PI * 2;
/** Schwingung mit n Perioden je Umlauf, Spitze bei Phase v. */
export const welle = (u: number, n = 1, v = 0) => Math.cos(TAU * n * (u - v));

/** weg = Einheiten je Umlauf, stand = Standanteil eines Fußes, vorn = Aufsetzpunkt vor der Hüfte, hub = Fußhub im Schwung,
 * ab und auf = Winkel der Sohle beim Abstoßen und Aufsetzen, zug = wie lange der Fuß im Schwung hinten bleibt (Vorgabe 0,5; im Laufen mehr). */
export interface Schrittmass { weg: number; stand: number; vorn: number; hub: number; ab: number; auf: number; zug?: number }

/** Knöchel und Sohle zur Lage u im Umlauf (0 = Aufsetzen). Gedreht wird um Ferse (Aufsetzen) oder Ballen (Abstoßen): nichts taucht in den Boden. */
export function fussbahn(u: number, g: Schrittmass): { p: P2; dreh: number } {
  const t0 = ((u % 1) + 1) % 1;
  let x: number, y = 0, dreh: number;
  if (t0 < g.stand) {
    const t = t0 / g.stand;
    x = g.vorn - g.weg * t0;
    dreh = t < 0.16 ? mix(-g.auf, 0, t / 0.16) : g.ab * klemme((t - 0.55) / 0.45) ** 1.6;
  } else {
    const t = (t0 - g.stand) / (1 - g.stand), q = t * t, c = q * t, hinten = g.vorn - g.weg * g.stand, m = -g.weg * (1 - g.stand) * (g.zug ?? 0.5);
    x = (2 * c - 3 * q + 1) * hinten + (c - 2 * q + t) * m + (3 * q - 2 * c) * g.vorn + (c - q) * m;
    y = -g.hub * Math.sin(Math.PI * t ** 0.82) ** 1.15;
    dreh = mix(g.ab, -g.auf, glatt(0.1, 0.94, t)) + g.ab * 0.55 * Math.sin(Math.PI * klemme(t / 0.6));
  }
  const px = dreh > 0 ? BALLEN : -FERSE, [dx, dy] = kreuz([0, 0], dreh)(-px, -KNOECHEL);
  return { p: [x + px + dx, y + dy], dreh };
}

/** Beine einer Gangart: Das ferne Bein läuft genau einen halben Umlauf versetzt; das Becken dreht mit und verlängert den Schritt. */
export function beine(u: number, g: Schrittmass): Pick<Haltung, 'nx' | 'ny' | 'nd' | 'fx' | 'fy' | 'fd'> {
  const n = fussbahn(u, g), f = fussbahn(u + 0.5, g);
  return { nx: n.p[0], ny: n.p[1], nd: n.dreh, fx: f.p[0], fy: f.p[1], fd: f.dreh };
}

/** Lage der Sohle unter dem Knöchel, als stünde sie flach: Im Stand läuft sie genau mit dem Boden (y = 0). Umkehrung von `fussbahn`. */
export function sohle([x, y]: P2, dreh: number): P2 {
  const px = dreh > 0 ? BALLEN : -FERSE, [dx, dy] = kreuz([0, 0], dreh)(-px, -KNOECHEL);
  return [x - px - dx, y - dy];
}

/** Was eine Figur aus einer Gangart macht: `tief` Hüfte unter dem Stand, `wippe` Auf und Ab, `neig` Vorlage, `arme` Schwung der Arme, `beuge` Ellbogen. */
export interface Eigenart extends Partial<Haltung> { tief?: number; wippe?: number; arme?: number; beuge?: number }

/** Gelassenes Gehen: Das Standbein ist fast gestreckt, die Hüfte in der Standmitte am höchsten; die Arme hängen locker und schwingen gegengleich. */
export function gang(u: number, g: Schrittmass, o: Eigenart = {}): Haltung {
  const { tief = 9, wippe = 7, arme = 19, beuge = 16, neig = 2, ...rest } = o, m = g.stand / 2, k = welle(u, 1, 0.04), a = welle(u, 1, 0.09);
  return {
    ...STAND, hy: tief - wippe * welle(u, 2, m), hd: 12 * k, becken: 1, neig: neig + 0.8 * welle(u, 2, 0.05), rund: 3, kopf: 1.5 * welle(u, 2, 0.1), dreh: -10 * k,
    no: 1 - arme * k, nu: beuge - 6 * a, fo: 5 + arme * k, fu: beuge + 4 + 7 * a, schw: 2.5 * welle(u, 2, 0.2), weh: -3 + 4 * welle(u, 2, 0.24), ...beine(u, g), ...rest,
  };
}

/** Schnelles Gehen: weiter Schritt aus der Hüfte, leichte Vorlage, angewinkelte Arme mit Kraft; immer ein Fuß am Boden, das Knie bleibt tief. */
export function eilig(u: number, g: Schrittmass, o: Eigenart = {}): Haltung {
  const { tief = 20, wippe = 11, arme = 34, beuge = 62, neig = 8, ...rest } = o, m = g.stand / 2, k = welle(u, 1, 0.03);
  return {
    ...STAND, hy: tief - wippe * welle(u, 2, m), hd: 18 * k, becken: 5, neig: neig + 1.2 * welle(u, 2, 0.06), rund: 5, kopf: 1 + 1.5 * welle(u, 2, 0.12), dreh: -16 * k,
    no: -5 - 0.86 * arme * k, nu: beuge - 22 * k, fo: -5 + 0.86 * arme * k, fu: beuge + 22 * k, schw: -4 + 4 * welle(u, 2, 0.24), weh: -10 + 6 * welle(u, 2, 0.28), ...beine(u, g), ...rest,
  };
}

/** Rennen: klarer Abstoß mit gestrecktem Bein, kurze Flugphase, in der Standmitte federt die Hüfte ein; Arme gegengleich. */
export function lauf(u: number, g: Schrittmass, o: Eigenart = {}): Haltung {
  const { tief = 11, wippe = 15, arme = 46, beuge = 84, neig = 15, ...rest } = o, m = g.stand / 2, k = welle(u, 1, 0.02);
  return {
    ...STAND, hy: tief + wippe * welle(u, 2, m + 0.02), hd: 16 * k, becken: 7, neig: neig + 1.6 * welle(u, 2, m + 0.1), rund: 5 + 1.5 * welle(u, 2, m + 0.12), kopf: 1 - 2 * welle(u, 2, m + 0.2),
    dehn: 1 - 0.012 * welle(u, 2, m + 0.04), dreh: -20 * k, no: 2 - arme * k, nu: beuge - 16 * k, fo: 2 + arme * k, fu: beuge + 2 + 10 * k,
    schw: -6 + 5 * welle(u, 2, m + 0.26), weh: -17 + 10 * welle(u, 2, m + 0.3), ...beine(u, g), ...rest,
  };
}
