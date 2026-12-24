// Einsturz des Kristallherz-Wächters: Erst bricht der Stützarm weg, dann kippt der Rumpf vornüber, zuletzt fällt der große Rückenturm für sich.
import { klemme, mix } from '../../core';
import type { Lage } from './bossSheet';
import { stirbt } from './wardenMoves';
import { waechter, type Teil, type Waechter } from './wardenPose';

/** ab = Bild, in dem der Stein sich löst, dauer = Bilder bis zum Aufschlag, dx = Weg zur Seite, y = Höhe seiner Mitte im Liegen, w = Drehung im Liegen (Grad). */
interface Sturz { ab: number; dauer: number; dx: number; y: number; w: number }
const STUERZE: Partial<Record<Teil, Sturz>> = {
  oberarmF: { ab: 4.6, dauer: 2, dx: 60, y: -118, w: -74 }, unterarmF: { ab: 4.4, dauer: 1.9, dx: 40, y: -112, w: -88 }, faustF: { ab: 4.4, dauer: 1.4, dx: 40, y: -112, w: 24 },
  turm1: { ab: 6.9, dauer: 3.1, dx: 30, y: -168, w: 98 }, turm2: { ab: 7.4, dauer: 2.2, dx: -330, y: -100, w: -84 }, turm3: { ab: 7.6, dauer: 2, dx: 150, y: -150, w: 128 },
  plO: { ab: 7.6, dauer: 1.4, dx: 120, y: -90, w: 96 }, plV: { ab: 7.4, dauer: 1, dx: 160, y: -84, w: 100 }, plH: { ab: 7.8, dauer: 1.6, dx: -120, y: -130, w: 84 }, plU: { ab: 7.2, dauer: 1.1, dx: -160, y: -84, w: 40 },
  kamm1: { ab: 7.8, dauer: 1.2, dx: 90, y: -56, w: 116 }, kamm2: { ab: 8.1, dauer: 1.5, dx: 50, y: -60, w: 74 }, kamm3: { ab: 8.4, dauer: 1.5, dx: -40, y: -90, w: 20 },
};

/** Ab hier liegt der Turm vor dem Leib. */
const UEBER_DEM_LEIB = 8.5;

/** Fallender Stein: seitlich gleichmäßig, nach unten beschleunigt, mit kleinem Nachhüpfen. `t` = Bilder seit dem Lösen. */
function fallen(l: Lage, o: Sturz, t: number, nr: number): Lage {
  const u = klemme(t / o.dauer), nach = Math.max(0, t - o.dauer), hopp = -26 * Math.abs(Math.sin(nach * 1.5)) * Math.exp(-nach * 0.9);
  return { ort: [l.ort[0] + o.dx * u, mix(l.ort[1], o.y, u * u) + hopp], w: mix(l.w, o.w, u ** 1.6), gier: (l.gier ?? 0) + 40 * u * Math.sin(nr * 2.3), nick: (l.nick ?? 0) * (1 - u) };
}

/** Gestalt beim Bild i des Todes. */
export function sterbend(i: number): Waechter {
  const g = waechter(stirbt(i));
  for (const [nr, [t, o]] of (Object.entries(STUERZE) as [Teil, Sturz][]).entries()) if (i > o.ab) g.lagen[t] = fallen(waechter(stirbt(o.ab)).lagen[t], o, i - o.ab, nr);
  // Im Fallen kippt der Turm über den Leib nach vorn
  return i > UEBER_DEM_LEIB ? { ...g, vorn: ['turm1'] } : g;
}
