// Bauwerke des Einsiedlers im Osten-Stil: geschwungene Schieferdächer, Papierfenster, rote Laternen (Dojo) und das rote Tor vor dem Schrein.
import { glied, hash2, hex, klemme, kurve, mix3, type Gl, type RGB } from '../../core';
import { fussgras } from '../shared/build/greenery';
import { wand } from '../shared/build/masonry';
import { FENSTERLICHT, GOLD, STUFEN, stimme, type Stoff, type Ton } from '../shared/build/materials';
import { decke, type Dachform } from '../shared/build/roofs';
import { Bau } from '../shared/build/sheet';
import { balken, bohlenwand } from '../shared/build/timber';
import { lage, oval, type P2 } from './common';

const ZIEGEL: Stoff = { ...STUFEN[4], dach: { g: hex('#4a5c78'), d: hex('#28344c'), h: hex('#8096b4') }, moosig: 0.12 };
const DUNKELHOLZ: Ton = { g: hex('#5a4030'), d: hex('#2c1e17'), h: hex('#83603f') }, PUTZ: Ton = { g: hex('#cbbb98'), d: hex('#8d7b5e'), h: hex('#e6d9ba') }, ROT: Ton = { g: hex('#c03a2a'), d: hex('#701a1c'), h: hex('#ea6a46') };

interface Schwung { y0: number; y1: number; b0: number; b1: number; hub: number }

/** Fußwalmdach: steiler First, flache Traufe, Ecken nach oben gezogen. */
function schwungdach({ y0, y1, b0, b1, hub }: Schwung): Dachform {
  return { ort: (u, v) => [u * (b0 + (b1 - b0) * v ** 1.35), y0 + (y1 - y0) * v ** 0.78 - hub * Math.abs(u) ** 4 * v ** 2], neig: [0, -0.42], hoch: Math.hypot(y1 - y0, b1 - b0), breit: b1 * 2 };
}

/** Dach mit Firstbalken, Graten, Ziegelköpfen an der Traufe und goldenen Enden. */
function dach(b: Bau, o: Schwung, seed: number): void {
  const d = schwungdach(o), reihe = (v: number, dick: number, n = 16): Gl[] => Array.from({ length: n + 1 }, (_x, i) => [...d.ort(-1 + (2 * i) / n, v), dick] as Gl);
  b.form(glied(reihe(1, 3).map(([x, y, w]): Gl => [x * 0.97, y + 3.4, w])), { f: stimme(DUNKELHOLZ, -0.6), rund: 1.8, ao: 0.5, aoR: 3 });
  decke(b, d, ZIEGEL, seed);
  const n = Math.round(o.b1 / 4.4);
  for (let i = 0; i <= n; i++) { const [x, y] = d.ort(-1 + (2 * i) / n, 1); b.form(oval(x, y + 0.6, 2.1, 2.1, 0, 14), { f: stimme(ZIEGEL.dach, 0.6), rund: 1.2, ao: 0.5, aoR: 1.4, glanz: 0.4 }); }
  for (const s of [-1, 1]) {
    b.form(glied([0, 0.25, 0.5, 0.75, 1].map((v): Gl => [...d.ort(s, v), 2.6])), { f: stimme(ZIEGEL.dach, 0.15), rund: 2, ao: 0.6, aoR: 3, glanz: 0.4 });
    const [x, y] = d.ort(s, 1);
    b.form(kurve([[x - s * 4, y + 2.6, 1], [x + s * 3, y + 1], [x + s * 8, y - 6, 1], [x + s * 2, y - 4], [x - s * 4, y - 2.6, 1]]), { f: stimme(GOLD, 0), rund: 1.6, ao: 0.5, aoR: 1.6, glanz: 0.9 });
  }
  b.form(glied(reihe(0, 4.2, 6)), { f: stimme(ZIEGEL.dach, -0.3), rund: 3, ao: 0.5, aoR: 4, glanz: 0.3, win: 0 });
  b.strich(reihe(0, 1, 6).map(([x, y, w]): Gl => [x, y - 2, w]), stimme(ZIEGEL.dach, 1), { glanz: 0.5 });
  for (const s of [-1, 1]) b.form(kurve([[s * (o.b0 - 5), o.y0 + 5, 1], [s * (o.b0 + 6), o.y0 + 5, 1], [s * (o.b0 + 7), o.y0 - 5], [s * (o.b0 + 3), o.y0 - 13, 1], [s * (o.b0 + 1), o.y0 - 5], [s * (o.b0 - 5), o.y0 - 4, 1]]), { f: stimme(GOLD, 0.1), rund: 2, ao: 0.5, aoR: 2, glanz: 0.9 });
}

/** Papierfenster mit Gitter, von innen warm beleuchtet. */
function shoji(b: Bau, x0: number, x1: number, oben: number, unten: number, name: string): void {
  const m = (x0 + x1) / 2, h = unten - oben, n = Math.round((x1 - x0) / 11), r = Math.round(h / 13);
  b.form([[x0 - 2.4, unten + 2.4], [x1 + 2.4, unten + 2.4], [x1 + 2.4, oben - 2.4], [x0 - 2.4, oben - 2.4]], { f: stimme(DUNKELHOLZ, 0), rund: 1.6, ao: 0.6, aoR: 2.4 });
  b.form([[x0, unten], [x1, unten], [x1, oben], [x0, oben]], { f: hex('#cdb88c'), rund: 1, ao: 0, lk: 0.8 });
  b.leuchte((x, y) => { const k = 0.3 + 0.5 * klemme(1 - Math.hypot((x - m) / (x1 - x0), (y - unten + h * 0.4) / h) * 1.3) + 0.06 * hash2(Math.floor(x / 11), Math.floor(y / 13)); return [FENSTERLICHT[0] * k, FENSTERLICHT[1] * k * 1.06, FENSTERLICHT[2] * k * 1.3]; });
  for (let i = 1; i < n; i++) b.strich([[x0 + ((x1 - x0) * i) / n, oben, 0.8], [x0 + ((x1 - x0) * i) / n, unten, 0.8]], DUNKELHOLZ.d);
  for (let i = 1; i < r; i++) b.strich([[x0, oben + (h * i) / r, 0.7], [x1, oben + (h * i) / r, 0.7]], DUNKELHOLZ.d);
  b.licht(m, unten - h * 0.45, 58, 0.4, name);
}

/** Rote Papierlaterne an der Schnur. */
function lampion(b: Bau, x: number, y: number, s: number, name: string): void {
  b.strich([[x, y - 16 * s, 0.6], [x, y - 7 * s, 0.6]], DUNKELHOLZ.d);
  b.form(kurve([[x - 3 * s, y - 7 * s, 1], [x - 7 * s, y - 3 * s], [x - 7 * s, y + 3 * s], [x - 3 * s, y + 7 * s, 1], [x + 3 * s, y + 7 * s, 1], [x + 7 * s, y + 3 * s], [x + 7 * s, y - 3 * s], [x + 3 * s, y - 7 * s, 1]]), { f: stimme(ROT, 0.2), rund: 4 * s, ao: 0.5, aoR: 2 });
  b.leuchte((u, v) => { const k = 0.25 + 0.7 * klemme(1 - Math.hypot(u - x, v - y) / (8 * s)); return [k, 0.4 * k, 0.16 * k]; });
  for (const v of [-7, 7]) b.form(glied([[x - 3 * s, y + v * s, 1.1 * s], [x + 3 * s, y + v * s, 1.1 * s]]), { f: GOLD.g, rund: 0.8, glanz: 0.9, ao: 0.3, aoR: 1 });
  b.strich([[x, y + 8 * s, 0.9], [x, y + 13 * s, 0.5]], ROT.d);
  b.licht(x, y, 40 * s, 0.6, name, [1, 0.45, 0.2]);
}

/** Pfosten und Balkenlage der Front über hellem Putz. */
function front(b: Bau, x: number, oben: number, unten: number, pfosten: number[]): void {
  b.form([[-x, unten], [x, unten], [x, oben], [-x, oben]], { f: (u, v) => stimme(PUTZ, -0.5 * klemme((oben + 26 - v) / 26) + 0.3 * Math.sin(u * 0.13 + v * 0.05)), rund: 2, win: 0 });
  b.dunkle([[-x, oben], [x, oben], [x, oben + 12], [-x, oben + 12]], 0.5, 6);
  for (const [i, p] of pfosten.entries()) balken(b, [p, unten], [p, oben], 3.4, 20 + i, { ton: DUNKELHOLZ });
  for (const y of [oben + 5, unten - 3]) balken(b, [-x - 3, y], [x + 3, y], 3, Math.round(y + 200), { ton: DUNKELHOLZ });
}

/** Schiebetür mit rotem Vorhang, darauf das weiße Schwertzeichen. */
function eingang(b: Bau, w: number, unten: number, h: number, tuch: boolean): void {
  b.form([[-w - 3, unten], [w + 3, unten], [w + 3, unten - h - 3], [-w - 3, unten - h - 3]], { f: stimme(DUNKELHOLZ, 0.2), rund: 2, ao: 0.6, aoR: 3 });
  bohlenwand(b, { x0: -w, x1: w, oben: unten - h, unten, seed: 31, ton: { ...DUNKELHOLZ, h: DUNKELHOLZ.g }, breite: 5 });
  b.strich([[0, unten, 0.8], [0, unten - h, 0.8]], hex('#120c0a'));
  for (const s of [-1, 1]) b.form(oval(s * 3.6, unten - h * 0.42, 1.8, 1.8, 0, 14), { f: GOLD.g, rund: 1, glanz: 0.9, ao: 0.5, aoR: 1 });
  if (!tuch) return;
  const y = unten - h, bahn = (2 * w) / 3;
  for (let i = 0; i < 3; i++) { const x = -w + i * bahn; b.form(kurve([[x + 0.4, y, 1], [x + bahn - 0.4, y, 1], [x + bahn - 0.6, y + 16], [x + bahn - 1, y + 24 + (i % 2), 1], [x + bahn / 2, y + 25.4], [x + 1, y + 24, 1], [x + 0.6, y + 14]]), { f: (u, v) => stimme(ROT, 0.3 - (v - y) / 26 + 0.4 * Math.sin((u - x) * 0.9)), rund: 1.6, ao: 0.5, aoR: 2, win: 1.57 }); }
  const zeichen: RGB = hex('#f6ead2'), l = lage(0, y + 12, 0);
  for (const s of [-1, 1]) b.strich(lage(0, y + 12, s * 0.75).gl([[0, -9, 0.4], [0, 5, 1], [0, 9, 0.9]]), zeichen).strich(lage(...l.p(0, 0), s * 0.75).gl([[-2.6, 5, 0.7], [2.6, 5, 0.7]]), zeichen);
}

export function dojo(): Bau {
  const b = new Bau(296, 216, 10, 3), S = STUFEN[2];
  wand(b, { x0: -122, x1: 122, oben: -14, stoff: S, seed: 4, reihe: 8, ecken: true });
  b.form([[-126, -11], [126, -11], [124, -16], [-124, -16]], { f: stimme(S.mauer, 0.5), rund: 1.8, ao: 0.6, aoR: 3 });
  front(b, 100, -108, -15, [-100, -36, 36, 100]);
  shoji(b, -88, -46, -88, -24, 'fenster1');
  shoji(b, 46, 88, -88, -24, 'fenster2');
  eingang(b, 25, -16, 76, true);
  for (const [y, w] of [[-9, 34], [-1, 40]]) b.form([[-w, y + 6], [w, y + 6], [w - 2, y - 2], [-w + 2, y - 2]], { f: stimme(S.mauer, 0.45), rund: 1.6, ao: 0.6, aoR: 3 });
  front(b, 62, -164, -138, [-62, -22, 22, 62]);
  shoji(b, -54, -28, -158, -144, 'fenster3');
  shoji(b, 28, 54, -158, -144, 'fenster4');
  dach(b, { y0: -146, y1: -102, b0: 74, b1: 134, hub: 11 }, 7);
  schild(b, 0, -148);
  dach(b, { y0: -198, y1: -160, b0: 48, b1: 92, hub: 10 }, 11);
  for (const s of [-1, 1]) lampion(b, s * 116, -82, 1, s < 0 ? 'laterne1' : 'laterne2');
  uebungspfahl(b, -132);
  fussgras(b, -142, -100, 14, 3);
  fussgras(b, 96, 140, 16, 5);
  return b;
}

/** Schrifttafel mit gekreuzten Klingen über dem Eingang. */
function schild(b: Bau, x: number, y: number): void {
  b.form([[x - 20, y + 9], [x + 20, y + 9], [x + 20, y - 9], [x - 20, y - 9]], { f: stimme(GOLD, -0.2), rund: 1.8, ao: 0.7, aoR: 3, glanz: 0.7 });
  b.form([[x - 17.6, y + 6.8], [x + 17.6, y + 6.8], [x + 17.6, y - 6.8], [x - 17.6, y - 6.8]], { f: hex('#1e1a20'), rund: 1, flach: -0.6 });
  for (const s of [-1, 1]) b.strich(lage(x, y, s * 1.12).gl([[0, -13, 0.4], [1.2, -3, 1.1], [0, 7, 1.1]]), hex('#dfe5ea'), { glanz: 0.9 }).strich(lage(x, y, s * 1.12).gl([[0, 8, 1.2], [0, 13, 1.1]]), ROT.g);
}

/** Strohpfahl zum Üben. */
function uebungspfahl(b: Bau, x: number): void {
  balken(b, [x, 5], [x, -52], 3.2, 91);
  balken(b, [x - 11, -38], [x + 11, -39], 2.2, 92);
  const stroh = (n: number, y: number, hoch: number, breit: number) => { for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n) * 2 - 1, q = u * breit; b.strich([[x + q * 0.7, y - hoch, 1.2], [x + q, y - hoch * 0.45, 1.6], [x + q * 1.15 + (hash2(i, 6) - 0.5) * 3, y + hash2(i, 5) * 3, 0.4]], mix3(hex('#d0ab62'), hex('#7a5a30'), hash2(i, 4)), { rund: 1.2, ao: 0.4, aoR: 1.4 }); } };
  stroh(15, -14, 30, 8);
  stroh(9, -46, 14, 5.4);
  for (const y of [-38, -27, -46]) b.strich([[x - 7, y - 0.6, 1], [x, y + 0.8, 1.2], [x + 7, y - 0.6, 1]], ROT.g, { ao: 0.5, aoR: 1.2 });
}

/** Rotes Tor: zwei schräge Pfosten auf schwarzen Füßen, geschwungener Doppelbalken. */
function torii(b: Bau): void {
  const lack = (t: Ton, s: number) => (x: number, y: number): RGB => stimme(t, 0.45 * Math.sin(x * 0.5 + s) + 0.3 * Math.sin(y * 0.09 + s));
  for (const s of [-1, 1]) {
    b.form(glied([[s * 118, 3, 5.6], [s * 114, -70, 5.2], [s * 110, -150, 4.8]]), { f: lack(ROT, s), rund: 4.4, win: 1.57, glanz: 0.35 });
    b.form(kurve([[s * 118 - 8, 5, 1], [s * 118 + 8, 5, 1], [s * 118 + 6.6, -13, 1], [s * 118 - 6.6, -13, 1]]), { f: hex('#2b2830'), rund: 3, ao: 0.5, aoR: 3, glanz: 0.4 });
  }
  b.form(glied([[-124, -132, 4], [0, -131, 4], [124, -132, 4]]), { f: lack(ROT, 2), rund: 3, ao: 0.6, aoR: 4, win: 0, glanz: 0.35 });
  b.form(kurve([[-128, -150, 1], [-60, -147], [0, -146], [60, -147], [128, -150, 1], [132, -160, 1], [60, -155], [0, -154], [-60, -155], [-132, -160, 1]]), { f: lack(ROT, 1), rund: 3, ao: 0.6, aoR: 4, win: 0, glanz: 0.35 });
  b.form(kurve([[-133, -159, 1], [-60, -154.6], [0, -153.6], [60, -154.6], [133, -159, 1], [138, -170, 1], [60, -162.6], [0, -161], [-60, -162.6], [-138, -170, 1]]), { f: (x, y) => stimme({ g: hex('#383440'), d: hex('#17151c'), h: hex('#6a6678') }, 0.4 * Math.sin(x * 0.11 + y)), rund: 3, ao: 0.6, aoR: 3, win: 0, glanz: 0.5 });
  b.form([[-9, -126], [9, -126], [9, -152], [-9, -152]], { f: stimme(ROT, -0.3), rund: 1.6, ao: 0.7, aoR: 3 });
  b.form([[-6.4, -128.6], [6.4, -128.6], [6.4, -149.4], [-6.4, -149.4]], { f: stimme(GOLD, 0.1), rund: 1.2, ao: 0.3, aoR: 1, glanz: 0.9 });
}

/** Strohseil mit weißen Zickzackbändern unter der Traufe. */
function strohseil(b: Bau, x: number, y: number): void {
  const am = (u: number): P2 => [u * x, y + 8 * (1 - u * u)];
  b.form(glied([-1, -0.5, 0, 0.5, 1].map((u): Gl => [...am(u), 2.6 + 1.6 * (1 - u * u)])), { f: hex('#c4a55e'), rund: 2.6, ao: 0.6, aoR: 3 });
  for (let i = 0; i < 17; i++) { const [u, v] = am(-0.96 + (i / 16) * 1.92); b.strich([[u - 1.4, v + 3.4, 0.5], [u + 1.4, v - 3.4, 0.5]], hex('#7d6334')); }
  for (const u of [-0.66, -0.24, 0.24, 0.66]) { const [p, q] = am(u); b.form([[p - 2.4, q + 2], [p + 2.4, q + 2], [p + 2.4, q + 7], [p + 5, q + 7], [p + 5, q + 13], [p + 1.6, q + 13], [p + 1.6, q + 18], [p - 2, q + 18], [p - 2, q + 11], [p - 0.6, q + 11], [p - 0.6, q + 6], [p - 2.4, q + 6]], { f: hex('#f4eedf'), rund: 1, ao: 0.4, aoR: 1.4 }); }
}

/** Steinlaterne mit Licht im Kopf. */
function steinlaterne(b: Bau, x: number, name: string): void {
  const t = STUFEN[2].mauer, st = (p: P2[], v: number) => b.form(kurve(p.map(([u, w]): [number, number, number] => [x + u, w, 1])), { f: (u, w) => stimme(t, v + 0.5 * Math.sin(u * 0.6 + w * 0.4)), rund: 2, ao: 0.6, aoR: 2.4 });
  st([[-9, 5], [9, 5], [7, -3], [-7, -3]], 0);
  st([[-3.6, -2], [3.6, -2], [3, -24], [-3, -24]], 0.1);
  st([[-8, -23], [8, -23], [6.6, -28], [-6.6, -28]], 0.4);
  st([[-6, -27], [6, -27], [6, -39], [-6, -39]], -0.1);
  b.form([[x - 3.6, -29], [x + 3.6, -29], [x + 3.6, -37], [x - 3.6, -37]], { f: hex('#5a3a1c'), rund: 1 });
  b.leuchte([1, 0.7, 0.32], 0.95);
  st([[-11, -38], [11, -38], [5, -45], [0, -48], [-5, -45]], 0.4);
  b.form(oval(x, -49, 2.4, 3, 0, 16), { f: stimme(t, 0.3), rund: 1.6, ao: 0.5, aoR: 1.4 });
  b.licht(x, -33, 40, 0.7, name);
}

export function schrein(): Bau {
  const b = new Bau(290, 180, 10, 3), S = STUFEN[2];
  torii(b);
  wand(b, { x0: -72, x1: 72, oben: -13, stoff: S, seed: 14, reihe: 7, ecken: true });
  b.form([[-76, -10], [76, -10], [74, -15], [-74, -15]], { f: stimme(S.mauer, 0.5), rund: 1.8, ao: 0.6, aoR: 3 });
  front(b, 54, -86, -14, [-54, -26, 26, 54]);
  shoji(b, -47, -32, -70, -26, 'fenster1');
  shoji(b, 32, 47, -70, -26, 'fenster2');
  eingang(b, 18, -15, 56, false);
  for (const [y, w] of [[-9, 26], [-1, 32]]) b.form([[-w, y + 6], [w, y + 6], [w - 2, y - 2], [-w + 2, y - 2]], { f: stimme(S.mauer, 0.45), rund: 1.6, ao: 0.6, aoR: 3 });
  strohseil(b, 50, -80);
  for (const s of [-1, 1]) balken(b, [s * 26, -112], [s * 44, -140], 2, 50 + s, { ton: { g: GOLD.g, d: GOLD.d, h: GOLD.h } });
  dach(b, { y0: -122, y1: -84, b0: 36, b1: 84, hub: 10 }, 5);
  steinlaterne(b, -90, 'laterne1');
  steinlaterne(b, 90, 'laterne2');
  fussgras(b, -136, -96, 14, 8);
  fussgras(b, 94, 136, 14, 9);
  return b;
}
