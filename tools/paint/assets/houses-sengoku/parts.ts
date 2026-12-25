// Bausteine der Bauten von Sengoku: geschwungenes Dach, Giebel, Mauer aus großen Steinen, Fachwand, Papierfenster, Schiebetür und Türvorhang.
import { fbm, glied, klemme, kurve, mix3, zufall, type Gl, type Pt, type RGB } from '../../core';
import { krone } from '../shared/build/cloth';
import { DUNKEL, FENSTERLICHT, MOOS, stimme, type Ton } from '../shared/build/materials';
import type { Bau } from '../shared/build/sheet';
import { balken } from '../shared/build/timber';
import { pagodendach } from '../things-worlds/pagodaRoof';
import { ART, BAMBUS_ALT, INDIGO, type Nr } from './stuffs';

/** Dach über der Mitte x: Traufe y, Höhe h, halbe Breite an First und Traufe, halbe Breite der Wand darunter. */
export interface Dach { x: number; y: number; h: number; first: number; traufe: number; wand: number; seed: number; ecke?: number }

export function dach(b: Bau, nr: Nr, d: Dach): void {
  const { stoff, holz } = ART[nr], stroh = nr === 1;
  // Die Schatten unter der Traufe rechnen um x = 0; darum malt das Dach in einem verschobenen Blatt.
  pagodendach(versetzt(b, d.x), { x: 0, y: d.y, h: d.h, oben: d.first, unten: d.traufe, ecke: d.ecke ?? (stroh ? 3 : 9) }, stoff, { wand: d.wand, holz, seed: d.seed });
  if (stroh) for (let i = -2; i <= 2; i++) { const X = d.x + (i * d.first) / 2.2; for (const q of [-1, 1]) balken(b, [X - q * 7, d.y - d.h + 9], [X + q * 3.4, d.y - d.h - 7], 1.6, d.seed + i * 3 + q, { ton: BAMBUS_ALT }); }
}

type Punkte = [number, number, ...number[]][];
/** Leiht die Malbefehle des Blatts mit um `dx` verschobener Mitte. */
function versetzt(b: Bau, dx: number): Bau {
  if (!dx) return b;
  const s = <T extends Punkte>(p: T): T => p.map(([x, y, ...r]) => [x + dx, y, ...r]) as T, f = (q: unknown) => (typeof q === 'function' ? (x: number, y: number) => (q as (x: number, y: number) => RGB)(x - dx, y) : q);
  const stelle = <O extends { f: unknown }>(o: O): O => ({ ...o, f: f(o.f) });
  const v = {
    form: (p: Punkte, o: { f: unknown }) => { b.form(s(p) as never, stelle(o) as never); return v; }, grund: (p: Punkte, o: { f: unknown }) => { b.grund(s(p) as never, stelle(o) as never); return v; }, platte: (p: Punkte, o: { f: unknown }) => { b.platte(s(p) as never, stelle(o) as never); return v; },
    strich: (p: Punkte, q: unknown, o?: object) => { b.strich(s(p) as never, f(q) as never, o as never); return v; }, dunkle: (p: Punkte, k: number, r: number) => { b.dunkle(s(p) as never, k, r); return v; }, neige: (x: number, y: number) => { b.neige(x, y); return v; },
  };
  return v as unknown as Bau;
}

/** Spitzer Giebel mit eingeschwungenen Kanten, der auf einem Dach sitzt; `rund` macht den gewölbten Prunkgiebel. */
export function giebel(b: Bau, x: number, y: number, halb: number, hoch: number, nr: Nr, seed: number, rund = false): void {
  const { stoff, holz, fach } = ART[nr], z = nr > 2 ? stoff.zier : fach, gl = stoff.zierGlanz, form: [number, number][] = rund ? [[1.04, 0.02], [0.82, -0.08], [0.58, -0.36], [0.3, -0.86], [0, -1]] : [[1.06, 0.06], [0.72, -0.2], [0.38, -0.52], [0.13, -0.85], [0, -1]];
  const links = form.map(([u, v]): Pt => [x - u * halb, y + v * hoch]), rechts = form.map(([u, v]): Pt => [x + u * halb, y + v * hoch]), ecke = (p: Pt): Pt => [p[0], p[1], 1];
  b.form(kurve([ecke(links[0]), ...links.slice(1, 4), rund ? links[4] : ecke(links[4]), ...rechts.slice(1, 4).reverse(), ecke(rechts[0])], true, 6), { f: (X, Y) => stimme(fach, (fbm(X / 9, Y / 9, 2, seed) - 0.5) * 1.2 - 0.3), rund: 3, ao: 0.6, aoR: 6 });
  const gitter = Math.round(halb / 7);
  for (let i = -gitter; i <= gitter; i++) { const X = x + (i * halb) / (gitter + 1), h = hoch * (1 - Math.abs(i) / (gitter + 1)) ** 1.35 * 0.74; if (h > 5) b.strich([[X, y, 0.9], [X, y - h, 0.9]], stimme(holz, -0.3), { ao: 0.3, aoR: 1 }); }
  for (const seite of [links, rechts]) {
    b.form(glied(kurve(seite, false, 6).map(([a, c]): Gl => [a, c + 3.6, 2.4]), 1), { f: stimme(holz, 0.1), rund: 2, ao: 0.5, aoR: 3 });
    b.form(glied(kurve(seite, false, 6).map(([a, c]): Gl => [a, c - 1.4, 3.4]), 1), { f: (X, Y) => stimme(stoff.dach, 0.2 + (fbm(X / 4, Y / 4, 2, seed) - 0.5)), rund: 2.6, ao: 0.5, aoR: 3, glanz: gl * 0.6 });
  }
  b.form(kurve([[x - 5, y - hoch + 4, 1], [x - 6, y - hoch + 11], [x, y - hoch + 18, 1], [x + 6, y - hoch + 11], [x + 5, y - hoch + 4, 1]], true, 4), { f: stimme(z, 0.2), rund: 2, glanz: gl, ao: 0.6, aoR: 3 });
  b.form(glied([[x, y - hoch + 2, 3.6], [x, y - hoch - 7, 2.2]]), { f: stimme(z, 0.3), rund: 2.4, glanz: gl, ao: 0.4, aoR: 2 });
}

/** Burgmauer aus großen, unregelmäßigen Steinen; der Fuß schwingt weit aus. */
export interface Steinwall { x0: number; x1: number; oben: number; unten?: number; anlauf?: number; ton: Ton; seed: number; lage?: number; dunkel?: number; moos?: number }

export function steinwall(b: Bau, o: Steinwall): void {
  const unten = o.unten ?? 4, hoch = unten - o.oben, an = o.anlauf ?? 10, m = (o.x0 + o.x1) / 2, w = (o.x1 - o.x0) / 2, halb = (y: number) => w + an * klemme((y - o.oben) / hoch) ** 2.1, r = zufall(o.seed), k = 1 - (o.dunkel ?? 0), moos = o.moos ?? 0.4, L: Pt[] = [], R: Pt[] = [];
  const f = (v: number): RGB => { const c = stimme(o.ton, v); return [c[0] * k, c[1] * k, c[2] * k]; };
  for (let i = 0; i <= 10; i++) { const y = unten - (hoch * i) / 10, e = i % 10 ? 0 : 1; L.push([m - halb(y), y, e]); R.unshift([m + halb(y), y, e]); }
  b.grund(kurve([...L, ...R], true, 4), { f: (x, y) => mix3(f(-0.85 + (fbm(x / 20, y / 16, 2, o.seed) - 0.5) * 0.5), MOOS, moos * 0.3), rund: 3, ao: 0.5, aoR: 7, win: 0.1 });
  const lage = o.lage ?? 13;
  for (let y = unten - lage / 2, i = 0; y > o.oben - lage * 0.3; y -= lage * 0.94, i++) {
    const H = halb(y);
    for (let x = m - H - (i % 2) * 7 - r() * 5; x < m + H;) {
      const l = lage * (0.45 + r() ** 1.6 * 0.85), rand = x < m - H + 4 || x + 2 * l > m + H - 4, h = lage * (0.46 + r() * 0.08), z = () => (r() - 0.5) * lage * 0.24, X = x + l, Y = y + (r() - 0.5) * lage * 0.16, t = (r() - 0.45) * 1.15 + (rand ? 0.25 : 0) - klemme((y - unten + 26) / 26) * 0.35, gruen = moos * klemme(fbm(X / 26, y / 22, 2, o.seed + 5) * 3 - 1.35);
      b.platte(kurve([[X - l + 0.7, Y - h * 0.3 + z()], [X - l * 0.5 + z(), Y - h + 0.5], [X + l * 0.5 + z(), Y - h + 0.5], [X + l - 0.7, Y - h * 0.3 + z()], [X + l - 0.7, Y + h * 0.4 + z()], [X + z(), Y + h - 0.4], [X - l + 0.9, Y + h * 0.5]], true, 3), { f: (a, c) => mix3(f(t + (fbm(a / 5, c / 4, 2, i) - 0.5) * 0.7), MOOS, gruen * 0.7), deck: 0.95, hoch: 0.85, r: 2, fuge: 0.5 });
      x += l * 2 + 0.6;
    }
  }
}

/** Fachwand: Putz zwischen Pfosten, unten auf Wunsch dunkle Bretter. `n` = Zahl der Felder. */
export interface Fachwand { x0: number; x1: number; oben: number; unten?: number; n: number; seed: number; bretter?: number; dunkel?: number; dick?: number }

export function fachwand(b: Bau, nr: Nr, o: Fachwand): void {
  const { holz, fach, stoff } = ART[nr], { x0, x1, oben, n, seed } = o, unten = o.unten ?? 0, k = 1 - (o.dunkel ?? 0), d = o.dick ?? 2.8, t = (T: Ton, v: number): RGB => { const c = stimme(T, v); return [c[0] * k, c[1] * k, c[2] * k]; };
  b.form([[x0, unten], [x0, oben], [x1, oben], [x1, unten]], { f: (x, y) => t(fach, (fbm(x / 13 + seed, y / 9, 3, seed) - 0.5) * (nr < 3 ? 2 : 1.2) - 0.45 * klemme((oben + 9 - y) / 9) + 0.3), rund: 2, ao: 0.5, aoR: 6, win: 1.5 });
  if (o.bretter) for (let x = x0, i = 0; x < x1 - 1; x += 7, i++) b.form([[x + 0.3, unten], [x + 0.3, unten - o.bretter], [Math.min(x1, x + 6.8), unten - o.bretter], [Math.min(x1, x + 6.8), unten]], { f: (X, Y) => t(nr === 4 ? holz : ART[2].holz, (fbm(X / 2, Y / 24, 2, seed + i) - 0.5) * 1.5 - 0.15), rund: 1.4, ao: 0.4, aoR: 1.6, win: 1.57 });
  const ho = { ton: { g: t(holz, 0), d: t(holz, -1), h: t(holz, 1) } };
  for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; balken(b, [x, unten + 1], [x, oben - 1], d, seed * 7 + i, ho); }
  for (const y of [oben + 4, unten - 2, ...(o.bretter ? [unten - o.bretter] : [])]) balken(b, [x0 - 3, y], [x1 + 3, y], d * 0.9, seed + y, ho);
  if (nr > 2) for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; b.strich([[x - d, unten - 7, 1.1], [x + d, unten - 7, 1.1]], stimme(stoff.zier, 0.3), { glanz: stoff.zierGlanz }); }
}

/** Fenster aus Papier mit Holzgitter, von innen warm; `k` = Helligkeit. */
export function papier(b: Bau, nr: Nr, x: number, y: number, w: number, hoch: number, k = 1): void {
  const { holz } = ART[nr], f = FENSTERLICHT, s = stimme(holz, -0.7), n = Math.max(2, Math.round(w / 3)), m = Math.max(2, Math.round(hoch / 8));
  b.form([[x - w - 2, y + 2], [x - w - 2, y - hoch - 2], [x + w + 2, y - hoch - 2], [x + w + 2, y + 2]], { f: stimme(holz, -0.2), rund: 1.6, ao: 0.5, aoR: 2.6 });
  b.form([[x - w, y], [x - w, y - hoch], [x + w, y - hoch], [x + w, y]], { f: (X, Y) => { const v = 0.44 + 0.22 * fbm(X / 6, Y / 9, 2, 5); return [f[0] * v, f[1] * v * 0.88, f[2] * v * 0.76]; }, rund: 1, ao: 0.4, aoR: 2, lk: 0.8 });
  b.leuchte((X, Y) => { const v = k * (0.26 + 0.6 * Math.exp(-(((X - x) / (w * 1.1)) ** 2) - ((Y - y + hoch * 0.42) / (hoch * 0.6)) ** 2)); return [f[0] * v, f[1] * v, f[2] * v]; });
  for (let i = 1; i < n; i++) b.strich([[x - w + (2 * w * i) / n, y, 0.55], [x - w + (2 * w * i) / n, y - hoch, 0.55]], s);
  for (let i = 1; i < m; i++) b.strich([[x - w, y - (hoch * i) / m, 0.55], [x + w, y - (hoch * i) / m, 0.55]], s);
}

/** Schiebetüren nebeneinander, unten mit Holzfeld; `offen` = Nummer des offenen Flügels. */
export function schiebetuer(b: Bau, nr: Nr, x0: number, x1: number, y: number, hoch: number, n: number, offen = -1): void {
  const w = (x1 - x0) / n / 2;
  for (let i = 0; i < n; i++) {
    const x = x0 + w * (2 * i + 1);
    if (i === offen) { b.form([[x - w, y], [x - w, y - hoch], [x + w, y - hoch], [x + w, y]], { f: DUNKEL, rund: 1, lk: 0.6, ao: 0.4, aoR: 3 }).leuchte((X, Y) => { const v = 0.5 * Math.exp(-(((X - x) / w) ** 2) - ((Y - y + hoch * 0.4) / (hoch * 0.5)) ** 2); return [v, v * 0.6, v * 0.28]; }); continue; }
    papier(b, nr, x, y - hoch * 0.26, w - 1.8, hoch * 0.72, 0.95);
    b.form([[x - w + 1, y], [x - w + 1, y - hoch * 0.24], [x + w - 1, y - hoch * 0.24], [x + w - 1, y]], { f: (X, Y) => stimme(ART[nr].holz, (fbm(X / 9, Y / 2, 2, i) - 0.5) * 1.3 + 0.15), rund: 1.6, ao: 0.4, aoR: 2 });
  }
}

/** Geschlitzter Türvorhang mit Krone; hängt an einer Bambusstange. */
export function vorhang(b: Bau, x0: number, x1: number, y: number, hoch: number, seed: number, f: Ton = INDIGO, zeichen = true): void {
  const n = Math.max(3, Math.round((x1 - x0) / 13)), w = (x1 - x0) / n, r = zufall(seed);
  for (let i = 0; i < n; i++) {
    const a = x0 + w * i, dx = (r() - 0.5) * 3, l = hoch * (0.95 + r() * 0.08);
    b.form(kurve([[a + 0.4, y, 1], [a + w - 0.4, y, 1], [a + w - 0.8 + dx, y + l, 1], [a + 0.8 + dx, y + l, 1]], true, 3), { f: (X, Y) => stimme(f, Math.sin((X - a) * 0.7 + seed) * 0.35 + (Y > y + l - 3 ? 0.7 : 0)), rund: 3, ao: 0.4, aoR: 3 });
  }
  balken(b, [x0 - 5, y - 1], [x1 + 5, y - 1], 1.8, seed, { ton: BAMBUS_ALT });
  if (zeichen) krone(b, (x0 + x1) / 2, y + hoch * 0.56, Math.min(8, hoch * 0.34), stimme({ g: [0.9, 0.84, 0.7], d: [0.6, 0.55, 0.45], h: [1, 0.97, 0.88] }, 0.2), 0);
}

/** Sockel: Findlinge und Holzveranda, ab Stufe 3 gesetzter Stein mit heller Deckplatte. */
export function sockel(b: Bau, nr: Nr, x0: number, x1: number, y: number, seed: number): void {
  const { holz, stein, stoff } = ART[nr], r = zufall(seed);
  if (nr < 3) {
    b.form([[x0 + 5, 3], [x0 + 5, y], [x1 - 5, y], [x1 - 5, 3]], { f: DUNKEL, rund: 2, lk: 0.4 });
    for (let x = x0 + 8; x < x1 - 4; x += 20 + r() * 8) { b.form(kurve([[x - 6, 4], [x - 5, -2], [x, -4.6], [x + 5, -2], [x + 6, 4]], true, 4), { f: stimme(stein, (r() - 0.5) * 1.2), rund: 3, ao: 0.5, aoR: 3 }); balken(b, [x, -3], [x, y], 2.2, seed + x, { ton: holz, lk: 0.7 }); }
  } else steinwall(b, { x0: x0 + 1, x1: x1 - 1, oben: y + 3, anlauf: 4, ton: stein, seed, lage: 8, moos: stoff.moosig });
  b.form(glied([[x0 - 2, y, 2.9], [x1 + 2, y, 2.9]]), { f: (X, Y) => stimme(nr < 3 ? holz : stein, 0.45 + (fbm(X / 9, Y / 2, 2, seed) - 0.5)), rund: 2.2, ao: 0.6, aoR: 4, win: 0 });
}

/** Weiße Schildmauer mit Ziegelkappe und Schießscharten auf der Höhe `fuss`. */
export function schildmauer(b: Bau, nr: Nr, x0: number, x1: number, fuss: number, hoch: number, seed: number, dunkel = 0): void {
  const y = fuss - hoch, n = Math.max(2, Math.round((x1 - x0) / 30));
  fachwand(b, nr, { x0, x1, oben: y, unten: fuss, n, seed, bretter: hoch * 0.36, dunkel, dick: 2.2 });
  for (let i = 0; i < n; i++) {
    const x = x0 + ((x1 - x0) * (i + 0.5)) / n, Y = fuss - hoch * 0.52, p: [number, number][] = i % 2 ? [[x - 3.6, Y], [x, Y - 7.5], [x + 3.6, Y]] : [[x - 2.6, Y], [x - 2.6, Y - 8], [x + 2.6, Y - 8], [x + 2.6, Y]];
    b.form(p, { f: DUNKEL, rund: 1, lk: 0.6, ao: 0.4, aoR: 2 }).leuchte([0.72 * (1 - dunkel), 0.42 * (1 - dunkel), 0.17 * (1 - dunkel)]);
  }
  mauerkappe(b, nr, x0, x1, y, dunkel);
}

/** Schmales Ziegeldach auf einer Mauer; `y` ist die Traufe. */
export function mauerkappe(b: Bau, nr: Nr, x0: number, x1: number, y: number, dunkel = 0): void {
  const { stoff } = ART[nr], k = 1 - dunkel, f = (v: number): RGB => { const c = stimme(stoff.dach, v); return [c[0] * k, c[1] * k, c[2] * k]; }, n = Math.round((x1 - x0) / 6.4), z = nr > 2 ? stimme(stoff.zier, 0.1) : f(0.5);
  b.form([[x0 - 4, y + 2], [x0 - 1, y - 8], [x1 + 1, y - 8], [x1 + 4, y + 2]], { f: (X) => f(-0.2 + Math.sin(X) * 0.1), rund: 2.4, ao: 0.6, aoR: 5, win: 1.57 }).neige(0, -0.3);
  for (let i = 0; i <= n; i++) { const x = x0 - 2 + ((x1 - x0 + 4) * i) / n; b.strich([[x, y - 8, 1], [x, y + 2.4, 1.5]], f(0.35 + 0.3 * Math.sin(i * 2.7)), { rund: 1.2, ao: 0.4, aoR: 1.6, glanz: 0.2 }); }
  b.form(glied([[x0 - 3, y - 9.6, 2.6], [x1 + 3, y - 9.6, 2.6]]), { f: [z[0] * k, z[1] * k, z[2] * k], rund: 2, ao: 0.4, aoR: 3, glanz: stoff.zierGlanz * k, win: 0 });
}
