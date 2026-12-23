// Händler: ruhige Gestalt im Reisemantel mit Kapuze und Umhängetasche, Deckenrolle auf dem Rücken. Im Stand atmet er und wiegt den Beutel in der Hand.
import { Blatt, fbm, glied, hex, klemme, kurve, mix3, type Ebenen, type Gl, type Pt, type Stueck } from '../../core';
import { fertig, GOLD, GOLD_D, GOLD_H, inUnits, lage, LEDER, LEDER_D, stoff, stueck, type P2 } from './common';
import { Glut } from './glow';

const TAU = Math.PI * 2, MANTEL = hex('#3f8683'), MANTEL_D = hex('#1a4244'), KRAGEN = hex('#c79a4e'), KRAGEN_D = hex('#6f4a24'), HAUT = hex('#eab590'), BART = hex('#cfc6b8');
const tuch = (s = 1, seed = 5) => stoff(MANTEL, MANTEL_D, 9 * s, seed);

/** Haltung eines Bilds: Atem hebt Schultern und Kopf, der Saum schwingt nach, die Hand wiegt. */
interface Haltung { atem: number; schwung: number; nick: number; hand: number }
function haltung(t: number): Haltung {
  return { atem: Math.sin(TAU * t), schwung: Math.sin(TAU * t - 1), nick: 0.045 * Math.sin(TAU * t - 0.6), hand: Math.max(0, Math.sin(TAU * (t * 2 - 0.1))) ** 2 * 2.6 * (t < 0.55 ? 1 : 0.25) };
}

/** Verschiebt Punkte mit Atem (oben) und Schwung (Saum). */
function mit(h: Haltung) {
  const f = (x: number, y: number): P2 => { const oben = klemme((-y - 30) / 50), unten = klemme((y + 34) / 34); return [x + h.schwung * 0.9 * unten + h.atem * 0.25 * oben, y - h.atem * 0.75 * oben]; };
  return { pt: (l: Pt[]) => l.map(([x, y, e]) => [...f(x, y), e] as Pt), gl: (l: Gl[]) => l.map(([x, y, b]) => [...f(x, y), b] as Gl) };
}
type Mit = ReturnType<typeof mit>;

function stiefel(b: Blatt, x: number, lk: number): void {
  b.form(kurve([[x - 4, 0.6, 1], [x - 4, -12], [x + 3.4, -12], [x + 4.4, -6], [x + 9.6, -3], [x + 10.6, 0.6, 1]]), { f: stoff(hex('#5a3a28'), hex('#2a1a14'), 5, 3), rund: 2.6, lk, ao: 0.4, aoR: 2, win: 0.3 });
}

/** Deckenrolle und Pfannenstiel hinter der Schulter. */
function gepaeck(b: Blatt, m: Mit): void {
  b.form(glied(m.gl([[-14.6, -48, 6.4], [-15.6, -62, 6.8], [-13.4, -76, 6.2]])), { f: stoff(hex('#a8703c'), hex('#5a3820'), 7, 9), rund: 5, lk: 0.9, win: 1.5 });
  for (const y of [-52, -70]) b.strich(m.gl([[-21.4, y, 1], [-15, y + 1.6, 1.1], [-8, y, 1]]), LEDER_D, { ao: 0.4, aoR: 1 });
  b.form(glied(m.gl([[-19, -79.6, 3.2], [-9, -82, 3.4]])), { f: stoff(hex('#7c3f34'), hex('#45241f'), 5, 2), rund: 2.6, ao: 0.5, aoR: 2 });
}

function mantel(b: Blatt, m: Mit): void {
  b.form(kurve(m.pt([[-7, -82], [6, -83], [11, -74], [11.4, -60], [12, -44], [16.6, -22], [18.4, -8, 1], [9, -5.4], [-2, -7], [-12, -5], [-20, -8.6, 1], [-17, -26], [-12.6, -46], [-12, -62], [-11.4, -75]])), { f: tuch(), rund: 9, ao: 0.4, aoR: 4, win: (x) => 1.5 - x / 90 });
  const F: [Gl[], number][] = [[[[-5, -46, 0.8], [-9, -26, 2], [-13, -8, 2]], 1], [[[-1, -46, 0.7], [-3, -26, 1.7], [-5, -8, 1.8]], -1], [[[3, -46, 0.8], [3.4, -26, 1.9], [2.6, -8, 2]], 1], [[[7, -47, 0.7], [9.4, -26, 1.6], [10.4, -8, 1.7]], -1], [[[9.6, -46, 0.6], [13.4, -24, 1.4], [15.4, -9, 1.3]], 1], [[[-6, -76, 1], [-7, -62, 1.8], [-5, -50, 1]], -1]];
  for (const [p, k] of F) b.wulst(glied(m.gl(p)), k * 0.85, 1.7, k > 0 ? 0.16 : -0.26);
  // Offene Vorderkante mit Borte, darunter helles Untergewand
  b.form(kurve(m.pt([[7.6, -74, 1], [10.6, -62], [11.6, -44], [15.6, -22], [17.6, -8.2, 1], [12.4, -6.6, 1], [10.6, -22], [7.6, -46], [6.4, -60]])), { f: stoff(hex('#d9c493'), hex('#8c7148'), 6, 4), rund: 3, ao: 0, nur: true, lk: 0.9 });
  b.strich(m.gl([[6.6, -74, 0.8], [6.4, -60, 0.9], [7.8, -46, 0.9], [10.6, -22, 1], [12.4, -6.8, 1]]), KRAGEN, { glanz: 0.5, ao: 0.4, aoR: 1 });
  b.strich(m.gl([[-19, -10, 1.1], [-12, -6.8, 1.1], [-2, -8.6, 1.1], [9, -7, 1.1], [12, -7.8, 1.1]]), mix3(KRAGEN, KRAGEN_D, 0.25), { glanz: 0.4 });
}

/** Umhängetasche mit Klappe und Schnalle an der nahen Hüfte. */
function tasche(b: Blatt, m: Mit): void {
  b.strich(m.gl([[7.4, -79, 1.3], [1, -64, 1.5], [-7, -46, 1.5]]), LEDER, { ao: 0.5, aoR: 1.6 });
  const leder = stoff(hex('#96602f'), hex('#4c2c18'), 6, 7);
  b.form(kurve(m.pt([[-17, -46, 1], [0.6, -47, 1], [2, -36], [0.4, -28.4], [-8, -26.6], [-16.6, -28.6], [-18.6, -37]])), { f: leder, rund: 3.4, ao: 0.7, aoR: 3, win: 0.2 });
  b.form(kurve(m.pt([[-17.6, -47, 1], [1.2, -48, 1], [1.8, -40], [-7.4, -33.4], [-18, -39.4]])), { f: (x, y) => mix3(leder(x, y), hex('#c98f52'), 0.3), rund: 2.6, ao: 0.6, aoR: 1.6, win: 0.1 });
  b.strich(m.gl([[-7.6, -37, 1.9], [-7.5, -34.6, 1.7]]), GOLD, { glanz: 1, ao: 0.5, aoR: 1 });
  for (let i = 0; i < 7; i++) b.strich(m.gl([[-15.6 + i * 2.4, -41 + 5.4 * Math.sin(((i + 0.6) / 7) * Math.PI) - 1, 0.28], [-14.6 + i * 2.4, -40.8 + 5.4 * Math.sin(((i + 1) / 7) * Math.PI) - 1, 0.28]]), hex('#e3bd84'));
}

/** Kopf im Halbprofil mit grauem Bart, darüber die Kapuze mit müdem Zipfel. */
function kopf(b: Blatt, h: Haltung, m: Mit): void {
  const l = lage(2.6 + h.atem * 0.25, -88 - h.atem * 0.75, h.nick + 0.03);
  b.form(kurve(m.pt([[-12, -79], [-6, -84], [6, -84.6], [11.6, -78], [13, -70.6], [6, -67.4], [-3, -66.4], [-11, -68.4], [-15, -73]])), { f: tuch(0.8, 9), rund: 5, ao: 0.6, aoR: 3, win: 0.3 });
  for (const p of [[[-7, -81, 0.6], [-10, -70, 1.4]], [[-1, -82, 0.6], [-2, -68.6, 1.3]], [[6, -81, 0.6], [8, -70, 1.2]]] as Gl[][]) b.wulst(glied(m.gl(p)), -0.8, 1.3, -0.22);
  b.strich(m.gl([[-14.4, -72.4, 1], [-10.6, -68, 1.1], [-3, -66.2, 1.1], [6, -67.2, 1.1], [12.6, -70.4, 1]]), KRAGEN, { glanz: 0.5, ao: 0.4, aoR: 1 });
  b.form(kurve(l.pt([[-3, -7], [3.6, -7], [6, -2], [5, 6], [0, 8], [-5, 4]])), { f: hex('#241818'), rund: 3, lk: 0.5 });
  b.form(kurve(l.pt([[-1.6, -5.4], [3.4, -5.6], [5.2, -3], [5.2, -1.4], [7.4, 1, 1], [5.8, 1.8], [5.8, 3.4], [4, 5.6], [-1, 5.4], [-3, 0]])), { f: (x, y) => mix3(HAUT, hex('#8e5442'), klemme(0.55 - (x - 2) / 9 + (y + 90) / 40)), rund: 2.8, ao: 0.2, aoR: 1 });
  b.strich(l.gl([[2.2, -2.7, 0.5], [4.9, -2.5, 0.7]]), hex('#8f8478')).strich(l.gl([[3.5, -1.1, 0.5], [4.4, -1.1, 0.45]]), hex('#1c1214')).strich(l.gl([[2, 1, 0.8], [3.4, 1.6, 0.6]]), hex('#d8806a'), { a: 0.5 });
  b.form(kurve(l.pt([[-1.6, 1.6], [1.6, 3], [4.4, 2.4], [6.6, 2.9], [6.4, 5.4], [5.4, 9.6], [3, 13.6, 1], [0.6, 9.8], [-1.6, 6]])), { f: (x, y) => mix3(BART, hex('#7d7267'), klemme(fbm(x / 1.2, y / 4, 2, 3) * 1.6 - 0.4)), rund: 2.2, ao: 0.3, aoR: 1, win: 1.5 });
  b.form(kurve(l.pt([[8, -5.4], [5.6, -10.6], [-0.6, -14.6], [-7, -13.6], [-11.6, -8.6], [-13.6, -1, 1], [-11, 4], [-7.4, 9], [-2, 10.4], [1.2, 7.4], [-0.4, 3], [0, -2.6], [3.4, -5.6]])), { f: tuch(0.8, 12), rund: 5, ao: 0.6, aoR: 2.4, win: 1.9 });
  b.wulst(glied(l.gl([[-1, -11.6, 0.7], [-6, -5, 1.4], [-5, 5, 1.2]])), -0.9, 1.4, -0.24).wulst(glied(l.gl([[3, -10, 0.8], [-1.4, -5, 1.1], [-2, 2, 1], [-0.6, 7, 0.8]])), 0.9, 1.2, 0.2);
  b.strich(l.gl([[7.6, -5.4, 0.8], [3.2, -5.4, 0.9], [-0.2, -2.4, 0.9], [-0.6, 3, 0.9], [1, 7.4, 0.8]]), KRAGEN, { glanz: 0.5, ao: 0.4, aoR: 1 });
}

/** Naher Arm mit weitem Ärmel; auf der offenen Hand liegt ein praller Geldbeutel. */
function arm(b: Blatt, h: Haltung, m: Mit): P2 {
  const hx = 17.6, hy = -53.6 - h.hand;
  b.form(glied([...m.gl([[-4.6, -74, 5.4], [-6.4, -63, 5.6]]), [-3, -55.6 - h.hand * 0.2, 5.4], [6, -52.8 - h.hand * 0.7, 5.6], [11.4, -53 - h.hand, 5.2]]), { f: tuch(0.8, 7), rund: 4, ao: 0.7, aoR: 2.6, win: 0.7 });
  b.wulst(glied([[-5, -64, 0.6], [-1, -58.6, 1.3], [5, -56.6 - h.hand * 0.6, 0.8]]), -1, 1.2, -0.28);
  b.strich([[12.2, -57.6 - h.hand, 1.1], [13.4, -53 - h.hand, 1.2], [12, -48.2 - h.hand, 1.1]], KRAGEN, { glanz: 0.5, ao: 0.4, aoR: 1 });
  b.form(glied([[13.6, -52.6 - h.hand, 2.6], [hx, hy + 1.8, 2.4], [hx + 5, hy + 1.2, 1.5]]), { f: HAUT, rund: 1.8, ao: 0.4, aoR: 1 });
  const l = lage(hx + 2.6, hy + 0.6, 0.06 - h.hand * 0.02);
  b.form(kurve(l.pt([[-4.8, -1.4], [-4, 0.4], [4, 0.6], [5, -1.8], [3.6, -5.4], [1.6, -7.4, 1], [-1.4, -7.4, 1], [-3.6, -5.2]])), { f: stoff(hex('#a4662f'), hex('#55301a'), 4, 6), rund: 2.6, ao: 0.6, aoR: 1.4 });
  b.form(kurve(l.pt([[-1.4, -7.2, 1], [-3.4, -10, 1], [0, -9.4], [3.6, -10.2, 1], [1.6, -7.2, 1]])), { f: hex('#b87a3e'), rund: 1.2, ao: 0.3, aoR: 0.8 });
  b.strich(l.gl([[-1.9, -7.3, 0.6], [2, -7.3, 0.6]]), GOLD, { glanz: 1, ao: 0.4, aoR: 0.8 }).strich(l.gl([[0, -3.2, 1.5], [0.1, -3.2, 1.5]]), mix3(GOLD, GOLD_H, 0.4), { glanz: 1, ao: 0.4, aoR: 0.8 });
  b.form(glied([[hx + 3, hy + 1.8, 1.3], [hx + 7.4, hy + 0.4, 1], [hx + 8.4, hy - 1.6, 0.7]]), { f: HAUT, rund: 1, ao: 0.3, aoR: 0.8 });
  return l.p(0, -4);
}

function haendler(i: number, n: number): Ebenen {
  const b = new Blatt(76, 116, 6, -34, -109), h = haltung(i / n), m = mit(h);
  gepaeck(b, m);
  stiefel(b, 4.4, 0.6);
  stiefel(b, -7.4, 1);
  mantel(b, m);
  b.strich(m.gl([[-12.4, -50, 1.7], [0, -48, 1.8], [11.6, -50.6, 1.7]]), LEDER_D, { ao: 0.5, aoR: 1.4 }).strich(m.gl([[6, -48.6, 2], [6.6, -48.6, 2]]), GOLD_D, { glanz: 1 });
  tasche(b, m);
  kopf(b, h, m);
  const beutel = arm(b, h, m), e = fertig(b);
  new Glut(e).stern(beutel[0], beutel[1], 5, 0.7 * Math.min(1, h.hand / 2.4));
  return e;
}

export const haendlerfigur: Stueck = stueck('truppen/haendler', { idle: { frames: 16, fps: 6, male: haendler, punkte: (i, n) => inUnits({ hand: [20, -54 - haltung(i / n).hand] }) } });
