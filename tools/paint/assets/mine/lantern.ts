// Grubenlaternen und ihr Schein: Haube, vier Stäbe, Glas mit Flamme. Das Glas leuchtet als Glut, der Staubkegel ist ein eigenes Stück und wird addiert.
import { fbm, glatt, klemme, kurve, mix3, rausch, reihe, zufall, type Ebenen, type Gl, type Pt, type RGB, type Stueck } from '../../core';
import { Bau } from '../shared/build/sheet';
import { Tonbild } from '../landscape/toneImage';
import { ACHTEL, BERN, EISEN, familie, GOLD, HALB, halbiert, KERN, ruhend, VIERTEL } from './common';
import { balken, kette } from './timber';

/** Flamme der Laterne in jedem Türstock, in Punkten ab Fußpunkt: Lampe und Schein stehen einmal je Familie in den Daten. */
export const FLAMME = { x: 0, y: -362 } as const;
/** Flamme am Galgen, ab dem Fuß seines Pfostens. */
export const GALGEN = { x: 92, y: FLAMME.y } as const;

/** Laterne mit der Flamme bei (x, y); `s` = 1 ist 19 Punkte breit. Oben am Ring hängt die Kette. */
export function laterne(b: Bau, x: number, y: number, s: number, an = true): void {
  const P = (p: Pt[]): Pt[] => p.map(([u, v, e]) => [x + u * s, y + v * s, e]), blech = (t: number) => reihe(EISEN, t);
  b.strich(Array.from({ length: 11 }, (_v, i): Gl => [x + Math.cos((i / 10) * 6.2832) * 3 * s, y + (-22 + Math.sin((i / 10) * 6.2832) * 3) * s, 0.8 * s]), blech(0.5));
  b.form(kurve(P([[-7, -9, 1], [-6, 9, 1], [6, 9, 1], [7, -9, 1]])), { f: an ? [0.95, 0.66, 0.3] : [0.13, 0.14, 0.13], rund: 2 * s, ao: 0, glanz: an ? 0 : 0.5 });
  if (an) b.leuchte((X, Y) => {
    const u = (X - x) / s, v = (Y - y) / s, d = Math.hypot(u / 4.6, (v - 1.5) / 8), kern = Math.exp(-d * d * 2.4);
    return mix3([1, 0.55, 0.19], KERN, kern) .map((c) => c * (0.5 + 0.75 * Math.exp(-d * d * 0.9))) as RGB;
  });
  b.form(kurve(P([[-3, -20, 1], [3, -20, 1], [4, -16], [9.6, -10, 1], [9.6, -8.2, 1], [-9.6, -8.2, 1], [-9.6, -10, 1], [-4, -16]])), { f: (_X, Y) => blech(0.3 + 0.3 * klemme((y - 8 * s - Y) / (12 * s))), rund: 2.4 * s, ao: 0.2, aoR: 2, glanz: 0.5 });
  b.form(kurve(P([[-8, 8.6, 1], [8, 8.6, 1], [8.8, 12, 1], [5, 14.4, 1], [-5, 14.4, 1], [-8.8, 12, 1]])), { f: blech(0.4), rund: 2 * s, ao: 0.2, aoR: 2, glanz: 0.4 });
  for (const u of [-6.9, -2.3, 2.3, 6.9]) b.strich([[x + u * 1.04 * s, y - 9 * s, 0.6 * s], [x + u * 0.92 * s, y + 9 * s, 0.6 * s]], blech(0.12));
  b.strich([[x - 6.8 * s, y, 0.5 * s], [x + 6.8 * s, y, 0.5 * s]], blech(0.12));
  if (an) b.licht(x, y, 78 * s, 0.5);
}

/** Winziges Licht am fernen Gerüst: leuchtender Punkt mit kleinem Hof auf dem Holz. */
export function licht(b: Bau, x: number, y: number, r: number): void {
  b.strich([[x, y - r * 2.4, 0.6], [x, y, 0.6]], EISEN[1]);
  const alt = b.letzte;
  b.form(kurve([[x - r, y], [x, y - r * 1.4], [x + r, y], [x, y + r * 1.4]]), { f: KERN, rund: r, ao: 0 }).leuchte([1, 0.82, 0.5], 1.1).licht(x, y, r * 26, 0.7);
  b.letzte = alt;
}

/** Hängende Laterne an langer Kette; Fußpunkt ist die Flamme, die Kette reicht über den oberen Bildrand. */
interface Haenge { s: number; kette: number; g: number; seed: number }
const HAENGEND: readonly Haenge[] = [{ s: 2.1, kette: 470, g: 17, seed: 3 }, { s: 1.6, kette: 520, g: 13, seed: 8 }];

/** Die große Laterne der Bühne: Lichtmitte der Ebene, Flamme auf der Quelle. */
const BUEHNE: Haenge = { s: 3, kette: 620, g: 23, seed: 14 };

function haengend(q: Haenge, an = true): Ebenen {
  const b = new Bau(32 * q.s, q.kette, 22 * q.s);
  kette(b, 0, -q.kette - 10, -23 * q.s, q.g, q.seed);
  laterne(b, 0, 0, q.s, an);
  return b.fertig();
}

/** Laternenpfahl am Weg: Pfosten, Arm mit Strebe, Laterne an kurzer Kette. Flamme bei (40, -150). */
function pfahl(seed: number): Ebenen {
  const b = new Bau(150, 220, 12), o = { seed, rund: 0.6 };
  balken(b, [-14, 8], [-12 + (seed % 3), -202], 8.5, o);
  balken(b, [-32, -186], [56, -189], 6.4, { ...o, seed: seed + 1 });
  balken(b, [-12, -148], [22, -184], 4.4, { ...o, seed: seed + 2 });
  kette(b, 40, -184, -173, 6, seed);
  laterne(b, 40, -150, 1.15);
  const r = zufall(seed);
  for (let i = 0; i < 9; i++) b.form(kurve([[-34 + r() * 44, 8], [-24 + r() * 40, 2 - r() * 8], [-6 + r() * 30, 8]]), { f: [0.2 + r() * 0.1, 0.16, 0.12], rund: 4 });
  return b.fertig();
}

/** Schein in staubiger Luft: Kern um die Flamme, Kegel nach unten, Speichen aus dem Korb. Halber Maßstab, wird addiert. `ab` = Flamme ab Fußpunkt. */
interface Schein { r: number; k: number; seed: number; kegel: number; speichen: number; ab?: readonly [number, number] }

function schein(q: Schein): Ebenen {
  const n = q.r, b = new Tonbild(n, n).fuelle((i, j) => {
    const x = i * 2 + 1 - n, y = j * 2 + 1 - n * 0.8, d = Math.hypot(x, y) / (q.r * 0.8), w = Math.atan2(x, y);
    if (d >= 1) return null;
    const unten = 1 - glatt(0.5, 1.35, Math.abs(w) + (rausch(w * 9 + 30, q.seed, 3) - 0.5) * 0.14), sp = klemme(0.3 + 1.5 * glatt(0.32, 0.75, rausch(Math.cos(w) * 5 + 40, Math.sin(w) * 5 + 40, q.seed)) * (0.5 + rausch(Math.cos(w) * 15 + 40, Math.sin(w) * 15 + 40, q.seed + 1)));
    const staub = 0.66 + 0.68 * fbm(x / 74 + q.seed, y / 50 + 9, 4, q.seed + 5), weit = (1 - d) ** 2.1 * (1 - q.kegel * (1 - unten)) * (1 - q.speichen + q.speichen * sp) * staub, nah = Math.exp(-d * 10) * 0.9;
    const a = klemme((weit * 0.62 + nah * 0.5) * q.k) * glatt(1, 0.86, d);
    return a > 0.003 ? [...mix3(BERN, GOLD, klemme(nah * 1.4 + 0.25 * (1 - d))), a] : null;
  });
  // Staubkörner im Licht
  const r = zufall(q.seed + 60);
  for (let i = 0; i < n * 1.5; i++) {
    const [x, y, g, k] = [r() * n, r() * n, r(), r()], a = b.ton.d[(Math.floor(y) * n + Math.floor(x)) * 4 + 3];
    if (a > 0.05 && r() < 0.4) b.strich(x, y, k * 3, 0.5 + g ** 4 * 0.9, 0.45 + g ** 4 * 0.6, GOLD, (0.3 + 0.7 * k) * klemme(a * 2.4), i, { form: 2, var: 0 });
  }
  const [dx, dy] = q.ab ?? [0, 0];
  return { farbe: b.ebene(), fx: (n - dx) / 2, fy: n * 0.4 - dy / 2 };
}

/** Winziges fernes Licht im Dunst: heller Punkt mit Hof. */
function funzel(r: number): Ebenen {
  const n = r * 2, b = new Tonbild(n, n).fuelle((i, j) => {
    const d = Math.hypot(i + 0.5 - r, j + 0.5 - r) / r, a = klemme((1 - d) ** 2 * 0.34 + Math.exp(-d * 11) * 1.3);
    return d < 1 ? [...mix3(BERN, KERN, klemme(Math.exp(-d * 9) * 1.6)), a] : null;
  });
  return { farbe: b.ebene(), fx: r, fy: r };
}

export const laternen: Stueck[] = [
  ...familie('laterne', HAENGEND, (q) => haengend(q)), ...familie('laternenpfahl', [11, 25], pfahl),
  ...familie('laterne-aus', HAENGEND, (q) => haengend(q, false)),
  ruhend('laterne-buehne', () => haengend(BUEHNE)),
  ruhend('schein-buehne', () => halbiert(halbiert(schein({ r: 1260, k: 1, seed: 31, kegel: 0.2, speichen: 0.45 }))), { masstab: ACHTEL }),
  ruhend('schein-gross', () => halbiert(schein({ r: 760, k: 1, seed: 4, kegel: 0.35, speichen: 0.32 })), { masstab: VIERTEL }),
  ruhend('schein-stock', () => schein({ r: 560, k: 0.85, seed: 9, kegel: 0.5, speichen: 0.28, ab: [FLAMME.x, FLAMME.y] }), { masstab: HALB }),
  ruhend('schein-galgen', () => schein({ r: 460, k: 0.8, seed: 23, kegel: 0.5, speichen: 0.28, ab: [GALGEN.x, GALGEN.y] }), { masstab: HALB }),
  ruhend('schein-pfahl', () => schein({ r: 360, k: 0.7, seed: 13, kegel: 0.4, speichen: 0.28, ab: [40, -150] }), { masstab: HALB }),
  ruhend('schein-fern', () => halbiert(schein({ r: 960, k: 0.8, seed: 17, kegel: 0.1, speichen: 0.25 })), { masstab: VIERTEL }),
  ...familie('funzel', [26, 40], funzel),
];
