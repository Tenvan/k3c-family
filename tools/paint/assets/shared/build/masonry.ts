// Mauerwerk: `wand` malt eine flache oder runde Wand aus Quadern mit Fugen, Flecken, Moos am Fuß und dunklen Wasserläufen.
// Gemauert wird in Lagen; ein Teil der Steine geht in ruhiger Fläche unter, damit die Wand auch klein gesehen nicht flimmert.
import { fbm, glatt, glied, klemme, kurve, mix3, zufall, type Gl, type Pt, type RGB } from '../../../core';
import { MOOS, stimme, type Stoff } from './materials';
import type { Bau } from './sheet';

/** Wand von x0 bis x1, Oberkante `oben`, Unterkante `unten`; `anlauf` = Verbreiterung am Fuß je Seite, `rund` = Turm. */
export interface Wand {
  x0: number; x1: number; oben: number; unten?: number; stoff: Stoff; seed: number;
  anlauf?: number; rund?: boolean; dicht?: number; reihe?: number; dunkel?: number; ecken?: boolean;
}

/** Halbe Breite und Mitte der Wand in Höhe y. */
export function wandmass(w: Wand): { mitte: number; halb: (y: number) => number } {
  const unten = w.unten ?? 4, h = unten - w.oben;
  return { mitte: (w.x0 + w.x1) / 2, halb: (y) => (w.x1 - w.x0) / 2 + (w.anlauf ?? 0) * glatt(w.oben + h * 0.45, unten, y) ** 1.3 };
}

/** Grundton der Wand: Fugenfarbe mit großen Flecken, unten dunkler und bemoost. */
function grundton(w: Wand): (x: number, y: number) => RGB {
  const { mauer, moosig } = w.stoff, s = w.seed, unten = w.unten ?? 4, k = 1 - (w.dunkel ?? 0);
  return (x, y) => {
    const n = fbm(x / 30, y / 24, 3, s) - 0.5, lauf = glatt(0.58, 0.8, fbm(x / 7, y / 160, 2, s + 3)) * 0.35, fuss = glatt(-46, 6, y - unten);
    const c = stimme(mauer, n * 1.5 - 0.06 - lauf - fuss * 0.4), m = moosig * glatt(0.5, 0.7, fbm(x / 18, y / 22, 3, s + 5) + fuss * 0.16 - 0.02);
    const q = mix3(c, MOOS, m);
    return [q[0] * k, q[1] * k, q[2] * k];
  };
}

/** Umriss eines Quaders mit leicht schiefen Kanten. */
export function quader(x: number, y: number, l: number, h: number, r: () => number): [number, number][] {
  const k = () => (r() - 0.5) * 1.3;
  return kurve([[x - l + k(), y - h + k(), 1], [x + k(), y - h - 0.3], [x + l + k(), y - h + k(), 1], [x + l + k(), y + h + k(), 1], [x + k(), y + h + 0.3], [x - l + k(), y + h + k(), 1]], true, 3);
}

/** Eine Lage Steine; `u` läuft von -1 bis 1 über die Breite, runde Wände stauchen zum Rand hin. */
function lage(b: Bau, w: Wand, y: number, hoch: number, r: () => number): void {
  const { mitte, halb } = wandmass(w), H = halb(y), rund = w.rund, weit = rund ? Math.PI / 2 : 1, dicht = w.dicht ?? 0.55, grund = grundton(w);
  let u = -weit - r() * 0.25;
  while (u < weit) {
    const l = (11 + r() * 13) / H, v = u + l / 2, rand = Math.abs(v) / weit, nest = fbm(v * 1.9 + w.seed, y / 38, 2, w.seed + 12);
    u += l;
    if (rand > 0.985 || r() > (rand > 0.82 ? 0.92 : dicht * 0.55 + (nest > 0.5 ? 0.45 : 0))) continue;
    const x = mitte + (rund ? Math.sin(v) : v) * H, halbL = Math.max(1.4, ((l * H) / 2 - 0.55) * (rund ? Math.cos(v) : 1)), ton = (r() - 0.42) * 1.25, f = stimme(w.stoff.mauer, ton);
    const dunkel = 1 - (w.dunkel ?? 0);
    b.platte(quader(x, y, halbL, hoch / 2 - 0.5, r), { f: (X, Y) => mix3([f[0] * dunkel, f[1] * dunkel, f[2] * dunkel], grund(X, Y), 0.35), deck: 0.4 + r() * 0.5, hoch: 0.38 + r() * 0.34, r: 1.7, fuge: 0.36 });
  }
}

/** Eckquader flacher Wände: abwechselnd lang und kurz, etwas heller. */
function ecken(b: Bau, w: Wand, r: () => number): void {
  const { mitte, halb } = wandmass(w), unten = w.unten ?? 4, k = 1 - (w.dunkel ?? 0);
  for (const s of [-1, 1]) for (let y = w.oben + 6, i = 0; y < unten; y += 11, i++) {
    const l = i % 2 ? 6 : 9.5, f = stimme(w.stoff.mauer, 0.15 + r() * 0.6);
    b.platte(quader(mitte + s * (halb(y) - l + 0.6), y, l, 5, r), { f: [f[0] * k, f[1] * k, f[2] * k], deck: 0.8, hoch: 0.62, r: 1.7, fuge: 0.38 });
  }
}

/** Risse: feine dunkle Mulden im Zickzack. */
function risse(b: Bau, w: Wand, n: number, r: () => number): void {
  const { mitte, halb } = wandmass(w), unten = w.unten ?? 4;
  for (let i = 0; i < n; i++) {
    let x = mitte + (r() - 0.5) * halb(w.oben) * 1.5, y = w.oben + r() * (unten - w.oben) * 0.7;
    const p: Gl[] = [];
    for (let k = 0; k < 5; k++) {
      p.push([x, y, 0.7 - k * 0.12]);
      x += (r() - 0.5) * 8;
      y += 6 + r() * 9;
    }
    b.wulst(glied(p, 4), -0.9, 1.1, -0.5);
  }
}

export function wand(b: Bau, w: Wand): void {
  const { mitte, halb } = wandmass(w), unten = w.unten ?? 4, r = zufall(w.seed), L: Pt[] = [], R: Pt[] = [], n = Math.max(2, Math.round((unten - w.oben) / 16));
  for (let i = 0; i <= n; i++) {
    const y = w.oben + ((unten - w.oben) * i) / n, z = () => (i && i < n ? (r() - 0.5) * 1.6 : 0), ecke = i && i < n ? 0 : 1;
    L.unshift([mitte - halb(y) + z(), y, ecke]);
    R.push([mitte + halb(y) + z(), y, ecke]);
  }
  b.grund(kurve([...L, ...R], true, 4), { f: grundton(w), rund: w.rund ? 14 : 3, win: 0.08, ao: 0.5, aoR: 7 });
  if (w.rund) b.zylinder(() => mitte, halb);
  const hoch = w.reihe ?? 9;
  for (let y = w.oben + hoch / 2; y < unten; y += hoch) lage(b, w, y, hoch * (0.92 + r() * 0.1), r);
  if (!w.rund && w.ecken !== false) ecken(b, w, r);
  risse(b, w, Math.round(klemme(((w.x1 - w.x0) * (unten - w.oben)) / 9000, 1, 7)), r);
}
