// Handwerk am Weg: Essen, glühend und erloschen, Amboss und Schlacke; von der Decke Ketten und Tiegel.
import { Bild, fbm, glied, klemme, kurve, mix3, strich, zufall, zug, type Ebenen, type Pt, type RGB, type Stueck } from '../../core';
import { bewegt, familie, getoent, GL, glut, HALB, ruhend, STOFF } from './common';
import { fahne, schein } from './glow';
import { kette, niete, tiegel } from './iron';
import { fels, fleckig, kiste, quader, schnitte, type Wurf } from './masonry';
import { Blech, type P2 } from './sheet';
import { alsKoerper } from './strokes';

const { stein: ST, steinD: SD, eisen: EI, eisenD: ED, rost: RO } = STOFF;
/** Verkürzung der Esse: Vorderseite u -1..1 auf 96 Punkte, Seitenwand t 0..1 nach rechts hinten. */
const VB = 48, TX = 42, TY = 15;
const vorn = (u: number, v: number): P2 => [-18 + u * VB, -v];
const seite = (t: number, v: number): P2 => [-18 + VB + t * TX, -t * TY - v * (1 - 0.05 * t)];

/** Rauchrohr mit Schellen und die Haube darunter. */
function haube(b: Blech, rx: number): void {
  b.form([[rx - 18, -142], [rx - 16, -256], [rx + 17, -258], [rx + 19, -146]], { f: fleckig(EI, RO, 0.85, 15, 12, 50), rund: 13, ao: 0.4, win: 1.57 });
  for (const v of [160, 204, 249]) b.form(kurve([[rx - 21, -v - 4], [rx, -v - 1], [rx + 22, -v - 5], [rx + 22, -v + 3], [rx, -v + 7], [rx - 21, -v + 4]]), { f: EI, rund: 4, ao: 0.5, aoR: 5, glanz: 0.5, win: 0 });
  b.form([[rx - 27, -270], [rx - 6, -273], [rx + 27, -272], [rx + 21, -256], [rx - 19, -254]], { f: ED, rund: 5, win: 0 });
  b.form([vorn(-1.32, 86), vorn(1.24, 86), [rx + 8, -152], [rx - 24, -148]], { f: fleckig(EI, RO, 0.85, 14, 16, 40), rund: 6, ao: 0.6, win: 1.45 }).neige(-0.15, -0.25, 0.5);
  b.form([vorn(1.24, 86), seite(1.2, 84), [rx + 23, -157], [rx + 8, -152]], { f: getoent(fleckig(EI, RO, 0.8, 16, 14, 40), 0.8), rund: 5, ao: 0.3, win: 1.75 }).neige(0.8, -0.2, 0.7);
  for (const u of [-0.45, 0.4]) {
    const A = vorn(u * 1.28, 88);
    b.form(glied([[A[0], A[1], 1.8], [rx - 8 + u * 15, -149, 1.2]], 3), { f: EI, rund: 2, ao: 0.5, aoR: 4, glanz: 0.6, win: 1.5 });
  }
}

function seitenmauer(b: Blech, r: Wurf): void {
  b.form([seite(0, 0), seite(1, 0), seite(1, 86), seite(0, 86)], { f: [0.12, 0.12, 0.14], rund: 3, ao: 0.4, win: 0 });
  for (let v = 0, k = 0; v < 86; k++) {
    const o = Math.min(86, v + 12 + r() * 6), xs = schnitte(0, 1, 0.44, r);
    for (let i = 0; i + 1 < xs.length; i++) {
      const p = [seite(xs[i] + 0.02, v + 0.6), seite(xs[i + 1] - 0.02, v + 0.6), seite(xs[i + 1] - 0.02, o - 0.8), seite(xs[i] + 0.02, o - 0.8)];
      b.form(p, { f: getoent(fleckig(ST, SD, 0.7, k * 5 + i, 12, 8), 0.6 + r() * 0.4), rund: 2.6, ao: 0.4, aoR: 3, win: -0.34 }).neige(0.75, 0, 0.6);
    }
    v = o;
  }
}

/** Feuerraum mit Laibung, Pfosten und Sockel aus Quadern. */
function herd(b: Blech, r: Wurf): void {
  b.form([vorn(-0.92, 40), vorn(0.92, 40), vorn(0.92, 88), vorn(-0.92, 88)], { f: [0.15, 0.1, 0.085], rund: 3, ao: 0, win: 0.1 });
  b.form([vorn(0.42, 46), vorn(0.92, 40), vorn(0.92, 88), vorn(0.42, 82)], { f: fleckig([0.3, 0.2, 0.15], [0.16, 0.12, 0.1], 0.7, 4, 9, 7), rund: 3, ao: 0.2, win: 0.1 }).neige(-0.8, 0, 0.7);
  for (const k of [-1, 1]) b.form(kiste(vorn(k, 0)[0] - 9, -88, vorn(k, 0)[0] + 5, -38), { f: [0.11, 0.11, 0.13], rund: 2, ao: 0, lk: 0.4, win: 0 });
  for (const k of [-1, 1]) for (let q = 41; q < 84;) {
    const o = Math.min(86, q + 9 + r() * 12), e = r() * 3, x = vorn(k, 0)[0], links = k < 0;
    b.form(quader(x - 9 - (links ? 3 : 0) - e, -o, x + 9 - (links ? 0 : 6) + (links ? e : 0), -q - 0.8, (q * 7 + k) | 0, 2.4), { f: getoent(fleckig(ST, SD, 0.7, q | 0, 9, 9), 0.75 + r() * 0.4), rund: 4, ao: 0.5, aoR: 4, win: 0 });
    q = o;
  }
  b.form([vorn(-1.1, 0), vorn(1.1, 0), vorn(1.1, 44), vorn(-1.1, 44)], { f: [0.11, 0.11, 0.13], rund: 2, ao: 0, lk: 0.4, win: 0 });
  let y = 0;
  for (const hh of [15, 11, 9]) {
    const xs = schnitte(-1.12, 1.12, 0.5, r);
    for (let i = 0; i + 1 < xs.length; i++) b.form(quader(vorn(xs[i], 0)[0] + 0.8, -y - hh + 0.8, vorn(xs[i + 1], 0)[0] - 0.8, -y, y * 9 + i, 2.6), { f: getoent(fleckig(ST, SD, 0.7, y + i, 12, 8), 0.7 + r() * 0.45), rund: 3, ao: 0.6, aoR: 4, win: 0 });
    y += hh;
  }
}

/** Deckplatte, Eisenband und Schürhaken. */
function kragen(b: Blech): void {
  b.form([vorn(-1.24, 43), vorn(1.16, 43), vorn(1.16, 34), vorn(-1.24, 34)], { f: fleckig(ST, RO, 0.3, 3, 16, 6), rund: 3.6, ao: 0.7, aoR: 6, win: 0 });
  b.form([vorn(1.16, 43), seite(1.12, 41), seite(1.12, 33), vorn(1.16, 34)], { f: getoent(fleckig(ST, SD, 0.4, 3, 16, 6), 0.8), rund: 3, ao: 0.5, aoR: 5, win: -0.34 }).neige(0.7, 0, 0.6);
  b.form([vorn(-1.36, 93), vorn(1.28, 93), vorn(1.28, 83), vorn(-1.36, 83)], { f: fleckig(EI, RO, 0.7, 9, 16, 8), rund: 4, ao: 0.7, aoR: 6, glanz: 0.6, win: 0 });
  b.form([vorn(1.28, 93), seite(1.24, 91), seite(1.24, 82), vorn(1.28, 83)], { f: ED, rund: 3, ao: 0.4, aoR: 4, glanz: 0.4, win: -0.34 }).neige(0.8, 0, 0.5);
  for (const u of [-1.2, -0.86, -0.4, -0.02, 0.44, 0.8, 1.12]) niete(b, ...vorn(u, 88), 2.2);
  b.form(glied([[84, -3, 1.5], [70, -60, 1.4], [66, -78, 1.3], [58, -80, 1.1]], 4), { f: EI, rund: 1.6, ao: 0.6, aoR: 3, glanz: 0.9, win: 1.4 });
}

/** Kohlenbett: Glutritzen zwischen schwarzen Brocken; kalt liegt nur Asche da. */
function kohlen(farbe: Bild, glutblatt: Bild | null, x: number, y: number): void {
  const r = zufall(4);
  for (let i = 0; i < 130 && glutblatt; i++) {
    const u = r() + r() - 1;
    strich(glutblatt, x + u * 36, y - r() * 9 * (1 - u * u * 0.5), r() * 3, 3 + r() * 5, 2 + r() * 2, glut(0.42 + 0.42 * r() * (1 - 0.5 * Math.abs(u))), 0.9, i, { form: 2 });
  }
  for (let i = 0; i < 62; i++) {
    const u = r() * 2 - 1, X = x + u * 37, Y = y + 1 - r() * 10 * (1 - u * u * 0.5), s = 2 + r() * 3.4;
    strich(farbe, X, Y, r() * 3, s, s * 0.72, glutblatt ? mix3([0.07, 0.05, 0.06], glut(0.3), r() * 0.55) : mix3([0.12, 0.12, 0.14], [0.46, 0.46, 0.48], r() ** 2), 0.92, i, { form: 2 });
    if (glutblatt && r() < 0.6) strich(glutblatt, X + 0.5, Y + s * 0.6, 0.2, s * 0.7, 0.7, glut(0.7 + 0.3 * r()), 0.9, i, { form: 1 });
  }
}

const RAUM = { x: -96, y: -280, w: 192, h: 288 };
/** Die Esse ohne Flammen; `an` = Kohlen glühen und der Feuerraum leuchtet. */
function esse(an: boolean): Ebenen {
  const b = new Blech(RAUM), r = zufall(17), fx = -RAUM.x, fy = -RAUM.y;
  haube(b, 2);
  seitenmauer(b, r);
  herd(b, r);
  kragen(b);
  const e = alsKoerper(b, [0, 0], { l: 7, b: 1.7, abstand: 3.2, rau: 0.5, seed: 17 }), g = an ? new Bild(b.w, b.h) : null;
  if (g) {
    schein(g, fx - 20, fy - 56, [66, 44], GL, 0.75);
    schein(g, fx - 24, fy + 2, [92, 22], GL, 0.4);
  }
  kohlen(e.farbe, g, fx - 20, fy - 43);
  return g ? { ...e, glut: g } : e;
}

/** Drei Flammenzungen verschiedener Höhe; sie schwingen auf eigenen Bahnen und laufen nach acht Bildern rund. */
function flammen(bild: number, bilder: number): Ebenen {
  const z = new Bild(100, 62), r = zufall(6), fx = 50, fy = 54, a = (bild / bilder) * Math.PI * 2;
  for (const [nr, [u, h, b, w]] of [[-0.42, 20, 6, 0.25], [0.02, 38, 9, -0.3], [0.44, 14, 5, 0.4]].entries()) for (let l = 0; l < 3; l++) for (let i = 0; i < 9; i++) {
    const s = (r() * 2 - 1) * (1 - l * 0.28), hoch = h * (1 - Math.abs(s) * 0.62) * (0.72 + r() * 0.34) * [1, 0.72, 0.46][l] * (1 + 0.16 * Math.sin(a + nr * 2 + i) + 0.08 * Math.sin(2 * a + i * 2)), X = fx + u * 37 + s * b, p: [number, number, number][] = [];
    for (let k = 0; k <= 8; k++) {
      const t = k / 8;
      p.push([X + Math.sin(t * 4 + nr * 5 - a) * h * 0.09 * t - s * b * 0.7 * t + w * h * 0.2 * t * t, fy - 5 - t * hoch, [2.3, 1.7, 1.1][l] * (1 - t) ** 0.7 + 0.2]);
    }
    zug(z, p, (t) => glut([0.5, 0.72, 0.97][l] - 0.22 * t), 0.62);
  }
  return { farbe: z, fx, fy };
}

/** Warmer Schein der Esse auf dem Pflaster davor, addiert. */
function pflasterglut(): Ebenen {
  const z = new Bild(220, 30).fuelle((x, y) => {
    const u = (x - 110) / 110, v = (y - 8) / 22, d = Math.max(0, 1 - Math.hypot(u, v * (v < 0 ? 2.4 : 1))), n = 0.35 + 1.1 * fbm(x / 10, y / 2.4, 3, 5);
    return d * n > 0.01 ? [...mix3([0.8, 0.36, 0.12], [1, 0.72, 0.36], d), klemme(d ** 1.2 * n)] : null;
  });
  return { farbe: z, fx: 110, fy: 8 };
}

/** Amboss auf dem Hauklotz mit Hammer. s = Maßstab. */
function amboss(b: Blech, x: number, s: number): void {
  const P = (l: number[][]): Pt[] => l.map(([u, v, e]): Pt => [x + u * s, -v * s, e]);
  b.form(kurve(P([[-17, 0, 1], [-15, 14], [-14, 27, 1], [15, 27, 1], [16, 14], [19, 0, 1]])), { f: fleckig([0.3, 0.2, 0.14], [0.17, 0.12, 0.1], 0.8, 6, 5, 22), rund: 9 * s, win: 1.57 });
  for (const v of [7, 21]) b.form(kurve(P([[-17, v + 2.4], [0, v + 0.6], [18, v + 2.4], [18, v - 2], [0, v - 4], [-17, v - 2]])), { f: EI, rund: 2 * s, ao: 0.6, aoR: 3, glanz: 0.6, win: 0 });
  b.form(kurve(P([[-46, 50], [-36, 54], [-20, 56, 1], [26, 56, 1], [27, 47, 1], [15, 44], [9, 39], [10, 33], [19, 29, 1], [19, 26, 1], [-18, 26, 1], [-18, 29, 1], [-9, 33], [-9, 40], [-18, 45], [-34, 46]])), { f: fleckig(EI, ED, 0.5, 8, 9, 6), rund: 5 * s, ao: 0.7, aoR: 5, glanz: 1.2, win: 0 });
  b.form(kiste(x - 20 * s, -57.5 * s, x + 26 * s, -54.5 * s), { f: [0.72, 0.74, 0.78], rund: 1.4, ao: 0, glanz: 1.4, win: 0 }).neige(0, -0.5, 0.5);
  b.form(glied([[x + 6 * s, -60 * s, 1.5 * s], [x + 34 * s, -63 * s, 1.4 * s]], 3), { f: [0.42, 0.28, 0.18], rund: 1.6, ao: 0.5, aoR: 3, win: 0 });
  b.form(quader(x - 4 * s, -66 * s, x + 7 * s, -57 * s, 3, 1.6), { f: EI, rund: 2.4, ao: 0.5, aoR: 3, glanz: 1.1, win: 1.57 });
}

/** Stück aus einem Formenblatt: Ausschnitt, Malung, Fuß bei (0, 0). */
export const teil = ([x, y, w, h]: readonly [number, number, number, number], male: (b: Blech) => void, seed: number, S = 1): Ebenen => {
  const b = new Blech({ x, y, w, h, S });
  male(b);
  return alsKoerper(b, [0, 0], { l: 6, b: 1.5, abstand: 3, rau: 0.5, seed });
};

/** Schlackehaufen; in den Fugen glimmt es noch. */
function schlacke([s, seed]: readonly [number, number]): Ebenen {
  const r = zufall(seed), b = new Blech({ x: -s * 3, y: Math.floor(-s * 1.7), w: s * 6, h: Math.ceil(s * 1.7) + 8 }), g = new Bild(b.w, b.h);
  const L = Array.from({ length: 46 }, (): [number, number, number] => {
    const u = r() + r() - 1, t = r();
    return [u * s * 2.5, -t * s * 1.2 * (1 - Math.abs(u)) - 1, s * (0.12 + 0.26 * r() ** 2) * (1.2 - t * 0.4)];
  }).sort((a, c) => a[1] - c[1]);
  for (const [i, [x, y, q]] of L.entries()) {
    fels(b, x, y, q, i + seed * 31);
    if (r() < 0.3) strich(g, x - b.ox + q * 0.6, y - b.oy + q * 0.3, r() * 3, q * 0.7, 0.9, glut(0.45 + 0.4 * r()), 0.85, i, { form: 1 });
  }
  for (let i = 0; i < b.alb.length; i++) b.alb[i] *= 0.6;
  return { ...alsKoerper(b, [0, 0], { l: 4, b: 1.1, abstand: 2.4, rau: 0.6, seed }), glut: g };
}

/** Hängende Kette mit Haken, Fuß bei (0, 0) = Aufhängung. */
const haenger = ([l, g, seed]: readonly [number, number, number]) => {
  const b = new Blech({ x: -34, y: 0, w: 68, h: l + 60 }), r = zufall(seed);
  kette(b, [[0, -20], [(r() - 0.5) * 8, l * 0.5], [0, l]], g);
  b.form(glied([[0, l - 2, 3.4], [0, l + 12, 3.4], [8, l + 26, 4], [2, l + 38, 3.6], [-9, l + 34, 2.8], [-11, l + 24, 1.4]], 6), { f: EI, rund: 3, ao: 0.5, aoR: 4, glanz: 0.9, win: 1.2 });
  return alsKoerper(b, [0, 0], { l: 5, b: 1.4, abstand: 2.8, rau: 0.5, seed });
};

/** Kette, die zwischen zwei Aufhängungen durchhängt. */
const schwung = ([w, t, g]: readonly [number, number, number]) => teil([-w / 2 - 6, -10, w + 12, t + 24], (b) => kette(b, [[-w / 2, -10], [-w * 0.24, t * 0.76], [w * 0.05, t], [w * 0.3, t * 0.66], [w / 2, -10]], g), w);

/** Gießtiegel: über dem Rand steht noch Glut. */
function giesstiegel(): Ebenen {
  const b = new Blech({ x: -84, y: 0, w: 168, h: 330 }), g = new Bild(b.w, b.h), r = zufall(3);
  tiegel(b, 0, 232, 56, 60);
  kette(b, [[0, -20], [2, 20], [0, 62]], 11);
  schein(g, 84, 224, [70, 26], GL, 0.6);
  for (let i = 0; i < 60; i++) strich(g, 84 + (r() * 2 - 1) * 48, 225 - r() * 3, 0, 4 + r() * 7, 0.7 + r() * 0.8, glut(0.5 + 0.45 * r()), 0.8, i, { form: 1 });
  return { ...alsKoerper(b, [0, 0], { l: 7, b: 1.7, abstand: 3.2, rau: 0.5, seed: 31 }), glut: g };
}

const rauchfarben = { warm: [0.36, 0.25, 0.2] as RGB, kuehl: [0.24, 0.27, 0.32] as RGB, licht: [0.62, 0.5, 0.42] as RGB };
export const handwerk: Stueck[] = [
  ruhend('esse', () => esse(true)), ruhend('esse-kalt', () => esse(false)), bewegt('esse-flammen', 8, 9, flammen), ruhend('esse-schein', pflasterglut),
  bewegt('esse-rauch', 8, 5, (i, n) => fahne({ h: 110, b: 9, wind: 0.2, seed: 41, deck: 0.6, ...rauchfarben }, i / n), { masstab: HALB }),
  ruhend('amboss', () => teil([-60, -84, 120, 92], (b) => amboss(b, 0, 1.12), 6)),
  ...familie('schlacke', [[26, 3], [36, 5], [18, 8]] as const, schlacke), ...familie('kette-haken', [[150, 9, 1], [230, 10, 2], [90, 8, 3]] as const, haenger), ...familie('kette-bogen', [[420, 130, 10], [300, 84, 9]] as const, schwung), ruhend('tiegel', giesstiegel),
];
