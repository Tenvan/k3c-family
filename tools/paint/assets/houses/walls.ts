// Mauern der Häuser: Feldstein in Lagen (Stufe 1 bis 3), Quader (4 und 5), Pfeiler, Schornstein, Bogen.
import { fbm, klemme, kurve, mix3, zufall, type Pt } from '../../core';
import { MOOS, stimme, STUFEN, type Stoff, type Ton } from '../shared/build/materials';
import type { Haus } from './sheet';
import { fleckig, GEBAELK, moosig, type Nr } from './tones';
import { balken, bretter, type Wand } from './timber';

/** Ein Stein: unregelmäßiges Viereck mit weichen Ecken. */
function stein(h: Haus, [x, y, l, b]: [number, number, number, number], r: () => number, t: Ton, deck: number, [eckig, schmal]: [number, boolean]): void {
  const k = () => (r() - 0.5) * 1.5 * (1 - eckig), e = eckig ? 1 : 0;
  h.form(kurve([[x - l + k(), y - b + k(), e], [x + k(), y - b - 0.5 * (1 - eckig)], [x + l + k(), y - b + k(), e], [x + l + k(), y + b + k(), e], [x + k(), y + b + 0.5 * (1 - eckig)], [x - l + k(), y + b + k(), e]], true, 4), {
    f: stimme(t, (r() - 0.48) * (eckig ? 0.95 : 1.5)), rund: eckig ? 1.7 : 2.3, ao: 0.5, aoR: 1.5, a: deck, nur: true, win: schmal ? 1.57 : 0.05,
  });
}

/** Mauerfläche mit Umriss `p`; der Kasten `w` begrenzt die Steinlagen. */
export function mauer(h: Haus, p: Pt[], w: Wand, st: Stoff, s: number): void {
  const t = st.nr === 1 ? STUFEN[2].mauer : st.mauer, eckig = st.nr >= 4 ? 1 : 0, r = zufall(s);
  h.form(kurve(p, true, 4), { f: moosig(fleckig(t, s, 24, 0.9), s, 70, st.moosig), rund: 7, ao: 0.5, aoR: 5, win: w.x1 - w.x0 < 24 ? 1.57 : 0.1 });
  const lage = eckig ? 11.5 : 8.6;
  for (let y = w.y1 - lage / 2, i = 0; y > w.y0 - lage / 2; y -= lage, i++) {
    let x = w.x0 - (i % 2) * 7 - r() * 4;
    while (x < w.x1) {
      const l = eckig ? 9 + r() * 5 : 4.5 + r() * 5.5, dicht = fbm((x + 90) / 34, y / 26, 2, s + 12), rand = Math.min(x - w.x0, w.x1 - x) < 14, m = x + l;
      const zeigt = eckig ? 0.94 : 0.42 + (dicht > 0.48 ? 0.45 : 0) + (rand ? 0.25 : 0);
      if (r() < zeigt && m - l > w.x0 - 6 && m + l < w.x1 + 6) stein(h, [m, y, l - 0.5, lage / 2 - 0.55], r, t, 0.5 + r() * 0.45, [eckig, w.x1 - w.x0 < 24]);
      x += l * 2 + 0.4;
    }
  }
}

/** Rechteckige Mauer mit leicht schiefen Kanten. */
export function mauerfeld(h: Haus, w: Wand, st: Stoff, s: number): void {
  const r = zufall(s + 3), z = () => (r() - 0.5) * (st.nr >= 4 ? 0.4 : 2);
  mauer(h, [[w.x0 + z(), w.y1, 1], [w.x0 + z(), (w.y0 + w.y1) / 2], [w.x0 + z(), w.y0, 1], [w.x1 + z(), w.y0, 1], [w.x1 + z(), (w.y0 + w.y1) / 2], [w.x1 + z(), w.y1, 1]], w, st, s);
}

/** Vorderwand eines Hauses je Stufe: Bretter, Bretter auf Steinsockel, danach ganz gemauert. */
export function hauswand(h: Haus, w: Wand, st: Stoff, s: number, sockel = 30): void {
  const g = GEBAELK[st.nr as Nr];
  if (st.nr >= 3) return mauerfeld(h, w, st, s);
  bretter(h, [w.x0, w.x1], () => w.y0, () => w.y1, s, g);
  if (st.nr === 2) mauerfeld(h, { ...w, x0: w.x0 - 1, x1: w.x1 + 1, y0: w.y1 - sockel }, st, s + 1);
}

/** Tragender Pfosten: roh auf einem Stein, dann auf gemauertem Fuß, zuletzt Quader mit Kapitell. */
export function pfosten(h: Haus, x: number, y0: number, y1: number, st: Stoff, s: number, d = 5): void {
  const g = GEBAELK[st.nr as Nr], fuss = [6, 30, 40, 46, 0][st.nr - 1];
  if (st.nr < 5) balken(h, [x, y1 - fuss + 2, x + (st.nr === 1 ? 1.4 : 0), y0], d, s, g);
  else mauerfeld(h, { x0: x - d * 1.15, x1: x + d * 1.15, y0: y0 + 8, y1 }, st, s);
  if (fuss) mauerfeld(h, { x0: x - d * 1.5, x1: x + d * 1.5, y0: y1 - fuss, y1 }, st, s + 2);
  if (st.nr >= 3) for (const y of st.nr === 5 ? [y0 + 6, y1 - 7] : [y1 - fuss]) kante(h, [x - d * 1.8, y, x + d * 1.8, y], 2.3, st);
}

/** Zierband in der Farbe der Stufe (Kupfer, Eisen, Gold). */
export function kante(h: Haus, [x0, y0, x1, y1]: [number, number, number, number], d: number, st: Stoff): void {
  const w = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(w) * d, ny = Math.cos(w) * d;
  h.form([[x0 + nx, y0 + ny], [x0 - nx, y0 - ny], [x1 - nx, y1 - ny], [x1 + nx, y1 + ny]], {
    f: (x, y) => stimme(st.zier, (fbm(x / 7, y / 7, 2, 9) - 0.5) * 1.6), rund: d * 0.8, glanz: st.zierGlanz, ao: 0.5, aoR: 2, win: w,
  });
}

/** Schornstein mit Kragen; oben ein Merkpunkt für den Rauch. */
export function schornstein(h: Haus, x: number, y0: number, y1: number, b: number, st: Stoff, s: number): void {
  mauerfeld(h, { x0: x - b, x1: x + b, y0, y1 }, st, s);
  h.dunkle([[x - b, y0], [x + b, y0], [x + b, y0 + 14], [x - b, y0 + 14]], 0.45, 5);
  mauerfeld(h, { x0: x - b - 2.5, x1: x + b + 2.5, y0: y0 - 5, y1: y0 + 2 }, st, s + 5);
  h.form([[x - b + 2, y0 - 6], [x + b - 2, y0 - 6], [x + b - 2.5, y0 - 3.6], [x - b + 2.5, y0 - 3.6]], { f: [0.08, 0.07, 0.07], rund: 1, ao: 0 });
  if (st.nr >= 3) kante(h, [x - b - 3, y0 + 3, x + b + 3, y0 + 3], 1.8, st);
  h.merke('rauch', x, y0 - 6);
}

/** Bogensteine um eine Öffnung: Mitte (x, y), Halbmesser r, Steindicke b, von Winkel a0 bis a1. */
export function bogensteine(h: Haus, [x, y, r, b]: [number, number, number, number], st: Stoff, s: number, a0 = Math.PI, a1 = Math.PI * 2): void {
  const n = Math.max(5, Math.round((r * (a1 - a0)) / 11)), z = zufall(s), t = st.nr === 1 ? STUFEN[2].mauer : st.mauer;
  for (let i = 0; i < n; i++) {
    const p = a0 + ((a1 - a0) * i) / n + 0.015, q = a0 + ((a1 - a0) * (i + 1)) / n - 0.015, R = r + b + (z() - 0.5) * 1.6, ecke = (w: number, k: number): Pt => [x + Math.cos(w) * k, y + Math.sin(w) * k, 1];
    h.form(kurve([ecke(p, r), ecke(p, R), ecke((p + q) / 2, R + 0.6), ecke(q, R), ecke(q, r), ecke((p + q) / 2, r)], true, 3), { f: mix3(stimme(t, (z() - 0.35) * 1.3), MOOS, z() < 0.2 ? 0.3 * klemme(st.moosig * 2) : 0), rund: 2.2, ao: 0.55, aoR: 2, win: (p + q) / 2 });
  }
}
