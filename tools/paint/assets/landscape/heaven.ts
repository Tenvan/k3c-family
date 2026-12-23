// Mond und Sterne, Art „farbe“: wie gemalt; die Sterne addiert das Spiel auf den Himmel. Dazu der weiche Schlagschatten der Figuren.
import { Bild, fbm, glatt, heller, hex, klemme, mix3, strich, weich, zufall, type Ebenen, type RGB } from '../../core';

const MOND = 160;
const R = 62;
const HELL = hex('#f4f5e2');
const MEER = hex('#8ea3a6');
/** Helle Krater mit Strahlen [x, y, Größe] in Mondhalbmessern. */
const KRATER: [number, number, number][] = [[0.1, 0.62, 0.09], [-0.42, 0.18, 0.06], [0.52, -0.08, 0.05], [0.3, 0.34, 0.045], [-0.2, 0.44, 0.04]];

/** Farbe der Mondscheibe: zum Rand etwas dunkler, die Meere als zusammenhängende Flecken links oben. */
function mondfarbe(u: number, v: number): RGB {
  const weit = Math.hypot((u + 0.2) * 0.9, v + 0.22), meer = glatt(0.55, 0.66, fbm(u * 2.3 + 2, v * 2.3 + 8, 4, 31) + 0.24 * (0.7 - weit)) * 0.46, korn = 0.05 * (fbm(u * 5 + 9, v * 4 + 9, 3, 5) - 0.5);
  return heller(mix3(HELL, MEER, meer), 1 - 0.14 * (u * u + v * v) + korn);
}

export function mond(): Ebenen {
  const b = new Bild(MOND, MOND), c = MOND / 2, r = zufall(17);
  for (let y = 0; y < MOND; y++) for (let x = 0; x < MOND; x++) {
    const u = (x + 0.5 - c) / R, v = (y + 0.5 - c) / R, w = Math.atan2(v, u), rand = 0.975 + 0.035 * fbm(Math.cos(w) * 3.2 + 4, Math.sin(w) * 3.2 + 4, 3, 2), a = klemme((rand - Math.hypot(u, v)) * R * 0.55 + 0.5);
    if (a > 0) b.punkt(x, y, mondfarbe(u, v), a);
  }
  for (let i = 0; i < 420; i++) {
    const w = r() * 6.283, d = Math.sqrt(r()) * 0.95, u = Math.cos(w) * d, v = Math.sin(w) * d, gross = i < 180;
    strich(b, c + u * R, c + v * R, w * 0.35 + 0.6 + (r() - 0.5) * 1.1, (gross ? 11 : 5) * (0.6 + r() * 0.8), (gross ? 3 : 1.3) * (0.6 + r() * 0.8), heller(mondfarbe(u, v), 0.97 + r() * 0.06), 0.6, i, { kr: 0.5 * (r() - 0.5), sperre: true, var: 0.07 });
  }
  for (const [u, v, s] of KRATER) {
    for (let i = 0; i < 16; i++) {
      const w = (i / 16) * 6.283 + r() * 0.6, l = s * R * (1 + r() * 2.2);
      strich(b, c + u * R + Math.cos(w) * l, c + v * R + Math.sin(w) * l, w, l, 0.7 + r() * 0.7, HELL, 0.16, i, { var: 0, sperre: true, trocken: 0.9 });
    }
    strich(b, c + u * R, c + v * R, 0.3, s * R * 0.7, s * R * 0.55, heller(HELL, 1.03), 0.6, 2, { form: 2, var: 0, sperre: true });
  }
  return { farbe: b, fx: c, fy: c };
}

const SW = 2048;
const SH = 480;

/** Addiert einen Lichtpunkt mit weichem Hof; läuft in x um. */
function leuchte(b: Bild, x: number, y: number, r: number, f: RGB, k: number, schaerfe: number): void {
  for (let j = Math.max(0, Math.floor(y - r)); j < Math.min(b.h, y + r); j++) for (let i = Math.floor(x - r); i <= x + r; i++) {
    const a = Math.max(0, 1 - Math.hypot(i + 0.5 - x, j + 0.5 - y) / r) ** schaerfe * k, n = (j * b.w + (((i % b.w) + b.w) % b.w)) * 4;
    for (let c = 0; c < 3; c++) b.d[n + c] += f[c] * a;
  }
}

/** Sternenband: dichter Staub quer über den Himmel, mit dunklen Lücken. */
function milchstrasse(b: Bild, r: () => number): void {
  for (let i = 0; i < 5200; i++) {
    const t = r(), quer = (r() + r() + r() - 1.5) * 92, x = 420 + t * 1380 + quer * 0.5, y = 24 + t * 230 + quer, wolkig = glatt(0.36, 0.62, fbm(x / 80, y / 46, 3, 9));
    if (y > 0 && y < SH - 40) leuchte(b, x, y, 1.1, [0.62, 0.8, 0.95], 0.5 * r() * wolkig, 1);
  }
  for (let i = 0; i < 900; i++) {
    const t = r(), quer = (r() + r() - 1) * 62, x = 420 + t * 1380 + quer * 0.5, y = 24 + t * 230 + quer, wolkig = glatt(0.4, 0.66, fbm(x / 80, y / 46, 3, 9));
    leuchte(b, x, y, 16 + r() * 26, [0.3, 0.46, 0.62], 0.034 * wolkig * Math.sin(Math.PI * t), 1.4);
  }
}

export function sterne(): Ebenen {
  const b = new Bild(SW, SH), r = zufall(42);
  milchstrasse(b, r);
  for (let i = 0; i < 900; i++) {
    const x = r() * SW, y = r() ** 1.25 * (SH - 12), hell = r() ** 5, k = (0.2 + 0.8 * hell) * (1 - y / 560), f: RGB = r() < 0.78 ? [0.86, 0.95, 1] : r() < 0.6 ? [1, 0.88, 0.72] : [0.72, 0.84, 1];
    leuchte(b, x, y, 1.25 + hell * 1.5, f, k * 1.2, 0.8);
    if (hell > 0.45) leuchte(b, x, y, 6 + hell * 6, [0.6, 0.8, 1], 0.3 * k, 2.2);
  }
  // Gerade Farbe mit Deckkraft: RGB · A ist das Licht, das addiert wird.
  for (let i = 0; i < b.d.length; i += 4) b.d[i + 3] = Math.min(1, Math.max(b.d[i], b.d[i + 1], b.d[i + 2]));
  return { farbe: b, fx: 0, fy: 0 };
}

const TW = 256;
const TH = 24;

/** Schlagschatten aus waagerechten Strichen: links kräftig unter dem Fuß, nach rechts ausgezogen und schwächer. */
export function schatten(): Ebenen {
  const b = new Bild(TW, TH), r = zufall(16), schwarz: RGB = [0, 0, 0], fx = 40, fy = TH / 2;
  for (let i = 0; i < 130; i++) {
    const t = r() ** 1.25, x = fx + t * 176, l = 14 + r() * 20;
    strich(b, x, fy + (r() - 0.5) * (14 - 7 * t), (r() - 0.5) * 0.02, l, 1.2 + r() * 1.8, schwarz, 0.2 * (1 - 0.8 * t), i, { trocken: 0.7, var: 0 });
  }
  strich(b, fx + 2, fy, 0, 32, 5, schwarz, 0.4, 4, { form: 1, var: 0 });
  return { farbe: weich(b, 1), fx, fy };
}
