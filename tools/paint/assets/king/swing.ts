// Schwerthieb: ziehen, Ausholen über die Schulter, Hieb vorn unten neben dem Pferdehals (Treffer bei 0,4), Ausschwingen, einstecken.
import { fbm, glatt, hex, klemme, kurve, mix, mix3, rausch, strich, zug, type Bild, type Pt, type RGB } from '../../core';
import type { Zusatz } from './body';
import { schein } from './cast';
import { frac, type Abb, type P2 } from './chain';
import { freierArm, schulterpelz } from './rider';
import { hand as handfarbe } from './attire';
import { blende, handbahn, zuegelLos, type Geste } from './gesture';
import { spur, type Bahn, type Spur } from './keys';
import { FAKTOR, GOLD, GOLD_HELL, LEDER, STIEFEL } from './measures';
import { handort, haltung } from './pose';
import type { Figurenblatt } from './sheet';

/** Länge der Klinge ab der Hand. */
const KLINGE = 268;
/** Öffnung der Scheide am Sattel, in Maßen des Oberkörpers. */
const SCHEIDE: P2 = [612, 372];
const HAND: Bahn = [
  [0, 726, 334], [0.09, 640, 392], [0.12, 644, 388], [0.19, 770, 232], [0.25, 672, 34], [0.31, 476, 46], [0.337, 468, 54], [0.362, 640, -12], [0.379, 788, 100], [0.4, 754, 324], [0.44, 700, 396],
  [0.5, 672, 406], [0.62, 690, 398], [0.73, 768, 236], [0.84, 644, 388], [0.88, 640, 392], [1, 726, 334],
];
/** Winkel der Klinge in Grad, 0 = nach vorn, 90 = nach unten. */
const WINKEL: Spur = [[0, 130], [0.19, 130], [0.25, 190], [0.31, 224], [0.337, 226], [0.362, 233], [0.379, 298], [0.4, 391], [0.44, 442], [0.49, 460], [0.56, 446], [0.62, 446], [0.73, 490], [1, 490]];
const WUCHT: Spur = [[0, 0], [0.1, 0.25], [0.2, -0.3], [0.33, -1.05], [0.41, 1], [0.5, 0.8], [0.62, 0.7], [0.86, 0], [1, 0]];
const KOERPER: Record<'sy' | 'hals' | 'kopf' | 'dx' | 'dy' | 'neig', Spur> = {
  sy: [[0, 0], [0.1, 6], [0.32, -30], [0.42, 9], [0.6, 5], [0.86, 0], [1, 0]], hals: [[0, 0], [0.3, -0.1], [0.4, -0.25], [0.5, -0.12], [0.64, 0.02], [0.9, 0], [1, 0]],
  kopf: [[0, 0], [0.3, 0.05], [0.41, 0.08], [0.55, 0.05], [0.9, 0], [1, 0]], dx: [[0, 0], [0.31, -20], [0.42, 24], [0.6, 16], [0.9, 0], [1, 0]],
  dy: [[0, 0], [0.31, -6], [0.43, 17], [0.55, 8], [0.9, 0], [1, 0]], neig: [[0, 0], [0.3, -0.035], [0.42, 0.03], [0.62, 0.015], [0.9, 0], [1, 0]],
};
const WIND: Spur = [[0, 0], [0.2, 0.15], [0.33, 0.3], [0.46, 1.2], [0.6, 0.6], [0.95, 0], [1, 0]];
const ELLBOGEN: Spur = [[0, 1], [0.2, 1], [0.29, -1], [0.345, -1], [0.375, 1], [1, 1]];
const SCHRITT: Spur = [[0, 0], [0.17, 0], [0.3, 0.35], [0.4, 1], [0.74, 1], [0.88, 0], [1, 0]];
const STAMPFEN: Spur = [[0, 0], [0.16, 0], [0.31, 1], [0.35, 0.92], [0.403, 0], [0.74, 0], [0.81, 0.4], [0.88, 0], [1, 0]];

function koerper(phase: number): ReturnType<Zusatz['koerper']> {
  const q = frac(phase), v = spur(WUCHT, q), k = Object.fromEntries(Object.entries(KOERPER).map(([n, s]) => [n, spur(s, q)]));
  return { ...k, lehn: v < 0 ? 0.15 * v : 0.3 * v, nick: v < 0 ? 0.07 * v : -0.05 * v };
}
function zusatz(p: number): Zusatz {
  const wind = spur(WIND, p), vor = spur(SCHRITT, p), hub = spur(STAMPFEN, p), ohr = klemme(wind * 1.5);
  return {
    koerper, wind, schweif: wind * 0.55, maehne: wind * 0.8, ohr: [-0.34 * ohr, -0.3 * ohr], hand: handbahn(HAND, p), seite: spur(ELLBOGEN, p),
    hufV: { x: 62 * vor, y: 82 * hub, w: 0.75 * hub, s: 0.85 * klemme(hub) },
  };
}

/** Lage des Schwerts: Hand, Richtung der Klinge, sichtbare Länge (in der Scheide kürzer), Winkel der Bahn. */
interface Schwert { hand: P2; dir: P2; lang: number; w: number }
function schwertBei(p: number): Schwert {
  const { hand, T } = handort(p, zusatz(p)), m = T(...SCHEIDE), d = Math.hypot(m[0] - hand[0], m[1] - hand[1]), w = (spur(WINKEL, p) * Math.PI) / 180, frei: P2 = [Math.cos(w), Math.sin(w)];
  const zur: P2 = d > 1 ? [(m[0] - hand[0]) / d, (m[1] - hand[1]) / d] : frei, steckt = p < 0.5 ? 1 - glatt(0.175, 0.205, p) : glatt(0.715, 0.745, p);
  const x = mix(frei[0], zur[0], steckt), y = mix(frei[1], zur[1], steckt), l = Math.hypot(x, y) || 1;
  return { hand, dir: [x / l, y / l], lang: mix(KLINGE, Math.min(KLINGE, d), steckt), w };
}
/** Maße entlang (l) und quer (q) zur Klinge. */
const amSchwert = (k: Schwert): Abb => (l, q) => [k.hand[0] + k.dir[0] * l - k.dir[1] * q, k.hand[1] + k.dir[1] * l + k.dir[0] * q];

const STAHL: RGB = [0.78, 0.84, 0.92];
function schwert(b: Figurenblatt, k: Schwert): void {
  const m = amSchwert(k), L = k.lang, win = Math.atan2(k.dir[1], k.dir[0]);
  b.teil('geraet');
  if (b.tracht.klinge) return b.tracht.klinge(b, m, L, L / KLINGE, win);
  if (L > 26) {
    const spitze: Pt[] = L > KLINGE * 0.93 ? [[L - 36, -10], [L, 0, 1], [L - 36, 10]] : [[L, -11, 1], [L, 11, 1]];
    b.flaeche([[18, -13, 1], ...spitze, [18, 13, 1]], m, { f: STAHL, rund: 9, ao: 0.45, aoR: 9, glanz: 1, win }, 6);
    b.zug([[20, 1, 3.4], [Math.max(24, L - 60), 1, 2.2]], m, hex('#5b6674')).zug([[20, -9, 2.6], [Math.max(24, L - 24), -6, 1.6]], m, [1.15, 1.2, 1.25], { glanz: 1 });
  }
  b.glied([[-26, 0, 7], [16, 0, 7]], m, { f: STIEFEL, rund: 6, ao: 0.3, aoR: 6 });
  b.zug([[18, -32, 6.5], [15, 0, 8.5], [18, 32, 6.5]], m, GOLD, { glanz: 1 }).zug([[-29, 0, 9.5], [-31, 0, 9.5]], m, GOLD_HELL, { glanz: 1 });
}
function faust(b: Figurenblatt, k: Schwert): void {
  const m = amSchwert(k), form: Pt[] = [[-19, -15], [12, -16], [15, 0], [11, 17], [-17, 17], [-22, 0]];
  b.teil('geraet').form(kurve(form.map(([l, q]) => m(l, q))), { f: handfarbe(b), rund: 10, ao: 0.35, aoR: 6 });
  for (const l of [-9, 1]) b.zug([[l, -13, 1.8], [l, 13, 1.8]], m, LEDER);
}

const SPUR_VORN: RGB = [0.86, 0.96, 1];
const SPUR_HINTEN: RGB = [0.26, 0.42, 0.64];
/** Wischspur der Klinge: Borstenstreifen entlang der Bahn, vorn hell, hinten ausgefranst. */
function wischspur(g: Bild, imBild: Abb, p: number): void {
  const stark = blende(p, 0.345, 0.37, 0.42, 0.49), dauer = mix(0.05, 0.075, glatt(0.38, 0.46, p)), n = 26;
  if (stark < 0.02) return;
  const lagen = Array.from({ length: n + 1 }, (_v, i) => schwertBei(p - (i / n) * dauer)), bahnen = Math.ceil(KLINGE * FAKTOR * 1.3);
  for (let j = Math.round(bahnen * 0.2); j <= bahnen; j++) {
    const l = j / bahnen, ende = 0.45 + 0.55 * rausch(l * 26, 3.7, 9), hell = glatt(0.12, 0.5, l) * (0.35 + 0.65 * fbm(l * 30, 2, 2, 4)) * mix(0.62, 1, glatt(0.78, 0.98, l)) * stark;
    const stuecke = Math.max(2, Math.round(n * ende));
    const p2 = lagen.slice(0, stuecke + 1).map((k, i): [number, number, number] => {
      const L = l * KLINGE * 0.99, [x, y] = imBild(k.hand[0] + Math.cos(k.w) * L, k.hand[1] + Math.sin(k.w) * L);
      return [x, y, mix(0.62, 0.35, i / stuecke)];
    });
    zug(g, p2, (t) => {
      const f = hell * (1 - t) ** 1.25, c = mix3(SPUR_HINTEN, SPUR_VORN, (1 - t) ** 2);
      return [c[0] * f, c[1] * f, c[2] * f];
    }, 0.9);
  }
}
/** Kurzes Aufblinken der Klingenspitze im höchsten Punkt des Ausholens. */
function blinken(g: Bild, [x, y]: P2, k: number): void {
  if (k < 0.02) return;
  schein(g, x, y, 6, SPUR_VORN, 0.9 * k);
  for (const [w, l] of [[0.5, 9], [0.5 + Math.PI / 2, 9], [1.28, 5], [1.28 + Math.PI / 2, 5]]) strich(g, x, y, w, l * k, 0.8, SPUR_VORN, 0.8 * k, 1, { form: 1, var: 0, plus: true });
}
const spitzeVon = (k: Schwert): P2 => amSchwert(k)(k.lang, 0);

export const hieb: Geste = {
  frames: 25, sekunden: 1.4,
  szene: (p) => {
    const z = zusatz(p), h = haltung('stand', p, z), k = schwertBei(p), da = p > 0.095 && p < 0.875, frei = p >= 0.2 && p <= 0.725, a = blende(p, 0.17, 0.21, 0.73, 0.78);
    return {
      h, glut: (g, imBild) => {
        wischspur(g, imBild, p);
        blinken(g, imBild(...spitzeVon(k)), blende(p, 0.29, 0.318, 0.33, 0.355));
      },
      bei: {
        los: zuegelLos(p), arm: a <= 0.99, flug: klemme(z.maehne) * 0.7, wellen: 3, geraet: amSchwert(k), ...(da ? { zuegelhand: (b: Figurenblatt) => faust(b, k) } : {}),
        hinterArm: (b) => {
          if (da && !frei) schwert(b, k);
        },
        ueberKragen: (b) => {
          if (a <= 0.01) return;
          freierArm(b, h, a);
          schulterpelz(b, h, a, klemme((h.T(584, 220)[1] - h.hand[1]) / 160));
        },
        vorn: (b) => {
          if (a > 0.01) freierArm(b, h, a, true);
          if (da && frei) schwert(b, k);
          if (da && a > 0.01) faust(b, k);
        },
      },
    };
  },
  punkte: (p) => {
    const k = schwertBei(p), spitze = p > 0.095 && p < 0.875 ? spitzeVon(k) : k.hand;
    return { hand: k.hand, spitze, klinge: spitze };
  },
};
