// Stützbilder und Gang: Haltungen zu festen Bildern, dazwischen weich, wuchtig oder auslaufend; Füße, die im Stand mit dem Boden laufen.
import { glatt, klemme, mix } from '../../core';
import { kreuz, TAU } from './rig';

export type Schwung = 'weich' | 'wucht' | 'aus' | 'gerade';
/** Bildnummer, geänderte Werte (die übrigen gelten weiter), Art des Übergangs dorthin. */
export type Stuetze<T> = [number, Partial<T>, Schwung?];

const KURVE: Record<Schwung, (t: number) => number> = {
  weich: (t) => t * t * (3 - 2 * t),
  wucht: (t) => t ** 2.2,
  aus: (t) => 1 - (1 - t) ** 2.4,
  gerade: (t) => t,
};

/** Haltung zum Bild `t`; `ruhe` füllt, was die erste Stütze nicht nennt. */
export function stuetzen<T extends Record<string, number>>(k: Stuetze<T>[], ruhe: T, t: number): T {
  let von = { ...ruhe, ...k[0][1] } as T;
  for (let i = 1; i < k.length; i++) {
    const [ende, werte, art] = k[i], ziel = { ...von, ...werte } as T, anfang = k[i - 1][0];
    if (t <= ende) {
      const u = KURVE[art ?? 'weich'](klemme((t - anfang) / (ende - anfang))), o: Record<string, number> = {};
      for (const n of Object.keys(ziel)) o[n] = mix(von[n], ziel[n], u);
      return o as T;
    }
    von = ziel;
  }
  return von;
}

/** Schwingung mit n Perioden je Umlauf, Spitze bei Phase v. */
export const welle = (u: number, n = 1, v = 0) => Math.cos(TAU * n * (u - v));

/** Maße eines Schritts in Einheiten; Ballen und Ferse ab Knöchel. */
export interface Schritt { weg: number; stand: number; hub: number; vorn: number; knoechel: number; ballen: number; ferse: number }
export interface Fuss { x: number; y: number; dreh: number }

/** Knöchel zur Lage u im Umlauf (0 = Aufsetzen). Gedreht wird um Ferse (Aufsetzen) oder Ballen (Abstoßen): Die Sohle taucht nie in den Boden. */
export function gangfuss(u: number, m: Schritt): Fuss {
  const p = ((u % 1) + 1) % 1, s = m.weg * m.stand;
  let x: number, y = 0, dreh: number;
  if (p < m.stand) {
    const t = p / m.stand;
    x = m.vorn - s * t;
    dreh = t < 0.16 ? mix(-15, 0, t / 0.16) : 38 * klemme((t - 0.6) / 0.4) ** 1.5;
  } else {
    const t = (p - m.stand) / (1 - m.stand), q = t * t, c = q * t, zug = -m.weg * (1 - m.stand) * 0.45;
    x = (2 * c - 3 * q + 1) * (m.vorn - s) + (c - 2 * q + t) * zug + (3 * q - 2 * c) * m.vorn + (c - q) * zug;
    y = -m.hub * Math.sin(Math.PI * t ** 0.8) ** 1.15;
    dreh = mix(38, -15, glatt(0.12, 0.92, t)) + 26 * Math.sin(Math.PI * klemme(t / 0.55));
  }
  const dreht = dreh > 0 ? m.ballen : -m.ferse, [dx, dy] = kreuz([0, 0], dreh)(-dreht, -m.knoechel);
  return { x: x + dreht + dx, y: y + dy, dreh };
}
