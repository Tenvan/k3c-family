// Dächer: erst die Form (`kegel` für Türme, `flaeche` für Haus- und Walmdächer), dann `decke` mit Stroh, Schindeln, Blech oder Schiefer der Stufe.
// Die Form bildet (u, v) auf das Blatt ab: u = -1..1 quer, v = 0 am First bis 1 an der Traufe; so deckt derselbe Code jedes Dach.
import { fbm, glied, hash2, klemme, kurve, mix3, zufall, type Gl, type RGB } from '../../../core';
import { GRUENSPAN, HOLZ, MOOS, stimme, type Stoff } from './materials';
import type { Bau, Zug } from './sheet';

export interface Dachform {
  ort: (u: number, v: number) => [number, number];
  /** Neigung der Fläche: nx, ny für die Normalen. */
  neig: [number, number];
  /** Kegel: Mitte und halbe Breite je Höhe, sonst fehlt es. */
  rund?: { mitte: number; halb: (y: number) => number };
  /** Länge First bis Traufe und Breite der Traufe in Punkten. */
  hoch: number;
  breit: number;
}

/** Kegeldach über einem runden Turm: Mitte x, Traufhöhe y, Halbmesser r, Höhe h; `schwung` lässt die Traufe ausschwingen. */
export function kegel(o: { x: number; y: number; r: number; h: number; schwung?: number }): Dachform {
  const { x, y, r, h } = o, p = 1 + (o.schwung ?? 0.25), halb = (v: number) => r * (0.03 + 0.97 * klemme(v) ** p);
  return {
    ort: (u, v) => [x + Math.sin((u * Math.PI) / 2) * halb(v), y - h * (1 - v) + Math.cos((u * Math.PI) / 2) * r * 0.15 * v],
    neig: [0, -0.32], rund: { mitte: x, halb: (Y) => Math.max(1, halb((Y - y + h) / h)) }, hoch: h, breit: r * 2,
  };
}

/** Ebene Dachfläche: First von A nach B, Traufe von D (unter A) nach C (unter B); `hang` = Durchhang des Firsts. */
export function flaeche(A: [number, number], B: [number, number], C: [number, number], D: [number, number], o: { hang?: number; neig?: [number, number] } = {}): Dachform {
  const hang = o.hang ?? 0;
  return {
    ort: (u, v) => {
      const s = (u + 1) / 2, l = [A[0] + (D[0] - A[0]) * v, A[1] + (D[1] - A[1]) * v], r = [B[0] + (C[0] - B[0]) * v, B[1] + (C[1] - B[1]) * v];
      return [l[0] + (r[0] - l[0]) * s, l[1] + (r[1] - l[1]) * s + Math.sin(Math.PI * s) * hang * (1 - 0.6 * v)];
    },
    neig: o.neig ?? [0, -0.4], hoch: Math.hypot(A[0] - D[0], A[1] - D[1]), breit: Math.abs(C[0] - D[0]),
  };
}

function umriss(d: Dachform): Zug {
  const p: Zug = [], n = 14;
  for (let i = 0; i <= n; i++) p.push(d.ort(-1 + (2 * i) / n, 0));
  for (let i = 1; i <= n; i++) p.push(d.ort(1, i / n));
  for (let i = 1; i <= n; i++) p.push(d.ort(1 - (2 * i) / n, 1));
  for (let i = 1; i < n; i++) p.push(d.ort(-1, 1 - i / n));
  return p;
}

/** Platten in Reihen, Schiefer glatt und rund, Schindeln schief und lückig. */
function platten(b: Bau, d: Dachform, s: Stoff, seed: number): void {
  const r = zufall(seed), schiefer = s.deckung === 'schiefer', hoch = schiefer ? 7 : 8.5, n = Math.max(3, Math.round(d.hoch / hoch));
  for (let i = n - 1; i >= 0; i--) {
    const v0 = i / n, v1 = (i + 1) / n, [xl] = d.ort(-1, v1), [xr] = d.ort(1, v1), m = Math.max(2, Math.round((xr - xl) / (schiefer ? 8 : 7))), versatz = i % 2 ? 0.5 : 0;
    for (let k = -1; k < m; k++) {
      const a = -1 + (2 * (k + versatz + 0.03)) / m, e = -1 + (2 * (k + versatz + 0.97)) / m;
      if (e <= -1 || a >= 1) continue;
      const u0 = klemme(a, -1, 1), u1 = klemme(e, -1, 1), z = schiefer ? 0.1 : (r() - 0.35) * 0.4, v = v1 + z / n, ton = (r() - 0.5) * (schiefer ? 1.2 : 1.7), moos = s.moosig * (fbm(k / 3 + seed, i / 3, 2, seed) > 0.56 ? 0.5 * r() : 0);
      const M = d.ort((u0 + u1) / 2, v + (schiefer ? 0.18 / n : 0)), p: Zug = [d.ort(u0, v0), d.ort(u1, v0), d.ort(u1, v), M, d.ort(u0, v)];
      b.platte(p, { f: mix3(stimme(s.dach, ton), MOOS, moos), deck: 0.95, hoch: 0.8, r: 1.1, fuge: 0.62, glanz: schiefer ? 0.25 : 0 });
    }
  }
}

/** Blechbahnen mit Stehfalz; Grünspan läuft in Streifen herunter. */
function blech(b: Bau, d: Dachform, s: Stoff, seed: number): void {
  const n = Math.max(4, Math.round(d.breit / 11));
  for (let k = 0; k < n; k++) {
    const u0 = -1 + (2 * k) / n, u1 = -1 + (2 * (k + 1)) / n, ton = (hash2(k, 1, seed) - 0.5) * 0.9, l: Zug = [], r: Zug = [];
    for (let i = 0; i <= 8; i++) {
      l.push(d.ort(u0, i / 8));
      r.unshift(d.ort(u1, i / 8));
    }
    const f = (x: number, y: number): RGB => {
      const g = fbm(x / 4 + k * 3, y / 34, 3, seed + 2) + 0.12 * hash2(k, 4, seed);
      return mix3(stimme(s.dach, ton + (fbm(x / 9, y / 14, 2, seed) - 0.5) * 1.1), GRUENSPAN, klemme((g - 0.56) * 4) * 0.8);
    };
    b.platte([...l, ...r], { f, deck: 0.95, hoch: 0.9, r: 1.2, fuge: 0.5, glanz: s.zierGlanz });
    const naht: Gl[] = [0, 0.25, 0.5, 0.75, 1].map((v) => [...d.ort(u1, v), 0.7]);
    if (k < n - 1) b.strich(naht, stimme(s.dach, 0.5), { glanz: 0.6, rund: 1 });
  }
  for (const v of [0.36, 0.7]) b.strich([-1, -0.5, 0, 0.5, 1].map((u): Gl => [...d.ort(u, v + 0.02 * hash2(u * 9, 3, seed)), 0.5]), stimme(s.dach, -0.7), { a: 0.6 });
}

/** Strohbündel in Lagen von unten nach oben, an der Traufe ausgefranst. */
function stroh(b: Bau, d: Dachform, s: Stoff, seed: number): void {
  const r = zufall(seed), lagen = Math.max(3, Math.round(d.hoch / 22));
  for (let l = 0; l < lagen; l++) {
    const v = 1 - (l + 0.75) / lagen, [xl] = d.ort(-1, v), [xr] = d.ort(1, v), n = Math.round(((xr - xl) / 2.6) * (d.rund ? 1.4 : 1)) + 6;
    for (let i = 0; i < n; i++) {
      const u = ((i + r()) / n) * 2 - 1, v0 = klemme(v + (r() - 0.5) * 0.12, 0, 0.94), v1 = v0 + (1 / lagen) * (0.95 + r() * 0.75), A = d.ort(u, v0), E = d.ort(klemme(u * 1.03 + (r() - 0.5) * 0.05, -1.05, 1.05), v1), M: Gl = [(A[0] + E[0]) / 2, (A[1] + E[1]) / 2 - 0.4, 1.3 + r() * 0.9];
      const f = mix3(r() < s.moosig * 0.25 ? MOOS : s.dach.g, r() < 0.55 ? s.dach.d : s.dach.h, r() * 0.85);
      b.strich([[A[0], A[1], 1.4], M, [E[0], E[1], 0.35]], f, { rund: 1.4, ao: 0.3, aoR: 1.6, win: Math.atan2(E[1] - A[1], E[0] - A[0]) });
    }
  }
}

/** Traufe: eine Schattenkante, damit die Dachdicke zu sehen ist. */
function traufe(b: Bau, d: Dachform, s: Stoff): void {
  const p = [-1, -0.7, -0.35, 0, 0.35, 0.7, 1].map((u): Gl => { const [x, y] = d.ort(u, 1); return [x, y - 0.4, 1.7]; });
  b.form(glied(p, 4), { f: stimme(s.deckung === 'blech' || s.nr === 5 ? s.zier : s.dach, s.deckung === 'schindel' ? -0.75 : -0.2), rund: 1.4, ao: 0.5, aoR: 4, glanz: s.zierGlanz * 0.6, win: 0 });
}

/** Deckt eine Dachform mit dem Stoff der Stufe. */
export function decke(b: Bau, d: Dachform, s: Stoff, seed: number): void {
  b.grund(umriss(d), { f: stimme(s.dach, -0.8), rund: d.rund ? 10 : 3, ao: 0.6, aoR: 8, win: 1.5 });
  if (d.rund) b.zylinder(() => d.rund!.mitte, d.rund.halb, 0.85);
  b.neige(...d.neig);
  if (s.deckung !== 'stroh') traufe(b, d, s);
  if (s.deckung === 'stroh') stroh(b, d, s, seed);
  else if (s.deckung === 'blech') blech(b, d, s, seed);
  else platten(b, d, s, seed);
}

/** Spitze auf einem Kegeldach: Strohbund, Holzstift oder Metallknauf mit Dorn. */
export function dachspitze(b: Bau, x: number, y: number, s: Stoff, k = 1): void {
  if (s.deckung === 'stroh') {
    b.form(glied([[x - 7 * k, y + 8 * k, 3 * k], [x, y, 4.6 * k], [x + 7 * k, y + 8 * k, 3 * k]]), { f: s.dach.g, rund: 3, ao: 0.4, aoR: 2 });
    b.strich([[x, y + 2, 1.4 * k], [x + 1, y - 10 * k, 1 * k]], HOLZ.d);
    return;
  }
  const t = s.deckung === 'schindel' ? HOLZ : s.zier, gl = s.zierGlanz;
  b.form(kurve([[x - 4.5 * k, y + 7 * k, 1], [x - 2 * k, y - 1 * k], [x, y - 3 * k, 1], [x + 2 * k, y - 1 * k], [x + 4.5 * k, y + 7 * k, 1]], true, 4), { f: stimme(t, -0.1), rund: 2.5, glanz: gl, ao: 0.4, aoR: 2 });
  b.form(glied([[x, y - 3 * k, 1.1 * k], [x, y - 12 * k, 0.9 * k], [x, y - 22 * k, 0.35 * k]]), { f: stimme(t, 0.1), rund: 1, glanz: gl });
  b.form(kurve([[x - 2.6 * k, y - 9 * k], [x, y - 11.6 * k], [x + 2.6 * k, y - 9 * k], [x, y - 6.4 * k]], true, 5), { f: stimme(t, 0.35), rund: 1.8, glanz: gl });
}

/** Firstbalken eines ebenen Dachs. */
export function first(b: Bau, d: Dachform, s: Stoff, dick = 2.6): void {
  const p = [-1, -0.5, 0, 0.5, 1].map((u): Gl => [...d.ort(u, 0), dick]);
  b.form(glied(p, 5), { f: stimme(s.deckung === 'stroh' || s.deckung === 'schindel' ? HOLZ : s.zier, 0), rund: dick * 0.8, ao: 0.4, aoR: 3, win: 0, glanz: s.zierGlanz });
}
