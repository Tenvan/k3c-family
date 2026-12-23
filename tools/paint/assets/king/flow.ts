// Umhang und Schweif: Der Stoff dreht sich um seinen Ansatz, wird zum Ende hin gehoben, trägt eine laufende Welle und folgt dem Körper verspätet.
import { glatt, klemme, mix } from '../../core';
import { koerper, reiterAbb, rumpfAbb, type Gang, type Koerper, type Zusatz } from './body';
import { dreh, zwischen, type Abb, type P2 } from './chain';
import { TAU } from './measures';

/** heb = Anheben in rad, fall = davon zum Ende hin weniger, amp, n, lauf, lage = Welle, faecher = untere Bahnen heben weniger, spaet = Verzug, spitz = Büschel zieht sich zusammen. */
interface Wehen { heb: number; fall: number; amp: number; n: number; lauf: number; faecher: number; spaet: number; lage: number; spitz?: number }
/** Ansatz, Länge und Winkel, ab dem gefächert wird. */
interface Sitz { A: P2; L: number; v0: number }

const UMHANG: Record<Gang, Wehen> = {
  stand: { heb: 0, fall: 0.3, amp: 0.018, n: 1, lauf: 0.5, faecher: 0.5, spaet: 0.05, lage: 0 },
  schritt: { heb: 0.03, fall: 0.3, amp: 0.04, n: 1, lauf: 0.55, faecher: 0.5, spaet: 0.1, lage: 0.1 },
  trab: { heb: 0.19, fall: 0.35, amp: 0.075, n: 1, lauf: 0.75, faecher: 0.45, spaet: 0.12, lage: 0.2 },
  galopp: { heb: 0.46, fall: 0.3, amp: 0.12, n: 1, lauf: 0.85, faecher: 0.42, spaet: 0.2, lage: 0.3 },
};
const SCHWEIF: Record<Gang, Wehen> = {
  stand: { heb: 0, fall: 0, amp: 0.07, n: 1, lauf: 0.45, faecher: 0, spaet: 0.05, lage: 0 },
  schritt: { heb: 0.05, fall: 0.2, amp: 0.09, n: 1, lauf: 0.5, faecher: 0, spaet: 0.1, lage: 0.2 },
  trab: { heb: 0.42, fall: 0.35, amp: 0.1, n: 2, lauf: 0.6, faecher: 0, spaet: 0.12, lage: 0.2, spitz: 0.25 },
  galopp: { heb: 0.95, fall: 0.35, amp: 0.13, n: 1, lauf: 0.65, faecher: 0, spaet: 0.2, lage: 0.1, spitz: 0.5 },
};
const SCHULTER: Sitz = { A: [575, 200], L: 620, v0: 1.85 };
const RUEBE: Sitz = { A: [252, 455], L: 440, v0: 1.7 };
const STUFEN = 12;

/** Stoff an seinem Ansatz; `folge` liefert die Lage des Ansatzes zu einem früheren Körper. */
function wehen(o: Wehen, { A, L, v0 }: Sitz, p: number, frueher: (q: number) => Koerper, folge: (k: Koerper) => Abb): Abb {
  const lagen = Array.from({ length: STUFEN + 1 }, (_v, i) => folge(frueher(p - (i / STUFEN) * o.spaet)));
  return (x, y) => {
    const dx = x - A[0], dy = y - A[1], s = Math.hypot(dx, dy) / L, w = Math.atan2(dy, dx), q = klemme((w - v0) / 0.6, -0.4, 1.4);
    const welle = o.amp * glatt(0.05, 0.9, s) * Math.sin(TAU * (o.n * p - o.lauf * s + 0.16 * q + o.lage)), heben = o.heb * (1 - o.fall * s) * mix(1 - o.faecher, 1, klemme(q));
    const d = dreh(dx, dy, (1.87 - w) * (o.spitz ?? 0) * glatt(0.3, 1.05, s) + glatt(0, 0.16, s) * (heben + welle));
    const t = klemme(s, 0, 1.2) * 10, i = Math.min(STUFEN - 1, t | 0), X = A[0] + d[0], Y = A[1] + d[1];
    return zwischen(lagen[i](X, Y), lagen[i + 1](X, Y), t - i);
  };
}

/** Der Umhang sitzt an den Schultern: nahe am Ansatz folgt er dem Oberkörper, unten nur noch dessen Lage. */
function anSchulter(k: Koerper): Abb {
  const t = reiterAbb(k, rumpfAbb(k)), [x0, y0] = SCHULTER.A, a = t(x0, y0);
  return (x, y) => zwischen(t(x, y), [x + a[0] - x0, y + a[1] - y0], glatt(0, 260, Math.hypot(x - x0, y - y0)));
}
function anKruppe(k: Koerper): Abb {
  const [x0, y0] = RUEBE.A, a = rumpfAbb(k)(x0, y0);
  return (x, y) => [x + a[0] - x0, y + a[1] - y0];
}

export function umhangAbb(gang: Gang, p: number, geste?: Zusatz): Abb {
  const o = UMHANG[gang], z = geste?.wind ?? 0, mit = geste ? { ...o, heb: o.heb + z * 0.5, amp: o.amp + z * 0.09, spaet: 0.06, lauf: 0.5 + 0.35 * z } : o;
  return wehen(mit, SCHULTER, p, (q) => koerper(gang, q, geste), anSchulter);
}
export function schweifAbb(gang: Gang, p: number, geste?: Zusatz): Abb {
  const o = SCHWEIF[gang], z = geste?.schweif ?? 0;
  return wehen({ ...o, heb: o.heb + z * 0.5, amp: o.amp + z * 0.12 }, RUEBE, p, (q) => koerper(gang, q, geste), anKruppe);
}
