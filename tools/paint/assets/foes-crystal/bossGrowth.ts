// Kristalle, die aus dem Boden wachsen: beim Ruf, beim Schlag und als Spur des Titans. Der Boden reißt, sie schießen hoch, schwingen über, glühen und zerspringen.
import { glatt, klemme, mix, zufall, type Gl } from '../../core';
import type { P2 } from '../foes/rig';
import { prisma } from './bossCut';
import type { Kristallblatt, Steinart } from './bossSheet';

/** Drei Schliffe, Fuß bei 0, Spitze bei -100. */
const SPROSSEN = [61, 62, 63].map((seed) => prisma({ von: -58, bis: 14, r0: [17, 15], r1: [13, 12], spitze: [42, 0], seed, versatz: 0.5, n: 5 + (seed % 2) }));
/** Dieselben Kristalle in drei Stücken, Mitte je bei 0: Fuß, Schaft, Spitze; dazu ihre Lage auf der Achse des ganzen Kristalls. */
const STUECKE = [
  { stein: prisma({ von: -17, bis: 24, r0: [16, 14], r1: [14, 13], spitze: [0, 0], seed: 64 }), mitte: -12 },
  { stein: prisma({ von: -15, bis: 15, r0: [17, 15], r1: [16, 14], spitze: [0, 0], seed: 65 }), mitte: -44 },
  { stein: prisma({ von: -6, bis: 14, r0: [15, 14], r1: [17, 15], spitze: [32, 0], seed: 66, versatz: 0.5 }), mitte: -72 },
];

/** Ort am Boden, Höhe in Einheiten, Neigung, vor (1) oder hinter (0) der Figur. */
export type Sprosse = [number, number, number, number];
/** seit = Bilder seit dem Riss im Boden, bruch = Bilder seit dem Zerspringen (0 = noch ganz). */
export interface Wuchs { seit: number; bruch: number }

/** Höhe zur Zeit t in Bildern: ein Drittel, voll mit Überschwingen, zurück, dann langsam weiter. */
const HOEHE: P2[] = [[0, 0], [0.45, 0.08], [1, 0.36], [2, 1.15], [3, 0.94], [4, 1.02], [8, 1.12]];
function hoehe(t: number): number {
  const i = HOEHE.findIndex(([z]) => z >= t);
  if (i < 1) return i < 0 ? HOEHE[HOEHE.length - 1][1] : 0;
  const [[a, x], [e, y]] = [HOEHE[i - 1], HOEHE[i]];
  return mix(x, y, (t - a) / (e - a));
}

/** Alle Kristalle einer Gruppe; jeder kommt und zerspringt ein wenig zu seiner Zeit. */
export function bodenkristalle(b: Kristallblatt, art: Steinart, w: Wuchs, gruppe: Sprosse[], vorn: boolean): void {
  for (const [i, [x, hoch, neig, v]] of gruppe.entries()) {
    const eigen = (i * 0.37) % 1, t = w.bruch - 0.5 * eigen, s = (hoch / 100) * hoehe(w.seit - 0.35 * eigen), a = { ...art, ton: art.ton + (vorn ? 0.06 : -0.05), lk: art.lk * (vorn ? 1 : 0.8), ao: vorn ? 0.45 : 0.2 };
    if ((v === 1) !== vorn) continue;
    if (t > 0) truemmer(b, a, gruppe[i], t, s, i);
    else if (s > 0.1) b.stein(SPROSSEN[i % 3], { ort: [x, 12], w: neig, gier: i * 47, s }, { ...a, gipfel: 0.4 });
  }
}

/** Der Kristall bricht in drei Stücke: Der Fuß versinkt, Schaft und Spitze kippen nach außen, schlagen auf und vergehen. */
function truemmer(b: Kristallblatt, art: Steinart, [x, , neig]: Sprosse, t: number, gross: number, nr: number): void {
  const r = zufall(nr * 37 + 11), c = Math.cos((neig * Math.PI) / 180), q = Math.sin((neig * Math.PI) / 180), seite = neig < 0 ? -1 : 1;
  for (const [j, { stein, mitte }] of STUECKE.entries()) {
    const f = -mitte * gross, vx = seite * (6 + 11 * r()) * j, vy = 10 * j * r(), dreh = seite * (14 + 30 * r()) * j, s = gross * (1 - glatt(j ? 1.5 : 0.8, j ? 3.4 : 2.8, t)), y = 12 - c * f - vy * t + 32 * t * t;
    if (s > 0.1) b.stein(stein, { ort: [x + q * f + vx * t, j ? Math.min(y, -11 * s) : 12 - c * f * (s / gross)], w: neig + dreh * t, gier: nr * 47, s }, { ...art, gipfel: j === 2 ? 0.4 : 0.1, ao: 0.4 });
  }
}

/** Leuchtende Risse im Boden, von der Mitte `x` je `weite` nach beiden Seiten; `k` = Glut 0..1. */
export function bodenrisse(b: Kristallblatt, x: number, weite: number, k: number, seed: number): void {
  const r = zufall(seed);
  for (const seite of [-1, 1]) for (let zweig = 0; zweig < 2; zweig++) {
    const lang = weite * (zweig ? 0.55 : 1) * (0.85 + 0.3 * r()), y0 = zweig ? 22 : 6, zug: Gl[] = Array.from({ length: 6 }, (_v, i): Gl => [x + seite * ((i / 5) * lang), y0 + (r() - 0.5) * 18, 9 * (1 - i / 5) + 1.5]);
    if (k > 0.03) b.riss(zug, k);
  }
}

/** Spur: Wo der Zapfen den Boden streift, sprießen Splitter, bleiben am Ort stehen und versinken wieder. */
export function spurkristalle(b: Kristallblatt, art: Steinart, u: number, weg: number): void {
  for (let i = 0; i < 4; i++) for (const zurueck of [0, 1]) {
    const alter = ((u + i / 4) % 1) + zurueck, k = glatt(0, 0.16, alter) * glatt(1.12, 0.6, alter), hoch = 78 + 44 * ((i * 0.62) % 1);
    if (alter < 1.12 && k > 0.12) b.stein(SPROSSEN[i % 3], { ort: [40 - alter * weg, 12], w: -26 + 13 * (i % 4), gier: i * 61, s: (hoch / 100) * k }, { ...art, gipfel: 0.4, ao: 0.2 });
  }
}

/** Glut der Bodenkristalle: Sie steigt, solange gerufen wird, schlägt im Takt des Kerns und erlischt beim Zerspringen. */
export const bodenglut = (w: Wuchs, kern: number) => klemme(0.4 + 0.12 * w.seit, 0, 1) * klemme(1 - w.bruch * 0.6) * kern;
