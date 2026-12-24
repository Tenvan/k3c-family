// Die fünf Rohstoffe des Vorrats, mit eingemaltem Licht: Rundhölzer, Quader, Kupferklumpen, Eisenbarren, Kristalle. Form und Farbe wie bei den
// Zeichen der Welt (things/resourceIcons), nur ohne Szene lesbar.
import { Blatt, fbm, glied, hash2, hex, klemme, kurve, mix3, type Ebenen, type RGB, type Stueck } from '../../core';
import { fertig, lage, oval, still, stueck, type P2 } from './common';

const DICHTE = 3;
const blatt = () => new Blatt(70, 60, 9, -35, -52);
type Farbe = (x: number, y: number) => RGB;

/** Fleckig zwischen drei Tönen. */
const fleckig = (f: RGB, tief: RGB, hell: RGB, seed: number, g = 7): Farbe => (x, y) => { const n = fbm(x / g + seed, y / g, 3, seed) - 0.5; return mix3(f, n > 0 ? hell : tief, klemme(Math.abs(n) * 1.8)); };

/** Rundholz nach hinten rechts, vorn die helle Schnittfläche mit Jahresringen. */
function rundholz(b: Blatt, x: number, y: number, r: number, seed: number): void {
  const rinde = fleckig(hex('#8a5a34'), hex('#4a2c1a'), hex('#b8824e'), seed, 5);
  b.form(glied([[x, y, r], [x + 8, y - 3, r * 0.98], [x + 16, y - 6, r * 0.94]]), { f: rinde, rund: 6, ao: 0.65, aoR: 2.8, win: -0.35, glanz: 0.15 });
  for (let i = 0; i < 5; i++) { const v = (hash2(i, seed) * 1.6 - 0.8) * r; b.wulst(glied([[x + 6, y + v - 2, 0.2], [x + 11, y + v - 4, 0.7], [x + 15, y + v - 5.4, 0.2]]), -1, 0.7, -0.6); }
  b.form(oval(x, y, r * 0.93, r), { f: hex('#5a3620'), rund: 1.4, ao: 0 });
  b.form(oval(x, y, r * 0.78, r * 0.85), { f: (u, v) => { const d = Math.hypot(u - x, v - y); return mix3(hex('#f0c78a'), hex('#b8783e'), (Math.sin(d * 2.9 + seed) * 0.5 + 0.5) * 0.8 + klemme(1 - d / 2) * 0.4); }, rund: 2, ao: 0.2, aoR: 0.8, glanz: 0.2, win: (u, v) => Math.atan2(v - y, u - x) + 1.57 });
}

function holz(): Ebenen {
  const b = blatt();
  rundholz(b, 6.6, -10.6, 10.4, 4);
  rundholz(b, -15.4, -10.6, 10.6, 5);
  rundholz(b, -4.6, -29.4, 10.4, 6);
  return fertig(b, DICHTE, [0, 0], 3);
}

/** Behauener Block: Oberseite, rechte Seite, Vorderseite. */
function block(b: Blatt, [x, y]: P2, [w, h, t]: [number, number, number], f: Farbe, glanz: number, spitz = 0): void {
  const dx = t * 0.6, dy = t * 0.44;
  b.form([[x + w, y], [x + w + dx, y - dy], [x + w + dx - spitz, y - h - dy], [x + w - spitz, y - h]], { f: (u, v) => mix3(f(u, v), [0.1, 0.09, 0.13], 0.42), rund: 2.4, ao: 0.6, aoR: 3, glanz: glanz * 0.5 });
  b.form([[x + spitz, y - h], [x + spitz + dx, y - h - dy], [x + w - spitz + dx, y - h - dy], [x + w - spitz, y - h]], { f: (u, v) => mix3(f(u, v), [1, 0.98, 0.92], 0.34), rund: 2, ao: 0.3, aoR: 2, glanz, win: 0 });
  b.form([[x, y], [x + spitz, y - h], [x + w - spitz, y - h], [x + w, y]], { f, rund: 3.4, ao: 0.2, aoR: 1, glanz, win: 0.3 });
}

function stein(): Ebenen {
  const b = blatt(), f = (s: number) => fleckig(hex('#a7a39b'), hex('#6c6a6e'), hex('#d8d3c6'), s, 5);
  block(b, [-3, -1], [23, 17, 14], f(2), 0.2);
  block(b, [-30, 0], [25, 18, 14], f(7), 0.2);
  block(b, [-17, -21], [24, 16, 13], f(11), 0.2);
  return fertig(b, DICHTE, [0, 0], 3);
}

function kupfer(): Ebenen {
  const b = blatt(), f = fleckig(hex('#d8743a'), hex('#8a3a1c'), hex('#ffb07a'), 4, 6);
  const klumpen = (x: number, y: number, r: number, s: number) => {
    const n = 8, p = Array.from({ length: n }, (_v, i): P2 => { const w = (i / n) * Math.PI * 2 + s, q = r * (0.82 + 0.3 * hash2(i, s)); return [x + Math.cos(w) * q * 1.12, y + Math.sin(w) * q * 0.92]; });
    b.form(kurve(p), { f, rund: r * 0.5, ao: 0.7, aoR: 3, glanz: 1 });
    for (let i = 0; i < 3; i++) { const w = hash2(i, s + 5) * 6.28, l = lage(x + Math.cos(w) * r * 0.4, y + Math.sin(w) * r * 0.36, w); b.wulst(glied(l.gl([[-r * 0.32, 0, 0.5], [r * 0.32, 0, 1.2]])), i % 2 ? 1.2 : -1.2, 1.3, i % 2 ? 0.2 : -0.35); }
  };
  klumpen(12, -11, 12.6, 3);
  klumpen(-14, -11.6, 13.4, 8);
  klumpen(-1, -30, 12.4, 5);
  return fertig(b, DICHTE, [0, 0], 3);
}

function eisen(): Ebenen {
  const b = blatt(), f = (s: number) => fleckig(hex('#8794a6'), hex('#4b5668'), hex('#cfdbe6'), s, 9);
  block(b, [-4, -1], [27, 13, 13], f(3), 1, 4);
  block(b, [-33, 0], [28, 13.4, 13], f(6), 1, 4);
  block(b, [-19, -18], [28, 13, 12], f(9), 1, 4);
  return fertig(b, DICHTE, [0, 0], 3);
}

/** Kristallspitze: helle, mittlere und tiefe Fläche. */
function spitze(b: Blatt, x: number, y: number, w: number, h: number, neig: number): void {
  const l = lage(x, y, neig), s = h * 0.74;
  b.form(l.li([[-w, 0], [-w * 1.05, -s], [0, -h], [w * 1.05, -s], [w, 0]]), { f: hex('#1f8fae'), rund: 1.6, ao: 0.6, aoR: 2.6, glanz: 1 });
  b.form(l.li([[-w, 0], [-w * 1.05, -s], [0, -h], [-w * 0.3, -s * 0.94], [-w * 0.3, 0]]), { f: hex('#d6f6ff'), rund: 1.4, ao: 0, glanz: 1 });
  b.form(l.li([[-w * 0.3, 0], [-w * 0.3, -s * 0.94], [0, -h], [w * 0.5, -s * 0.94], [w * 0.5, 0]]), { f: (_u, v) => mix3(hex('#86e4f2'), hex('#2fa6c6'), klemme((v - y + h) / h)), rund: 1.4, ao: 0, glanz: 1 });
}

function kristall(): Ebenen {
  const b = blatt();
  spitze(b, 9, -3, 6.6, 34, 0.42);
  spitze(b, -9, -3, 6.4, 32, -0.4);
  spitze(b, 0.6, -2, 8.6, 47, 0.02);
  spitze(b, 15, -1, 4.6, 18, 0.72);
  spitze(b, -16, -1, 4.6, 19, -0.74);
  b.form(kurve([[-24, 0], [-14, -7], [0, -5.6], [14, -7], [24, 0], [0, 2]]), { f: fleckig(hex('#7d7a86'), hex('#4b4856'), hex('#aeb0bc'), 5, 6), rund: 4, ao: 0.6, aoR: 2.4, glanz: 0.2 });
  return fertig(b, DICHTE, [0, 0], 3);
}

export const vorrat: Stueck[] = [stueck('vorrat', DICHTE, { holz: still(holz), stein: still(stein), kupfer: still(kupfer), eisen: still(eisen), kristall: still(kristall) })];
