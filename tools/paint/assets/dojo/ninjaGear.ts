// Ausrüstung des Ninjas: Scheide mit Riemen auf dem Rücken, Griff über der Schulter und das blanke Katana.
import { type Blatt, glied, hex, kurve, type Pt } from '../../core';
import { GOLD, stoff } from '../folk/cloth';
import { F, G, kreuz, type Abb, type Gerippe, type P2 } from '../folk/pose';
import { stielkreuz } from '../folk/workTools';
import { LACK, STAHL } from './ninjaTones';

/** Achse der Scheide: Mitte des Rückens ist die Auflage, die Jacke deckt ihre Vorderkante. Je tiefer er sich beugt, desto steiler bleibt sie: Der Griff steht hinter dem Kopf frei, das untere Ende verschwindet hinter der Hüfte. Ursprung = Mund der Scheide, -y zum Griff. */
export function rueckenkreuz(g: Gerippe): Abb {
  const a = g.rumpf(330, 262), u = g.rumpf(330, 520), w = (Math.atan2(a[0] - u[0], u[1] - a[1]) * 180) / Math.PI, win = w + 3 - Math.max(0, w - 12) * 0.42;
  return kreuz(kreuz(g.rumpf(333, 400), win)(0, -138), win);
}
const bogen = (v: number) => -((v / 400) ** 2) * 14;

export function scheide(b: Blatt, g: Gerippe): void {
  const A = rueckenkreuz(g), f = stoff(LACK, 30, 4, A(0, 0));
  b.form(glied(G([[0, -4, 17], [bogen(140), 140, 16], [bogen(280), 280, 15], [bogen(396), 396, 13]], A)), { f, rund: 13, ao: 0.5, glanz: 0.8 });
  b.strich(G([[8, 10, 3], [8 + bogen(200), 200, 3], [6 + bogen(380), 380, 2]], A), hex('#7c86b4'), { glanz: 1 });
  for (const v of [6, 392]) b.strich(G([[-16 + bogen(v), v, 8], [16 + bogen(v), v, 8]], A), GOLD, { glanz: 0.9, ao: 0.4, aoR: 5 });
}

/** Riemen: um die Scheide geschlungen, über die Schulter und quer über die Brust bis zur Schärpe. */
export function tragriemen(b: Blatt, g: Gerippe): void {
  const A = rueckenkreuz(g), f = hex('#a07c50'), [x, y] = A(10, 44);
  b.form(glied([...G([[-19, 58, 8], [0, 50, 9]], A), [x, y, 9], ...G([[372, 292, 9], [436, 378, 10], [512, 476, 9]], g.rumpf)]), { f, rund: 6, ao: 0.4, aoR: 7 });
  b.strich(G([[-18, 82, 6], [16, 76, 6]], A), f, { ao: 0.35, aoR: 5 });
}

/** Griff und Stichblatt über der nahen Schulter. */
export function griffstueck(b: Blatt, g: Gerippe): void {
  const A = rueckenkreuz(g);
  b.form(glied(G([[0, -18, 14], [3, -80, 13], [8, -142, 14]], A)), { f: hex('#2a3052'), rund: 10, ao: 0.5 });
  for (let i = 0; i < 5; i++) { const y = -30 - i * 23; b.strich(G([[-10, y, 4.6], [2, y - 8, 5], [13, y - 16, 4.6]], A), hex('#ccd2e2')); }
  b.strich(G([[-6, -146, 9], [20, -148, 9]], A), GOLD, { glanz: 0.9 });
  b.form(glied(G([[-33, -8, 9], [0, -11, 10], [33, -8, 9]], A)), { f: GOLD, rund: 8, ao: 0.5, glanz: 1 });
}

/** Blankes Katana ab der Hand; Länge wie das Schwert des Kriegers. */
const LANG = 392;
const krumm = (v: number) => -((v / LANG) ** 2) * 34;
export function katana(b: Blatt, h: P2, w: number): void {
  const A = stielkreuz(h, w), win = ((90 - w) * Math.PI) / 180, vorn = [0, 0.3, 0.6, 0.94].map((q): Pt => [13 + krumm(q * LANG), -34 - q * LANG]), hinten = [0.88, 0.6, 0.3, 0].map((q): Pt => [-11 + krumm(q * LANG), -34 - q * LANG]);
  b.form(kurve(F([...vorn, [-8 + krumm(LANG), -44 - LANG, 1], ...hinten], A)), { f: stoff(STAHL, 40, 3, h), rund: 9, ao: 0.4, aoR: 8, glanz: 1.1, win });
  b.strich(G([[9, -46, 3.6], [9 + krumm(LANG * 0.5), -34 - LANG * 0.5, 3.6], [6 + krumm(LANG * 0.94), -34 - LANG * 0.92, 2]], A), hex('#fbfdff'), { glanz: 1.2 });
  b.form(glied(G([[0, 104, 12], [0, -26, 11]], A)), { f: hex('#2a3052'), rund: 9, ao: 0.4 });
  for (const y of [90, 64, 38, 12]) b.strich(G([[-9, y, 4], [9, y - 13, 4]], A), hex('#ccd2e2'));
  b.form(glied(G([[-29, -31, 8], [0, -34, 9], [29, -31, 8]], A)), { f: GOLD, rund: 7, ao: 0.45, glanz: 1 });
}
