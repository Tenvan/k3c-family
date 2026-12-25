// Pflanzen der Welt Sengoku: rund geschnittene Azaleen, Bambusgras, Silberhaar am Wasser, Schwertlilien und Spinnenlilien auf der Wiese.
import { Bild, glatt, heller, hex, klemme, strich, zufall, zug, type Ebenen, type RGB, type Stueck } from '../../core';
import type { Knoten } from '../landscape/bark';
import { GEH } from '../landscape/common';
import { ballen } from '../landscape/foliage';
import { Tonbild } from '../landscape/toneImage';
import { reihe, type Macher } from '../landscape-nil/kit/world';
import { bambuslaub } from './bamboo';

/** Geschnittener Busch: Kugeln [Lage -1..1, Halbmesser als Anteil der Höhe]. */
interface Kugelbusch { b: number; h: number; blatt: number; hell: number; kugeln: [number, number][]; seed: number }
const RAND = 40;

function kugelbusch(q: Kugelbusch): Ebenen {
  const b = new Tonbild(Math.ceil(q.b * 1.5) + RAND * 2, Math.ceil(q.h * 1.4) + RAND + 24), fx = b.w / 2, fy = b.h - 24;
  for (const [i, [u, g]] of q.kugeln.entries()) {
    const s = q.h * g, rx = s * 1.08;
    ballen(b, [fx + u * q.b * 0.5, fy - s * 0.62, rx, s * 0.76], Math.round((rx * s * 15) / q.blatt ** 2), q.blatt, q.seed + i, { hell: q.hell, haengt: -0.2, tiefen: 0.1, bis: fy + 4 });
  }
  return { farbe: b.ebene(), fx, fy };
}

const BUESCHE: Kugelbusch[] = [
  { b: 52, h: 30, blatt: 2.8, hell: 1, seed: 171, kugeln: [[-0.3, 0.7], [0.36, 0.8]] }, { b: 84, h: 40, blatt: 3, hell: 0.96, seed: 172, kugeln: [[0.5, 0.62], [-0.5, 0.66], [0, 0.86]] },
  { b: 118, h: 46, blatt: 3.1, hell: 1, seed: 177, kugeln: [[-0.1, 0.84], [-0.7, 0.62], [0.72, 0.7], [0.34, 0.54]] }, { b: 68, h: 50, blatt: 3, hell: 1.04, seed: 183, kugeln: [[-0.42, 0.6], [0.2, 0.9]] },
  { b: 150, h: 44, blatt: 3.2, hell: 0.94, seed: 191, kugeln: [[-0.24, 0.8], [0.4, 0.86], [-0.76, 0.66], [0.84, 0.56], [0.08, 0.54]] },
];

/** Bambusgras: breite, spitze Blätter an kurzen Stielen; wächst auch im Halbschatten. */
function bambusgras([hoch, n, seed]: readonly [number, number, number]): Ebenen {
  const b = new Tonbild(Math.ceil(hoch * 2.9) + 20, Math.ceil(hoch * 1.35) + 24), r = zufall(seed), fx = b.w / 2, fy = b.h - 10;
  for (let i = 0; i < n; i++) {
    const vorn = i / (n - 1), s = (i % 2 ? 1 : -1) * ((i * 0.618) % 1), l = hoch * (1.05 - 0.4 * vorn), kx = fx + s * hoch * 0.7, ky = fy - l * (1 - Math.abs(s) * 0.35);
    b.zug([[fx + s * hoch * 0.2, fy + 2, 0.9], [(fx + kx) / 2, (fy + ky) / 2 - hoch * 0.1, 0.8], [kx, ky, 0.5]], () => [0.08, 0.5, 0.45]);
    bambuslaub(b, kx, ky, s > 0 ? -0.2 : 3.34, hoch * 0.5, hoch * 0.19, vorn * 0.09 - 0.03, r);
  }
  return { farbe: b.ebene(), fx, fy };
}

export function bueschel([h, n, seed]: readonly [number, number, number]): Ebenen {
  const b = new Tonbild(Math.ceil(h * 3) + 12, Math.ceil(h * 1.3) + 14, false, true), r = zufall(seed), fx = b.w / 2, fy = b.h - 8;
  for (let i = 0; i < n; i++) {
    const s = ((i + r()) / n) * 2 - 1, licht = 0.7 + r() * 0.5, lang = h * (0.5 + r() * 0.65) * (1 - 0.3 * s * s);
    b.halm(fx + s * h * 0.26, fy + r() * 4, lang, s * h * 0.95 + (r() - 0.5) * h * 0.3, 0.8 + h / 46, (t) => [0.05 + 0.05 * t, klemme((0.18 + 0.5 * t ** 1.5) * licht), 0]);
  }
  return { farbe: b.ebene(), fx, fy };
}

/** Moos und kurzes Gras am Fuß eines Stamms, dazu Blätter von Farn. */
export function fussgras([stamm, seed]: readonly [number, number]): Ebenen {
  const b = new Tonbild(Math.ceil(stamm * 3.6) + 40, 48, false, true), r = zufall(seed), fx = b.w / 2, fy = 32;
  for (let i = 0; i < stamm * 0.9; i++) b.strich(fx + (r() + r() - 1) * stamm * 0.9, fy + 5 + r() * 6, (r() - 0.5) * 0.4, 4 + r() * 8, 2 + r() * 1.8, [0.14, 0.2 + r() * 0.24, 0.9], 0.75, i, { form: 2 });
  const halme = Array.from({ length: Math.round(stamm * 3) }, () => [(r() + r() + r() - 1.5) * stamm * 1.12, r()]).sort((p, q) => p[1] - q[1]);
  for (const [s, tiefe] of halme) { const h = (6 + r() * 12) * (1 - 0.6 * (Math.abs(s) / (stamm * 1.7))), licht = 0.12 + 0.36 * r(); b.halm(fx + s, fy + 4 + tiefe * 8, h, (r() - 0.5) * 12, 0.9 + r() * 0.8, (t) => [0.05, klemme(licht * (0.6 + 0.8 * t)), 0], 0.95); }
  return { farbe: b.ebene(), fx, fy };
}

/** Silbriger Wedel an der Halmspitze: Fahnen, die alle zur selben Seite wehen (Blau = 1, helle Töne der Reihe „moss“). */
function federn(b: Tonbild, x: number, y: number, l: number, seite: number, r: () => number): void {
  for (let k = 0; k < 26; k++) {
    const t = k / 25, ax = x + seite * t * t * l * 0.35, ay = y + l * (0.35 - 0.75 * t), g = l * (0.75 - 0.35 * t) * (0.75 + r() * 0.5), hell = 0.68 + 0.3 * r();
    b.zug([[ax, ay, 0.5], [ax + seite * g * 0.45, ay - g * 0.16, 0.5], [ax + seite * g, ay + g * 0.02, 0.2]], (v) => [0.3 + 0.2 * v, hell * (0.72 + 0.28 * v), 1], 0.9);
  }
}

/** Silberhaar, Art „gras“: überhängende Halme, darüber helle, geneigte Wedel. `fuss` liefert die Wasserlinie. */
export function silberhaar(b: Tonbild, x: number, fuss: (x: number) => number, breit: number, hoch: number, n: number, seed: number): void {
  const r = zufall(seed);
  for (let i = 0; i < n; i++) {
    const s = r() + r() - 1, X = x + s * breit, h = hoch * (0.45 + r() * 0.5) * (1 - s * s * 0.4), licht = 0.12 + 0.36 * r();
    b.halm(X, fuss(X) + r() * 3, h, (s * 0.5 + (r() - 0.45) * 0.7) * h, 0.8 + r() * 0.8, (t) => [0.05, klemme(licht * (0.35 + 0.9 * t)), 0]);
  }
  for (let i = 0; i < n * 0.34; i++) {
    const s = (r() * 2 - 1) * 0.8, X = x + s * breit, y = fuss(X) + 2, h = hoch * (0.8 + r() * 0.42), neig = (0.18 + s * 0.16 + r() * 0.12) * h, p: Knoten[] = Array.from({ length: 9 }, (_v, k) => [X + neig * (k / 8) ** 2, y - h * (k / 8), 0.7 - 0.3 * (k / 8)]), [kx, ky] = p[8];
    b.zug(p, (t) => [0.08, 0.2 + 0.2 * t, 0.3]);
    federn(b, kx, ky, hoch * 0.34, neig < 0 ? -1 : 1, r);
  }
}

function schilf([breit, h, n, seed]: readonly [number, number, number, number]): Ebenen {
  const b = new Tonbild(breit * 2 + Math.ceil(h * 2) + 20, Math.ceil(h * 1.6) + 16, false, true), fx = b.w / 2, fy = b.h - 10;
  silberhaar(b, fx, () => fy, breit, h, n, seed);
  return { farbe: b.ebene(), fx, fy };
}

const AZALEE: Kugelbusch = { b: 96, h: 56, blatt: 3.2, hell: 0.95, seed: 195, kugeln: [[-0.5, 0.66], [0.52, 0.7], [0, 0.88]] };

/** Azaleenblüten auf dem Busch, dicht auf den Kuppen. */
function azaleenblueten(): Ebenen {
  const { farbe: laub, fx, fy } = kugelbusch(AZALEE), b = new Bild(laub.w, laub.h), r = zufall(196), f = [hex('#d8436a'), hex('#e8688a'), hex('#b82a55')], hell = hex('#ffd0d8');
  for (let i = 0, n = 0; i < 1600 && n < 120; i++) {
    const x = r() * laub.w, y = r() * laub.h, k = (Math.floor(y) * laub.w + Math.floor(x)) * 4, s = 1.7 + r() * 1.3;
    if (laub.d[k + 3] < 0.95 || y > fy - 10 || r() < (y - 20) / laub.h) continue;
    n++;
    for (let p = 0; p < 5; p++) { const w = p * 1.257 + r(); strich(b, x + Math.cos(w) * s, y + Math.sin(w) * s * 0.8, w, s * 0.9, s * 0.62, heller(f[n % 3], 0.85 + r() * 0.3), 0.95, p, { form: 2, var: 0.1 }); }
    strich(b, x, y, 0, 0.8, 0.7, hell, 0.9, i, { form: 2 });
  }
  return { farbe: b, fx, fy };
}

const W = 900, OBEN = 580, H = 78;
interface Blume { x: number; y: number; h: number; art: number; s: number; seed: number }

/** Nester aus Schwertlilien, Spinnenlilien und weißen Astern. */
function blumen(): Blume[] {
  const r = zufall(735), nester = Array.from({ length: 11 }, (_v, i) => ({ x: W * (0.1 + 0.8 * r()), t: 0.4 + r() * 0.6, art: i % 3, b: 20 + r() * 40 })), o: Blume[] = [];
  for (let i = 0; i < 210; i++) {
    const n = nester[Math.floor(r() * nester.length)], x = n.x + (r() + r() + r() - 1.5) * n.b * 1.3, t = klemme(n.t + (r() - 0.5) * 0.4);
    if (r() > glatt(0, 150, x) * glatt(W, W - 150, x)) continue;
    o.push({ x, y: 18 + t * 40, h: (12 + r() * 9) * (0.6 + 0.6 * t) * (n.art === 2 ? 0.7 : 1), art: n.art, s: 0.7 + 0.6 * t, seed: i });
  }
  return o.sort((a, b) => a.y - b.y);
}

function blumengruen(): Ebenen {
  const b = new Tonbild(W, H, false, true);
  for (const f of blumen()) {
    const r = zufall(f.seed);
    b.halm(f.x, f.y, f.h, 0, 0.7, (t) => [0.07, 0.24 + 0.2 * t, 0]);
    if (f.art !== 1) for (let k = 0; k < 4; k++) { const s = (r() - 0.5) * 7, licht = 0.24 + 0.4 * r(); b.halm(f.x + s * 0.4, f.y + 1, f.h * (0.5 + r() * 0.5), s, 0.9 + r() * 0.5, (t) => [0.05 + 0.06 * t, licht * (0.4 + 0.8 * t), 0], 0.95); }
  }
  return { farbe: b.ebene(), fx: W / 2, fy: GEH - OBEN };
}

const LILIE: RGB[] = [hex('#6a55b8'), hex('#8f7ad6'), hex('#4a3a92')], SPINNE = hex('#d2342e'), SPINNE_HELL = hex('#f2705a'), ASTER = hex('#f2ecdf'), GELB = hex('#e8b848');

function bluete(b: Bild, f: Blume): void {
  const r = zufall(f.seed + 5), y = f.y - f.h, g = f.s;
  if (f.art === 0) {
    for (const [w, l] of [[2.5, 2.6], [0.64, 2.6], [1.57, 2.4], [-1.9, 2.4], [-1.25, 2.4]]) strich(b, f.x + Math.cos(w) * l * 0.7 * g, y + Math.sin(w) * l * 0.7 * g, w, l * 0.8 * g, 0.95 * g, LILIE[w < 0 ? 1 : r() < 0.5 ? 0 : 2], 0.95, f.seed, { form: 1, var: 0.1 });
    strich(b, f.x, y + 0.9 * g, 1.57, 0.9 * g, 0.45 * g, GELB, 0.95, 1, { form: 2 });
  } else if (f.art === 1) {
    for (let k = 0; k < 9; k++) { const w = -1.57 + ((k / 8) * 2 - 1) * 1.7, l = (3.4 + r()) * g; zug(b, [[f.x, y, 0.5], [f.x + Math.cos(w) * l * 0.7, y + Math.sin(w) * l * 0.7 + 0.4, 0.55 * g], [f.x + Math.cos(w) * l, y + Math.sin(w) * l * 0.7 - 0.8 * g, 0.25]], () => (k % 3 ? SPINNE : SPINNE_HELL)); }
  } else {
    for (let k = 0; k < 8; k++) { const w = k * 0.785; strich(b, f.x + Math.cos(w) * 1.2 * g, y + Math.sin(w) * 0.8 * g, w, 0.9 * g, 0.45 * g, ASTER, 0.95, k, { form: 1, var: 0.06 }); }
    strich(b, f.x, y, 0, 0.6 * g, 0.5 * g, GELB, 0.95, 1, { form: 2 });
  }
}

function blueten(): Ebenen {
  const b = new Bild(W, H);
  for (const f of blumen()) bluete(b, f);
  return { farbe: b, fx: W / 2, fy: GEH - OBEN };
}

export const pflanzen = (ruhend: Macher): Stueck[] => [
  ...reihe(ruhend, 'busch', BUESCHE, kugelbusch), ...reihe(ruhend, 'farn', [[52, 12, 112], [38, 10, 268], [66, 15, 462]] as const, bambusgras),
  ...reihe(ruhend, 'bueschel', [[14, 14, 716], [17, 16, 1050], [21, 19, 1474], [25, 21, 1632], [32, 26, 1810]] as const, bueschel), ...reihe(ruhend, 'fussgras', [[52, 77], [82, 78], [122, 79]] as const, fussgras),
  ...reihe(ruhend, 'schilf', [[26, 42, 26, 81], [40, 56, 40, 82], [22, 70, 28, 83], [58, 48, 54, 84]] as const, schilf),
  ruhend('beerenbusch', () => kugelbusch(AZALEE)), ruhend('beerenbusch-beeren', azaleenblueten), ruhend('blumen', blumengruen), ruhend('blumen-blueten', blueten),
];
