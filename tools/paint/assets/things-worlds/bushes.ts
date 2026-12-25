// Büsche am Weg in voller Farbe mit Normalen: `objekte/busch` fragt props/nature.rs im Wald an, `objekte/beerenbusch` ist dieselbe Gestalt voller Beeren.
// Formen wie die Tonbilder der Landschaft (landscape/bushes.ts): dunkler Kern, darüber Laubballen, deren Blätter vom Licht abgewandt dunkler werden.
import { Blatt, fbm, glied, hex, klemme, kurve, mix3, zufall, type Pt, type RGB, type Stueck } from '../../core';
import { fertig, still, stueck } from '../things/common';

interface Laub { tief: RGB; dunkel: RGB; mittel: RGB; hell: RGB; spitz: RGB }
/** Laubballen: Mitte, Halbmesser, Höhe des Lichts. */
interface Ballen { x: number; y: number; r: number }
interface Buschart { laub: Laub; ballen: Ballen[]; blatt: number; beeren: number; seed: number }

const GRUEN: Laub = { tief: hex('#182a1c'), dunkel: hex('#2c4726'), mittel: hex('#4d6c30'), hell: hex('#86a044'), spitz: hex('#c0cc70') };
const OLIV: Laub = { tief: hex('#1c2a1d'), dunkel: hex('#33502f'), mittel: hex('#56763a'), hell: hex('#8dab58'), spitz: hex('#cbd58c') };

const BUSCH: Buschart = { laub: GRUEN, blatt: 6.4, beeren: 0, seed: 5, ballen: [{ x: -25, y: -15, r: 15 }, { x: 26, y: -14, r: 14.5 }, { x: -12, y: -29, r: 16 }, { x: 13, y: -31, r: 16.5 }, { x: 0, y: -42, r: 11.5 }, { x: -1, y: -15, r: 17 }, { x: 34, y: -7, r: 8 }, { x: -34, y: -7, r: 8.5 }] };
const BEEREN: Buschart = { laub: OLIV, blatt: 5.6, beeren: 34, seed: 11, ballen: [{ x: -27, y: -14, r: 14.5 }, { x: 24, y: -17, r: 15.5 }, { x: -14, y: -31, r: 15 }, { x: 10, y: -34, r: 15 }, { x: -2, y: -16, r: 17 }, { x: 33, y: -8, r: 9 }, { x: -35, y: -6, r: 8 }] };

/** Spitzes Blatt mit Mittelrippe. */
function blatt(b: Blatt, x: number, y: number, w: number, l: number, f: RGB, rippe: RGB): void {
  const c = Math.cos(w), s = Math.sin(w), p = (u: number, v: number): [number, number] => [x + c * u - s * v, y + s * u + c * v], q: Pt[] = [[...p(0, 0), 1], p(l * 0.35, -l * 0.25), [...p(l, 0), 1], p(l * 0.35, l * 0.25)];
  b.form(kurve(q, true, 4), { f, rund: l * 0.22, ao: 0.45, aoR: 2, win: w });
  b.strich([[...p(l * 0.12, 0), 0.3], [...p(l * 0.82, 0), 0.15]], rippe, { a: 0.7 });
}

const ton = (a: Laub, h: number): RGB => (h < 0.33 ? mix3(a.dunkel, a.mittel, h * 3) : h < 0.72 ? mix3(a.mittel, a.hell, (h - 0.33) / 0.39) : mix3(a.hell, a.spitz, klemme((h - 0.72) / 0.28)));

function beere(b: Blatt, x: number, y: number, r: number, reif: number): void {
  b.form(kurve(Array.from({ length: 8 }, (_v, i): Pt => [x + Math.cos(i * 0.785) * r, y + Math.sin(i * 0.785) * r]), true, 3), { f: mix3(hex('#a81f2c'), hex('#e0453a'), reif), rund: r * 0.9, ao: 0.6, aoR: 1.4, glanz: 0.7 });
  b.strich([[x - r * 0.35, y - r * 0.42, r * 0.22], [x - r * 0.3, y - r * 0.45, r * 0.22]], hex('#ffd9c8'));
}

function busch(o: Buschart): Blatt {
  const b = new Blatt(108, 74, 6, -54, -64), r = zufall(o.seed);
  for (let i = 0; i < 9; i++) { const x = (i - 4) * 4.4, z = (i - 4) * 5.4 + (r() - 0.5) * 6; b.form(glied([[x * 0.5, 4, 1.8], [(x + z) / 2, -9, 1.4], [z, -22 - r() * 12, 0.7]]), { f: mix3(hex('#4c3626'), hex('#2a1d16'), r()), rund: 1.4, ao: 0.4, aoR: 2 }); }
  for (const q of o.ballen) b.form(kurve(Array.from({ length: 12 }, (_v, i): Pt => { const w = i * 0.5236, k = q.r * (0.84 + 0.2 * r()); return [q.x + Math.cos(w) * k, Math.min(3, q.y + Math.sin(w) * k * 0.92)]; }), true, 3), { f: (x, y) => mix3(o.laub.tief, o.laub.dunkel, klemme(fbm(x / 4, y / 4, 3, o.seed) * 1.6 - 0.4)), rund: q.r * 0.7, ao: 0.4, aoR: 4 });
  const reihe = [...o.ballen].sort((p, q) => p.y - q.y);
  for (const q of reihe) {
    const n = Math.round(q.r * q.r * 0.3);
    for (let i = 0; i < n; i++) {
      const t = i / n, w = r() * Math.PI * 2, d = Math.sqrt(r()) * (1.06 - 0.45 * t), u = Math.cos(w) * d, v = Math.sin(w) * d, x = q.x + u * q.r, y = q.y + v * q.r * 0.92 - 1;
      if (y > 2) continue;
      const h = klemme(0.4 - v * 0.42 - u * 0.12 + (t - 0.5) * 0.35 + (r() - 0.5) * 0.36), f = ton(o.laub, h);
      blatt(b, x, y, Math.atan2(v - 0.35, u) + (r() - 0.5) * 1.1, o.blatt * (0.7 + r() * 0.55), f, mix3(f, o.laub.spitz, 0.4));
    }
  }
  for (let i = 0; i < o.beeren; i++) {
    const q = o.ballen[Math.floor(r() * o.ballen.length)], w = r() * Math.PI * 2, d = Math.sqrt(r()) * 0.86, x = q.x + Math.cos(w) * d * q.r, y = Math.min(-2, q.y + Math.sin(w) * d * q.r * 0.9);
    for (let k = 0; k < 1 + (i % 3 === 0 ? 1 : 0); k++) beere(b, x + k * 3.4, y + k * 1.2, 1.9 + r() * 0.5, r());
  }
  for (let i = 0; i < 34; i++) { const x = (r() - 0.5) * 82, l = 5 + r() * 10, s = (r() - 0.5) * 8; b.strich([[x, 5, 1], [x + s * 0.4, 4 - l * 0.6, 0.8], [x + s, 3 - l, 0.2]], mix3(hex('#2a4427'), hex('#7f9440'), r()), { rund: 0.9, ao: 0.3, aoR: 1.4 }); }
  return b;
}

export const buesche: Stueck[] = [stueck('objekte/busch', { idle: still(() => fertig(busch(BUSCH))) }), stueck('objekte/beerenbusch', { idle: still(() => fertig(busch(BEEREN))) })];
