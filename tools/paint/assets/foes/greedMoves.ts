// Gierling: Bewegungen. Lauf und Lauern sind Kreisläufe, Angriff und Tod laufen über Stützbilder.
import { glatt, klemme, mix } from '../../core';
import { stuetzen, welle, type Stuetze } from './keys';
import { kralle, LAUER, type Haltung } from './greedPose';
import { TAU } from './rig';

const kreis = (p: number) => ((p % 1) + 1) % 1;
/** Bahn mit gegebenem Anfangs- und Endtempo. */
function hermite(a: number, b: number, ta: number, tb: number, t: number): number {
  const u = t * t, v = u * t;
  return (2 * v - 3 * u + 1) * a + (v - 2 * u + t) * ta + (3 * u - 2 * v) * b + (v - u) * tb;
}

/** Fuß im Kreislauf: im Stand fest auf der Welt, danach holt er im Bogen nach vorn aus. */
function tritt(u: number, weg: number, stand: number, vorn: number, hoch: number): { x: number; y: number; w: number } {
  const p = kreis(u), s = weg * stand;
  if (p < stand) {
    const t = p / stand;
    return { x: vorn - s * t, y: 0, w: t < 0.55 ? mix(0.74, 1, t / 0.55) : mix(1, 1.76, ((t - 0.55) / 0.45) ** 1.5) };
  }
  const t = (p - stand) / (1 - stand), v = -weg * (1 - stand);
  return { x: hermite(vorn - s, vorn, v * 0.9, v * 0.55, t), y: -hoch * Math.sin(Math.PI * t ** 0.78) ** 1.1, w: t < 0.35 ? mix(1.76, 2.35, glatt(0, 0.35, t)) : mix(2.35, 0.74, glatt(0.35, 0.95, t)) };
}

interface Griff { x: number; y: number; w: number; s: number; k: number }
/** Hand im Kreislauf: Die Krallenspitze steht fest auf der Welt, die Hand rollt darüber; danach greift sie gierig nach vorn. */
function greif(u: number, weg: number, stand: number, vorn: number, hoch: number): Griff {
  const p = kreis(u), steht = (t: number): Griff => {
    const w = mix(0.95, 1.9, t), s = mix(1.2, 0.8, t), k = mix(0.35, 0.1, t), [kx, ky] = kralle(w, s, k);
    return { x: vorn - weg * stand * t - kx, y: 10 - ky, w, s, k };
  };
  if (p < stand) return steht(p / stand);
  const t = (p - stand) / (1 - stand), a = steht(1), e = steht(0), d = 0.02, q = (1 - stand) / stand;
  const va = ((a.x - steht(1 - d).x) / d) * q, ve = ((steht(d).x - e.x) / d) * q;
  return {
    x: hermite(a.x, e.x, va, ve * 0.7, t), y: mix(a.y, e.y, t) - hoch * Math.sin(Math.PI * t ** 1.3) ** 1.1,
    w: (t < 0.5 ? mix(1.9, 0.75, glatt(0, 0.5, t)) : mix(0.75, 0.95, glatt(0.55, 1, t))) - 0.75 * Math.sin(Math.PI * klemme((t - 0.35) / 0.62)),
    s: 0.8 + 0.6 * glatt(0.3, 0.75, t) - 0.2 * glatt(0.85, 1, t), k: mix(0.1, 0.35, t) + 0.7 * Math.sin(Math.PI * t),
  };
}

/** Geduckter, lauernder Lauf; `weg` = Einheiten je Umlauf. */
export function lauf(p: number, weg: number): Haltung {
  const stand = 0.42, m = stand / 2, auf = welle(p, 2, m), roll = Math.sin(TAU * (p - m)), W = 2 * TAU * (p - m), nick = Math.sin(W - 0.7);
  const n = greif(p + 0.44, weg, 0.3, 486, 190), f = greif(p + 0.94, weg, 0.3, 522, 190), l = tritt(p, weg, stand, 100, 140), r = tritt(p + 0.5, weg, stand, 140, 140);
  return {
    ...LAUER, bx: -84 + 7 * nick, by: -330 + 22 * auf, cx: 102 + 13 * nick, cy: -486 + 32 * Math.cos(W - 0.95), kx: 292 + 14 * Math.sin(W - 1.3), ky: -452 + 15 * Math.cos(W - 1.6),
    kw: 0.12 + 0.07 * Math.sin(W - 1.9), maul: 0.3 + 0.24 * Math.sin(TAU * p), bogen: 8 + 14 * auf, straeub: 0.16 + 0.08 * auf, dreh: 20 * roll,
    nx: n.x, ny: n.y, nw: n.w, ns: n.s, nk: n.k, fx: f.x, fy: f.y, fw: f.w, fs: f.s, fk: f.k, lx: l.x, ly: l.y, lw: l.w, rx: r.x, ry: r.y, rw: r.w,
    zx: -0.58 + 0.16 * nick, zy: 0.3 * Math.cos(W - 1.8),
  };
}

/** Lauern auf der Stelle: Atem, zuckende Krallen, wiegender Kopf. */
export function lauer(p: number): Haltung {
  const a = 0.5 - 0.5 * Math.cos(TAU * p), b = Math.sin(TAU * p) * a, zuck = (o: number) => Math.sin(TAU * (p * 3 + o)) * a, L = LAUER;
  return {
    ...L, bx: L.bx - 6 * a, by: L.by + 14 * a, cx: L.cx - 4 * a, cy: L.cy + 22 * a, kx: L.kx + 16 * a, ky: L.ky + 30 * a, kw: L.kw + 0.05 * a + 0.09 * b, maul: L.maul + 0.35 * a,
    auge: 1 + 0.15 * a, bogen: L.bogen + 16 * a, straeub: L.straeub + 0.2 * a, dreh: 6 * b, nx: L.nx + 10 * a, ny: L.ny + 12 * b, nw: L.nw - 0.1 * a, ns: L.ns + 0.3 * a, nk: L.nk + 0.22 * zuck(0),
    fx: L.fx + 14 * a, fy: L.fy + 26 * a, fw: L.fw + 0.1 * a, fs: L.fs + 0.25 * a, fk: L.fk + 0.22 * zuck(0.3), zx: 0.1 * b, zy: -0.12 * b,
  };
}

/** Hieb: kauern, aufspringen, beide Krallen von oben reißen, zurückfedern. Der Treffer liegt auf Bild 5. */
export const HIEB = 5;
const ANGRIFF: Stuetze<Haltung>[] = [
  [0, {}],
  [2.4, { bx: -160, by: -250, cx: -20, cy: -376, kx: 150, ky: -340, kw: 0.04, maul: 0.55, bogen: 46, straeub: 0.95, dreh: -22, nx: -300, ny: -540, nw: -1.6, ns: 1.4, nk: 0.7, ne: -0.8, fx: -120, fy: -690, fw: -1.25, fs: 1.4, fk: 0.7, fe: -0.8, lw: 0.72, rw: 0.62, zx: 0.5 }],
  [3.6, { bx: -10, by: -404, cx: 176, cy: -580, kx: 356, ky: -566, kw: -0.14, maul: 1, bogen: -8, straeub: 0.7, dreh: 20, nx: 190, ny: -900, nw: -1.05, ns: 1.5, nk: 0.45, ne: 0.4, fx: 400, fy: -900, fw: -0.7, fs: 1.5, fk: 0.45, fe: 0.6, lx: -150, ly: -60, lw: 2.1, rx: 60, ry: -80, rw: 2, zx: -0.8, zy: 0.6 }, 'wucht'],
  [HIEB, { bx: 82, by: -330, cx: 280, cy: -448, kx: 452, ky: -398, kw: 0.3, maul: 0.95, bogen: 8, nx: 690, ny: -330, nw: 0.85, nk: 0.35, ne: 1, fx: 760, fy: -420, fw: 0.6, fk: 0.35, fe: 1, lx: -40, ly: -70, lw: 1.9, rx: 210, ry: 0, rw: 0.74, dreh: -10, zx: -0.9, zy: -0.5 }, 'gerade'],
  [6.4, { bx: 104, by: -262, cx: 300, cy: -356, kx: 462, ky: -300, kw: 0.42, maul: 0.7, bogen: 30, straeub: 0.6, nx: 500, ny: -114, nw: 1.75, ns: 1.1, nk: 0.45, fx: 650, fy: -120, fw: 1.4, fs: 1.1, fk: 0.45, lx: -20, ly: 0, lw: 1.1, dreh: -34, zx: 0.5, zy: -0.6 }, 'aus'],
  [8.4, { bx: 96, by: -300, cx: 288, cy: -424, kx: 460, ky: -378, kw: 0.2, maul: 0.45, nx: 440, ny: -118, nw: 1.7, fx: 610, fy: -150, fw: 1.3, dreh: -12, zx: 0.1, zy: 0.2 }],
  [11, { bx: 10, by: -376, cx: 190, cy: -540, kx: 376, ky: -512, kw: 0.04, bogen: 0, straeub: 0.35, nx: 340, ny: -260, nw: 0.8, fx: 520, fy: -340, fw: 0.45, lx: -100, ly: -70, lw: 1.4, rx: 160, ry: -50, rw: 1.2, zx: 0.4, zy: 0.4 }],
  [13.4, { ...LAUER, by: -290, cy: -430, ky: -408, bogen: 26, zx: -0.2, zy: -0.4 }, 'wucht'],
  [16, LAUER, 'aus'],
];
export function angriff(i: number): Haltung {
  const h = stuetzen(ANGRIFF, LAUER, i), z = 5 * Math.sin(i * 5.3) * glatt(1.4, 2.2, i) * glatt(3, 2.6, i);
  return { ...h, cx: h.cx + z, kx: h.kx + z * 1.3, nx: h.nx - z };
}

/** Tod: Treffer von vorn wirft ihn zurück, er bäumt sich auf und sinkt zusammen. */
const STERBEN: Stuetze<Haltung>[] = [
  [0, { cx: 90, cy: -498 }],
  [1.2, { bx: -110, by: -336, cx: 16, cy: -520, kx: 150, ky: -580, kw: -0.5, maul: 0.95, bogen: -26, straeub: 0.7, nx: 320, ny: -340, nw: 0.2, ns: 1.5, nk: 0.2, fx: 410, fy: -470, fw: -0.3, fs: 1.5, fk: 0.2, auge: 1.25, zx: 0.9, zy: 0.3 }, 'aus'],
  [3.4, { bx: -200, by: -318, cx: -112, cy: -520, kx: -14, ky: -656, kw: -0.9, maul: 1, bogen: -60, straeub: 1, nx: -300, ny: -600, nw: -1.9, ns: 1.75, nk: 0.3, ne: -0.6, fx: 270, fy: -760, fw: -0.85, fs: 1.75, fk: -0.2, lx: -340, ly: 0, dreh: 10, zx: 0.3 }],
  [5.6, { by: -326, cy: -536, ky: -676, kw: -1, nx: -420, ny: -690, auge: 1.5, zx: -0.1 }],
  [10, { bx: -188, by: -200, cx: -50, cy: -350, kx: 96, ky: -340, kw: 0.35, maul: 0.7, bogen: 40, straeub: 0.5, nx: -20, ny: -120, nw: 1.7, ns: 0.9, nk: 0.4, ne: 0.6, fx: 210, fy: -130, fw: 1.4, fs: 0.9, fk: 0.4, lw: 0.55, rw: 0.5, dreh: 0, auge: 1, zx: 0, zy: -0.5 }, 'wucht'],
  [15, { by: -150, cy: -262, kx: 150, ky: -150, kw: 0.7, maul: 0.5 }],
];
export const stirbt = (i: number): Haltung => stuetzen(STERBEN, LAUER, i);
