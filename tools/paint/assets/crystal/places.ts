// Orte der Kristallhöhle, je Chunk-Art einer: Grotten sind Felsnischen, in denen es leuchtet, Geoden aufgebrochene Steine voller
// Kristall. Beide liegen hinter den Figuren und sind schmal, damit Bauplätze und Rohstoffe daneben Platz haben.
import { fbm, klemme, zufall, type Ebenen } from '../../core';
import { Tonbild } from '../landscape/toneImage';
import { KLEIN, MITTE } from './clusters';
import { familie, GEH, Grund } from './common';
import { LICHT, schein } from './glow';
import { bueschel, flaeche, p, prismen, type Malweise, type Prisma } from './prism';
import { alsStamm, brocken } from './rock';

type P2 = [number, number];
/** Brocken: Mitte, Fuß, Halbmesser, Seed. */
type Block = readonly [x: number, y: number, s: number, seed: number];

const F = GEH;
const felsen = (z: Grund, liste: readonly Block[], hell = 1, liegt = true): void => {
  const b = new Tonbild(z.w, z.h);
  for (const [x, y, s, seed] of liste) brocken(b, x - z.ox, y - z.oy, s, seed, alsStamm, hell, liegt);
  z.lege(b.ebene());
};
/** Fläche aus dunklem Fels: die Tiefe der Nische (Ton 0,02) oder der Stock, an dem die Bogensteine hängen. */
function dunkel(z: Grund, ecken: readonly P2[], ton: number): void {
  const b = new Tonbild(z.w, z.h);
  flaeche(b, ecken.map(([x, y]): P2 => [x - z.ox, y - z.oy]), (x, y) => alsStamm(ton + (0.06 + ton) * fbm(x / 24, y / 40, 3, 5), 0, 0));
  z.lege(b.ebene());
}

interface Grotte { weit: number; hoch: number; bogen: Block[]; innen: Prisma[]; vorn: Prisma[]; fuss: Block[] }
const grotten: Grotte[] = [
  {
    weit: 176, hoch: 250,
    bogen: [[-134, F - 88, 38, 3], [136, F - 132, 40, 4], [-146, F - 18, 74, 1], [148, F - 30, 82, 2], [-104, F - 146, 70, 5], [112, F - 176, 36, 6], [-34, F - 206, 44, 7], [58, F - 196, 72, 8], [-72, F - 60, 20, 10], [98, F - 96, 24, 11]],
    innen: [p(-10, F, 150, 40, -0.06, 801, { glut: 0.9, gv: 0.4, stern: 7 }), p(34, F, 112, 32, 0.22, 802, { glut: 0.8, gv: 0.36, gf: 'gruen' }), p(-52, F, 96, 28, -0.3, 803, { glut: 0.7 }), p(66, F, 58, 20, 0.5, 804, { glut: 0.7 }), p(-80, F, 46, 18, -0.55, 805, { glut: 0.7, gf: 'rosa' })],
    vorn: [...bueschel(-22, F - 186, 4, 62, 18, 810, 0.3, { glut: 0.5, gv: 0.6 }), p(-168, F, 112, 34, -0.36, 815, { glut: 0.6 }), p(176, F, 84, 28, 0.42, 816, { glut: 0.6, stern: 5 })],
    fuss: [[-104, F + 2, 24, 21], [108, F + 2, 22, 22], [-190, F + 2, 24, 23], [196, F + 2, 20, 24], [-62, F + 4, 11, 25], [52, F + 4, 12, 26]],
  },
  {
    weit: 160, hoch: 214,
    bogen: [[136, F - 104, 42, 34], [-114, F - 20, 80, 31], [142, F - 22, 70, 32], [-104, F - 100, 40, 33], [-52, F - 138, 66, 35], [104, F - 148, 62, 36], [22, F - 172, 42, 37], [-60, F - 52, 18, 39], [90, F - 70, 22, 40]],
    innen: [p(30, F, 128, 38, 0.12, 821, { glut: 0.9, gv: 0.42, stern: 7 }), p(-14, F, 90, 30, -0.16, 822, { glut: 0.8, gf: 'rosa' }), p(68, F, 74, 24, 0.42, 823, { glut: 0.7 }), p(-52, F, 54, 20, -0.46, 824, { glut: 0.7, gf: 'gruen' })],
    vorn: [p(52, F - 196, 150, 42, 0.34, 831, { glut: 0.7, gv: 0.45, stern: 6 }), p(16, F - 190, 92, 30, -0.2, 832, { glut: 0.6 }), p(-160, F, 74, 26, -0.4, 833, { glut: 0.6 })],
    fuss: [[-92, F + 2, 22, 41], [98, F + 2, 24, 42], [186, F + 2, 24, 43], [-168, F + 2, 18, 44], [20, F + 4, 11, 45], [40, F - 176, 24, 46]],
  },
];

function grotte(q: Grotte): Ebenen {
  const z = new Grund(460, 390, -230, F - 372), w = q.weit * 0.66, h = q.hoch * 0.8;
  const umriss = (k: number, hoch: number): P2[] => [[-w * k, F + 4], [-w * k * 0.98, F - hoch * 0.5], [-w * k * 0.66, F - hoch * 0.88], [0, F - hoch], [w * k * 0.66, F - hoch * 0.88], [w * k * 0.98, F - hoch * 0.5], [w * k, F + 4]];
  dunkel(z, umriss(1.36, h * 1.18), 0.09);
  dunkel(z, umriss(1, h), 0.02);
  schein(z.glut, 0 - z.ox, F - 60 - z.oy, 150, LICHT.kern, 0.6, 0.9);
  prismen(z, q.innen, MITTE);
  felsen(z, q.bogen, 0.78, false);
  prismen(z, q.vorn, MITTE);
  felsen(z, q.fuss, 0.8);
  return z.ebenen(0, GEH);
}

interface Geode { b: number; h: number; seed: number; farbe?: 'gruen' | 'rosa'; neig: number }
const geoden: Geode[] = [{ b: 82, h: 60, seed: 61, farbe: 'gruen', neig: -0.14 }, { b: 66, h: 52, seed: 72, farbe: 'rosa', neig: 0.2 }];
const DICHT: Malweise = { ...KLEIN, hell: 0.95 };

/** Aufgebrochener Stein: rauhe Schale, helle Bänder, innen Kristalle, die alle zur Mitte zeigen. */
function geode(q: Geode): Ebenen {
  const z = new Grund(260, 190, -130, F - 172), my = F - q.h * 0.94, r = zufall(q.seed), c = Math.cos(q.neig), s = Math.sin(q.neig);
  const rand = (w: number, k: number, rau = 0): P2 => {
    const R = k + rau * (fbm(Math.cos(w) * 2 + q.seed, Math.sin(w) * 2, 3, q.seed) - 0.5), x = Math.cos(w) * q.b * R, y = Math.sin(w) * q.h * R;
    return [x * c - y * s, my + x * s + y * c];
  };
  const b = new Tonbild(z.w, z.h), n = 30, ort = ([x, y]: P2): P2 => [x - z.ox, y - z.oy];
  const ring = (k0: number, k1: number, rau: number, ton: (w: number, i: number) => readonly [number, number, number]) => {
    for (let i = 0; i < n; i++) {
      const w0 = (i / n) * 6.2832, w1 = ((i + 1.12) / n) * 6.2832, [t, g, nx] = ton(w0, i);
      flaeche(b, [ort(rand(w0, k0, rau)), ort(rand(w1, k0, rau)), ort(rand(w1, k1, rau * 0.4)), ort(rand(w0, k1, rau * 0.4))], (x, y) => alsStamm(t + 0.16 * (fbm(x / 5, y / 4, 3, i) - 0.5), g, nx));
    }
  };
  ring(1.2, 0.8, 0.3, (w) => [0.1 + 0.12 * klemme(-Math.sin(w)) + 0.05 * r(), 0.1, Math.cos(w) * 0.8]);
  ring(0.85, 0.8, 0.34, (w) => [0.26 + 0.2 * r() + 0.1 * Math.cos(w), 0.2, 0]);
  ring(0.8, 0.73, 0.2, () => [0.1 + 0.08 * r(), 0.1, 0]);
  // Hohlraum aus einem Stück, sonst sieht man Tortenstücke
  flaeche(b, Array.from({ length: n }, (_v, i) => ort(rand((i / n) * 6.2832, 0.77))), (x, y) => alsStamm(0.03 + 0.08 * fbm(x / 14, y / 12, 3, q.seed), 0, 0));
  z.lege(b.ebene());
  schein(z.glut, -z.ox, my - z.oy, q.b * 0.95, LICHT.kern, 0.75, q.h / q.b);
  const zacken = Array.from({ length: 19 }, (_v, i): Prisma => {
    const w = ((i + 0.6 * r()) / 19) * 6.2832, [x, y] = rand(w, 0.8), l = Math.hypot(x, y - my) * (0.26 + 0.52 * r() ** 1.3);
    return p(x, y, l, 8 + 11 * r(), Math.atan2(-x, y - my) + (r() - 0.5) * 0.7, q.seed * 20 + i, { glut: 0.6, gv: 0.55, gf: i % 3 === 0 ? q.farbe : undefined, stern: i % 8 === 4 ? 4 : undefined });
  });
  prismen(z, zacken, DICHT);
  // Bruchstücke der Schale am Fuß
  felsen(z, [[-q.b * 0.86, F, 17, q.seed + 1], [q.b * 0.8, F + 1, 20, q.seed + 2], [q.b * 0.3, F + 4, 9, q.seed + 3], [-q.b * 0.3, F + 4, 11, q.seed + 4], [q.b * 1.25, F + 4, 8, q.seed + 5]], 1.1);
  prismen(z, [p(-q.b * 1.18, F + 3, 34, 11, -0.4, q.seed + 90, { glut: 0.6, gf: q.farbe }), p(q.b * 1.06, F + 3, 26, 9, 0.44, q.seed + 91, { glut: 0.6 })], KLEIN);
  return z.ebenen(0, GEH);
}

export const orte = [...familie('grotte', grotten, grotte), ...familie('geode', geoden, geode)];
