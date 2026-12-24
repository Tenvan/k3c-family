// Zeichen der Ebenen über der großen Zeile: Tanne, Felstor, Grubenlampe, Amboss mit Glut, Kristalle. Dazu die Augen, die unter Tage den
// nächsten Angriff ankündigen: einmal als Zeichen, einmal einzeln mit sich öffnendem Lid.
import { Blatt, glied, hash2, hex, klemme, kurve, mix3, type Bewegung, type Ebenen, type Gl, type Pt, type RGB, type Stueck } from '../../core';
import { fertig, GOLD, GOLD_D, GOLD_H, lage, oval, still, stueck, type P2 } from './common';

const DICHTE = 2;
const blatt = () => new Blatt(84, 84, 9, -42, -42);
const fertigZeichen = (b: Blatt) => fertig(b, DICHTE, [0, 0], 3.6);
/** Lauf durch drei Farben über t = 0..1. */
const lauf = (a: RGB, m: RGB, z: RGB, t: number): RGB => { const u = klemme(t); return u < 0.5 ? mix3(a, m, u * 2) : mix3(m, z, u * 2 - 1); };

const NADEL_H = hex('#e6ee94'), NADEL = hex('#8fae4a'), NADEL_D = hex('#3d5f38');

/** Tanne mit Fuß bei (x, y): Etagen von unten nach oben, jede mit gezacktem Saum. */
function tanne(b: Blatt, x: number, y: number, s: number, dunkel: number): void {
  const l = lage(x, y, 0, s);
  b.form(glied(l.gl([[0, 1, 3.4], [0, -12, 2.6]])), { f: mix3(hex('#a8682c'), hex('#3a2418'), dunkel), rund: 2.4 * s, ao: 0.4, aoR: 2, glanz: 0.5 });
  for (const [v, h, r] of [[-8, 25, 23], [-23, 23, 18], [-37, 23, 12.6]]) {
    const saum: Pt[] = [[-r, v, 1], [-r * 0.62, v - 2.6], [-r * 0.42, v + 3.4, 1], [-r * 0.12, v - 0.8], [0, v + 4.6, 1], [r * 0.16, v - 0.8], [r * 0.44, v + 3.2, 1], [r * 0.64, v - 2.8], [r, v - 0.6, 1]];
    const f = (u: number, w: number): RGB => mix3(lauf(NADEL_H, NADEL, NADEL_D, 0.5 + (u - x) / (2.2 * r * s) + (w - y - (v - h * 0.5) * s) / (1.9 * h * s)), hex('#1f3440'), dunkel);
    b.form(kurve(l.pt([...saum, [r * 0.3, v - h * 0.55], [0, v - h, 1], [-r * 0.3, v - h * 0.55]]), true, 5), { f, rund: 6 * s, ao: 0.7, aoR: 3.4 * s, glanz: 0.55 });
  }
}

function wald(): Ebenen {
  const b = blatt();
  tanne(b, -21, 29, 0.66, 0.42);
  tanne(b, 21, 30, 0.72, 0.34);
  tanne(b, 0, 35, 1.16, 0);
  return fertigZeichen(b);
}

const STEIN_H = hex('#cfd8c6'), STEIN = hex('#84958e'), STEIN_D = hex('#46585c');

/** Felstor: Blöcke um eine dunkle Öffnung, von oben fällt ein Lichtstreif auf leuchtende Pilze. */
function hoehle(): Ebenen {
  const b = blatt(), y0 = 31;
  b.form(kurve([[-25, y0, 1], [-25, -4], [-14, -22], [2, -26], [17, -19], [25, -2], [25, y0, 1]], true, 6), { f: (x, y) => mix3(hex('#0c1c26'), hex('#1f5560'), klemme((y + 6) / 44) * klemme(1 - Math.abs(x) / 32)), rund: 1, ao: 0 });
  b.form([[3, -24], [11, -21], [15, y0], [-13, y0]], { f: (_x, y) => mix3(hex('#fff0b4'), hex('#6fa48e'), klemme((y + 24) / 46)), rund: 8, ao: 0, a: 0.6 });
  const n = 9;
  for (let i = 0; i < n; i++) {
    const w = Math.PI + (i / (n - 1)) * Math.PI, m = i === 4 ? 1.12 : 1, x = Math.cos(w) * 28.6, y = Math.sin(w) * 27 + 1, r = (9.2 + 2.2 * hash2(i, 3)) * m;
    const p = Array.from({ length: 7 }, (_v, k): P2 => { const q = (k / 7) * Math.PI * 2 + i, g = r * (0.86 + 0.26 * hash2(k, i + 7)); return [x + Math.cos(q) * g, y + Math.sin(q) * g]; });
    b.form(p, { f: (u, v) => lauf(STEIN_H, STEIN, STEIN_D, 0.5 + (u - x + v - y) / (2.6 * r)), rund: r * 0.5, ao: 0.6, aoR: 2.6, glanz: 0.35 });
  }
  for (const s of [-1, 1]) for (const [v, r] of [[13, 9.4], [26, 10.6]]) b.form(kurve([[s * 29 - r, v - 6], [s * 29 + r * 0.8, v - 7], [s * 29 + r, v + 7], [s * 29 - r * 0.9, v + 7]], true, 4), { f: (x, y) => lauf(STEIN_H, STEIN, STEIN_D, 0.5 + (x - s * 29 + y - v) / 26), rund: 5, ao: 0.6, aoR: 2.6, glanz: 0.35 });
  for (const [x, l] of [[-10, 9], [-2, 13], [8, 8]]) b.form([[x - 3, -19], [x + 3, -19], [x, -19 + l]], { f: STEIN_D, rund: 2, ao: 0.3, aoR: 1.4, glanz: 0.3 });
  b.form(oval(0, y0 + 1, 38, 4.4), { f: (_x, y) => mix3(hex('#a9c274'), hex('#4c6f4a'), klemme((y - y0 + 3) / 7)), rund: 3, ao: 0.6, aoR: 2.6, glanz: 0.3 });
  for (const [x, h, r] of [[-7, 13, 7.6], [6, 8, 5.4], [-16, 6, 4]]) {
    b.form(glied([[x, y0, 1.7], [x + 0.6, y0 - h, 1.2]]), { f: hex('#d9f7ea'), rund: 1.2, ao: 0.4, aoR: 1.4 });
    b.form(kurve([[x - r, y0 - h + 1.6, 1], [x - r * 0.6, y0 - h - r * 0.62], [x + r * 0.5, y0 - h - r * 0.66], [x + r, y0 - h + 1.6, 1]], true, 6), { f: (_u, v) => mix3(hex('#c8fff0'), hex('#2fb2aa'), klemme((v - y0 + h + r * 0.7) / r)), rund: 3, ao: 0.4, aoR: 1.6, glanz: 1 });
  }
  return fertigZeichen(b);
}

/** Grubenlampe: Bügel, Dach, bernsteinfarbenes Glas mit Flamme hinter zwei Stäben. */
function mine(): Ebenen {
  const b = blatt(), messing = (x: number, _y: number): RGB => lauf(GOLD_H, GOLD, GOLD_D, 0.35 + (x + 16) / 44);
  b.strich([[-15, -17, 1.7], [-15, -30, 1.7], [0, -38, 1.9], [15, -30, 1.7], [15, -17, 1.7]], GOLD, { glanz: 1, ao: 0.4, aoR: 1.6 });
  b.form(kurve([[-15, -13, 1], [-19, 6], [-15, 23, 1], [15, 23, 1], [19, 6], [15, -13, 1]], true, 6), { f: (x, y) => { const d = Math.hypot(x * 1.15, (y - 8) * 0.8); return lauf(hex('#fff3b0'), hex('#ffab3c'), hex('#8c3f16'), d / 23); }, rund: 9, ao: 0.4, aoR: 2, glanz: 0.9 });
  b.form(kurve([[0, -9, 1], [6.4, 5], [5, 15], [0, 18.6], [-5, 15], [-6, 6]], true, 6), { f: (_x, y) => mix3(hex('#fff2a8'), hex('#fffff0'), klemme((y + 6) / 20)), rund: 3, ao: 0 });
  for (const x of [-10.6, 10.6]) b.form(glied([[x, -14, 1.5], [x * 1.18, 5, 1.5], [x, 24, 1.5]]), { f: messing, rund: 1.4, ao: 0.5, aoR: 1.8, glanz: 1 });
  b.form([[-19, -12], [-10, -23], [10, -23], [19, -12]], { f: messing, rund: 4, ao: 0.6, aoR: 2.6, glanz: 1 });
  b.form(glied([[-6, -25, 2.6], [6, -25, 2.6]]), { f: GOLD_H, rund: 2, ao: 0.5, aoR: 1.6, glanz: 1 });
  b.form([[-18, 23], [18, 23], [22, 35], [-22, 35]], { f: messing, rund: 4.6, ao: 0.6, aoR: 2.6, glanz: 1 });
  b.strich([[-17, 28.6, 0.9], [17, 28.6, 0.9]], GOLD_D, { glanz: 0.6 });
  return fertigZeichen(b);
}

const EISEN_H = hex('#d3dfea'), EISEN = hex('#71829a'), EISEN_D = hex('#333d50');

/** Amboss mit glühendem Barren, Funken fliegen auf. */
function eisen(): Ebenen {
  const b = blatt(), f = (x: number, y: number): RGB => mix3(lauf(EISEN_H, EISEN, EISEN_D, (y + 6) / 40), hex('#ff8a3c'), 0.6 * klemme(1 - Math.hypot(x / 24, (y + 3) / 9)));
  b.form(kurve([[-20, 35, 1], [-17, 28], [-8, 24], [-7, 15], [-14, 11, 1], [16, 11, 1], [9, 15], [10, 24], [19, 28], [22, 35, 1]], true, 5), { f, rund: 6, ao: 0.6, aoR: 3, glanz: 0.7 });
  b.form(kurve([[-39, -1, 1], [-20, -2, 1], [30, -2, 1], [30, 10, 1], [12, 13], [-14, 13], [-24, 9]], true, 5), { f, rund: 6, ao: 0.6, aoR: 3, glanz: 1 });
  b.form(glied([[-17, -7, 4.8], [18, -7, 4.8]]), { f: (x, y) => lauf(hex('#fff6c8'), hex('#ffa43c'), hex('#d8401c'), Math.abs(x) / 26 + (y + 11) / 18), rund: 4, ao: 0.4, aoR: 2, glanz: 0.8 });
  const funken: [number, number, number][] = [[-20, -22, 3], [-9, -33, 3.8], [3, -21, 2.6], [12, -35, 3], [21, -23, 3.6], [-1, -14.6, 1.8], [28, -13, 2], [-29, -13, 2]];
  for (const [x, y, r] of funken) b.form(Array.from({ length: 8 }, (_v, i): P2 => { const w = (i / 8) * Math.PI * 2 + x * 0.05, q = i % 2 ? r * 0.36 : r * 1.3; return [x + Math.cos(w) * q, y + Math.sin(w) * q]; }), { f: (_u, v) => mix3(hex('#fff0a0'), hex('#ff7a2c'), klemme((v + 36) / 26)), rund: r * 0.4, ao: 0, glanz: 1 });
  return fertigZeichen(b);
}

/** Kristallsäule mit Fuß bei (x, y), um w geneigt: drei Flächen, die linke hell. */
function saeule(b: Blatt, x: number, y: number, w: number, [h, r]: P2, tief: number): void {
  const l = lage(x, y, w), k = h - r * 1.5, tag = hex('#eafcff'), mitte = hex('#5fc4f4'), nacht = hex('#2348a0'), dunkel = (c: RGB) => mix3(c, hex('#16265c'), tief);
  const hell = (a: RGB, z: RGB) => (u: number, v: number): RGB => dunkel(mix3(a, z, klemme(Math.hypot(u - x, v - y) / h)));
  b.form(l.li([[-r, 0], [-r, -k], [0, -h], [r, -k * 0.94], [r, 0]]), { f: hell(nacht, mitte), rund: 2, ao: 0.6, aoR: 3, glanz: 0.7, win: w });
  b.form(l.li([[-r, 0], [-r, -k], [0, -h], [-r * 0.3, -k * 0.95], [-r * 0.34, 0]]), { f: hell(mitte, tag), rund: 1.4, ao: 0, glanz: 1, win: w });
  b.form(l.li([[-r * 0.34, 0], [-r * 0.3, -k * 0.95], [0, -h], [r * 0.46, -k * 0.9], [r * 0.5, 0]]), { f: hell(hex('#2f6fc8'), hex('#a6ecff')), rund: 1.4, ao: 0, glanz: 1, win: w });
}

function kristall(): Ebenen {
  const b = blatt();
  saeule(b, -9, 31, -0.72, [44, 6.4], 0.25);
  saeule(b, 11, 31, 0.74, [42, 6], 0.32);
  saeule(b, -7, 33, -0.32, [55, 8], 0.08);
  saeule(b, 9, 33, 0.36, [50, 7.4], 0.12);
  saeule(b, 1, 35, 0.02, [71, 10], 0);
  for (const [x, y, r] of [[-21, 33, 7], [-8, 36, 7.6], [8, 36, 8], [22, 33, 6.6]]) b.form(oval(x, y, r * 1.3, r * 0.62), { f: (_u, v) => mix3(hex('#7f8fc0'), hex('#2a3568'), klemme((v - y + 5) / 9)), rund: 3, ao: 0.6, aoR: 2.4, glanz: 0.4 });
  return fertigZeichen(b);
}

/** Auge eines Gegners im Dunkel: Mandel mit Schlitzpupille; `auf` 0..1 öffnet das Lid. */
function auge(b: Blatt, x: number, y: number, s: number, w: number, auf: number): void {
  const l = lage(x, y, w, s), o = 1.2 + 11 * auf, u = 1 + 8.4 * auf;
  const mandel = (g: number): P2[] => kurve(l.pt([[-23 * g, 2, 1], [-9 * g, -o * g], [8 * g, -o * 0.86 * g], [23 * g, -2.4, 1], [9 * g, u * g], [-9 * g, u * 0.86 * g]]), true, 8);
  b.form(mandel(1.16), { f: hex('#2b0a24'), rund: 2, ao: 0, glanz: 0.2 });
  const glut = (p: number, q: number): RGB => { const d = Math.hypot((p - x) / (21 * s), (q - y) / (11 * s)); return d < 0.45 ? mix3(hex('#fff2dc'), hex('#ff8cb4'), d / 0.45) : mix3(hex('#ff5a9e'), hex('#a0145c'), klemme((d - 0.45) / 0.6)); };
  b.form(mandel(1), { f: glut, rund: 5 * s, ao: 0, glanz: 0.6 });
  const spalt: Gl[] = [[0.6, -o * 0.94, 0.4], [0, -o * 0.3, 1.1 + 1.7 * auf], [0, u * 0.3, 1.1 + 1.7 * auf], [-0.4, u * 0.92, 0.4]];
  b.form(glied(l.gl(spalt)), { f: hex('#23061c'), rund: 1, ao: 0 });
  if (auf > 0.4) b.form(oval(...l.p(-6, -o * 0.42), 2.2 * s, 1.5 * s, w), { f: hex('#ffffff'), rund: 1, ao: 0, a: klemme(auf * 2 - 0.8) });
}

function augen(): Ebenen {
  const b = blatt();
  auge(b, 0, -13, 1.12, 0, 1);
  auge(b, -20, 13, 0.8, 0.24, 1);
  auge(b, 20, 13, 0.8, -0.24, 1);
  return fertigZeichen(b);
}

const LIDER = 8;
/** Ein Auge, Bild für Bild weiter offen; das Spiel wählt das Bild selbst. */
const auf: Bewegung = { frames: LIDER, fps: 1, male: (i) => { const b = new Blatt(66, 40, 9, -33, -20); auge(b, 0, 0, 1, 0, i / (LIDER - 1)); return fertig(b, DICHTE, [0, 0], 3); } };

export const ebenenzeichen: Record<string, Bewegung> = { wald: still(wald), hoehle: still(hoehle), mine: still(mine), eisen: still(eisen), kristall: still(kristall), augen: still(augen) };
export const augenstueck: Stueck = stueck('auge', DICHTE, { auf });
