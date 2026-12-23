// Dachflächen als Viereck aus First und Traufe, mit Durchhang: Stroh, Schindel, Kupferblech, Schiefer. Dazu Firste, Ortgänge und Giebel.
import { glied, klemme, kurve, mix, mix3, rausch, zufall, type Pt } from '../../core';
import { GRUENSPAN, KUPFER, MOOS, SEIL, stimme, type Stoff } from '../shared/build/materials';
import type { Haus } from './sheet';
import { GEBAELK, patina, type Nr } from './tones';
import { balken, stange, type Strecke } from './timber';

type P = [number, number];
/** First von `a` nach `b`, Traufe von `d` (unter a) nach `c` (unter b); `hang` Durchhang, `neig` Neigung der Fläche. */
export interface Dachfeld { a: P; b: P; c: P; d: P; hang?: number; neig?: P }

/** Ort auf der Fläche: u längs des Firsts, v vom First (0) zur Traufe (1). */
function ort(f: Dachfeld, u: number, v: number): P {
  const s = (f.hang ?? 3) * 4 * u * (1 - u) * (1 - 0.55 * v), xy = (i: 0 | 1) => mix(mix(f.a[i], f.b[i], u), mix(f.d[i], f.c[i], u), v);
  return [xy(0), xy(1) + s];
}

function umriss(f: Dachfeld, v0 = 0, v1 = 1): P[] {
  const o: P[] = [];
  for (let i = 0; i <= 12; i++) o.push(ort(f, i / 12, v0));
  for (let i = 12; i >= 0; i--) o.push(ort(f, i / 12, v1));
  return o;
}

const breite = (f: Dachfeld) => Math.hypot(f.c[0] - f.d[0], f.c[1] - f.d[1]);
const laenge = (f: Dachfeld) => (Math.hypot(f.d[0] - f.a[0], f.d[1] - f.a[1]) + Math.hypot(f.c[0] - f.b[0], f.c[1] - f.b[1])) / 2;

/** Strohbündel in Lagen von der Traufe zum First; die unterste hängt über. */
function stroh(h: Haus, f: Dachfeld, st: Stoff, s: number): void {
  const r = zufall(s), lagen = Math.max(3, Math.round(laenge(f) / 13)), n = breite(f) / 1.75;
  for (let l = 0; l <= lagen; l++) for (let i = 0; i < n; i++) {
    const v = klemme(0.93 - (l / lagen) * 0.93 + (r() - 0.5) * 0.09, 0, 1), u = klemme((i + r()) / n), [x, y] = ort(f, u, v), [x1, y1] = ort(f, u, v + 0.2);
    const q = Math.hypot(x1 - x, y1 - y) || 1, len = 11 + r() * 9, rand = (u - 0.5) * 2, dx = ((x1 - x) / q) * len + Math.sign(rand) * Math.abs(rand) ** 6 * 4 + (r() - 0.5) * 2.4, dy = ((y1 - y) / q) * len;
    const ton = r() < 0.42 ? -r() * 0.8 : r() * 0.9;
    h.strich([[x, y, 1.5], [x + dx * 0.6, y + dy * 0.62, 1.4 + r() * 0.9], [x + dx, y + dy, 0.35]], r() < 0.09 ? mix3(MOOS, st.dach.d, r() * 0.5) : stimme(st.dach, ton), { rund: 1.4, ao: 0.2, aoR: 1.4, win: Math.atan2(dy, dx) });
  }
}

/** Reihen einzelner Platten; Schiefer läuft unten spitz zu, Schindeln sind gerade und ungleich. */
function platten(h: Haus, f: Dachfeld, st: Stoff, s: number): void {
  const r = zufall(s), spitz = st.deckung === 'schiefer', hoch = spitz ? 7.4 : 8.4, reihen = Math.max(3, Math.round(laenge(f) / hoch)), n = Math.round(breite(f) / (spitz ? 7.2 : 7.6));
  for (let l = reihen - 1; l >= 0; l--) {
    const v0 = l / reihen, v1 = (l + 1.12) / reihen;
    for (let i = -1; i <= n; i++) {
      const w = spitz ? 1 : 0.8 + r() * 0.4, u0 = klemme((i + (l % 2) * 0.5) / n), u1 = klemme((i + (l % 2) * 0.5 + w) / n);
      if (u1 - u0 < 0.2 / n) continue;
      const a = ort(f, u0, v0), b = ort(f, u1, v0), lang = spitz ? 0 : (r() - 0.4) * 0.22 / reihen, c = ort(f, u1, v1 + lang), d = ort(f, u0, v1 + lang), m = ort(f, (u0 + u1) / 2, v1 + (spitz ? 0.32 / reihen : lang));
      const fleck = rausch(a[0] / 23, a[1] / 19, s) - 0.5, p: Pt[] = [[a[0] + 0.25, a[1], 1], [b[0] - 0.25, b[1], 1], [c[0] - 0.25, c[1], spitz ? 0 : 1], [m[0], m[1], 1], [d[0] + 0.25, d[1], spitz ? 0 : 1]];
      const farbe = stimme(st.dach, fleck * 1.5 + (r() - 0.5) * 0.8 + (st.nr >= 4 ? 0.35 : 0.1));
      h.form(kurve(p, true, 3), { f: r() < st.moosig * 0.22 ? mix3(farbe, MOOS, 0.45) : farbe, rund: 1.5, ao: 0.36, aoR: 1.5, glanz: spitz ? 0.4 : 0, win: Math.atan2(d[1] - a[1], d[0] - a[0]) });
    }
  }
}

/** Blechbahnen mit stehendem Falz, Querstöße versetzt; Grünspan läuft aus den Falzen. */
function blech(h: Haus, f: Dachfeld, _st: Stoff, s: number): void {
  const r = zufall(s), n = Math.max(3, Math.round(breite(f) / 14)), farbe = patina(s, 0.8);
  for (let i = 0; i < n; i++) {
    const u0 = i / n, u1 = (i + 1) / n, stoss = 0.3 + r() * 0.4;
    for (const [v0, v1] of [[stoss, 1.02], [0, stoss + 0.03]]) h.form([ort(f, u0, v0), ort(f, u1, v0), ort(f, u1, v1), ort(f, u0, v1)], { f: farbe, rund: 2.6, ao: 0.4, aoR: 1.6, glanz: 0.45, win: 1.57 });
  }
  for (let i = 0; i <= n; i++) {
    const p = [0, 0.5, 1.02].map((v) => ort(f, i / n, v)), gruen = r() * 0.55;
    h.strich([[...p[0], 1.1], [...p[1], 1.15], [...p[2], 1.2]], mix3(stimme(KUPFER, 0.4), GRUENSPAN, gruen), { rund: 1.3, ao: 0.45, aoR: 1.8, glanz: 0.6 });
  }
}

/** Ganze Dachfläche mit Schatten auf dem, was darunter liegt. */
export function dachflaeche(h: Haus, f: Dachfeld, st: Stoff, s: number): void {
  const [nx, ny] = f.neig ?? [0, -0.34], decke = { stroh, schindel: platten, blech, schiefer: platten }[st.deckung];
  h.dunkle(umriss(f, 0.6, 1.06), 0.5, 6);
  h.form(umriss(f), { f: st.dach.d, rund: 8, ao: 0.5, aoR: 5, win: 1.57 });
  decke(h, f, st, s);
  h.waehle(umriss(f)).neige(nx, ny);
}

/** Balkenköpfe unter der Traufe. */
export function sparren(h: Haus, f: Dachfeld, st: Stoff, s: number): void {
  const n = Math.round(breite(f) / 17);
  for (let i = 0; i <= n; i++) {
    const [x, y] = ort(f, 0.03 + (0.94 * i) / n, 1);
    balken(h, [x, y - 4, x + (i / n - 0.5) * 2, y + 5.5], 2.1, s + i, GEBAELK[st.nr as Nr]);
  }
}

/** First je Stufe: Strohwulst mit Seil, Bohle, Kupferrolle, Eisen mit Dornen, Goldkamm. */
export function first(h: Haus, a: P, b: P, st: Stoff, s: number, hang = 3): void {
  const m: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + hang], n = Math.max(2, Math.round((b[0] - a[0]) / 24)), r = zufall(s);
  const bei = (u: number): P => [mix(a[0], b[0], u), mix(a[1], b[1], u) + hang * 4 * u * (1 - u)];
  if (st.nr === 1) {
    h.form(glied([[a[0] - 3, a[1] + 1, 4], [m[0], m[1] + 1, 4.4], [b[0] + 3, b[1] + 1, 4]]), { f: (x, y) => stimme(st.dach, (rausch(x / 2, y / 5, s) - 0.45) * 1.6), rund: 3.4, ao: 0.5, aoR: 3, win: 0.1 });
    for (let i = 0; i <= n; i++) for (const q of [-1, 1]) {
      const [x, y] = bei(i / n);
      h.strich([[x - 5 * q, y + 7, 0.8], [x, y - 3.4, 1], [x + 1.6 * q, y - 5, 0.8]], SEIL, { ao: 0.3, aoR: 1 });
    }
    return;
  }
  if (st.nr === 2) return stange(h, [[a[0] - 4, a[1], 3], [m[0], m[1], 3.2], [b[0] + 4, b[1], 3]], s, GEBAELK[2]);
  h.form(glied([[a[0] - 2, a[1], 2.7], [m[0], m[1], 2.9], [b[0] + 2, b[1], 2.7]]), { f: (x, y) => stimme(st.zier, (rausch(x / 6, y / 4, s) - 0.5) * 1.5), rund: 2.2, ao: 0.5, aoR: 3, glanz: st.zierGlanz, win: 0 });
  if (st.nr > 3) for (let i = 0; i <= n; i++) {
    const [x, y] = bei(i / n), l = (i % 2 ? 5 : 8.5) + r();
    h.form(kurve([[x - 1.8, y - 1, 1], [x, y - 2 - l, 1], [x + 1.8, y - 1, 1]], true, 2), { f: stimme(st.zier, 0.3), rund: 1.2, ao: 0, glanz: st.zierGlanz });
  }
}

/** Giebelfront: Dreieck bis zur Spitze; `wand` malt die Fläche, darüber liegen Ortgang und Deckung in Kantenansicht. */
export interface Giebel { x: number; b: number; traufe: number; spitze: number; ueber?: number }

export function ortgang(h: Haus, g: Giebel, st: Stoff, s: number): void {
  const ue = g.ueber ?? 9, steig = (g.traufe - g.spitze) / g.b, dick = st.deckung === 'stroh' ? 5 : 3.6;
  const lauf = (q: number, v: number): Strecke => [g.x, g.spitze - v, g.x + q * (g.b + ue), g.traufe + ue * steig - v];
  h.dunkle([[g.x, g.spitze + 6], [g.x + g.b, g.traufe + 6], [g.x + g.b, g.traufe + 14], [g.x, g.spitze + 20], [g.x - g.b, g.traufe + 14], [g.x - g.b, g.traufe + 6]], 0.55, 4);
  for (const q of [-1, 1]) {
    dachkante(h, lauf(q, dick + 2), q, st, s + q);
    balken(h, lauf(q, -3), 3.4, s + 9 + q, GEBAELK[st.nr as Nr]);
  }
}

/** Dachdeckung in Kantenansicht vom First (x0, y0) zur Traufe; q = Seite, zu der sie fällt. */
export function dachkante(h: Haus, [x0, y0, x1, y1]: Strecke, q: number, st: Stoff, s: number): void {
  if (st.deckung === 'stroh') return strohkante(h, [x0, y0, x1, y1], q, st, s);
  const d = 3.6, blechern = st.deckung === 'blech';
  h.form(kurve([[x0 - q, y0 - d, 1], [x1, y1 - d, 1], [x1 + q, y1 + d * 0.8, 1], [x0, y0 + d, 1]], true, 3), {
    f: blechern ? patina(s, 0.9) : (x, y) => stimme(st.dach, (rausch(x / 5, y / 5, s) - 0.5) * 1.6), rund: 2.4, ao: 0.5, aoR: 3, glanz: blechern ? 0.45 : 0.2, win: Math.atan2(y1 - y0, x1 - x0),
  }).neige(q * 0.3, -0.3);
}

/** Dicke Strohkante am Giebel: kurze Halme quer zur Neigung. */
function strohkante(h: Haus, [x0, y0, x1, y1]: Strecke, q: number, st: Stoff, s: number): void {
  const r = zufall(s * 7 + 50), n = Math.hypot(x1 - x0, y1 - y0) / 1.1;
  h.form(kurve([[x0 - q * 2, y0 - 6, 1], [x1 + q * 2, y1 - 5, 1], [x1, y1 + 6, 1], [x0, y0 + 6, 1]], true, 3), { f: st.dach.d, rund: 4, ao: 0.5, aoR: 4 });
  for (let i = 0; i < n; i++) {
    const u = 1 - (i + r()) / n, x = mix(x0, x1, u), y = mix(y0, y1, u) - 5 + r() * 5, l = 9 + r() * 7;
    h.strich([[x, y, 1.4], [x + q * l * 0.42, y + l * 0.6, 1.5 + r() * 0.6], [x + q * l * 0.62, y + l, 0.35]], stimme(st.dach, r() < 0.45 ? -r() * 0.8 : r() * 0.8), { rund: 1.4, ao: 0.3, aoR: 1.4 });
  }
}
