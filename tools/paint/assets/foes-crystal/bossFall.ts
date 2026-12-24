// Zusammenbruch der Kristallbosse: Jeder Stein löst sich zu seiner Zeit, fällt frei, dreht sich dabei und hüpft auf dem Haufen kurz nach.
import { klemme } from '../../core';
import type { Stein } from './bossCut';
import type { Lage } from './bossSheet';

/** weite = Streuung zur Seite, hoch = Dicke des Haufens, fall = Beschleunigung; alles in Einheiten. */
export interface Haufen { weite: number; hoch: number; fall: number }

/** Halbe Höhe eines liegenden Steins: So tief ruht seine Mitte über dem Boden. */
export function liegehoehe(k: Stein): number {
  const weite = (c: number) => Math.max(...k.punkte.map((p) => p[c])) - Math.min(...k.punkte.map((p) => p[c]));
  return Math.min(weite(0), weite(1)) * 0.4;
}

/** Lage des Steins Nummer n, `los` Sekunden nach dem Zusammenbruch; `ruht` = Höhe seiner Mitte am Boden. */
export function stuerze(l: Lage, n: number, los: number, ruht: number, o: Haufen): Lage {
  const ab = 0.13 * (Math.sin(n * 12.9) * 0.5 + 0.5), dx = o.weite * Math.sin(n * 7.7), y1 = -ruht - o.hoch * ((n * 0.37) % 1), dw = 70 * Math.sin(n * 5.1);
  const s = Math.max(0, los - ab), tief = Math.max(0, y1 - l.ort[1]), dauer = Math.sqrt((2 * tief) / o.fall) || 0.05, u = klemme(s / dauer), nach = Math.max(0, s - dauer);
  const hopp = -0.4 * o.weite * Math.abs(Math.sin(nach * 13)) * Math.exp(-nach * 8) * klemme(tief / 300);
  return { ...l, ort: [l.ort[0] + dx * u + 34 * (1 - Math.exp(-nach * 6)) * Math.sign(dx), Math.max(l.ort[1], Math.min(y1, l.ort[1] + (o.fall * s * s) / 2)) + hopp], w: l.w + dw * u, gier: (l.gier ?? 0) + 60 * u * Math.sin(n), nick: (l.nick ?? 0) * (1 - u) };
}
