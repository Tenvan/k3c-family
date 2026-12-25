// Bausteine Ägyptens: geböschte Wand, Hohlkehle, runde Zinnen, Balkenköpfe, Flügelsonne, Fahnenmast und Sand am Fuß.
import { fbm, glatt, glied, klemme, kurve, mix3, zufall, type Gl, type RGB } from '../../core';
import { DUNKEL, GOLD, stimme, type Stoff, type Ton } from '../shared/build/materials';
import { wimpel } from '../shared/build/cloth';
import type { Bau } from '../shared/build/sheet';
import { kristall } from '../shared/build/crystals';
import { NILBLAU, OCKERROT, PALMHOLZ, SAND } from './stuffs';

const mal = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];

/** Geböschte Wand: oben x0 bis x1, unten je Seite um `anlauf` breiter; `dunkel` für Bauteile weiter hinten. */
export interface Wand { x0: number; x1: number; oben: number; unten?: number; stoff: Stoff; seed: number; anlauf?: number; dunkel?: number; stab?: boolean; dicht?: number }

/** Linke und rechte Kante der Wand in Höhe y. */
export function kanten(w: Wand, y: number): [number, number] {
  const unten = w.unten ?? 4, a = ((w.anlauf ?? 0) * (y - w.oben)) / (unten - w.oben);
  return [w.x0 - a, w.x1 + a];
}

/** Grundton: große Flecken, Regenspuren von oben, am Fuß angewehter Sand. */
function grundton(w: Wand): (x: number, y: number) => RGB {
  const s = w.seed, unten = w.unten ?? 4, k = 1 - (w.dunkel ?? 0), lehmig = w.stoff.nr < 3;
  return (x, y) => {
    const n = fbm(x / 34, y / 26, 3, s) - 0.5, lauf = glatt(0.56, 0.78, fbm(x / 6, y / 150, 2, s + 3)) * 0.4 * glatt(w.oben + 120, w.oben, y), fein = (fbm(x / 3, y / 2.4, 2, s + 6) - 0.5) * (lehmig ? 0.7 : 0.35);
    return mal(mix3(stimme(w.stoff.mauer, n * 1.4 + fein - lauf), SAND.g, 0.4 * glatt(-26, 4, y - unten + (fbm(x / 20, 3, 2, s) - 0.5) * 24)), k);
  };
}

const ZIEGEL = { hoch: 6, lang: 11, dicht: 0.5, platte: { hoch: 0.4, r: 1.1 } }, QUADER = { hoch: 13, lang: 27, dicht: 0.9, platte: { hoch: 0.3, r: 1.5 } };

/** Steinlagen: Lehmziegel klein und regelmäßig, Quader der höheren Stufen groß mit feinen Fugen. */
function lagen(b: Bau, w: Wand, grund: (x: number, y: number) => RGB): void {
  const r = zufall(w.seed), nr = w.stoff.nr, unten = w.unten ?? 4, { hoch, lang, dicht, platte } = nr === 2 ? ZIEGEL : QUADER, k = 1 - (w.dunkel ?? 0), voll = w.dicht ?? dicht;
  for (let y = w.oben + hoch / 2 + 1, reihe = 0; y < unten; y += hoch, reihe++) {
    const [a, e] = kanten(w, y);
    for (let x = a - (reihe % 2) * lang * 0.5; x < e;) {
      const l = lang * (0.75 + r() * 0.5), nest = fbm(x / 40, y / 30, 2, w.seed + 12), f = stimme(w.stoff.mauer, (r() - 0.45) * (nr === 2 ? 0.9 : 0.75)), m = x + l / 2;
      x += l;
      if (nr === 2 && r() > voll * 0.4 + (nest > 0.5 ? 0.55 : 0)) continue;
      b.platte([[m - l / 2 + 0.35, y - hoch / 2 + 0.35], [m + l / 2 - 0.35, y - hoch / 2 + 0.35], [m + l / 2 - 0.35, y + hoch / 2 - 0.35], [m - l / 2 + 0.35, y + hoch / 2 - 0.35]], { f: (X, Y) => mix3(mal(f, k), grund(X, Y), 0.45), deck: 0.75, ...platte, fuge: nr === 5 ? 0.24 : 0.34 });
    }
  }
}

/** Sprünge im Lehmputz. */
function spruenge(b: Bau, w: Wand): void {
  const r = zufall(w.seed + 9), unten = w.unten ?? 4;
  for (let i = 0; i < ((w.x1 - w.x0) * (unten - w.oben)) / 1500; i++) {
    let y = w.oben + r() * (unten - w.oben) * 0.86;
    const [a, e] = kanten(w, y), p: Gl[] = [];
    let x = a + r() * (e - a);
    for (let k = 0; k < 4; k++) { p.push([x, y, 0.55 - k * 0.1]); x += (r() - 0.5) * 11; y += 3 + r() * 8; }
    b.wulst(glied(p, 3), -0.8, 1, -0.4);
  }
}

export function boeschung(b: Bau, w: Wand): void {
  const unten = w.unten ?? 4, f = grundton(w), [a, e] = kanten(w, unten), k = 1 - (w.dunkel ?? 0);
  b.grund([[a, unten], [w.x0, w.oben], [w.x1, w.oben], [e, unten]], { f, rund: 3, win: 0.05, ao: 0.5, aoR: 7 });
  if (w.stoff.nr > 1) lagen(b, w, f);
  else spruenge(b, w);
  if (w.stab === false || w.stoff.nr < 3) return;
  for (const [x0, x1] of [[w.x0 + 1.6, a + 1.6], [w.x1 - 1.6, e - 1.6]]) b.form(glied([[x0, w.oben, 1.9], [x1, unten, 2.3]]), { f: mal(stimme(w.stoff.mauer, 0.45), k), rund: 2, ao: 0.45, aoR: 2.4 });
}

/** Hohlkehle: Rundstab, darüber das nach außen schwingende Gesims mit senkrechten, bemalten Blättern und einer Deckplatte. */
export function hohlkehle(b: Bau, o: { x0: number; x1: number; y: number; h: number; stoff: Stoff; dunkel?: number; bunt?: boolean }): void {
  const { x0, x1, y, h, stoff } = o, aus = h * 0.62, k = 1 - (o.dunkel ?? 0), bunt = o.bunt ?? stoff.nr > 2, n = Math.max(3, Math.round((x1 - x0) / 5.2)), P = (u: number, v: number): [number, number] => [(x0 + x1) / 2 + u * ((x1 - x0) / 2 + aus * v * v), y - h * v];
  b.form([P(-1, 0), P(-1, 0.4), P(-1, 0.75), P(-1, 1), P(1, 1), P(1, 0.75), P(1, 0.4), P(1, 0)], { f: mal(stimme(stoff.mauer, -0.1), k), rund: 2, ao: 0.55, aoR: 5 }).neige(0, 0.16);
  for (let i = 0; i < n; i++) {
    const u = ((i + 0.5) / n) * 2 - 1, d = 0.62 / n, f = bunt ? mix3(NILBLAU[i % NILBLAU.length], stoff.mauer.g, stoff.nr === 5 ? 0.12 : 0.3) : stimme(stoff.mauer, i % 2 ? 0.35 : -0.35);
    b.form([P(u - d, 0.1), P(u - d, 0.5), P(u - d, 0.92), P(u + d, 0.92), P(u + d, 0.5), P(u + d, 0.1)], { f: mal(f, k), rund: 1.1, ao: 0.25, aoR: 1 }).neige(0, 0.14);
  }
  const [lx, ly] = P(-1, 1), [rx] = P(1, 1), gold = stoff.nr >= 3 ? stoff.zier : stoff.mauer;
  b.form([[lx - 1, ly + 1], [lx - 1, ly - 3.6], [rx + 1, ly - 3.6], [rx + 1, ly + 1]], { f: mal(stimme(gold, 0.25), k), rund: 1.6, ao: 0.4, aoR: 2, glanz: stoff.zierGlanz }).neige(0, -0.15);
  b.form(glied([[x0 - 1.4, y + 1, 2.1], [x1 + 1.4, y + 1, 2.1]]), { f: mal(stimme(stoff.mauer, 0.5), k), rund: 2, ao: 0.5, aoR: 3, win: 0 });
}

/** Runde Zinnen, wie sie die Festungen am Nil trugen; ab Stufe 3 mit Zier der Stufe. */
export function rundzinnen(b: Bau, o: { x0: number; x1: number; y: number; n: number; h?: number; stoff: Stoff; dunkel?: number; seed: number; zier?: boolean; leuchtet?: boolean }): void {
  const { x0, x1, y, n, stoff } = o, h = o.h ?? 14, B = (x1 - x0) / n, w = B * 0.37, k = 1 - (o.dunkel ?? 0), r = zufall(o.seed), nr = stoff.nr;
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * B, t = (r() - 0.4) * 0.5;
    b.form(kurve([[x - w, y + 1, 1], [x - w, y - h * 0.45, 1], [x - w * 0.72, y - h * 0.84], [x, y - h], [x + w * 0.72, y - h * 0.84], [x + w, y - h * 0.45, 1], [x + w, y + 1, 1]], true, 5), { f: (X, Y) => mal(stimme(stoff.mauer, t + (fbm(X / 5, Y / 4, 2, o.seed + i) - 0.5) * 0.9), k), rund: 2.8, ao: 0.45, aoR: 3 });
    if (o.zier === false || nr < 3) continue;
    if (nr === 3) b.form(kurve([[x - w * 0.95, y - h * 0.62, 1], [x - w * 0.66, y - h * 0.93], [x, y - h - 1.6], [x + w * 0.66, y - h * 0.93], [x + w * 0.95, y - h * 0.62, 1]], true, 4), { f: mal(stimme(stoff.zier, 0.1), k), rund: 2, glanz: 0.5, ao: 0.3, aoR: 1.6 });
    if (nr === 4) b.form(glied([[x, y - h + 1, 2], [x, y - h - 6, 1.3], [x, y - h - 12, 0.3]]), { f: mal(stimme(stoff.zier, 0.35), k), rund: 1.2, glanz: 0.7 });
    if (nr === 5) {
      b.strich([[x - w * 0.9, y - h * 0.6, 1.1], [x, y - h * 0.6 + 0.6, 1.2], [x + w * 0.9, y - h * 0.6, 1.1]], stimme(stoff.zier, 0.2), { glanz: 0.7 });
      if (o.leuchtet !== false && i % 2 === 0) kristall(b, { x, y: y - h + 1, h: 12, b: 2.5, seed: i + 3, k: 0.8 });
    }
  }
}

/** Reihe runder Palmbalken, deren Köpfe aus der Lehmwand schauen. */
export function balkenkoepfe(b: Bau, x0: number, x1: number, y: number, seed: number, d = 3): void {
  const r = zufall(seed), n = Math.round((x1 - x0) / 13);
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n + (r() - 0.5) * 2, k = d * (0.85 + r() * 0.3);
    b.form(kurve([[x - k, y], [x, y - k], [x + k, y], [x, y + k]], true, 5), { f: (X, Y) => stimme(PALMHOLZ, 0.35 - Math.hypot(X - x, Y - y) * 0.22 + (r() - 0.5) * 0.08), rund: 1.4, ao: 0.7, aoR: 4 });
  }
}

/** Sonnenscheibe mit Schwingen: Zeichen über dem Tor. */
export function fluegelsonne(b: Bau, x: number, y: number, w: number, s: Stoff): void {
  const metall = s.nr > 2 ? s.zier : OCKERROT;
  for (const q of [-1, 1]) for (let lage = 0; lage < 3; lage++) for (let i = 0; i < 7 - lage; i++) {
    const u = 0.16 + (i / 7) * 0.84, f = lage === 0 ? NILBLAU[0] : lage === 1 ? NILBLAU[4] : NILBLAU[2];
    b.form(glied([[x + q * w * u * (1 - lage * 0.12), y - w * 0.05 + lage * w * 0.055, w * 0.03], [x + q * w * (u + 0.1) * (1 - lage * 0.12), y + w * (0.07 + lage * 0.06) - u * w * 0.05, w * 0.026]]), { f, rund: 1, ao: 0.3, aoR: 1 });
  }
  b.form(glied([[x - w * 0.95, y - w * 0.07, 1], [x, y - w * 0.09, 1.8], [x + w * 0.95, y - w * 0.07, 1]]), { f: stimme(metall, 0.2), rund: 1.2, glanz: s.zierGlanz });
  b.form(kurve([[x - w * 0.16, y], [x, y - w * 0.16], [x + w * 0.16, y], [x, y + w * 0.16]], true, 7), { f: s.nr === 5 ? GOLD.h : stimme(s.nr > 2 ? s.zier : OCKERROT, 0.4), rund: 2.6, ao: 0.5, aoR: 2.4, glanz: 0.6 });
}

/** Hoher Flaggenmast vor dem Pylon mit langem Wimpel in der Farbe des Königs. */
export function fahnenmast(b: Bau, x: number, y0: number, h: number, seed: number, s: Stoff): void {
  b.form(glied([[x, y0, 2.4], [x, y0 - h, 1.3]]), { f: (X, Y) => stimme(PALMHOLZ, (fbm(X, Y / 20, 2, seed) - 0.5) * 1.4), rund: 1.8, ao: 0.5, aoR: 3 });
  for (const v of [0.3, 0.62]) b.strich([[x - 2.6, y0 - h * v, 1.4], [x + 2.6, y0 - h * v, 1.4]], stimme(s.zier, 0.2), { glanz: s.zierGlanz, ao: 0.4, aoR: 1.4 });
  wimpel(b, { x, y: y0 - h + 26, h: 27, l: 34, seed, tuch: 9 });
}

/** Tiefer Durchgang mit warmem Licht im Hof. */
export function durchgang(b: Bau, x: number, w: number, h: number, licht: number): void {
  b.form([[x - w, 4], [x - w, -h], [x + w, -h], [x + w, 4]], { f: DUNKEL, rund: 5, lk: 0.25, ao: 0.6, aoR: 6 });
  b.leuchte((X, Y) => { const v = klemme(1 - Math.hypot((X - x) / w, (Y + h * 0.3) / (h * 0.62))) * licht; return [v * 0.86, v * 0.48, v * 0.17]; });
}

/** Angewehter Sand und trockene Halme am Fuß. */
export function sandfuss(b: Bau, x0: number, x1: number, seed: number): void {
  const r = zufall(seed);
  for (let i = 0; i < (x1 - x0) / 26; i++) {
    const x = x0 + r() * (x1 - x0), l = 9 + r() * 22;
    b.form(kurve([[x - l, 7, 1], [x - l * 0.4, 1 - r() * 2.4], [x + l * 0.3, 0.4 - r() * 3], [x + l, 7, 1]], true, 5), { f: (X, Y) => stimme(SAND, (fbm(X / 9, Y / 2, 2, seed + i) - 0.4) * 1.2), rund: 3, ao: 0.2, aoR: 3, win: 0 });
  }
  for (let i = 0; i < (x1 - x0) / 9; i++) {
    const x = x0 + r() * (x1 - x0), h = 3 + r() * 9;
    b.strich([[x, 6, 0.7], [x + (r() - 0.5) * 5, 5 - h, 0.25]], stimme(r() < 0.5 ? SAND : ({ g: [0.36, 0.42, 0.2], d: [0.2, 0.26, 0.12], h: [0.56, 0.6, 0.3] } as Ton), (r() - 0.4) * 1.2), { win: 1.5 });
  }
}

