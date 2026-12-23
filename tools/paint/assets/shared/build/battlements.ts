// Zinnenkranz für Türme (rund) und Mauern (flach): Kragsteine, Brüstung, Zinnen und die Zier der Stufe obendrauf (Haube, Dorn, Kristall).
// `y` ist die Unterkante der Brüstung; hinter den Lücken stehen bei runden Türmen die dunklen Zinnen der Rückseite (`rueck: false`, wenn dort ein Dach sitzt).
import { glied, kurve, zufall, type Pt } from '../../../core';
import { stimme, type Stoff, type Ton } from './materials';
import { quader, wand } from './masonry';
import type { Bau } from './sheet';
import { kristall } from './crystals';

export interface Kranz { x0: number; x1: number; y: number; stoff: Stoff; seed: number; rund?: boolean; hoch?: number; zinne?: number; n?: number; krag?: number; dunkel?: number; zier?: boolean; schaft?: number; rueck?: boolean; kristalle?: boolean }

/** Haube, Dorn oder Kristall auf einer Zinne; `w` halbe Breite. */
function zinnenzier(b: Bau, x: number, y: number, w: number, s: Stoff, leuchtet: boolean): void {
  const z = s.zier, g = s.zierGlanz;
  if (s.nr === 3) b.form(kurve([[x - w - 1.4, y + 2, 1], [x - w * 0.45, y - 3, 1], [x, y - 8, 1], [x + w * 0.45, y - 3, 1], [x + w + 1.4, y + 2, 1]], true, 4), { f: stimme(z, 0), rund: 2.6, glanz: g, ao: 0.4, aoR: 2 }).neige(0, -0.2);
  if (s.nr === 4) {
    b.form([[x - w - 1, y + 2.5], [x - w - 1, y - 1], [x + w + 1, y - 1], [x + w + 1, y + 2.5]], { f: stimme(z, 0.1), rund: 1.4, glanz: g, ao: 0.4, aoR: 2 });
    b.form(glied([[x, y, 2.1], [x, y - 7, 1.4], [x, y - 15, 0.25]]), { f: stimme(z, 0.4), rund: 1.2, glanz: g, ao: 0.3, aoR: 1 });
  }
  if (s.nr === 5) {
    b.form([[x - w - 1, y + 2], [x - w - 1, y - 1], [x + w + 1, y - 1], [x + w + 1, y + 2]], { f: stimme(z, 0.1), rund: 1.4, glanz: g, ao: 0.4, aoR: 2 });
    if (leuchtet) kristall(b, { x, y: y + 1, h: 13, b: 2.8, seed: Math.round(Math.abs(x)), k: 0.8 });
  }
}

/** Eine Zinne mit hellem Deckstein; bei Türmen zum Rand hin schmaler. */
function zinne(b: Bau, x: number, y: number, w: number, h: number, k: Kranz, ton: Ton, r: () => number): void {
  const d = 1 - (k.dunkel ?? 0), z = () => (r() - 0.5) * 1.2, f = stimme(ton, (r() - 0.5) * 0.6), c = stimme(ton, 0.55 + r() * 0.3), p: Pt[] = [[x - w + z(), y, 1], [x - w + z(), y - h, 1], [x + w + z(), y - h, 1], [x + w + z(), y, 1]];
  b.grund(kurve(p, true, 3), { f: [f[0] * d, f[1] * d, f[2] * d], rund: 2.4, ao: 0.45, aoR: 3, win: 0.1 });
  if (h > 9) b.platte(quader(x, y - h * 0.32, w - 0.8, h * 0.24, r), { f: stimme(ton, (r() - 0.5) * 1.2), deck: 0.6, hoch: 0.7 });
  b.form(kurve([[x - w - 1, y - h + 2.6, 1], [x - w - 0.6, y - h - 1, 1], [x + w + 0.6, y - h - 1, 1], [x + w + 1, y - h + 2.6, 1]], true, 3), { f: [c[0] * d, c[1] * d, c[2] * d], rund: 1.5, ao: 0.35, aoR: 1.6, win: 0 });
}

/** Kragsteine unter der Brüstung, dazwischen tiefer Schatten; mit `schaft` (halbe Breite) laufen sie schräg auf den Turm zu. */
function kragsteine(b: Bau, k: Kranz, r: () => number): void {
  const { x0, x1, y, stoff } = k, H = (x1 - x0) / 2, m = (x0 + x1) / 2, t = k.krag ?? 11, n = Math.max(3, Math.round((k.rund ? 1.45 : 1) * (H / 8)));
  const S = k.schaft ?? H - 3, eng = S / (H - 3), dunkel = stimme(stoff.mauer, -1);
  b.form([[x0 + 2, y], [x1 - 2, y], [m + S, y + t + 2], [m - S, y + t + 2]], { f: [dunkel[0] * 0.7, dunkel[1] * 0.7, dunkel[2] * 0.7], rund: 3, ao: 0.45, aoR: 5, lk: 0.5 });
  for (let i = 0; i < n; i++) {
    const u = ((i + 0.5) / n) * 2 - 1, v = (u * Math.PI) / 2, x = m + (k.rund ? Math.sin(v) * (H - 3) : u * (H - 3)), w = 3.1 * (k.rund ? 0.35 + 0.65 * Math.cos(v) : 1), s = (q: number) => m + (x - m) * (1 - q * (1 - eng));
    b.form(kurve([[x - w, y - 1, 1], [x + w, y - 1, 1], [s(0.55) + w * 0.9, y + t * 0.55], [s(1) + w * 0.78, y + t, 1], [s(1) - w * 0.78, y + t, 1], [s(0.55) - w * 0.9, y + t * 0.55]], true, 4), { f: stimme(stoff.mauer, (r() - 0.45) * 0.8), rund: 2, ao: 0.4, aoR: 1.8 });
  }
}

export function zinnenkranz(b: Bau, k: Kranz): void {
  const { x0, x1, y, stoff, rund } = k, r = zufall(k.seed), H = (x1 - x0) / 2, m = (x0 + x1) / 2, hoch = k.hoch ?? 15, h = k.zinne ?? 14, n = k.n ?? Math.max(3, Math.round((x1 - x0) / 22)), oben = y - hoch;
  const lagen = (hinten: boolean) => {
    for (let i = 0; i < n + (hinten ? 1 : 0); i++) {
      const u = ((i + (hinten ? 0 : 0.5)) / n) * 2 - 1, v = u * 1.36, x = m + (rund ? (Math.sin(v) / Math.sin(1.36)) * (H - 1) * (1 - 0.35 / n) : u * H), w = ((H * 2) / n) * 0.31 * (rund ? 0.45 + 0.75 * Math.cos(v) : 1);
      if (Math.abs(x - m) + w > H + 1.5) continue;
      zinne(b, x, oben + (hinten ? -4 : 1), w, h, { ...k, dunkel: hinten ? 0.55 : k.dunkel }, stoff.mauer, r);
      if (!hinten && k.zier !== false) zinnenzier(b, x, oben + 1 - h, w, stoff, k.kristalle !== false && i % 2 === 0);
    }
  };
  if (k.rueck ?? rund) lagen(true);
  if ((k.krag ?? 1) > 0) kragsteine(b, k, r);
  wand(b, { x0, x1, oben, unten: y, stoff: { ...stoff, moosig: 0 }, seed: k.seed + 3, rund, reihe: hoch / 2, dicht: 0.95, dunkel: k.dunkel, ecken: false });
  if (stoff.nr > 2) b.strich([[x0 - 0.6, y - 1.8, 1.6], [m, y - 1.8 + (rund ? 1.4 : 0), 1.7], [x1 + 0.6, y - 1.8, 1.6]], stimme(stoff.zier, 0.15), { glanz: stoff.zierGlanz, ao: 0.4, aoR: 1.6 });
  lagen(false);
}
