// Totempfahl am Lager: unten ein Bär, darüber ein Wolf mit hängender Zunge, oben ein Rabe mit ausgebreiteten Schwingen und Geweih.
import { fbm, glatt, glied, hash2, hex, klemme, kurve, mix3, type Ebenen, type Gl, type Pt, type RGB } from '../../core';
import { maserung } from '../shared/build/materials';
import { Bau } from '../shared/build/sheet';
import { grasfuss } from './grass';

const ROT = hex('#94331f'), GRUEN = hex('#2e6d64'), SCHWARZ = hex('#221a1a'), CREME = hex('#dccba2'), OCKER = hex('#c08238'), MOOS = hex('#5f6d35');
const ZEDER = { g: hex('#7a5537'), d: hex('#40291c'), h: hex('#ab8054') };
/** Der Zauber des Häuptlings glimmt in den Augen. */
const AUGENLICHT: RGB = [0.95, 0.2, 0.75];

const holz = maserung(17, ZEDER);
/** Holz mit Rissen, am Fuß bemoost. */
const zeder = (x: number, y: number): RGB => {
  const riss = glatt(0.05, 0, Math.abs(fbm(x / 5, y / 60, 2, 9) - 0.5)) * 0.5;
  return mix3(mix3(holz(x, y), ZEDER.d, riss), MOOS, 0.7 * klemme((fbm(x / 9, y / 10, 3, 4) - 0.44) * 4) * glatt(-130, 0, y));
};
/** Alte Farbe auf dem Holz. */
const farbe = (f: RGB, a = 0.82) => (x: number, y: number): RGB => mix3(zeder(x, y), f, a * glatt(0.3, 0.5, fbm(x / 6, y / 12, 3, 21)));
const spiegel = (p: Pt[], v: number): Pt[] => p.map(([x, y, e]) => [x * v, y, e]);

/** Trommel des Pfahls von y0 (unten) bis y1; `b0`, `b1` halbe Breiten. */
function trommel(b: Bau, y0: number, y1: number, b0: number, b1: number): void {
  b.grund(kurve([[-b0, y0, 1], [-(b0 + b1) / 2 - 2, (y0 + y1) / 2], [-b1, y1, 1], [0, y1 - 4], [b1, y1, 1], [(b0 + b1) / 2 + 2, (y0 + y1) / 2], [b0, y0, 1], [0, y0 + 4]]), { f: zeder, rund: 9, ao: 0.6, aoR: 6, win: 1.57 }).zylinder(() => 0, () => (b0 + b1) / 2, 0.8);
}

interface Auge { x: number; y: number; r: number; glimmt?: boolean }
/** Augenpaar mit dicken Brauen. */
function augen(b: Bau, a: Auge, braue: RGB): void {
  for (const v of [-1, 1]) {
    const x = a.x * v, r = a.r;
    b.form(kurve([[x - v * r * 1.5, a.y + 2], [x - v * r * 0.2, a.y - r * 0.95], [x + v * r * 1.35, a.y - r * 0.55], [x + v * r * 0.6, a.y + r * 0.8]]), { f: farbe(CREME, 0.95), rund: 4, ao: 0.6, aoR: 4 });
    b.form(kurve([[x - r * 0.52, a.y], [x, a.y - r * 0.55], [x + r * 0.52, a.y], [x, a.y + r * 0.55]]), { f: SCHWARZ, rund: 3, ao: 0.2 });
    if (a.glimmt) b.leuchte((X, Y) => { const k = 0.85 * glatt(r * 0.55, 0, Math.hypot(X - x, Y - a.y)); return [AUGENLICHT[0] * k, AUGENLICHT[1] * k, AUGENLICHT[2] * k]; });
    b.form(glied([[x - v * r * 1.7, a.y - r * 0.2, 1.6], [x - v * r * 0.2, a.y - r * 1.5, 3.6], [x + v * r * 1.9, a.y - r * 1.05, 2.4]]), { f: farbe(braue), rund: 3.4, ao: 0.6, aoR: 3 });
  }
}

/** Breites Maul mit Zahnreihe; `zunge` hängt heraus. */
function maul(b: Bau, y: number, w: number, h: number, zunge: boolean): void {
  b.form(kurve([[-w - 5, y - 2], [0, y - h - 5], [w + 5, y - 2], [w, y + h + 3], [0, y + h + 6], [-w, y + h + 3]]), { f: farbe(ROT), rund: 6, ao: 0.6, aoR: 4 });
  b.form(kurve([[-w, y], [0, y - h], [w, y], [w * 0.8, y + h], [-w * 0.8, y + h]]), { f: SCHWARZ, rund: 4, flach: -0.8, lk: 0.4, ao: 0.4, aoR: 2 });
  for (let i = 0; i < 6; i++) {
    const x = -w * 0.82 + (i / 5) * w * 1.64, lang = i === 0 || i === 5 ? h * 1.25 : h * 0.62;
    b.form(kurve([[x - 3, y - h * 0.62, 1], [x + 3, y - h * 0.62, 1], [x, y - h * 0.62 + lang, 1]]), { f: CREME, rund: 2, ao: 0.4, aoR: 1.5 });
    if (i > 0 && i < 5) b.form(kurve([[x - 3, y + h * 0.95, 1], [x + 3, y + h * 0.95, 1], [x + 1, y + h * 0.35, 1]]), { f: CREME, rund: 2, ao: 0.3, aoR: 1.5 });
  }
  if (zunge) b.form(kurve([[-8, y + 2, 1], [8, y + 2, 1], [9, y + h + 14], [0, y + h + 24], [-9, y + h + 14]]), { f: farbe(ROT, 0.95), rund: 5, ao: 0.6, aoR: 4 }).wulst(glied([[0, y + 5, 1], [0, y + h + 16, 1]]), -0.9, 1.4, -0.3);
}

/** Schwinge des Raben: gestufte Federn, unten rot gesäumt. */
function schwinge(b: Bau, v: number): void {
  for (let r = 2; r >= 0; r--) for (let i = 0; i < 5 + r; i++) {
    const u = i / (4 + r), x0 = 22 + u * 58, y0 = -330 + u * 6 + r * 4, w = 0.35 + u * 0.75, l = 26 + r * 17 - u * 5, e: Gl = [v * (x0 + Math.sin(w) * l), y0 + Math.cos(w) * l, 1.4];
    b.form(glied([[v * x0, y0, 5], [(v * x0 + e[0]) / 2, (y0 + e[1]) / 2, 6.4], e]), { f: farbe([SCHWARZ, GRUEN, r === 2 ? ROT : OCKER][r], 0.88), rund: 4.5, ao: 0.5, aoR: 3, win: 1.57 - v * w });
  }
  b.form(glied([[v * 16, -318, 8], [v * 48, -338, 8.5], [v * 86, -332, 4]]), { f: farbe(SCHWARZ), rund: 7, ao: 0.55, aoR: 4 });
  for (let i = 0; i < 3; i++) b.strich([[v * (34 + i * 17), -340, 1.6], [v * (36 + i * 17), -331, 1.6]], CREME, { nur: true });
}

/** Schmuck, der vom Pfahl hängt: Federn und Zähne an Schnüren. */
function schnuere(b: Bau): void {
  for (const [x, y, l] of [[-30, -214, 30], [31, -216, 38], [-88, -318, 40], [86, -320, 52]]) {
    b.strich([[x, y, 0.8], [x + 1, y + l, 0.8]], hex('#b7a07a'));
    const h = hash2(x, y);
    b.form(glied([[x + 1, y + l, 1.4], [x + 3, y + l + 10, 3.6], [x + 5 + h * 3, y + l + 24, 0.5]]), { f: (_x, Y) => mix3(CREME, SCHWARZ, glatt(y + l + 13, y + l + 18, Y)), rund: 2, ao: 0.4, aoR: 2 });
  }
}

/** Bär unten: Pranken vor dem Bauch. */
function baer(b: Bau): void {
  trommel(b, 8, -118, 36, 33);
  for (const v of [-1, 1]) {
    b.form(kurve(spiegel([[24, -112], [34, -124], [43, -114], [35, -101]], v)), { f: farbe(SCHWARZ), rund: 5, ao: 0.6, aoR: 4 });
    b.form(glied(([[36, -62, 8], [38, -34, 9], [16, -22, 8]] as Gl[]).map(([x, y, d]): Gl => [x * v, y, d])), { f: farbe(ROT, 0.7), rund: 7, ao: 0.6, aoR: 5 });
    for (let i = 0; i < 4; i++) b.form(glied([[v * (17 - i * 4.4), -21 + i, 1.7], [v * (15 - i * 4.4), -10 + i, 0.4]]), { f: CREME, rund: 1.6, ao: 0.4, aoR: 1.6 });
  }
  augen(b, { x: 16, y: -96, r: 8 }, SCHWARZ);
  b.form(kurve([[-9, -78], [0, -92], [9, -78], [6, -72], [-6, -72]]), { f: farbe(SCHWARZ), rund: 5, ao: 0.55, aoR: 3 });
  maul(b, -60, 24, 8, false);
}

export function totem(): Ebenen {
  const b = new Bau(190, 420, 14);
  schwinge(b, -1);
  schwinge(b, 1);
  baer(b);
  trommel(b, -118, -228, 33, 29);
  for (const v of [-1, 1]) b.form(kurve(spiegel([[14, -224, 1], [30, -250, 1], [35, -216], [27, -206]], v)), { f: farbe(OCKER), rund: 5, ao: 0.6, aoR: 4 });
  augen(b, { x: 14, y: -204, r: 8, glimmt: true }, GRUEN);
  b.form(kurve([[-7, -198], [0, -204], [7, -198], [10, -178], [0, -170], [-10, -178]]), { f: farbe(OCKER), rund: 6, ao: 0.55, aoR: 4 });
  maul(b, -160, 21, 8, true);
  trommel(b, -228, -338, 28, 25);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) {
    const x = -24 + i * 10.4 + (r % 2) * 5, y = -270 + r * 13;
    b.platte(kurve([[x - 6, y - 6, 1], [x + 6, y - 6, 1], [x + 4, y + 5], [x, y + 9], [x - 4, y + 5]]), { f: farbe([SCHWARZ, ROT, SCHWARZ][r]), hoch: 0.9, r: 1.2 });
  }
  augen(b, { x: 12, y: -318, r: 7.5, glimmt: true }, SCHWARZ);
  b.form(kurve([[-10, -312], [0, -322], [10, -312], [7, -288], [0, -264], [-7, -288]]), { f: farbe(OCKER, 0.92), rund: 7, ao: 0.7, aoR: 6 }).wulst(glied([[-8, -302, 0.8], [0, -296, 1], [8, -302, 0.8]]), -0.9, 1.6, -0.5);
  const horn = (x: number, y: number) => mix3(hex('#8a6a45'), hex('#d0b483'), klemme(fbm(x / 5, y / 14, 2, 4) * 1.6 - 0.3));
  for (const v of [-1, 1]) for (const p of [[[12, -336, 4.4], [28, -356, 4], [34, -384, 2.8], [28, -404, 0.6]], [[29, -357, 3], [44, -372, 2.2], [48, -390, 0.5]], [[20, -346, 2.6], [15, -366, 1.8], [8, -378, 0.5]]] as Gl[][]) b.form(glied(p.map(([x, y, d]): Gl => [x * v, y, d])), { f: horn, rund: 3, ao: 0.4, aoR: 3 });
  schnuere(b);
  grasfuss(b, -46, 46, 8, 26, 11);
  return b.fertig();
}
