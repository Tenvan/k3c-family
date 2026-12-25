// Trommeln am Feuer: eine mannshohe Kriegstrommel mit gespannter Haut, zwei kleine, Schlägel und ein Sitzstamm mit Fell.
import { fbm, glatt, glied, hash2, hex, klemme, kurve, mix3, type Ebenen, type RGB } from '../../core';
import { maserung, SEIL } from '../shared/build/materials';
import { Bau } from '../shared/build/sheet';
import { balken } from '../shared/build/timber';

const ROT = hex('#8e2f22'), SCHWARZ = hex('#221a1a'), CREME = hex('#dccba2'), OCKER = hex('#c08238'), HAUT = hex('#d2b98f'), HAUT_D = hex('#8d6b48');
const KORPUS = { g: hex('#7b4b30'), d: hex('#3c2219'), h: hex('#ad7448') };

const oval = (x: number, y: number, rx: number, ry: number, n = 28): [number, number][] => Array.from({ length: n }, (_v, i): [number, number] => [x + Math.cos((i / n) * 6.2832) * rx, y + Math.sin((i / n) * 6.2832) * ry]);

/** Trommel: Fußpunkt, halbe Breite, Höhe; das Fell oben liegt als Ellipse. */
function trommel(b: Bau, x: number, y: number, r: number, h: number, seed: number, zeichen: RGB): void {
  const ry = r * 0.27, holz = maserung(seed, KORPUS), oben = y - h;
  b.grund(kurve([[x - r * 0.84, y, 1], [x - r * 1.06, y - h * 0.5], [x - r, oben, 1], [x, oben - ry], [x + r, oben, 1], [x + r * 1.06, y - h * 0.5], [x + r * 0.84, y, 1], [x, y + ry * 0.8]]), { f: holz, rund: r * 0.3, ao: 0.6, aoR: 7, win: 1.57 }).zylinder(() => x, () => r * 1.05, 0.88);
  const band = (v0: number, v1: number, f: RGB) => b.platte([...bogen(x, y - h * v0, r * 1.05, ry), ...bogen(x, y - h * v1, r * 1.05, ry).reverse()], { f: (X, Y) => mix3(holz(X, Y), f, 0.85 * glatt(0.3, 0.5, fbm(X / 6, Y / 7, 2, seed))), hoch: 0.3, r: 1 });
  band(0.06, 0.2, zeichen);
  band(0.24, 0.28, CREME);
  for (let i = 0; i < 9; i++) {
    const u = -0.92 + i * 0.23, v = u + 0.115, ort = (q: number, z: number): [number, number, number] => [x + Math.sin(q * 1.45) * r * 1.05, y - h * z + Math.cos(q * 1.45) * ry * 0.95, 1.2];
    b.strich([ort(u, 0.95), ort(v, 0.3)], SEIL, { ao: 0.5, aoR: 1.6 }).strich([ort(v, 0.3), ort(u + 0.23, 0.95)], SEIL, { ao: 0.5, aoR: 1.6 });
  }
  b.form(oval(x, oben, r * 1.05, ry * 1.12), { f: HAUT_D, rund: 3, ao: 0.5, aoR: 4 });
  b.form(oval(x, oben - 2, r * 0.97, ry), { f: (X, Y) => mix3(HAUT, HAUT_D, klemme(fbm(X / 10, Y / 5, 3, seed) * 1.5 - 0.35)), rund: 5, flach: 0.4, ao: 0 }).neige(0, -0.55);
  b.form(oval(x, oben - 2, r * 0.42, ry * 0.42), { f: zeichen, a: 0.8, rund: 3, flach: 0.2, ao: 0 }).neige(0, -0.5);
}

/** Vorderer Bogen einer Ellipse von links nach rechts. */
const bogen = (x: number, y: number, rx: number, ry: number): [number, number][] => Array.from({ length: 17 }, (_v, i) => [x - Math.cos((i / 16) * Math.PI) * rx, y + Math.sin((i / 16) * Math.PI) * ry]);

/** Schlägel mit umwickeltem Kopf. */
function schlaegel(b: Bau, [x0, y0]: [number, number], [x1, y1]: [number, number], seed: number): void {
  balken(b, [x0, y0], [x1, y1], 2.2, seed);
  b.form(oval(x1, y1, 8, 7), { f: (X, Y) => mix3(CREME, HAUT_D, fbm(X / 3, Y / 3, 2, seed)), rund: 6, ao: 0.6, aoR: 3 });
  b.strich([[x1 - 6, y1 + 2, 1], [x1 + 6, y1 - 2, 1]], ROT);
}

/** Zotteliges Fell über dem Sitzstamm. */
function fell(b: Bau, x: number, y: number, w: number, h: number): void {
  b.form(kurve([[x - w, y, 1], [x - w * 0.4, y - 5], [x + w * 0.5, y - 5], [x + w, y, 1], [x + w * 0.9, y + h], [x + w * 0.2, y + h * 1.15], [x - w * 0.8, y + h * 0.9]]), { f: hex('#5b4634'), rund: 6, ao: 0.6, aoR: 4 });
  for (let i = 0; i < 46; i++) {
    const u = hash2(i, 3) * 2 - 1, v = i / 46, X = x + u * w * 0.95, Y = y - 4 + v * h;
    b.strich([[X, Y, 1.6], [X + u * 2, Y + 6, 1.3], [X + u * 3 + 1, Y + 11, 0.3]], mix3(hex('#4a3628'), hex('#a58460'), hash2(i, 5)));
  }
}

export function trommeln(): Ebenen {
  const b = new Bau(290, 190, 16);
  b.form(glied([[52, -14, 14], [92, -15, 15], [132, -13, 13.5]]), { f: (X, Y) => maserung(7)(Y, X), rund: 11, ao: 0.6, aoR: 6, win: 0 });
  b.form(oval(131, -13, 6, 13.5), { f: (X, Y) => mix3(hex('#a57a4c'), hex('#5c3e28'), 0.5 + 0.5 * Math.sin(Math.hypot(X - 131, (Y + 13) * 0.5) * 2.4)), rund: 3, ao: 0.3 });
  fell(b, 90, -26, 27, 24);
  trommel(b, -52, 4, 60, 108, 21, ROT);
  schlaegel(b, [-88, -128], [-40, -117], 31);
  schlaegel(b, [-6, -134], [-48, -112], 32);
  trommel(b, 26, 8, 27, 52, 24, SCHWARZ);
  trommel(b, -122, 8, 21, 38, 27, OCKER);
  for (let i = 0; i < 4; i++) {
    const x = -96 + i * 28;
    b.strich([[x, -96 + Math.abs(i - 1.5) * -3, 0.8], [x + 1, -80, 0.8]], SEIL);
    b.form(glied([[x + 1, -81, 1.2], [x + 2, -70, 3.4], [x + 4, -57, 0.4]]), { f: (_x, Y) => mix3(CREME, SCHWARZ, glatt(-69, -64, Y)), rund: 2, ao: 0.4, aoR: 2 });
  }
  return b.fertig();
}
