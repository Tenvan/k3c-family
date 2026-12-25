// Bauten in fertiger Farbe: Flächen mit gerechneter Oberfläche, Mauerwerk, runde Türme, Dächer, Fenster, Fahnen.
import { Bild, fbm, glatt, hash2, klemme, lege, rausch, reihe, strich, uebermale, zug, type RGB } from '../../core';
import type { P2 } from './stage';

export type Maler = (x: number, y: number) => RGB | null;

/** Vieleck mit weichem Rand, je Punkt gefärbt. */
export function flaeche(z: Bild, p: P2[], f: Maler, deck = 1): void {
  const y0 = Math.max(0, Math.floor(Math.min(...p.map((q) => q[1])))), y1 = Math.min(z.h, Math.ceil(Math.max(...p.map((q) => q[1])))), zeile = new Float32Array(z.w);
  for (let y = y0; y < y1; y++) {
    let von = z.w, bis = 0;
    zeile.fill(0);
    for (let u = 0; u < 4; u++) {
      const Y = y + (u + 0.5) / 4, s: number[] = [];
      p.forEach((a, i) => { const b = p[(i + 1) % p.length]; if (a[1] <= Y !== b[1] <= Y) s.push(a[0] + ((b[0] - a[0]) * (Y - a[1])) / (b[1] - a[1])); });
      s.sort((a, b) => a - b);
      for (let i = 0; i + 1 < s.length; i += 2) {
        const a = Math.max(0, s[i]), b = Math.min(z.w, s[i + 1]);
        von = Math.min(von, Math.floor(a));
        bis = Math.max(bis, Math.ceil(b));
        for (let x = Math.floor(a); x < b; x++) zeile[x] += Math.max(0, Math.min(b, x + 1) - Math.max(a, x)) / 4;
      }
    }
    for (let x = Math.max(0, von); x < Math.min(z.w, bis); x++) {
      const c = zeile[x] > 0.004 ? f(x, y) : null;
      if (c) z.punkt(x, y, c, Math.min(1, zeile[x]) * deck);
    }
  }
}

/** Mauerwerk im Verband: Tonabweichung je Punkt (Fugen dunkel, Steine verschieden, Oberkanten hell). */
export function verband(x: number, y: number, bw: number, bh: number, seed: number): number {
  const Y = y + (rausch(x / 19, y / 13, seed) - 0.5) * bh * 0.35, lage = Math.floor(Y / bh), v = Y / bh - lage, versatz = (lage % 2) * 0.5 + hash2(lage, 3, seed) * 0.3;
  const X = x / bw + versatz + (rausch(x / 11, y / 17, seed + 2) - 0.5) * 0.16, spalte = Math.floor(X), u = X - spalte, stein = hash2(spalte, lage, seed) - 0.5;
  const rand = Math.min(u * bw, (1 - u) * bw, v * bh, (1 - v) * bh), fuge = 1 - glatt(0.25, 1.15, rand);
  return stein * 0.2 - fuge * 0.17 + (v < 0.4 ? 0.055 : -0.03) * (1 - fuge) + (fbm(x / 5, y / 4, 2, seed + 5) - 0.5) * 0.12;
}

/** Baustelle: Bild, Farben des Steins und der Dächer (dunkel nach hell), Lichtseite (-1..1) und Steingröße. */
export interface Bau { z: Bild; stein: RGB[]; dach: RGB[]; lx: number; bw: number; bh: number; seed: number; grund?: number; fenster: RGB; hof?: Bild }

/** Licht einer runden Mauer an der Stelle u (-1..1): Lichtseite hell, Kante glüht, Schattenseite mit etwas Widerschein. */
const rundung = (u: number, lx: number) => klemme(u * lx, -1, 1) * 0.27 + glatt(0.2, 0.9, u * lx) * 0.42 + glatt(-0.75, -1, u * lx) * 0.07;

/** Runder Turm; Zinnen auf einem vorkragenden Kranz, wenn `zinnen` gesetzt ist. */
export function turm(b: Bau, cx: number, breit: number, oben: number, unten: number, zinnen = 0): void {
  const h = breit / 2, g = b.grund ?? 0.2, wand = (x: number, y: number, halb: number, k = 0) => {
    const u = klemme((x + 0.5 - cx) / halb, -0.999, 0.999), w = Math.asin(u);
    return reihe(b.stein, g + rundung(u, b.lx) + k + verband(w * halb + cx * 3, y + Math.cos(w) * 2, b.bw, b.bh, b.seed) * (1 - 0.4 * Math.abs(u)));
  };
  flaeche(b.z, [[cx - h, oben], [cx + h, oben], [cx + h * 1.05, unten], [cx - h * 1.05, unten]], (x, y) => wand(x, y, h * 1.05, -0.12 * glatt(oben + breit * 0.45, oben, y) * (zinnen ? 1 : 0.6)));
  if (!zinnen) return;
  const H = h * 1.2, kranz = zinnen * 1.5;
  flaeche(b.z, [[cx - h, oben + zinnen * 0.7], [cx - H, oben], [cx - H, oben - kranz], [cx + H, oben - kranz], [cx + H, oben], [cx + h, oben + zinnen * 0.7]], (x, y) => wand(x, y, H, y > oben ? -0.14 : 0.03));
  const n = Math.max(4, Math.round(breit / zinnen / 1.1));
  for (let i = 0; i < n; i++) {
    const a = -1.45 + (2.9 * (i + 0.5)) / n, x = cx + Math.sin(a) * H, w = (Math.cos(a) * H * 1.55) / n;
    flaeche(b.z, [[x - w / 1.4, oben - kranz - zinnen], [x + w / 1.4, oben - kranz - zinnen], [x + w / 1.4, oben - kranz + 1], [x - w / 1.4, oben - kranz + 1]], (X, y) => wand(X, y, H, y < oben - kranz - zinnen + 2 ? 0.14 : 0.03));
  }
}

/** Gerade Mauer; `stand` = Grundhelligkeit nach der Richtung, in die sie schaut. */
export function wand(b: Bau, p: P2[], stand: number, k: (x: number, y: number) => number = () => 0): void {
  flaeche(b.z, p, (x, y) => reihe(b.stein, (b.grund ?? 0.2) + stand + verband(x, y, b.bw, b.bh, b.seed) + k(x, y)));
}

/** Zinnenreihe auf einer geraden Mauer. */
export function zinnen(b: Bau, x0: number, x1: number, y: number, g: number, stand: number): void {
  const n = Math.max(2, Math.round((x1 - x0) / g / 1.9)), w = (x1 - x0) / n;
  wand(b, [[x0 - 2, y - g * 0.5], [x1 + 2, y - g * 0.5], [x1 + 2, y + g * 0.5], [x0 - 2, y + g * 0.5]], stand + 0.05);
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * w;
    wand(b, [[x - w * 0.29, y - g * 1.5], [x + w * 0.29, y - g * 1.5], [x + w * 0.29, y], [x - w * 0.29, y]], stand, (_x, Y) => (Y < y - g * 1.5 + 2 ? 0.16 : 0));
  }
}

/** Kegeldach mit Schindelreihen und leicht geschwungener Traufe. */
export function kegel(b: Bau, cx: number, breit: number, traufe: number, hoch: number): void {
  const p: P2[] = [], n = 14, halb = (t: number) => (breit / 2) * (t ** 0.94 + 0.09 * glatt(0.8, 1, t));
  for (let i = 0; i <= n; i++) p.push([cx - halb(i / n), traufe - hoch * (1 - i / n)]);
  for (let i = n; i >= 0; i--) p.push([cx + halb(i / n), traufe - hoch * (1 - i / n)]);
  const reihen = Math.max(4, hoch / Math.max(3.4, b.bh * 0.85));
  flaeche(b.z, p, (x, y) => {
    const t = klemme((y - traufe + hoch) / hoch, 0.01, 1), u = klemme((x + 0.5 - cx) / (halb(t) + 0.4), -1, 1), bogen = t * reihen + Math.sqrt(1 - u * u) * 0.5, lage = Math.floor(bogen), v = bogen - lage;
    const sch = hash2(Math.floor((Math.asin(u) * halb(t)) / 3.2 + (lage % 2) * 0.5), lage, b.seed) - 0.5;
    return reihe(b.dach, 0.2 + rundung(u, b.lx) * 1.1 + sch * 0.16 - 0.13 * glatt(0.7, 1, v) + 0.05 * glatt(0.4, 0, v) + (fbm(x / 9, y / 9, 2, b.seed) - 0.5) * 0.14);
  });
  strich(b.z, cx, traufe - hoch - 4, 1.57, 6, 1.1, reihe(b.dach, 0.7), 1, 3, { form: 1, var: 0 });
}

/** Steildach quer zum Blick: Schindelfläche zwischen vier Ecken. */
export function schindeln(b: Bau, p: P2[], stand: number, reihe0: number): void {
  flaeche(b.z, p, (x, y) => {
    const lage = Math.floor(y / reihe0), v = y / reihe0 - lage, s = hash2(Math.floor(x / 4 + (lage % 2) * 0.5), lage, b.seed) - 0.5;
    return reihe(b.dach, 0.22 + stand + s * 0.16 - 0.14 * glatt(0.7, 1, v) + 0.05 * glatt(0.4, 0, v) + (fbm(x / 16, y / 12, 3, b.seed) - 0.5) * 0.2);
  });
}

/** Leuchtendes Rundbogenfenster mit kleinem Hof; ohne Licht (`an` = 0) eine dunkle Öffnung. */
export function fenster(b: Bau, x: number, y: number, w: number, h: number, an = 1): void {
  const p: P2[] = [[x - w / 2, y + h / 2]];
  for (let i = 0; i <= 8; i++) p.push([x - (Math.cos((i / 8) * Math.PI) * w) / 2, y - h / 2 + w / 2 - (Math.sin((i / 8) * Math.PI) * w) / 1.6]);
  p.push([x + w / 2, y + h / 2]);
  const rahmen = p.map(([X, Y]): P2 => [x + (X - x) * 1.55, y + (Y - y) * 1.22]);
  flaeche(b.z, rahmen, () => reihe(b.stein, 0.1), 0.75);
  flaeche(b.z, p, (_x, Y) => (an ? reihe([b.fenster.map((c) => c * 0.62) as RGB, b.fenster, [1.25, 1.1, 0.8]], klemme((Y - y + h / 2) / h) * 0.9) : reihe(b.stein, 0)), 1);
  if (an && b.hof) strich(b.hof, x, y, 1.57, h * 0.7, w * 0.7, b.fenster, an, 3, { form: 2, var: 0 });
}

/** Wimpel am Mast: weht nach `s` (-1 links, 1 rechts). */
export function wimpel(z: Bild, x: number, y: number, hoch: number, l: number, s: number, f: RGB[], mast: RGB): void {
  zug(z, [[x, y, 1.1], [x, y - hoch, 0.7]], () => mast);
  for (let i = 0; i < l; i++) {
    const t = i / l, wog = Math.sin(t * 5.5 + x) * l * 0.07 * t, breit = l * 0.26 * (1 - t * 0.82), Y = y - hoch + breit * 0.2 + wog + t * l * 0.1;
    zug(z, [[x + s * i, Y, 0.7], [x + s * i, Y + breit, 0.7]], (v) => reihe(f, 0.35 + 0.45 * Math.cos(t * 5.5 + x) * 0.7 + v * 0.08));
  }
}

/** Übergeht Bauten mit kurzen Strichen, damit Stein und Dach gemalt wirken; Formen bleiben scharf. */
export function pinsle(b: Bild, [x0, y0, x1, y1]: [number, number, number, number], deck = 0.5): Bild {
  const g = uebermale(b, { abstand: 3.4, l: 4.6, b: 1.35, winkel: (x, y) => (fbm(x / 40, y / 40, 2, 7) - 0.5) * 1.2, dreh: 0.8, seed: 5, deck, ton: 0.1, sperre: true, var: 0.1, x0, y0, x1, y1 });
  const z = new Bild(b.w, b.h);
  lege(z, g, 0, 0);
  return z;
}
