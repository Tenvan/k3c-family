// Der Kronenschild des Tanks, gemalt wie die Figuren (Formenblatt, Wölbung, Licht): 'schild' = Dreieckschild mit Krone (Schildstoß),
// 'platte' = hohe Wallplatte mit Spitze im Boden (Eisenwall). Dazu die Lichtfassung aus Pinselzügen.
import { Bild, Blatt, fbm, glatt, glied, hash2, hex, klemme, kurve, mix, mix3, rausch, skaliere, uebermale, type Gl, type Pt, type RGB } from '../../core';
import { lichtzug, type Ebene, type P3 } from './glow';

const GOLD = hex('#e8b44a'), GOLD_D = hex('#9a6424'), GOLD_H = hex('#ffe6a0'), STAHL = hex('#9aa9bb'), STAHL_D = hex('#4b5968'), BLAU = hex('#2a55c4'), BLAU_D = hex('#112a72'), ROT = hex('#b0202c');

export type Bau = 'schild' | 'platte';
/** Einheiten: Höhe 400, Mitte (0, 0). */
const MASS: Record<Bau, { b: number; h: number }> = { schild: { b: 300, h: 400 }, platte: { b: 176, h: 400 } };

function umriss(bau: Bau, k: number): Pt[] {
  if (bau === 'schild') return [[-146 * k, -170 * k, 1], [-74 * k, -184 * k], [0, -198 * k], [74 * k, -184 * k], [146 * k, -170 * k, 1], [150 * k, -50 * k], [122 * k, 70 * k], [62 * k, 158 * k], [0, 200 * k, 1], [-62 * k, 158 * k], [-122 * k, 70 * k], [-150 * k, -50 * k]];
  const x = 88 - (1 - k) * 200, y = 200 - (1 - k) * 200;
  return [[-x, -y + 26, 1], [-x * 0.5, -y + 9], [0, -y], [x * 0.5, -y + 9], [x, -y + 26, 1], [x + 1, -20], [x - 3, 120, 1], [x * 0.55, 168], [0, y, 1], [-x * 0.55, 168], [-x + 3, 120, 1], [-x - 1, -20]];
}

/** Rahmen, blaues Feld, Stahlbänder mit Nieten. */
function grundform(b: Blatt, bau: Bau): void {
  const pl = bau === 'platte', breit = pl ? 78 : 104;
  b.form(kurve(umriss(bau, 1)), { f: (x, y) => mix3(pl ? STAHL : GOLD, pl ? STAHL_D : GOLD_D, klemme(fbm(x / 26 + 20, y / 40 + 20, 3, 5) * 1.3 - 0.25)), rund: 13, ao: 0, glanz: 1, win: 1.5 });
  if (pl) b.form(kurve(umriss(bau, 0.945)), { f: (x, y) => mix3(GOLD, GOLD_D, klemme(fbm(x / 18 + 20, y / 26 + 20, 2, 9) * 1.2 - 0.2)), rund: 6, ao: 0.5, aoR: 6, glanz: 1, win: 1.5 });
  const feld = (x: number, y: number): RGB => {
    const z = fbm(x / 9 + 40, y / 90 + 20, 3, 12), k = mix3(BLAU, BLAU_D, klemme(z * 1.15 - 0.1 + 0.25 * glatt(40, 190, y)));
    return z > 0.7 ? mix3(k, STAHL, 0.18) : k;
  };
  b.form(kurve(umriss(bau, pl ? 0.905 : 0.87)), { f: feld, rund: pl ? 44 : 84, ao: 0.55, aoR: 9, win: 1.5, glanz: 0.55 });
  b.wulst(glied([[0, -176, 9], [0, 0, 12], [0, 176, 4]]), 0.6, 18, 0.12);
  for (const y of pl ? [-118, 62] : [92]) {
    b.form(glied([[-breit, y, 8], [0, y + 6, 9], [breit, y, 8]]), { f: STAHL, rund: 7, ao: 0.5, aoR: 7, glanz: 1, win: 0.1 });
    for (const x of [-breit * 0.82, -breit * 0.3, breit * 0.3, breit * 0.82]) b.strich([[x, y + 3, 5], [x + 0.5, y + 3, 5]], GOLD_H, { glanz: 1 });
  }
}

/** Goldene Krone mit rotem Stein, dazu Schrammen. */
function wappen(b: Blatt, bau: Bau): void {
  const pl = bau === 'platte', k = pl ? 0.62 : 1, sx = k * (pl ? 0.92 : 1.15), mitte = pl ? -58 : -22, breit = MASS[bau].b;
  const zacken: Pt[] = [[-66, 48, 1], [-78, -46, 1], [-42, -8, 1], [-23, -74, 1], [0, -16, 1], [23, -84, 1], [42, -8, 1], [78, -46, 1], [66, 48, 1], [0, 60]];
  b.form(kurve(zacken.map(([x, y, e]): Pt => [x * sx, y * k * 1.1 + mitte, e]), true, 5), { f: (_x, y) => mix3(GOLD_H, hex('#c98a30'), klemme((y - mitte + 70) / 130)), rund: 13, ao: 0.6, aoR: 9, glanz: 1, win: 1.4 });
  b.strich(([[-60, 32, 6], [0, 43, 6], [60, 32, 6]] as Gl[]).map(([x, y, w]): Gl => [x * k, y * k * 1.1 + mitte, w * k]), GOLD_H, { glanz: 1 });
  for (const [x, y] of [[-78, -50], [-23, -78], [23, -88], [78, -50]]) b.strich([[x * sx, y * k * 1.1 + mitte, 9 * k], [x * sx + 0.6, y * k * 1.1 + mitte, 9 * k]], GOLD_H, { glanz: 1 });
  b.strich([[-2, mitte + 4, 9 * k], [2, mitte + 5, 9 * k]], ROT, { glanz: 1 });
  for (let i = 0; i < 9; i++) {
    const x = (rausch(i * 3.7, 1, 4) - 0.5) * breit * 0.6, y = (rausch(i * 2.3, 9, 4) - 0.5) * 260, l = 12 + 26 * rausch(i, 5, 4);
    b.strich([[x, y, 0.8], [x + l * 0.6, y + l * 0.5, 1.7], [x + l, y + l * 0.7, 0.6]], hex('#a9b9cf'));
  }
}

const HIMMEL: RGB = [0.62, 0.76, 0.98], ERDLICHT: RGB = [0.3, 0.38, 0.52], SCHLUESSEL: RGB = [0.92, 0.97, 1];

/** Licht von rechts oben und zwei Lagen Striche; `faktor` = Bildpunkte je Einheit im Ziel. */
function beleuchte(b: Blatt, faktor: number): Bild {
  const { w, h } = b, z = new Bild(w, h), st = b.S / faktor;
  for (let i = 0; i < w * h; i++) {
    const a = b.a[i];
    if (a <= 0) continue;
    const x = i % w, y = Math.floor(i / w), j = (fbm(x / (st * 3), y / (st * 3), 2, 5) - 0.5) * 0.35, lk = klemme(b.lk[i]), oben = klemme(0.5 - 0.62 * b.ny[i] + j * 0.4), k = glatt(0.3, 0.85, b.nx[i] * 0.684 - b.ny[i] * 0.729 + j) * 0.95 * lk * (1 + b.gl[i]);
    for (let c = 0; c < 3; c++) {
      const alb = b.alb[i * 3 + c] / a;
      z.d[i * 4 + c] = (alb * mix(ERDLICHT[c], HIMMEL[c], oben) * (0.45 + 0.55 * lk) + SCHLUESSEL[c] * k * (alb * 1.15 + 0.05)) * a;
    }
    z.d[i * 4 + 3] = a;
  }
  const art = { winkel: (x: number, y: number) => b.dir[(y | 0) * w + (x | 0)], sperre: true, var: 0.12, kr: 0.4 };
  let m = uebermale(z, { ...art, abstand: st * 1.5, l: st * 2.9, b: st * 0.85, dreh: 0.4, seed: 3, deck: 0.68, ton: 0.12 });
  m = uebermale(m, { ...art, abstand: st * 1.4, l: st * 1.7, b: st * 0.42, dreh: 0.5, seed: 4, deck: 0.55, ton: 0.16 });
  for (let i = 0; i < m.d.length; i++) m.d[i] = mix(z.d[i], m.d[i], 0.82);
  return skaliere(m, w / st, h / st);
}

const fertig = new Map<string, Bild>();

/** Bild des Schilds, `h` Bildpunkte hoch; je Bau und Höhe nur einmal gemalt. */
export function kronenschild(bau: Bau, h: number): Bild {
  const name = `${bau}|${h}`, da = fertig.get(name);
  if (da) return da;
  const m = MASS[bau], f = h / m.h, b = new Blatt(m.b + 40, m.h + 40, Math.max(0.9, f * 3.2), -m.b / 2 - 20, -m.h / 2 - 20);
  grundform(b, bau);
  wappen(b, bau);
  const q = beleuchte(b, f);
  fertig.set(name, q);
  return q;
}

export interface Lage {
  x: number; y: number; h: number;
  /** Breite im Verhältnis zum Bild, Drehung, Scherung (Tiefe nach hinten oben). */
  bx: number; w?: number; sch?: number;
  licht?: number;
  /** Deckung je Stelle (u, v 0..1): Auflösen, Boden. */
  zu?: (u: number, v: number) => number;
}

/** Legt den Schild auf die Farbe (`leucht` 0) oder als Schein auf die Glut (`leucht` > 0). */
export function setzeSchild(ziel: Bild, rahmen: { x: number; y: number }, q: Bild, o: Lage, leucht = 0): void {
  const k = o.h / q.h, c = Math.cos(o.w ?? 0), s = Math.sin(o.w ?? 0), weit = Math.hypot(q.w * k * o.bx, o.h) * 0.62 + 4, x = o.x - rahmen.x, y = o.y - rahmen.y, l = leucht || (o.licht ?? 1);
  for (let j = Math.max(0, Math.floor(y - weit)); j < Math.min(ziel.h, y + weit); j++) for (let i = Math.max(0, Math.floor(x - weit)); i < Math.min(ziel.w, x + weit); i++) {
    const X = i + 0.5 - x, Y = j + 0.5 - y, a = (X * c + Y * s) / o.bx, b = -X * s + Y * c - (o.sch ?? 0) * a * o.bx, u = a / k + q.w / 2, v = b / k + q.h / 2;
    if (u < 0 || v < 0 || u > q.w || v > q.h) continue;
    const p = q.lies(u, v), g = o.zu ? o.zu(u / q.w, v / q.h) : 1, e = (j * ziel.w + i) * 4;
    if (p[3] * g > 0.004) mische(ziel.d, e, p, g, l, !leucht);
  }
}

/** Legt den Bildpunkt `p` mit Anteil `g` und Helligkeit `l` über die Stelle `e`; `deckt` nimmt auch die Deckkraft mit. */
function mische(d: Bild['d'], e: number, p: ArrayLike<number>, g: number, l: number, deckt: boolean): void {
  const r = 1 - p[3] * g;
  for (let n = 0; n < 3; n++) d[e + n] = p[n] * l * g + d[e + n] * r;
  if (deckt) d[e + 3] = p[3] * g + d[e + 3] * r;
}

const RAND: [number, number][] = [[-1, -0.86], [-0.5, -0.93], [0, -1], [0.5, -0.93], [1, -0.86], [1.02, -0.4], [0.94, 0.1], [0.72, 0.52], [0.38, 0.82], [0, 1], [-0.38, 0.82], [-0.72, 0.52], [-0.94, 0.1], [-1.02, -0.4]];

/** Lichtsaum des Dreieckschilds: kurze, überlappende Züge verschiedener Dicke und ein Borstenschleier auf der Fläche. */
export function lichtsaum(e: Ebene, o: Lage, k: number, f: { rand: RGB; flaeche: RGB; gold: RGB }, seed: number): void {
  if (k <= 0.01) return;
  const c = Math.cos(o.w ?? 0), s = Math.sin(o.w ?? 0), dick = o.h * 0.02;
  const ort = ([u, v]: [number, number]): [number, number] => {
    const X = u * o.h * 0.5 * o.bx * 0.75, Y = v * o.h * 0.5 + u * (o.sch ?? 0) * o.h * 0.5 * o.bx;
    return [o.x + X * c - Y * s, o.y + X * s + Y * c];
  };
  for (let i = 0; i < 9; i++) {
    const u = -0.86 + (1.72 * (i + 0.5)) / 9, tief = 0.93 - 0.95 * Math.abs(u) ** 2.4, b = o.h * o.bx * 0.05;
    lichtzug(e, [[...ort([u, -0.86]), b * 0.7], [...ort([u, -0.1]), b * 1.2], [...ort([u * 0.94, tief]), b * 0.5]], (t) => mix3(f.rand, f.flaeche, 0.35 + t * 0.6), (t) => 0.14 * k * (1 - 0.35 * t), { seed: seed + i, trocken: 0.75, borsten: 4, hart: 0.6 });
  }
  RAND.forEach((a, i) => {
    const b = RAND[(i + 1) % RAND.length], n = RAND[(i + 2) % RAND.length], z = hash2(i, 61, seed), w = dick * (0.9 + 1.1 * z);
    const punkt = (p: [number, number], q: [number, number], t: number, g: number): P3 => [...ort([mix(p[0], q[0], t), mix(p[1], q[1], t)]), w * g];
    lichtzug(e, [punkt(a, b, -0.12, 0.35), punkt(a, b, 0.5, 1), punkt(b, b, 0, 1.1), punkt(b, n, 0.35, 0.3)], (t) => mix3(f.gold, f.rand, 0.25 + 0.55 * hash2(i, 62, seed) * (1 - t)), () => k * (0.7 + 0.6 * z), { seed: seed + 60 + i, trocken: 0.75, borsten: 3, hart: 0.55 });
  });
}
