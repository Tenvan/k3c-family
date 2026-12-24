// Gewitterwolke im Malverfahren der Landschaft: Wolkenstücke aus Pfannen (Höhenfeld), Licht vom Mond, zwei Lagen Pinselstriche;
// dazu Glut aus dem Innern und der Regen darunter.
import { Bild, fbm, glatt, hash2, hex, klemme, rausch, reihe, strich, uebermale, zufall } from '../../core';

/** Wolke dunkel nach hell. Heller als im Entwurf, weil das Licht der Szene sie noch abdunkelt. */
const STURM = ['#12202f', '#1d3247', '#315069', '#527892', '#93b4c0', '#dbe9e6'].map(hex);

export interface Wolkenstueck { bild: Bild; fx: number; fy: number }

/** Höhenfeld aus überlappenden Pfannen, vom Rauschen verzogen; unten flach. */
function hoehenfeld(b: number, h: number, seed: number, [w, H, x0, y0]: number[]): Float32Array {
  const r = zufall(seed), feld = new Float32Array(w * H), pfannen = Array.from({ length: Math.round(26 + b / 9) }, () => {
    const t = r() * 2 - 1, dicht = (1 - Math.abs(t) ** 1.7) * (0.55 + 0.75 * rausch(t * 2.4 + 9, seed, seed)), y = -r() * h * dicht * 0.9, ry = h * (0.18 + 0.36 * r()) * (0.35 + dicht);
    return { x: t * b, y, rx: ry * (1.4 + r() * 0.9), ry };
  });
  for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) {
    const X = x + x0 + (fbm((x + x0) / 60 + seed, (y + y0) / 30 + 20, 3, seed) - 0.5) * 46 + (rausch((x + x0) / 11 + 40, (y + y0) / 9 + 40, 5) - 0.5) * 9;
    const Y = y + y0 + (fbm((x + x0) / 46 + 20, (y + y0) / 22 + 20, 3, seed + 4) - 0.5) * 28 + (rausch((x + x0) / 9 + 40, (y + y0) / 8 + 40, 6) - 0.5) * 6;
    let s = 0;
    for (const p of pfannen) {
      const dx = (X - p.x) / p.rx, dy = (Y - p.y) / p.ry, e = 1 - dx * dx - dy * dy * (Y > p.y ? 2 : 1);
      if (e <= 0) continue;
      const v = Math.sqrt(e) * p.ry;
      s = s > v ? s + v * 0.12 : v + s * 0.12;
    }
    feld[y * w + x] = s;
  }
  return feld;
}

/** Wolkenstück um (0, 0), halbe Breite `b`, Höhe `h`; `mond` = Richtung zum Licht, `ton` hellt auf. */
export function malWolke(b: number, h: number, seed: number, mond: [number, number], ton = 0): Wolkenstueck {
  const x0 = -Math.ceil(b * 1.3), y0 = -Math.ceil(h * 1.7), w = -2 * x0, H = Math.ceil(h * 2.6), F = hoehenfeld(b, h, seed, [w, H, x0, y0]), roh = new Bild(w, H);
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x, s = F[i];
    if (s <= 0) continue;
    const gx = F[i - 1] - F[i + 1], gy = F[i - w] - F[i + w], n = 1 / Math.sqrt(gx * gx + gy * gy + 1.1), X = x + x0, Y = y + y0, lx = mond[0] - X, ly = (mond[1] - Y) * 1.6, L = Math.hypot(lx, ly) || 1, nah = Math.exp(-((L / 520) ** 1.3));
    const t = 0.23 + ((gx * lx + gy * ly) / L) * n * 0.36 + nah * 0.2 - klemme(s / (h * 0.42)) * 0.17 + (1 - klemme(s / 8)) * nah * 0.42 + ton - 0.12 * klemme(Y / h + 0.2) + (fbm(X / 26 + 40, Y / 14 + 40, 3, 8) - 0.5) * 0.24, c = reihe(STURM, t), a = glatt(0, 7 + h * 0.08, s) * 0.96;
    for (let k = 0; k < 3; k++) roh.d[i * 4 + k] = c[k] * a;
    roh.d[i * 4 + 3] = a;
  }
  // Striche laufen um die Ballen herum
  const winkel = (x: number, y: number) => {
    const i = klemme(y | 0, 2, H - 3) * w + klemme(x | 0, 2, w - 3), gx = F[i + 2] - F[i - 2], gy = F[i + 2 * w] - F[i - 2 * w];
    return Math.hypot(gx, gy) < 0.4 ? 0 : Math.atan2(gx, -gy);
  };
  const grob = uebermale(roh, { abstand: 6, l: 13, b: 3.8, winkel, dreh: 0.4, seed, deck: 0.66, ton: 0.05, kr: 0.9, var: 0.08 });
  return { bild: uebermale(grob, { abstand: 5, l: 7, b: 1.8, winkel, dreh: 0.6, seed: seed + 1, deck: 0.48, ton: 0.07, kr: 0.9, var: 0.1 }), fx: -x0, fy: -y0 };
}

export interface Glutherd { x: number; y: number; weit: number; k: number }

/** Legt ein Wolkenstück auf (x, y) und lässt die Glut durch seine hellen Stellen scheinen. */
export function setzeWolke(farbe: Bild, glut: Bild, q: Wolkenstueck, x: number, y: number, herde: Glutherd[]): void {
  const b = q.bild, X0 = Math.max(0, Math.floor(x - q.fx)), Y0 = Math.max(0, Math.floor(y - q.fy));
  for (let Y = Y0; Y < Math.min(farbe.h, y - q.fy + b.h); Y++) for (let X = X0; X < Math.min(farbe.w, x - q.fx + b.w); X++) {
    const p = b.lies(X + 0.5 - x + q.fx, Y + 0.5 - y + q.fy), a = p[3];
    if (a <= 0.004) continue;
    const k = (Y * farbe.w + X) * 4, hell = (0.3 * p[0] + 0.59 * p[1] + 0.11 * p[2]) / a, r = 1 - a;
    const l = herde.reduce((s, g) => s + g.k * Math.exp(-(((X - g.x) / g.weit) ** 2) - ((Y - g.y) / (g.weit * 0.5)) ** 2), 0) * a * (0.15 + 2.2 * hell);
    for (let c = 0; c < 4; c++) farbe.d[k + c] = p[c] + farbe.d[k + c] * r;
    for (let c = 0; c < 3; c++) glut.d[k + c] = [0.34, 0.62, 1][c] * l + glut.d[k + c] * r;
  }
}

/** Regen: schräge Züge in drei Tiefen, je Umlauf fällt jeder Tropfen ganzzahlig oft; `t` 0..1. */
export function regen(z: Bild, t: number, o: { mitte: number; radius: number; oben: number; boden: number; n: number }): void {
  const hoehe = o.boden - o.oben, schraeg = -0.2;
  for (let i = 0; i < o.n; i++) {
    const H = (k: number) => hash2(i, k, 61), tief = 0.35 + 0.65 * H(2), p = (t + H(3)) % 1, x = o.mitte + (H(4) * 2 - 1) * o.radius * 1.02 + (p - 0.5) * hoehe * schraeg, y = o.oben + p * hoehe * (0.86 + 0.14 * tief), rand = 1 - glatt(0.72, 1.02, Math.abs(x - o.mitte) / o.radius);
    strich(z, x, y, Math.atan2(1, schraeg), (8 + 11 * H(5)) * (0.5 + 0.7 * tief), 0.7 + 0.6 * tief, [0.86, 0.97, 1], (0.5 + 0.45 * tief) * rand * glatt(0, 0.08, p) * glatt(1, 0.94, p), i, { form: 1, var: 0 });
  }
  // Spritzer im Gras
  for (let i = 0; i < 60; i++) {
    const p = (t * 2 + hash2(i, 71, 61)) % 1, x = o.mitte + (hash2(i, 73, 61) * 2 - 1) * o.radius * 0.9, y = o.boden - 12 * hash2(i, 74, 61);
    for (const s of [-1, 0.6]) strich(z, x + s * 5 * p, y - 5 * Math.sin(p * Math.PI), s * 0.9 - 1.57, 2.4 * (1 - p) + 0.6, 0.7, [0.86, 0.97, 1], 0.8 * (1 - p) * glatt(0, 0.1, p), i, { form: 1, var: 0 });
  }
}

