// Zaubergeste: Ausholen an die Brust, Stoß schräg nach vorn oben, Halt mit Glut vor der Hand, weich zurück an die Zügel. Alle Hufe bleiben stehen.
import { glied, klemme, kurve, mix, mix3, strich, zufall, type Bild, type Gl, type Pt, type RGB } from '../../core';
import type { Zusatz } from './body';
import { frac, type P2 } from './chain';
import { freierArm, schulterpelz } from './rider';
import { aermel, hand as handfarbe } from './attire';
import { blende, handbahn, zuegelLos, type Geste } from './gesture';
import { spur, type Bahn, type Spur } from './keys';
import { GOLD, TAU } from './measures';
import { handort, haltung, type Haltung } from './pose';
import type { Figurenblatt } from './sheet';

const AUSHOLEN: Spur = [[0, 0], [0.09, 0.3], [0.24, 1], [0.32, 1.08], [0.375, 0], [1, 0]];
const STOSS: Spur = [[0, 0], [0.32, 0], [0.402, 1.12], [0.47, 0.93], [0.64, 0.95], [0.93, 0], [1, 0]];
const RUECK: Spur = [[0, 0], [0.39, 0], [0.45, 1], [0.54, 0], [1, 0]];
/** + = Pferd hebt den Kopf, - = streckt den Hals mit dem Stoß. */
const PFERD: Spur = [[0, 0], [0.1, 0.1], [0.27, 1], [0.335, 0.92], [0.42, -0.42], [0.52, -0.2], [0.64, -0.24], [0.92, 0], [1, 0]];
const HAND: Bahn = [
  [0, 726, 334], [0.1, 694, 326], [0.22, 634, 280], [0.315, 618, 274], [0.35, 672, 212], [0.4, 779, 66], [0.46, 769, 76], [0.64, 769, 79], [0.78, 766, 206], [0.93, 726, 334], [1, 726, 334],
];
const DRUCK: Spur = [[0, 0], [0.12, 0], [0.3, -0.12], [0.37, 0.3], [0.455, 1.35], [0.55, 0.98], [0.64, 0.85], [0.95, 0], [1, 0]];
const FINGER: Spur = [[0, 0], [0.1, 0], [0.24, 0.3], [0.33, 0.22], [0.395, 1], [0.64, 1], [0.84, 0], [1, 0]];
const GELENK: Spur = [[0, 0], [0.08, 0], [0.24, 0.85], [0.4, 1], [0.64, 1], [0.86, 0], [1, 0]];
/** Stärke der Glut: glimmt beim Ausholen, flammt im Stoß auf, hält und verlischt. */
const GLUT: Spur = [[0, 0], [0.13, 0], [0.26, 0.24], [0.335, 0.34], [0.41, 1], [0.48, 0.86], [0.62, 0.8], [0.76, 0], [1, 0]];

function koerper(phase: number): ReturnType<Zusatz['koerper']> {
  const q = frac(phase), a = spur(AUSHOLEN, q), v = spur(STOSS, q), k = spur(PFERD, q), r = spur(RUECK, q);
  return {
    lehn: -0.155 * a + 0.165 * v - 0.035 * r, sy: 7 * a - 19 * v, nick: 0.075 * a - 0.13 * v, hals: -0.12 * k, kopf: k > 0 ? -0.06 * k : 0.3 * k,
    neig: 0.012 * a - 0.02 * v, dy: 5 * a - 2 * v, dx: -12 * a + 13 * v - 7 * r,
  };
}
function zusatz(p: number): Zusatz {
  const druck = spur(DRUCK, p), wind = Math.max(0, druck), st = klemme(spur(STOSS, p)), zittern = Math.sin(TAU * 11 * p) * blende(p, 0.42, 0.47, 0.58, 0.66);
  return {
    koerper, wind: druck, schweif: wind * 0.6, maehne: wind, ohr: [-0.35 * st, -0.3 * st],
    hand: (h, T) => {
      const q = handbahn(HAND, p)(h, T);
      return [q[0] + zittern * 1.5, q[1] + zittern * 1.1];
    },
  };
}

/** Hand zum Stoß: `beug` biegt das Handgelenk zurück (Handteller zum Ziel), `offen` streckt und spreizt die Finger, `ring` = Goldrand der Stulpe. */
function hand(b: Figurenblatt, h: Haltung, offen: number, beug: number, ring: number): void {
  const w = -1.12 * beug, c = Math.cos(w), s = Math.sin(w), an = (u: number, n: number): P2 => h.arm.punkt(714 + c * u - s * n, 332 + s * u + c * n, 1);
  const L = (p: Gl[]) => glied(p.map(([u, n, r]): Gl => [...an(u, n), r])), o = { f: handfarbe(b), rund: 7, ao: 0.3, aoR: 5, win: 0.4 + w + h.arm.d[1] };
  const finger = (n: number, wi: number, lang: number, r: number) => {
    const a = wi * mix(0.35, 1, offen), g = (lang * mix(0.2, 1, offen)) / 2, k = a + mix(1.3, -0.16, offen), u1 = 30 + Math.cos(a) * g, n1 = n + Math.sin(a) * g;
    b.form(L([[30, n, r], [u1, n1, r * 0.94], [u1 + Math.cos(k) * g, n1 + Math.sin(k) * g, r * 0.6]]), o);
  };
  b.teil('arm');
  finger(-12, -0.62, 41, 8);
  finger(-5, -0.22, 49, 8.4);
  const teller: Pt[] = [[-10, -15], [10, -19], [31, -18], [39, -4], [35, 13], [14, 20], [-10, 15]];
  b.form(kurve(teller.map(([u, n]) => an(u, n))), { ...o, rund: 13, ao: 0.35 }).wulst(L([[4, 11, 8], [24, 9, 6]]), 0.6, 7, 0.12);
  finger(5, 0.14, 47, 8.4);
  finger(12, 0.5, 38, 7.6);
  b.form(L([[8, 13, 8.5], [18, 13 + 17 * mix(0.3, 1, offen), 7.6], [mix(20, 34, offen), 13 + 30 * mix(0.2, 1, offen), mix(6.5, 4.6, offen)]]), { ...o, win: 1.2 + w });
  const stulpe = (x: number, y: number) => h.arm.punkt(x, y, 1);
  b.glied([[690, 332, 24], [710, 332, 23]], stulpe, { f: aermel(b).stulpe, rund: 10, ao: 0.2 });
  if (ring > 0.02) b.zug([[698, 311, 3], [699, 353, 3]], stulpe, GOLD, { glanz: 0.8, a: ring });
}

const WARM: RGB = [1, 0.7, 0.34];
const KERN: RGB = [1, 0.88, 0.6];
const FUNKE: RGB = [1, 0.78, 0.36];
const FUNKE_ALT: RGB = [1, 0.42, 0.1];
/** Warmer Hof, heller Kern, Funken: hinein beim Ausholen, nach vorn hinaus im Stoß. Maße in Bildpunkten. */
function glut(g: Bild, [x, y]: P2, richtung: number, p: number): void {
  const k = klemme(spur(GLUT, p)) * (1 + 0.07 * Math.sin(p * TAU * 13));
  if (k > 0.02) {
    for (const [r, stark] of [[30, 0.2], [18, 0.26], [9.5, 0.42]]) schein(g, x, y, r, WARM, stark * k);
    schein(g, x, y, 5.5, KERN, 1.3 * k);
    for (let i = 0; i < 7; i++) strich(g, x, y, richtung + (i - 3) * 0.42 + 0.2 * Math.sin(TAU * (p * 9 + i * 0.37)), (6 + 3 * Math.sin(i * 2.4 + p * 40)) * k, 0.9, WARM, 0.5 * k, i, { form: 1, var: 0, plus: true });
  }
  funken(g, x, y, richtung, p);
}
/** Runder weicher Lichtfleck, wird addiert. */
export function schein(g: Bild, x: number, y: number, r: number, f: RGB, k: number): void {
  for (let j = Math.max(0, Math.floor(y - r)); j < Math.min(g.h, y + r); j++) for (let i = Math.max(0, Math.floor(x - r)); i < Math.min(g.w, x + r); i++) {
    const a = k * Math.max(0, 1 - Math.hypot(i + 0.5 - x, j + 0.5 - y) / r) ** 2, q = (j * g.w + i) * 4;
    for (let c = 0; c < 3; c++) g.d[q + c] += f[c] * a;
  }
}
function funken(g: Bild, x: number, y: number, richtung: number, p: number): void {
  const r = zufall(31), zu = blende(p, 0.12, 0.2, 0.32, 0.36), ab = p - 0.375, art = { form: 1, var: 0, plus: true } as const;
  for (let i = 0; i < 16; i++) {
    const u = (r() + p * (7 + 3 * r())) % 1, w = r() * TAU + u * 1.6, d = mix(25, 2, u ** 1.4) * (0.6 + 0.5 * r());
    if (zu > 0.02) strich(g, x + Math.cos(w) * d, y + Math.sin(w) * d, w + 0.5, 1.8, 0.55, FUNKE, Math.sin(Math.PI * u) * zu, i, art);
  }
  for (let i = 0; i < 30; i++) {
    const vorn = i < 18, u = (ab - (vorn ? r() * 0.03 : 0.04 + r() * 0.2)) / (0.1 + 0.12 * r()), w = richtung + (r() - 0.5) * (vorn ? 1.5 : 2.6), v = (vorn ? 40 : 21) * (0.5 + r()), l = r();
    if (u <= 0 || u >= 1) continue;
    const s = 1 - (1 - u) ** 2, f = mix3(FUNKE, FUNKE_ALT, u);
    strich(g, x + Math.cos(w) * v * s, y + Math.sin(w) * v * s + 15 * u * u, w + 0.5 * u, mix(3.4, 1.4, u) * (0.6 + 0.5 * l), 0.62 * (1 - 0.35 * u), f, (1 - u) ** 0.8, i, art);
  }
}

/** Punkt vor dem Handteller und Stoßrichtung von der Schulter dorthin. */
function ziel(arm: Haltung['arm']): { hand: P2; w: number } {
  const q = arm.punkt(758, 331, 1), [sx, sy] = arm.z[0];
  return { hand: q, w: Math.atan2(q[1] - sy, q[0] - sx) };
}

export const zauber: Geste = {
  frames: 35, sekunden: 1.9,
  szene: (p) => {
    const z = zusatz(p), h = haltung('stand', p, z), a = blende(p, 0.1, 0.17, 0.76, 0.86), da = p > 0.1 && p < 0.86, t = ziel(h.arm);
    const faust = (b: Figurenblatt) => hand(b, h, spur(FINGER, p), spur(GELENK, p), blende(p, 0.1, 0.18, 0.77, 0.86));
    return {
      h, glut: (g, imBild) => glut(g, imBild(...t.hand), t.w, p), bei: {
        los: zuegelLos(p), arm: a <= 0.99, flug: klemme(z.maehne), wellen: 3, ...(da ? { zuegelhand: faust, vorn: faust } : {}),
        ueberKragen: (b) => {
          if (a <= 0.01) return;
          freierArm(b, h, a);
          schulterpelz(b, h, a, klemme(spur(STOSS, p)));
        },
      },
    };
  },
  punkte: (p) => {
    const { hand: q, w } = ziel(handort(p, zusatz(p)).arm);
    return { hand: q, spitze: [q[0] + Math.cos(w) * 48, q[1] + Math.sin(w) * 48] };
  },
};
