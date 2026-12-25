// Bausteine der Bauten von Britannien: Fachwerk mit Streben, Giebel zur Straße, Traufdach, Maßwerkfenster, Rosette, Fiale, Strebepfeiler, Schornstein und Rundhütte.
import { fbm, glied, klemme, kurve, type Gl, type Pt, type RGB } from '../../core';
import { fussgras } from '../shared/build/greenery';
import { wand } from '../shared/build/masonry';
import { DUNKEL, FENSTERLICHT, SEIL_D, stimme, type Stoff, type Ton } from '../shared/build/materials';
import { fenster, oeffnung } from '../shared/build/openings';
import { dachspitze, decke, first, flaeche, kegel } from '../shared/build/roofs';
import type { Bau } from '../shared/build/sheet';
import { balken } from '../shared/build/timber';
import { spirale } from '../things-worlds/carving';
import { ART, EICHE_ALT, LEHM, WAID, type Nr } from './stuffs';

/** Fachwerkwand: Putz, Pfosten, Riegel und Muster je Feld (`x` = Kreuz, `v` = Fußstreben, `r` = Raute). */
export interface Fachwerk { x0: number; x1: number; oben: number; unten: number; n: number; seed: number; muster?: string; dick?: number; dunkel?: number }

export function fachwerk(b: Bau, nr: Nr, o: Fachwerk): void {
  const { holz, fach } = ART[nr], { x0, x1, oben, unten, n, seed } = o, k = 1 - (o.dunkel ?? 0), d = o.dick ?? 2.6, w = (x1 - x0) / n, hoch = unten - oben, dunkler = (c: RGB): RGB => [c[0] * k, c[1] * k, c[2] * k];
  b.form([[x0, unten], [x0, oben], [x1, oben], [x1, unten]], { f: (x, y) => dunkler(stimme(fach, (fbm(x / 13 + seed, y / 9, 3, seed) - 0.5) * (nr < 3 ? 1.9 : 1.2) - 0.5 * klemme((oben + 8 - y) / 8) + 0.2)), rund: 2, ao: 0.5, aoR: 6, win: 1.5 });
  const ho = { ton: { g: dunkler(holz.g), d: dunkler(holz.d), h: dunkler(holz.h) } }, B = (p: [number, number], q: [number, number], s: number, dick = d) => balken(b, p, q, dick, seed * 7 + s, ho);
  for (let i = 0; i < n; i++) {
    const a = x0 + w * i, e = a + w, m = o.muster?.[i % o.muster.length], y = unten - 2, z = oben + 3;
    if (m === 'x') { B([a, y], [e, z], i, d * 0.7); B([e, y], [a, z], i + 30, d * 0.7); }
    if (m === 'v') { B([a + w * 0.5, y], [a, z + hoch * 0.3], i, d * 0.7); B([a + w * 0.5, y], [e, z + hoch * 0.3], i + 30, d * 0.7); }
    if (m === 'r') for (const s of [z, y]) for (const X of [a, e]) B([X, (y + z) / 2], [a + w * 0.5, s], i + X + s, d * 0.6);
  }
  for (let i = 0; i <= n; i++) B([x0 + w * i, unten + 1], [x0 + w * i, oben], 60 + i);
  for (const y of [oben + 2, unten - 1]) B([x0 - 2, y], [x1 + 2, y], 90 + y);
}

/** Dach mit der Traufe zum Betrachter; `x0`, `x1` = Wandkanten. */
export function traufdach(b: Bau, nr: Nr, o: { x0: number; x1: number; traufe: number; first: number; seed: number; ein?: number; ueber?: number; hang?: number }): void {
  const { stoff } = ART[nr], ein = o.ein ?? 8, u = o.ueber ?? 7, d = flaeche([o.x0 + ein, o.first], [o.x1 - ein, o.first + 1], [o.x1 + u, o.traufe + 3], [o.x0 - u, o.traufe + 3], { hang: o.hang ?? (nr < 4 ? 2.5 : 1) });
  b.dunkle([[o.x0, o.traufe], [o.x1, o.traufe], [o.x1, o.traufe + 12], [o.x0, o.traufe + 12]], 0.45, 6);
  decke(b, d, stoff, o.seed);
  first(b, d, stoff);
}

/** Giebel zur Straße: Fachwerkdreieck mit Windbrettern, auf Wunsch mit Fenster; `halb` = halbe Breite der Wand. */
export interface Giebel { x: number; y: number; halb: number; hoch: number; seed: number; fenster?: boolean; stein?: boolean; ueber?: number }

export function giebel(b: Bau, nr: Nr, o: Giebel): void {
  const { stoff, holz, fach } = ART[nr], { x, y, halb, hoch, seed } = o, u = o.ueber ?? 7, H = hoch * (1 + u / halb), kante = (t: number, s: number): [number, number] => [x + s * (halb + u) * (1 - t), y + (hoch * u) / halb - H * t];
  // Dachfläche hinter dem Giebel als dicker Rand
  b.form([kante(0, -1), kante(1, 1), kante(0, 1), [x + halb + u - 5, y + 6], [x, y - hoch + 9], [x - halb - u + 5, y + 6]], { f: (X, Y) => stimme(stoff.dach, (fbm(X / 4, Y / 3, 2, seed) - 0.5) * 1.6), rund: 2.6, ao: 0.6, aoR: 5 });
  if (o.stein) b.form([[x - halb, y + 1], [x, y - hoch + 5], [x + halb, y + 1]], { f: (X, Y) => stimme(stoff.mauer, (fbm(X / 7, Y / 5, 3, seed) - 0.5) * 1.6), rund: 2, ao: 0.5, aoR: 5 });
  else {
    b.form([[x - halb, y + 1], [x, y - hoch + 5], [x + halb, y + 1]], { f: (X, Y) => stimme(fach, (fbm(X / 11, Y / 9, 3, seed) - 0.5) * 1.4 + 0.35), rund: 2, ao: 0.5, aoR: 5 });
    const n = Math.max(1, Math.round(halb / 17));
    for (let i = -n; i <= n; i++) { const X = (i * halb) / (n + 1), h = hoch * (1 - Math.abs(i) / (n + 1)) - 4; if (h > 5) balken(b, [x + X, y], [x + X * 0.96, y - h], 1.5, seed + i, { ton: holz }); }
    if (halb > 22) balken(b, [x - halb * 0.56, y - hoch * 0.42], [x + halb * 0.56, y - hoch * 0.42], 1.9, seed + 20, { ton: holz });
    for (const q of [-1, 1]) if (halb > 16) balken(b, [x + q * halb * 0.8, y - 1], [x + q * halb * 0.2, y - hoch * 0.4], 1.6, seed + 22 + q, { ton: holz });
  }
  if (o.fenster) kreuzfenster(b, nr, x, y - hoch * 0.14, halb * 0.2, hoch * 0.3, 1);
  for (const q of [-1, 1]) b.form(glied([[...kante(0, q), 2.6], [x, y - hoch - 2, 2.6]]), { f: (X, Y) => stimme(nr === 5 ? stoff.zier : holz, 0.2 + (fbm(X / 5, Y / 5, 2, seed) - 0.5)), rund: 2, ao: 0.5, aoR: 3, glanz: nr === 5 ? 0.5 : 0 });
  if (nr > 2) dachspitze(b, x, y - hoch - 3, stoff, 0.62);
  else balken(b, [x, y - hoch + 6], [x, y - hoch - 11], 1.8, seed + 30, { ton: holz });
}

/** Bleiverglastes Fenster mit Pfosten und schrägem Gitter; `w` = halbe Breite. */
export function kreuzfenster(b: Bau, nr: Nr, x: number, y: number, w: number, h: number, licht = 1): void {
  const { holz, stoff } = ART[nr], s = stimme(holz, -0.6);
  fenster(b, { x, y, w, h, art: 'eckig', stoff, rahmen: holz, licht, kreuz: false, bank: h > 12 });
  const n = Math.max(1, Math.round(w / 3.2));
  for (let i = 1; i < n; i++) b.strich([[x - w + (2 * w * i) / n, y, 0.7], [x - w + (2 * w * i) / n, y - h, 0.7]], s);
  if (h > 13) b.strich([[x - w, y - h * 0.62, 0.7], [x + w, y - h * 0.62, 0.7]], s);
  if (nr > 2) for (let i = -1; i < n * 2; i++) for (const q of [-1, 1]) { const X = x - w + (w * (i + 0.5)) / n, a = klemme(X, x - w, x + w), e = klemme(X + q * h * 0.5, x - w, x + w), steil = h / (h * 0.5); b.strich([[a, y, 0.28], [e, y - Math.abs(e - a) * steil, 0.28]], s, { a: 0.7 }); }
}

/** Hohes Spitzbogenfenster mit Maßwerk: Lanzetten, darüber Kreise. */
export function masswerk(b: Bau, nr: Nr, x: number, y: number, w: number, h: number, licht = 1): void {
  const { stoff } = ART[nr], n = Math.max(2, Math.round(w / 5)), s = stimme(stoff.mauer, 0.5), farbig = nr === 5, k = h - w * 1.35;
  b.form(oeffnung(x, y + 4, w + 5, h + 10, 'spitz'), { f: stimme(stoff.mauer, 0.35), rund: 3, ao: 0.6, aoR: 4 });
  b.form(oeffnung(x, y, w, h, 'spitz'), { f: DUNKEL, rund: 1.5, lk: 0.6 }).leuchte((X, Y) => { const v = licht * (0.5 + 0.4 * fbm(X / 5, Y / 7, 2, 7)), c: RGB = farbig ? [[1, 0.7, 0.3], [0.5, 0.75, 1], [1, 0.45, 0.35]][(Math.floor((X - x + 99) / 6) + Math.floor(Y / 11 + 99)) % 3] as RGB : FENSTERLICHT; return [c[0] * v, c[1] * v, c[2] * v]; });
  for (let i = 1; i < n; i++) b.strich([[x - w + (2 * w * i) / n, y, 1], [x - w + (2 * w * i) / n, y - k - 3, 1]], s, { rund: 1 });
  for (let i = 0; i < n; i++) { const X = x - w + (2 * w * (i + 0.5)) / n, v = w / n; b.strich([[X - v, y - k + v, 0.9], [X, y - k - v * 0.8, 0.9], [X + v, y - k + v, 0.9]], s, { rund: 1 }); }
  ring(b, x, y - k - w * 0.44, w * 0.42, 1, s);
  b.strich([[x - w, y - k * 0.5, 0.9], [x + w, y - k * 0.5, 0.9]], s, { rund: 1 });
}

const ring = (b: Bau, x: number, y: number, r: number, d: number, f: RGB, glanz = 0): void => { b.strich(Array.from({ length: 19 }, (_v, i): Gl => [x + Math.cos(i * 0.349) * r, y + Math.sin(i * 0.349) * r, d]), f, { rund: d, glanz }); };

/** Rosette aus Maßwerk mit buntem Licht. */
export function rosette(b: Bau, nr: Nr, x: number, y: number, r: number): void {
  const { stoff } = ART[nr], s = stimme(stoff.mauer, 0.55), kreis = (q: number) => Array.from({ length: 28 }, (_v, i): [number, number] => [x + Math.cos(i * 0.2244) * q, y + Math.sin(i * 0.2244) * q]);
  b.form(kreis(r + 6), { f: stimme(stoff.mauer, 0.3), rund: 4, ao: 0.6, aoR: 5 });
  if (nr > 3) ring(b, x, y, r + 3, 1.2, stimme(stoff.zier, 0.3), 0.7);
  b.form(kreis(r), { f: DUNKEL, rund: 2, lk: 0.6 }).leuchte((X, Y) => { const q = Math.hypot(X - x, Y - y) / r, blatt = Math.floor(((Math.atan2(Y - y, X - x) + 3.1416) / 6.2832) * 12 + 0.5) % 2, v = 0.5 + 0.35 * fbm(X / 4, Y / 4, 2, 3), c = q < 0.3 ? [1, 0.78, 0.4] : q < 0.66 ? (blatt ? [0.36, 0.6, 1] : [1, 0.62, 0.28]) : (blatt ? [1, 0.4, 0.3] : [0.4, 0.8, 0.9]); return [c[0] * v, c[1] * v, c[2] * v]; });
  for (let i = 0; i < 12; i++) { const w = i * 0.5236 + 0.2618, c = Math.cos(w), q = Math.sin(w); b.strich([[x + c * r * 0.3, y + q * r * 0.3, 0.8], [x + c * r * 0.98, y + q * r * 0.98, 1]], s, { rund: 1 }); }
  for (const q of [0.3, 0.68]) ring(b, x, y, r * q, 0.9, s);
}

/** Fiale: schlanker Pfeileraufsatz mit Krabben und Knauf; `y` = Fuß. */
export function fiale(b: Bau, s: Stoff, x: number, y: number, h: number, w = 4): void {
  b.form([[x - w, y], [x - w, y - h * 0.4], [x + w, y - h * 0.4], [x + w, y]], { f: stimme(s.mauer, 0.15), rund: 2.4, ao: 0.5, aoR: 3 });
  for (const v of [-0.4, 0]) b.form([[x - w - 1.4, y + h * v], [x - w - 1.4, y + h * v - 2.4], [x + w + 1.4, y + h * v - 2.4], [x + w + 1.4, y + h * v]], { f: stimme(s.mauer, 0.55), rund: 1.2, ao: 0.4, aoR: 2 });
  b.form([[x - w * 0.95, y - h * 0.4 - 2], [x, y - h], [x + w * 0.95, y - h * 0.4 - 2]], { f: stimme(s.mauer, 0.3), rund: 2.4, ao: 0.3, aoR: 2 });
  for (let i = 1; i < 4; i++) for (const q of [-1, 1]) { const t = i / 4, X = x + q * w * 0.95 * (1 - t), Y = y - h * (0.4 + 0.6 * t); b.strich([[X, Y, 1], [X + q * 1.7, Y - 1.4, 0.7]], stimme(s.mauer, 0.6), { rund: 1 }); }
  b.strich([[x, y - h - 1, 1.7], [x + 0.3, y - h - 1.3, 1.7]], stimme(s.nr > 3 ? s.zier : s.mauer, 0.4), { glanz: s.nr > 3 ? 0.8 : 0 });
}

/** Strebepfeiler, der sich in Absätzen verjüngt; oben eine Fiale. */
export function strebe(b: Bau, s: Stoff, x: number, oben: number, unten: number, w: number, seed: number, spitze = 0): void {
  const h = unten - oben;
  for (const [von, bis, k] of [[0, 0.34, 1], [0.34, 0.68, 0.82], [0.68, 1, 0.66]]) {
    const o = unten - h * bis;
    wand(b, { x0: x - w * k, x1: x + w * k, oben: o, unten: unten - h * von, stoff: s, seed: seed + von * 10, dicht: 0.8, ecken: false });
    b.form([[x - w * k - 1.6, o + 2], [x - w * k * 0.8, o - 4], [x + w * k * 0.8, o - 4], [x + w * k + 1.6, o + 2]], { f: stimme(s.mauer, 0.5), rund: 1.6, ao: 0.5, aoR: 3 }).neige(0, -0.4);
  }
  if (spitze) fiale(b, s, x, oben - 2, spitze, w * 0.6);
}

/** Gemauerter Schornstein mit Tonröhren. */
export function schornstein(b: Bau, nr: Nr, x: number, oben: number, unten: number, w: number, seed: number, rohre = 2): void {
  const s = ART[nr].stoff, ziegel = nr > 2 ? { ...s, mauer: nr === 5 ? s.mauer : { g: [0.52, 0.3, 0.23] as RGB, d: [0.28, 0.16, 0.14] as RGB, h: [0.72, 0.46, 0.35] as RGB }, moosig: 0 } : s;
  wand(b, { x0: x - w, x1: x + w, oben, unten, stoff: ziegel, seed, reihe: 5, dicht: 0.9, ecken: false });
  b.form([[x - w - 2, oben + 3], [x - w - 2, oben - 1.4], [x + w + 2, oben - 1.4], [x + w + 2, oben + 3]], { f: stimme(ziegel.mauer, 0.5), rund: 1.4, ao: 0.5, aoR: 2.4 });
  if (nr > 1) for (let i = 0; i < rohre; i++) { const X = x + (rohre === 1 ? 0 : (i / (rohre - 1) - 0.5) * w * 1.2); b.form(glied([[X, oben, 2.4], [X, oben - 6, 2], [X, oben - 8, 2.6]]), { f: [0.6, 0.34, 0.22], rund: 2, ao: 0.4, aoR: 2 }); }
}

/** Rundhütte der alten Stämme: Lehmwand mit Pfosten und Spiralen, darüber ein hoher Strohkegel. */
export function rundhuette(b: Bau, o: { x: number; halb: number; traufe: number; first: number; seed: number; unten?: number; licht?: number; spiralen?: number[] }): void {
  const { x, halb, traufe, first: f, seed } = o, unten = o.unten ?? 3, st = { ...ART[1].stoff, moosig: 0.4 };
  b.grund([[x - halb, unten], [x - halb, traufe], [x + halb, traufe], [x + halb, unten]], { f: (X, Y) => stimme(LEHM, (fbm(X / 12, Y / 9, 3, seed) - 0.5) * 2 - klemme((Y + 16) / 26)), rund: 10, ao: 0.5, aoR: 6 }).zylinder(() => x, () => halb);
  for (let i = -4; i <= 4; i++) balken(b, [x + Math.sin(i * 0.36) * halb, unten], [x + Math.sin(i * 0.36) * halb, traufe], i % 2 ? 1.6 : 2.4, seed + i, { ton: EICHE_ALT });
  for (const u of o.spiralen ?? []) spirale(b, { x: x + u, y: traufe + 24, r: 8.5, f: WAID, d: 1.2 });
  if (o.licht) fenster(b, { x: x + o.licht, y: traufe + 34, w: 5.5, h: 17, art: 'rund', stoff: st, rahmen: EICHE_ALT });
  b.dunkle([[x - halb, traufe], [x + halb, traufe], [x + halb, traufe + 13], [x - halb, traufe + 13]], 0.5, 6);
  const d = kegel({ x, y: traufe + 6, r: halb * 1.34, h: traufe + 6 - f, schwung: 0.05 });
  decke(b, d, st, seed + 20);
  for (const v of [0.34, 0.68]) b.strich(Array.from({ length: 15 }, (_v, i): Gl => [...d.ort(-0.98 + (1.96 * i) / 14, v + (i % 2 ? 0.05 : 0)), 0.8]), SEIL_D, { ao: 0.4, aoR: 1.4 });
  dachspitze(b, x, f + 1, st, 1.1);
}

/** Grassockel am Fuß: Erdwall mit Gras. */
export function erdwall(b: Bau, x0: number, x1: number, hoch: number, seed: number): void {
  const p: Pt[] = [[x0, 5, 1]];
  for (let i = 1; i < 9; i++) p.push([x0 + ((x1 - x0) * i) / 9, 5 - hoch * Math.min(1, Math.sin((i / 9) * Math.PI) * 1.7) * (0.84 + 0.32 * fbm(i * 0.9, 1, 2, seed))]);
  p.push([x1, 5, 1]);
  b.form(kurve(p, true, 6), { f: (x, y) => stimme({ g: [0.34, 0.42, 0.18], d: [0.17, 0.22, 0.12], h: [0.55, 0.6, 0.28] }, (fbm(x / 6, y / 3, 3, seed) - 0.5) * 2.2 - klemme((y + 4) / 12) * 0.5), rund: 8, ao: 0.4, aoR: 6 });
  fussgras(b, x0 + 4, x1 - 4, Math.round((x1 - x0) / 2.4), seed + 1);
}

/** Runder Schild mit Buckel, wie er an Toren und Hallen hängt. */
export function rundschild(b: Bau, x: number, y: number, r: number, f: Ton, zeichen = true): void {
  const kreis = (q: number) => Array.from({ length: 20 }, (_v, i): [number, number] => [x + Math.cos(i * 0.31416) * q, y + Math.sin(i * 0.31416) * q]);
  b.form(kreis(r), { f: stimme(ART[2].stoff.zier, 0.2), rund: 2, glanz: 0.4, ao: 0.6, aoR: 3 }).form(kreis(r - 1.6), { f: (X, Y) => stimme(f, (fbm(X / 5, Y / 5, 2, r) - 0.5) * 1.2), rund: 3 });
  if (zeichen) spirale(b, { x, y, r: r * 0.66, f: [0.86, 0.8, 0.66], d: 0.8 });
  b.form(kreis(r * 0.24), { f: stimme(ART[2].stoff.zier, 0.5), rund: 2, glanz: 0.7, ao: 0.4, aoR: 2 });
}
