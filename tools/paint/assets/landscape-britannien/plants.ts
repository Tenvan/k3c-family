// Pflanzen der Welt Britannien: blühendes Heidekraut, Adlerfarn, Rohrkolben, Heckenrose; auf der Wiese Fingerhut, Disteln und Margeriten.
import { Bild, glatt, heller, hex, klemme, strich, zufall, type Ebenen, type RGB, type Stueck } from '../../core';
import type { Knoten } from '../landscape/bark';
import { busch } from '../landscape/bushes';
import { GEH } from '../landscape/common';
import { ballen } from '../landscape/foliage';
import { pm, Tonbild } from '../landscape/toneImage';
import { reihe, type Macher } from '../landscape-nil/kit/world';
import { bueschel, fussgras } from '../landscape-sengoku/plants';

const RAND = 40;

/** Heidekraut: gewölbte Polster aus vielen kurzen Rispen. Farbreihe „cloth“: unten Grün, darüber Violett bis Rosa. */
function heide([breit, h, n, seed]: readonly [number, number, number, number]): Ebenen {
  const b = new Tonbild(Math.ceil(breit * 1.4) + RAND * 2, Math.ceil(h * 1.6) + RAND + 24), r = zufall(seed), fx = b.w / 2, fy = b.h - 24, zahl = 3 + Math.round(breit / 34), kissen = Array.from({ length: zahl }, (_v, i) => { const s = ((i + 0.5) / zahl) * 2 - 1; return { x: fx + s * breit * 0.42, rx: breit * (0.17 + 0.07 * r()), hoch: h * (0.95 - Math.abs(s) * 0.45) * (0.75 + 0.3 * r()), hell: r() * 0.12 }; });
  for (const [i, k] of kissen.entries()) ballen(b, [k.x, fy - k.hoch * 0.3, k.rx * 1.05, k.hoch * 0.42], Math.round(k.rx * k.hoch * 0.5), 2.6, seed + i, { hell: 0.5, haengt: -0.5, tiefen: 0.2, bis: fy + 4 });
  const rispen = Array.from({ length: n * 5 }, () => { const w = r() * Math.PI, q = Math.sqrt(r()); return { k: kissen[Math.floor(r() * kissen.length)], u: Math.cos(w) * q, v: Math.sin(w) * q }; }).sort((p, q) => q.v * q.k.hoch - p.v * p.k.hoch);
  for (const [i, { k, u, v }] of rispen.entries()) {
    const x = k.x + u * k.rx, y = fy - 1 - v * k.hoch * 0.86, l = 4 + r() * 3.5, w = -1.57 + u * 0.8 + (r() - 0.5) * 0.4, hell = 0.32 + v * 0.3 + k.hell + (r() - 0.5) * 0.2;
    if (v < 0.24 && r() < 0.6) { b.strich(x, y, w, l * 0.8, 0.9, [0.1 + r() * 0.14, pm(u * 0.5), pm(-0.2)], 0.9, i, { form: 1 }); continue; }
    for (let e = 0; e < 4; e++) b.strich(x + Math.cos(w) * e * 1.5 + (e % 2 ? 0.7 : -0.7), y + Math.sin(w) * e * 1.5, w, 1.3, 1, [klemme(hell + e * 0.035), pm(u * 0.7), pm(-0.2 - v * 0.6)], 0.95, i + e, { form: 2, var: 0.12 });
  }
  return { farbe: b.ebene(), fx, fy };
}

/** Ein Paar Blättchen beiderseits der Rippe; das obere fängt mehr Licht. */
function fieder(b: Tonbild, x: number, y: number, lang: number, q: number, ton: number, r: () => number): void {
  for (const o of [-1, 1]) b.strich(x + q * lang * 0.3, y + o * lang * 0.5, o * q * 0.95, lang, Math.max(0.6, lang * 0.36), [klemme(ton + (o < 0 ? 0.12 : 0) + r() * 0.12), pm(q * 0.4), pm(o * 0.5)], 0.95, o + 2, { form: 1 });
}

/** Adlerfarn: hoher Stiel, daran waagrechte, dreieckige Etagen. */
function adlerfarn([hoch, n, seed]: readonly [number, number, number]): Ebenen {
  const b = new Tonbild(Math.ceil(hoch * 2.9) + 20, Math.ceil(hoch * 1.3) + 24), r = zufall(seed), fx = b.w / 2, fy = b.h - 10;
  for (let i = 0; i < n; i++) {
    const vorn = i / (n - 1), s = (i % 2 ? 1 : -1) * ((i * 0.618) % 1), l = hoch * (1.12 - 0.44 * vorn), P = (t: number): [number, number] => [fx + s * hoch * 0.75 * t ** 1.5, fy + 2 - l * t * (1 - 0.22 * Math.abs(s) * t)], hell = vorn * 0.12 - 0.04;
    b.zug([0, 0.35, 0.7, 1].map((t): Knoten => [...P(t), 1.1 - 0.7 * t]), () => [0.12 + hell, 0.5, pm(-0.2)]);
    for (let e = 0; e < 8; e++) {
      const t = 0.34 + 0.66 * (e / 7), [ax, ay] = P(t), weit = hoch * 0.42 * (1 - (e / 7) * 0.86);
      for (const q of [-1, 1]) for (let k = 1; k <= 7; k++) { const v = k / 7; fieder(b, ax + q * weit * v, ay - weit * 0.12 * v + weit * 0.24 * v * v, weit * 0.17 * (1.12 - v) + 0.7, q, 0.1 + hell + t * 0.06, r); }
    }
  }
  return { farbe: b.ebene(), fx, fy };
}

/** Rohrkolben und Binsen am Wasser, Art „gras“. `fuss` liefert die Wasserlinie. */
export function rohrkolben(b: Tonbild, x: number, fuss: (x: number) => number, breit: number, hoch: number, n: number, seed: number): void {
  const r = zufall(seed);
  for (let i = 0; i < n; i++) {
    const s = r() + r() - 1, X = x + s * breit, h = hoch * (0.5 + r() * 0.55) * (1 - s * s * 0.4), licht = 0.14 + 0.4 * r();
    b.halm(X, fuss(X) + r() * 3, h, (s * 0.35 + (r() - 0.42) * 0.5) * h, 1 + r() * 0.9, (t) => [0.05 + 0.03 * t, klemme(licht * (0.35 + 0.95 * t)), 0]);
  }
  for (let i = 0; i < n * 0.22; i++) {
    const s = (r() * 2 - 1) * 0.8, X = x + s * breit, y = fuss(X) + 2, h = hoch * (0.72 + r() * 0.36), neig = (r() - 0.4) * h * 0.16, P = (t: number): [number, number] => [X + neig * t * t, y - h * t];
    b.zug([0, 0.4, 0.8, 1].map((t): Knoten => [...P(t), 0.75 - 0.3 * t]), (t) => [0.06, 0.2 + 0.2 * t, 0]);
    b.zug([0.68, 0.72, 0.86, 0.9].map((t, k): Knoten => [...P(t), k % 3 ? 2.1 : 1]), (t) => [0.1 + 0.1 * t, 0.07 + 0.1 * t, 0]);
  }
}

function schilf([breit, h, n, seed]: readonly [number, number, number, number]): Ebenen {
  const b = new Tonbild(breit * 2 + Math.ceil(h * 1.6) + 20, Math.ceil(h * 1.6) + 16, false, true), fx = b.w / 2, fy = b.h - 10;
  rohrkolben(b, fx, () => fy, breit, h, n, seed);
  return { farbe: b.ebene(), fx, fy };
}

const ROSE = { b: 100, h: 48, blatt: 3.8, hell: 0.95, kuppen: 5, seed: 295 };

/** Heckenrose: offene, blassrosa Blüten und ein paar Hagebutten. */
function rosen(): Ebenen {
  const { farbe: laub, fx, fy } = busch(ROSE), b = new Bild(laub.w, laub.h), r = zufall(296), f = [hex('#f0c8d0'), hex('#e8a0b4'), hex('#f8e4e0')], gelb = hex('#e8b84c'), rot = hex('#c03a28');
  for (let i = 0, n = 0; i < 2400 && n < 46; i++) {
    const x = r() * laub.w, y = r() * laub.h, k = (Math.floor(y) * laub.w + Math.floor(x)) * 4, s = 2.5 + r() * 1.2;
    if (laub.d[k + 3] < 0.95 || y > fy - 8) continue;
    n++;
    if (n % 4 === 0) { strich(b, x, y, 1.57, 2.4, 1.8, rot, 0.95, i, { form: 2 }); strich(b, x - 0.6, y - 0.8, 0, 0.7, 0.6, f[2], 0.8, i, { form: 2 }); continue; }
    for (let p = 0; p < 5; p++) { const w = p * 1.257 + r() * 0.3; strich(b, x + Math.cos(w) * s, y + Math.sin(w) * s * 0.8, w, s * 0.85, s * 0.72, heller(f[n % 3], 0.88 + r() * 0.2), 0.95, p, { form: 2, var: 0.08 }); }
    strich(b, x, y, 0, 1.2, 1.1, gelb, 0.95, i, { form: 2 });
  }
  return { farbe: b, fx, fy };
}

const W = 900, OBEN = 580, H = 78;
/** Art: 0 Fingerhut, 1 Distel, 2 Margerite. */
interface Blume { x: number; y: number; h: number; art: number; s: number; seed: number }

function blumen(): Blume[] {
  const r = zufall(835), nester = Array.from({ length: 12 }, (_v, i) => ({ x: W * (0.1 + 0.8 * r()), t: 0.35 + r() * 0.65, art: i % 3, b: 22 + r() * 40 })), o: Blume[] = [];
  for (let i = 0; i < 230; i++) {
    const n = nester[Math.floor(r() * nester.length)], x = n.x + (r() + r() + r() - 1.5) * n.b * 1.3, t = klemme(n.t + (r() - 0.5) * 0.4);
    if (r() > glatt(0, 150, x) * glatt(W, W - 150, x) || (n.art < 2 && r() < 0.4)) continue;
    o.push({ x, y: 18 + t * 40, h: (n.art === 0 ? 22 + r() * 9 : n.art === 1 ? 15 + r() * 7 : 8 + r() * 6) * (0.6 + 0.45 * t), art: n.art, s: 0.7 + 0.6 * t, seed: i });
  }
  return o.map((q) => ({ ...q, h: Math.min(q.h, q.y - 4) })).sort((a, b) => a.y - b.y);
}

function blumengruen(): Ebenen {
  const b = new Tonbild(W, H, false, true);
  for (const f of blumen()) {
    const r = zufall(f.seed), breit = f.art === 2 ? 0.7 : 1.7;
    b.halm(f.x, f.y, f.h, 0, 0.8, (t) => [0.07, 0.24 + 0.24 * t, 0]);
    for (let k = 0; k < (f.art === 2 ? 3 : 6); k++) { const s = (k % 2 ? 1 : -1) * (3 + r() * 5), licht = 0.26 + 0.4 * r(), u = r() * 0.5; b.halm(f.x, f.y - f.h * u, f.h * (0.2 + r() * 0.16), s, breit, (t) => [0.05 + 0.06 * t, licht * (0.4 + 0.8 * t), 0], 0.95); }
  }
  return { farbe: b.ebene(), fx: W / 2, fy: GEH - OBEN };
}

const HUT: RGB[] = [hex('#a83c88'), hex('#c860a4'), hex('#e09cc8')], DISTEL: RGB[] = [hex('#7c3c98'), hex('#a868c4')], DISTELGRUEN = hex('#4c6444'), WEISS = hex('#f4f0e2'), GELB = hex('#e8b43c');

function bluete(b: Bild, f: Blume): void {
  const r = zufall(f.seed + 5), y = f.y - f.h, g = f.s;
  if (f.art === 0) {
    // Glocken hängen rund um den Stängel, unten groß, oben Knospen
    for (let k = 0; k < 11; k++) { const t = k / 10, q = (k % 2 ? 1 : -1) * (1.7 - t * 1.3) * g, l = (2.2 - 1.5 * t) * g; strich(b, f.x + q, f.y - f.h * (0.42 + 0.56 * t), 1.57 - q * 0.3, l, l * 0.6, HUT[t > 0.7 ? 2 : (k + f.seed) % 2], 0.95, k, { form: 2, var: 0.1 }); if (t < 0.7) strich(b, f.x + q * 1.1, f.y - f.h * (0.42 + 0.56 * t) + l * 0.6, 0, l * 0.36, l * 0.24, HUT[2], 0.9, k, { form: 2 }); }
  } else if (f.art === 1) {
    strich(b, f.x, y + 1.6 * g, 0, 1.9 * g, 1.7 * g, DISTELGRUEN, 0.95, 1, { form: 2 });
    for (let k = 0; k < 9; k++) { const w = -1.57 + ((k / 8) * 2 - 1) * 0.85; strich(b, f.x + Math.cos(w) * 1.6 * g, y + Math.sin(w) * 1.6 * g + 0.6 * g, w, 1.7 * g, 0.5 * g, DISTEL[k % 2], 0.95, k, { form: 1, var: 0.12 }); }
  } else {
    for (let k = 0; k < 9; k++) { const w = k * 0.698 + r() * 0.1; strich(b, f.x + Math.cos(w) * 1.5 * g, y + Math.sin(w) * 1 * g, w, 1.05 * g, 0.5 * g, WEISS, 0.95, k, { form: 1, var: 0.06 }); }
    strich(b, f.x, y, 0, 0.8 * g, 0.65 * g, GELB, 0.95, 1, { form: 2 });
  }
}

function blueten(): Ebenen {
  const b = new Bild(W, H);
  for (const f of blumen()) bluete(b, f);
  return { farbe: b, fx: W / 2, fy: GEH - OBEN };
}

export const pflanzen = (ruhend: Macher): Stueck[] => [
  ...reihe(ruhend, 'busch', [[52, 28, 60, 171], [84, 34, 105, 172], [118, 40, 150, 177], [68, 44, 90, 183], [150, 38, 190, 191]] as const, heide), ...reihe(ruhend, 'farn', [[56, 7, 112], [42, 6, 268], [70, 8, 462]] as const, adlerfarn),
  ...reihe(ruhend, 'bueschel', [[14, 15, 816], [17, 17, 1150], [21, 20, 1574], [25, 23, 1732], [32, 28, 1910]] as const, bueschel), ...reihe(ruhend, 'fussgras', [[60, 177], [96, 178], [140, 179]] as const, fussgras),
  ...reihe(ruhend, 'schilf', [[26, 46, 28, 181], [40, 60, 42, 182], [22, 74, 30, 183], [58, 50, 58, 184]] as const, schilf),
  ruhend('beerenbusch', () => busch(ROSE)), ruhend('beerenbusch-beeren', rosen), ruhend('blumen', blumengruen), ruhend('blumen-blueten', blueten),
];
