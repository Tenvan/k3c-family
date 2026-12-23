// Das Lager am Anfang des Königreichs: Feuerstelle mit Glut, dazu das Reisezelt, dazu eine kleine Hütte. Die Flammen selbst sind ein eigener Film.
// Das Feuer brennt genau am Fußpunkt (0, 0); links steht das Zelt, rechts die Hütte.
import { fbm, glatt, glied, hex, hash2, klemme, kurve, mix3, zufall, type Ebenen, type Gl, type Pt, type RGB, type Stueck } from '../../core';
import { feuerton } from '../shared/build/flames';
import { HOLZ, HOLZ_FRISCH, LEINEN, maserung, SEIL, SEIL_D, STEIN, stimme, STUFEN } from '../shared/build/materials';
import { decke, first, flaeche } from '../shared/build/roofs';
import { Bau } from '../shared/build/sheet';
import { fenster, tuer } from '../shared/build/openings';
import { balken, bohlenwand, seilbund } from '../shared/build/timber';
import { wand } from '../shared/build/masonry';

/** Anfang und Ende eines Scheits. */
type Strecke = [[number, number], [number, number]];

const RUSS = hex('#231a17');
/** Rotbraun gestrichenes Türholz, damit der Eingang aus der Bohlenwand tritt. */
const TUERROT = { g: hex('#6e3a2c'), d: hex('#3a1f19'), h: hex('#96573f') };
const KETTE = hex('#2a2726');

/** Kranz aus Feldsteinen; `vorn` malt die Hälfte vor dem Feuer. */
function steinkranz(b: Bau, vorn: boolean): void {
  const r = zufall(vorn ? 8 : 18), n = vorn ? 11 : 9;
  for (let i = 0; i < n; i++) {
    const w = (i + 0.5) / n, x = -37 + w * 74, s = 4.2 + r() * 2.6, y = vorn ? 1 + Math.sin(w * Math.PI) * 5 : -3 - Math.sin(w * Math.PI) * 4;
    b.form(kurve([[x - s * 1.1, y + 2], [x - s * 0.7, y - s * 0.9], [x + s * 0.5, y - s], [x + s * 1.1, y - s * 0.1], [x + s * 0.7, y + s * 0.6], [x - s * 0.4, y + s * 0.7]]), {
      f: (X, Y) => mix3(stimme(STEIN, (fbm(X / 4, Y / 4, 2, i) - 0.5) * 1.8 + (r() - 0.5) * 0.02), RUSS, vorn ? 0.12 : 0.45), rund: 2.6, ao: 0.5, aoR: 2.4,
    });
  }
}

/** Asche, verkohlte Scheite und das Glutbett. */
function glutbett(b: Bau): void {
  b.form(kurve([[-30, 0], [-22, -5], [0, -8], [22, -5], [30, 0], [16, 5], [-16, 5]]), { f: (x, y) => mix3(RUSS, hex('#6b625c'), klemme(fbm(x / 6, y / 4, 3, 2) * 1.5 - 0.35)), rund: 4, ao: 0.3 });
  b.leuchte((x, y) => { const k = klemme(fbm(x / 4, y / 2.6, 3, 6) * 2.5 - 0.95) * glatt(29, 8, Math.abs(x)); const f = feuerton(0.25 + 0.5 * k); return [f[0] * k, f[1] * k, f[2] * k]; });
  for (const [i, [a, e]] of ([[[-27, -1], [13, -13]], [[27, -1], [-12, -14]], [[-15, 2], [21, -5]], [[-7, 3], [2, -17]]] as Strecke[]).entries()) {
    const [ax, ay] = a, [ex, ey] = e, d = 4.4 - i * 0.3;
    b.form(glied([[ax, ay, d], [(ax + ex) / 2, (ay + ey) / 2 - 0.5, d * 0.95], [ex, ey, d * 0.72]]), { f: (x, y) => mix3(maserung(i * 5)(y, x), RUSS, 0.5 + 0.45 * glatt(0.2, 0.9, 1 - Math.abs(x) / 27)), rund: 3, ao: 0.5, aoR: 2.4, win: Math.atan2(ey - ay, ex - ax) });
    b.leuchte((x, y) => { const k = glatt(0.56, 0.72, fbm(x / 3 + i * 7, y / 2.4, 3, 9)) * glatt(25, 6, Math.abs(x)); const f = feuerton(0.3 + 0.35 * k); return [f[0] * k, f[1] * k, f[2] * k]; });
  }
}

/** Dreibein mit rußigem Kessel. */
function dreibein(b: Bau): void {
  balken(b, [10, -4], [2, -100], 1.6, 41, { lk: 0.75 });
  b.strich([[0, -90, 0.8], [0, -70, 0.8]], KETTE);
  b.strich([[-13, -56, 0.8], [-9, -68, 0.8], [0, -72, 0.8], [9, -68, 0.8], [13, -56, 0.8]], KETTE);
  b.form(kurve([[-15.5, -57], [0, -59.5], [15.5, -57], [17, -46], [10, -36], [-10, -36], [-17, -46]]), { f: (x, y) => mix3(hex('#34333a'), RUSS, glatt(-52, -36, y) * 0.8 + 0.2 * fbm(x / 5, y / 5, 2, 3)), rund: 7, glanz: 0.45, ao: 0.4, aoR: 3 });
  b.strich([[-16, -57.5, 1.5], [0, -59.5, 1.5], [16, -57.5, 1.5]], hex('#6a6764'), { glanz: 0.5 });
  balken(b, [-43, 5], [4, -102], 2.3, 42);
  balken(b, [43, 5], [-4, -103], 2.3, 43);
  seilbund(b, 0, -94, 5, 7);
}

/** Feuerstelle; das Feuer (eigener Film) steht vor den hinteren Steinen und zwischen den Scheiten. */
function feuerstelle(b: Bau): void {
  steinkranz(b, false);
  glutbett(b);
  dreibein(b);
  steinkranz(b, true);
  b.licht(0, -14, 74, 0.75, 'feuer');
}

/** Sitzstamm mit Decke. */
function sitzstamm(b: Bau, x: number): void {
  b.form(glied([[x - 27, -8, 8.4], [x, -8.6, 8.8], [x + 27, -7.8, 8.2]]), { f: (X, Y) => maserung(5)(Y, X), rund: 7, ao: 0.4, aoR: 4, win: 0 });
  b.form(kurve([[x - 34, -8], [x - 29, -16], [x - 24, -8], [x - 29, 0]]), { f: (X, Y) => stimme({ g: hex('#a57a4c'), d: hex('#6b4a2e'), h: hex('#cfa36c') }, Math.sin(Math.hypot(X - x + 29, (Y + 8) * 0.7) * 2.2) * 0.6), rund: 2, ao: 0.3, aoR: 1.5 });
  b.form(kurve([[x - 4, -18, 1], [x + 15, -18.5, 1], [x + 17, -4, 1], [x + 6, -2], [x - 5, -5, 1]]), { f: (_x, Y) => (Math.floor((Y + 20) / 4.4) % 2 ? hex('#7c3a30') : hex('#9a5a40')), rund: 4, ao: 0.4, aoR: 2 });
}

/** Leinwand mit Flecken, am Boden nass und grünlich. */
const leinwand = (x: number, y: number): RGB => mix3(stimme(LEINEN, (fbm(x / 30, y / 24, 3, 5) - 0.5) * 1.6), hex('#5d5236'), 0.5 * glatt(-30, 4, y));

/** Reisezelt aus dem Vorbild; `z` setzt die Punkte der Vorlage an ihren Platz. */
function reisezelt(b: Bau, X0: number): void {
  const sx = 0.9, sy = 1.17, z = (p: Pt[]): Pt[] => p.map(([x, y, e]) => [X0 + x * sx, y > 0 ? y : y * sy, e]), g = (p: Gl[]): Gl[] => p.map(([x, y, w]) => [X0 + x * sx, y > 0 ? y : y * sy, w]);
  const stange = (p: Gl[], s: number) => b.form(glied(g(p)), { f: maserung(s), rund: 2 });
  stange([[-56, 0, 2.3], [-47, -124, 1.8]], 3);
  stange([[26, 0, 2.3], [40, -134, 1.9]], 4);
  stange([[66, -2, 2.5], [30, -132, 1.9]], 5);
  stange([[-86, 0, 2.1], [-54, -122, 1.7]], 6);
  b.strich(g([[34, -118, 0.8], [66, -56, 0.8], [89, 1, 0.8]]), SEIL).strich(g([[-50, -112, 0.8], [-80, -52, 0.8], [-101, 1, 0.8]]), SEIL);
  for (const x of [89, -101]) b.strich(g([[x + 2, 5, 1.6], [x - 1, -8, 1.4]]), HOLZ.d);
  b.form(kurve(z([[33, -114, 1], [4, 2, 1], [66, 2, 1]])), { f: (_x, y) => mix3(hex('#2a1c16'), hex('#8a5128'), glatt(-90, 0, y) * 0.8), rund: 8, lk: 0.6 });
  b.form(kurve(z([[18, 0], [24, -14], [40, -17], [54, -12], [58, 1]])), { f: hex('#6c3a2e'), rund: 5, lk: 0.7 });
  b.form(kurve(z([[34, -117, 1], [12, -109], [-14, -105], [-36, -107], [-50, -112, 1], [-62, -78], [-76, -38], [-92, 2, 1], [-66, 5], [-40, 1], [-14, 5], [6, 3, 1], [12, -30], [24, -76]])), { f: leinwand, rund: 22, ao: 0.4, aoR: 6, win: (x) => 1.85 - (x - X0) / 300 });
  zeltfalten(b, g);
  b.form(kurve(z([[34, -118, 1], [26, -70], [14, -30], [4, 3, 1], [20, 3], [28, -22], [33, -56]])), { f: leinwand, rund: 5, ao: 0.4, aoR: 3 });
  b.form(kurve(z([[33, -118, 1], [46, -80], [58, -38], [74, 3, 1], [64, 4], [52, -8], [50, -40], [42, -70]])), { f: (x, y) => mix3(leinwand(x, y), LEINEN.h, 0.35), rund: 5, ao: 0.4, aoR: 3 });
  b.strich(g([[50, -40, 1.4], [58, -36, 1.4]]), hex('#8c2f2a'));
  b.strich(g([[34, -120, 2.8], [36, -114, 2.8]]), SEIL).strich(g([[-51, -114, 2.4], [-49, -109, 2.4]]), SEIL);
}

/** Falten, Naht und Flicken der Seitenbahn. */
function zeltfalten(b: Bau, g: (p: Gl[]) => Gl[]): void {
  const falten: [Gl[], number][] = [[[[-34, -104, 1], [-46, -60, 3], [-58, 0, 4]], 1], [[[-20, -102, 1], [-26, -56, 3], [-30, 2, 4]], -1], [[[-6, -104, 1], [-8, -60, 3], [-12, 2, 4]], 1], [[[8, -108, 1], [2, -60, 2.4], [-2, 2, 3]], -1], [[[-44, -108, 1], [-62, -50, 3], [-76, 0, 3]], -1], [[[-40, -98, 2], [-14, -88, 3], [18, -98, 2]], -0.8]];
  for (const [p, k] of falten) b.wulst(glied(g(p)), k * 0.5, 4, k * 0.14);
  b.strich(g([[-8, -100, 0.6], [-16, -50, 0.6], [-22, 0, 0.6]]), LEINEN.d);
  for (const [x, y, w, h, c] of [[-50, -34, 8, 9, '#8d6a4e'], [2, -62, 6, 7, '#6f7660']] as const) {
    const [[X, Y]] = g([[x, y, 0]]);
    b.form(kurve([[X - w, Y - h, 1], [X + w * 0.9, Y - h * 0.8, 1], [X + w, Y + h, 1], [X - w * 0.8, Y + h * 0.9, 1]]), { f: hex(c), rund: 2, ao: 0.4, aoR: 1.6 });
    for (let i = 0; i < 6; i++) b.strich([[X - w + i * w * 0.38, Y - h - 1.6, 0.5], [X - w + i * w * 0.38, Y - h + 1.8, 0.5]], HOLZ.d);
  }
}

/** Kleine Hütte: Feldsteinsockel, Bohlen, Strohdach, warmes Fenster. */
function huette(b: Bau): void {
  const s = STUFEN[1], l = 62, r = 180;
  wand(b, { x0: 146, x1: 168, oben: -186, unten: -90, stoff: STUFEN[2], seed: 23, reihe: 8 });
  b.form(glied([[144, -186, 3], [170, -186, 3]]), { f: STEIN.d, rund: 2.4, win: 0 });
  bohlenwand(b, { x0: l, x1: r, oben: -96, unten: -8, seed: 31, breite: 8 });
  wand(b, { x0: l - 3, x1: r + 3, oben: -14, stoff: STUFEN[2], seed: 24, reihe: 7, dicht: 0.95 });
  for (const x of [l + 1, r - 1]) balken(b, [x, 0], [x, -96], 4, x);
  b.dunkle([[l - 4, -98], [r + 4, -98], [r + 4, -84], [l - 4, -84]], 0.55, 5);
  tuer(b, { x: 92, y: -1, w: 15, h: 76, art: 'eckig', stoff: s, seed: 33, rahmen: HOLZ_FRISCH, holz: TUERROT });
  fenster(b, { x: 142, y: -42, w: 10, h: 22, art: 'eckig', stoff: s, rahmen: HOLZ_FRISCH, name: 'fenster' });
  const d = flaeche([l + 10, -168], [r - 12, -166], [r + 12, -88], [l - 14, -87], { hang: 5 });
  decke(b, d, s, 35);
  first(b, d, s, 2.4);
  for (let i = 0; i < 9; i++) {
    const x = 108 + (i % 5) * 8.4 + (i > 4 ? 4 : 0), y = i > 4 ? -10.5 : -3.6;
    b.form(kurve([[x - 4, y], [x, y - 4], [x + 4, y], [x, y + 4]], true, 5), { f: (X, Y) => mix3(hex('#a57a4c'), hex('#6b4a2e'), 0.5 + 0.4 * Math.sin(Math.hypot(X - x, Y - y) * 3) + 0.2 * hash2(i, 1)), rund: 2, ao: 0.6, aoR: 1.6 });
  }
}

/** Wasserfass und Sack neben dem Zelt. */
function habe(b: Bau, x: number): void {
  b.form(kurve([[x - 8, 3, 1], [x - 10, -9], [x - 7, -21, 1], [x + 7, -21, 1], [x + 10, -9], [x + 8, 3, 1]]), { f: maserung(12), rund: 6, ao: 0.5, aoR: 3 });
  for (const y of [-16, -3]) b.strich([[x - 9, y, 1.2], [x, y + 1.4, 1.2], [x + 9, y, 1.2]], hex('#4a4a50'), { glanz: 0.4 });
  b.form(kurve([[x + 9, 3], [x + 8, -8], [x + 14, -15], [x + 20, -15], [x + 25, -6], [x + 24, 3]]), { f: leinwand, rund: 6, ao: 0.5, aoR: 3 }).strich([[x + 13, -13, 1], [x + 21, -13.5, 1]], SEIL_D);
}

function lager(stufe: 1 | 2 | 3): Ebenen {
  const b = new Bau(440, stufe === 3 ? 200 : stufe === 2 ? 170 : 116, 14);
  if (stufe > 1) {
    reisezelt(b, -122);
    habe(b, -216 + 8);
  }
  if (stufe === 3) huette(b);
  else sitzstamm(b, 78);
  feuerstelle(b);
  return b.fertig();
}

const bild = (stufe: 1 | 2 | 3) => ({ frames: 1, fps: 1, punkte: () => ({ feuer: [0, -0.3] as [number, number], ...(stufe === 3 ? { fenster: [3.13, -1.17] as [number, number] } : {}) }), male: () => lager(stufe) });

export const lagerfeuer: Stueck = { id: 'gebaeude-paper/lagerfeuer', bewegungen: { stand: bild(1), 'stand.s2': bild(2), 'stand.s3': bild(3) } };
