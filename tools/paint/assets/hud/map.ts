// Zeichen der Karte auf der Seite „Lage der Insel“ (Burg, Portal, Treppe, Gegner, Könige, Flaschenpost, Ziel) und die Wachssiegel der Grade.
// Fußpunkt unten in der Mitte: Alles steht auf der Goldlinie. Siegel liegen um ihre Mitte.
import { Blatt, fbm, glied, hash2, hex, klemme, kurve, mix3, type Ebenen, type Pt, type RGB, type Stueck } from '../../core';
import { klinge } from './celestial';
import { fertig, GOLD, GOLD_D, GOLD_H, goldlauf, lage, oval, still, stueck, type P2 } from './common';

const DICHTE = 3;
const blatt = () => new Blatt(76, 76, 9, -38, -68);
type Farbe = (x: number, y: number) => RGB;

const fleckig = (f: RGB, tief: RGB, hell: RGB, seed: number, g = 6): Farbe => (x, y) => { const n = fbm(x / g + seed, y / g, 3, seed) - 0.5; return mix3(f, n > 0 ? hell : tief, klemme(Math.abs(n) * 1.7)); };
const STEIN = fleckig(hex('#b9b2a4'), hex('#716b6c'), hex('#e6dfcd'), 3);
const relief = { rund: 2.2, ao: 0.6, aoR: 2.4, glanz: 0.4 };

/** Turm mit Zinnenkranz und spitzem Dach, Fuß bei (x, y). */
function turm(b: Blatt, x: number, y: number, w: number, h: number, dach: number): void {
  b.form([[x - w, y], [x - w, y - h], [x + w, y - h], [x + w, y]], { f: (u, v) => mix3(STEIN(u, v), [0.2, 0.18, 0.24], klemme((u - x + w) / (2 * w)) * 0.45), ...relief, rund: 3 });
  b.form([[x - w - 1.6, y - h + 2.6], [x - w - 1.6, y - h - 2], [x + w + 1.6, y - h - 2], [x + w + 1.6, y - h + 2.6]], { f: STEIN, ...relief });
  b.form(kurve([[x - w - 2.4, y - h - 1.4, 1], [x - w * 0.36, y - h - dach * 0.55], [x, y - h - dach, 1], [x + w * 0.36, y - h - dach * 0.55], [x + w + 2.4, y - h - 1.4, 1]]), { f: (u, v) => mix3(hex('#4f7fb8'), hex('#1c3358'), klemme((u - x + w + (v - y + h) * 0.2) / (2.2 * w))), rund: 3, ao: 0.4, aoR: 1.6, glanz: 0.7 });
  b.form(kurve([[x - 1.5, y - h * 0.42], [x - 1.5, y - h * 0.66], [x, y - h * 0.76, 1], [x + 1.5, y - h * 0.66], [x + 1.5, y - h * 0.42]]), { f: hex('#ffcf74'), rund: 0.6, flach: -0.6, ao: 0.3, aoR: 1 });
}

function burg(): Ebenen {
  const b = blatt();
  turm(b, 0, -8, 7.4, 30, 17);
  b.form([[-22, 0], [-22, -17], [22, -17], [22, 0]], { f: STEIN, ...relief, rund: 3 });
  for (let i = 0; i < 6; i++) b.form([[-21 + i * 7.4, -16], [-21 + i * 7.4, -21], [-16.4 + i * 7.4, -21], [-16.4 + i * 7.4, -16]], { f: STEIN, ...relief, rund: 1.4 });
  for (let i = 0; i < 9; i++) { const x = -19 + hash2(i, 3) * 34, y = -3 - hash2(i, 8) * 11; b.strich([[x, y, 0.5], [x + 4, y, 0.5]], hex('#5b5558'), { ao: 0, a: 0.6 }); }
  turm(b, -22, 0, 5.8, 25, 14);
  turm(b, 22, 0, 5.8, 25, 14);
  b.form(kurve([[-6.4, 0, 1], [-6.4, -8], [0, -14.4], [6.4, -8], [6.4, 0, 1]]), { f: hex('#6e4524'), rund: 1.6, ao: 0.8, aoR: 2.4, glanz: 0.2 });
  for (const x of [-2.6, 2.6]) b.strich([[x, -0.6, 0.5], [x, -11, 0.5]], hex('#2c1810'), { ao: 0 });
  b.strich([[0, -55, 0.6], [0, -63, 0.6]], GOLD, { glanz: 1 });
  b.form(kurve([[0.4, -63, 1], [7, -61.6], [12, -62.6, 1], [9, -59.4], [12, -56.6, 1], [6, -57.4], [0.4, -56.6, 1]]), { f: hex('#b4232f'), rund: 1.6, ao: 0.3, aoR: 1, glanz: 0.5 });
  return fertig(b, DICHTE, [0, 0], 3);
}

function portal(): Ebenen {
  const b = blatt(), schein = (x: number, y: number): RGB => { const d = Math.hypot(x / 9, (y + 17) / 14), w = Math.sin(Math.atan2(y + 17, x) * 3 + d * 7) * 0.5 + 0.5; return mix3(mix3(hex('#f3d9ff'), hex('#a85ee8'), klemme(d * 1.3)), hex('#3a1268'), klemme(d * 0.9 - 0.2 + w * 0.3)); };
  b.form(kurve([[-10, 0, 1], [-10.6, -18], [0, -32], [10.6, -18], [10, 0, 1]]), { f: schein, rund: 2, flach: -0.5, ao: 0.3, aoR: 1.4, glanz: 0.6 });
  const n = 9;
  for (let i = 0; i <= n; i++) {
    const t = i / n, w = Math.PI * (1 + t), x = Math.cos(w) * 13.4, y = -17 + Math.sin(w) * 17, l = lage(x, y, w);
    b.form(l.li([[-3.4, -3.4], [3.8, -4], [3.8, 4], [-3.4, 3.4]]), { f: fleckig(hex('#6f6a80'), hex('#38344a'), hex('#a39cb6'), 5 + i), ...relief });
  }
  for (const s of [-1, 1]) for (const y of [-11, -3.6]) b.form([[s * 9.6, y + 3.6], [s * 9.8, y - 3.8], [s * 17.4, y - 3.8], [s * 17.8, y + 3.6]], { f: fleckig(hex('#6f6a80'), hex('#38344a'), hex('#a39cb6'), 20 + y), ...relief });
  return fertig(b, DICHTE, [0, 0], 3);
}

/** Stufen, die in einen dunklen Bogen führen. */
function treppe(): Ebenen {
  const b = blatt();
  b.form(kurve([[-14, 0, 1], [-14, -16], [0, -29], [14, -16], [14, 0, 1]]), { f: STEIN, ...relief, rund: 3 });
  b.form(kurve([[-9.6, 0, 1], [-9.6, -14], [0, -23.6], [9.6, -14], [9.6, 0, 1]]), { f: hex('#191420'), rund: 1.4, flach: -1, ao: 0.4, aoR: 1.6 });
  for (let i = 0; i < 4; i++) { const w = 5.4 + i * 1.4, y = -12.4 + i * 4.2; b.form([[-w, y + 4], [-w, y], [w, y], [w, y + 4]], { f: (u, v) => mix3(STEIN(u, v), [0.1, 0.09, 0.14], 0.56 - i * 0.17), rund: 1.2, ao: 0.5, aoR: 1.4, glanz: 0.3 }); }
  return fertig(b, DICHTE, [0, 0], 3);
}

/** Gehörnte Fratze: eine Welle steht als rotes Gedränge auf der Linie. */
function gegner(): Ebenen {
  const b = blatt(), haut = (x: number, y: number): RGB => mix3(hex('#e2503a'), hex('#6c1420'), klemme((y + 20) / 20 + x * 0.02));
  for (const s of [-1, 1]) b.form(glied([[s * 6, -16, 2.6], [s * 11, -20, 1.9], [s * 12.4, -26.6, 0.4]]), { f: hex('#ead7b4'), ...relief, glanz: 0.7 });
  for (const s of [-1, 1]) b.form([[s * 7, -12.6], [s * 16, -15.4], [s * 8, -7]], { f: haut, ...relief });
  b.form(kurve([[-9.4, -12], [-6.4, -19.4], [0, -21], [6.4, -19.4], [9.4, -12], [6, -3.4], [0, 0], [-6, -3.4]]), { f: haut, rund: 5, ao: 0.7, aoR: 2.4, glanz: 0.7 });
  for (const s of [-1, 1]) b.form([[s * 1.6, -10.4], [s * 7, -14.2], [s * 6, -9.2]], { f: hex('#ffe36a'), rund: 0.8, flach: -0.3, ao: 0.6, aoR: 1.2, glanz: 0.6 });
  b.strich([[-4.4, -4.6, 0.6], [0, -5.8, 1], [4.4, -4.6, 0.6]], hex('#2a0810'), { ao: 0 });
  for (const s of [-1, 1]) b.form([[s * 2, -5.6], [s * 3.8, -5], [s * 2.8, -2.2]], { f: hex('#fff3dc'), rund: 0.5, ao: 0 });
  return fertig(b, DICHTE, [0, 0], 2.6);
}

/** Brustbild eines Königs: Mantel in seiner Farbe, Pelz, Bart und Krone. */
function koenig(hell: RGB, mitte: RGB, tief: RGB): Ebenen {
  const b = blatt(), haut = (x: number, y: number): RGB => mix3(hex('#f2c39a'), hex('#b0724e'), klemme((x + y + 36) / 16));
  b.form(kurve([[-17, 0, 1], [-15.6, -11], [-8, -18.6], [8, -18.6], [15.6, -11], [17, 0, 1]]), { f: (x, y) => mix3(mix3(hell, mitte, klemme((x + 18) / 16)), tief, klemme((x + y * 0.4 + 2) / 22)), rund: 6, ao: 0.5, aoR: 2.4, glanz: 0.5 });
  for (const x of [-9, 9]) b.strich([[x * 0.7, -15, 0.4], [x, -7, 1], [x * 1.2, -0.6, 0.4]], tief, { ao: 0, a: 0.7 });
  b.form(kurve([[-11.6, -14.6], [-6, -20], [6, -20], [11.6, -14.6], [5.4, -12], [0, -9.4], [-5.4, -12]]), { f: fleckig(hex('#f1e8d6'), hex('#b9a88e'), hex('#ffffff'), 9, 3), rund: 3, ao: 0.6, aoR: 2 });
  b.form(oval(0, -26, 6.8, 8), { f: haut, rund: 5, ao: 0.6, aoR: 2, glanz: 0.3 });
  b.form(kurve([[-7.2, -27], [-4.4, -22.6], [0, -23.4], [4.4, -22.6], [7.2, -27], [6.4, -18.6], [0, -13.4], [-6.4, -18.6]]), { f: fleckig(hex('#6b4326'), hex('#38200f'), hex('#a06c40'), 4, 3), rund: 3, ao: 0.4, aoR: 1.4 });
  for (const x of [-2.7, 2.7]) b.form(oval(x, -27.4, 0.9, 1.1), { f: hex('#1b1420'), rund: 0.4, ao: 0 });
  const krone: P2[] = [[-8.4, -31], [-10.6, -43], [-5, -37], [0, -46.6], [5, -37], [10.6, -43], [8.4, -31]];
  b.form(krone, { f: goldlauf(-46, -30), rund: 2, ao: 0.7, aoR: 2, glanz: 1 });
  b.form(kurve([[-8.8, -30], [0, -28.4], [8.8, -30], [8.6, -33.4], [0, -32], [-8.6, -33.4]]), { f: GOLD, rund: 1.6, ao: 0.4, aoR: 1.2, glanz: 1 });
  for (const [x, y] of [[-10.6, -43.6], [0, -47.4], [10.6, -43.6]]) b.form(oval(x, y, 1.9, 1.9), { f: GOLD_H, rund: 1.4, ao: 0.3, aoR: 1, glanz: 1 });
  b.form(oval(0, -31.4, 2, 1.6), { f: hell, rund: 1.2, ao: 0.5, aoR: 0.8, glanz: 1 });
  return fertig(b, DICHTE, [0, 0], 3);
}

function flasche(): Ebenen {
  const b = blatt(), l = lage(0, -10, -0.5);
  b.form(kurve(l.pt([[-7, 11], [-8, -2], [-3, -9], [-2.6, -16, 1], [2.6, -16, 1], [3, -9], [8, -2], [7, 11]])), { f: (x, y) => mix3(hex('#bfeef0'), hex('#2f8c92'), klemme((x + y + 22) / 24)), rund: 4, ao: 0.5, aoR: 2, glanz: 1 });
  b.form(l.li([[-3.6, 8], [-4, -3], [4, -4], [4.2, 7]]), { f: hex('#f3e3bd'), rund: 1.2, ao: 0.4, aoR: 1.2 });
  b.form(l.li([[-2.8, -15], [-2.6, -20], [2.6, -20], [2.8, -15]]), { f: hex('#a8713e'), rund: 1.2, ao: 0.5, aoR: 1 });
  return fertig(b, DICHTE, [0, 0], 3);
}

/** Rotes Kreuz auf goldenem Grund. */
function ziel(): Ebenen {
  const b = blatt(), kreuz = (w: number) => lage(0, -14, w).li([[-3, -14], [3, -14], [2.4, 0], [3, 14], [-3, 14], [-2.4, 0]]);
  for (const w of [0.78, -0.78]) b.form(kreuz(w).map(([x, y]): P2 => [x * 1.24, (y + 14) * 1.24 - 14]), { f: goldlauf(-32, 2), rund: 2, ao: 0.6, aoR: 2, glanz: 1 });
  for (const w of [0.78, -0.78]) b.form(kreuz(w), { f: (x, y) => mix3(hex('#ff5a48'), hex('#8c1424'), klemme((x + y + 28) / 26)), rund: 2, ao: 0.4, aoR: 1.2, glanz: 0.8 });
  return fertig(b, DICHTE, [0, 0], 3);
}

const siegelblatt = () => new Blatt(60, 60, 9, -30, -30);
type Wachs = [RGB, RGB, RGB];

/** Siegel aus Wachs mit ungleichem Rand; `zeichen` prägt das Bild in Gold hinein. */
function siegel([hell, mitte, tief]: Wachs, seed: number, zeichen: (b: Blatt) => void): Ebenen {
  const b = siegelblatt(), rand: Pt[] = Array.from({ length: 13 }, (_v, i): Pt => { const w = (i / 13) * Math.PI * 2, r = 22 + hash2(i, seed) * 4.4; return [Math.cos(w) * r, Math.sin(w) * r]; });
  const f: Farbe = (x, y) => mix3(mix3(hell, mitte, klemme((x + y + 34) / 34)), tief, klemme((x + y - 4) / 34));
  b.form(kurve(rand), { f, rund: 6, ao: 0.5, aoR: 2, glanz: 0.9 });
  b.form(oval(0, 0, 16.6, 16.6), { f, rund: 3, flach: -0.8, ao: 0.4, aoR: 2, glanz: 0.7 });
  zeichen(b);
  return fertig(b, DICHTE, [0, 0], 3);
}

const praegung = { rund: 1.8, ao: 0.7, aoR: 1.8, glanz: 1 };
const krone = (b: Blatt, y: number, s: number): void => {
  b.form(lage(0, y, 0, s).li([[-10, 7], [-11.6, -6], [-5.4, 0], [0, -10], [5.4, 0], [11.6, -6], [10, 7]]), { f: goldlauf(y - 10 * s, y + 8 * s), ...praegung });
};
const blattwerk = (b: Blatt): void => {
  b.form(kurve([[0, 11, 1], [-9, 3], [-7, -8], [0, -13, 1], [7, -8], [9, 3]]), { f: goldlauf(-13, 13), ...praegung });
  b.strich([[0, 13, 1.1], [0, -8, 0.5]], GOLD_D, { ao: 0.2 });
  for (const s of [-1, 1]) for (const y of [-2, 4]) b.strich([[0, y, 0.7], [s * 5, y - 4, 0.3]], GOLD_D, { ao: 0 });
};
const stern = (b: Blatt, r: number, n: number, innen: number): void => {
  b.form(Array.from({ length: n * 2 }, (_v, i): P2 => { const w = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2, q = i % 2 ? r * innen : r; return [Math.cos(w) * q, Math.sin(w) * q]; }), { f: goldlauf(-r, r), ...praegung });
};

const wachs = (a: string, m: string, t: string): Wachs => [hex(a), hex(m), hex(t)];
export const karte: Stueck[] = [
  stueck('karte', DICHTE, {
    burg: still(burg), portal: still(portal), treppe: still(treppe), gegner: still(gegner), flasche: still(flasche), ziel: still(ziel),
    'koenig-blau': still(() => koenig(hex('#7fb0f0'), hex('#2c5fb4'), hex('#122a5c'))),
    'koenig-rot': still(() => koenig(hex('#e0607a'), hex('#9a1f3c'), hex('#430a1c'))),
  }),
  stueck('siegel', DICHTE, {
    dev: still(() => siegel(wachs('#a8b2bc', '#5f6b78', '#2a323c'), 2, (b) => stern(b, 13, 8, 0.66))),
    easy: still(() => siegel(wachs('#8fd08a', '#3a8a4c', '#14422a'), 3, blattwerk)),
    normal: still(() => siegel(wachs('#7faee6', '#2f5f9e', '#132c54'), 4, (b) => krone(b, 1, 1.08))),
    hard: still(() => siegel(wachs('#f07a62', '#b02a2a', '#52101a'), 5, (b) => { klinge(b, 7.6, 8, -0.78, 0.5); klinge(b, -7.6, 8, 0.78, 0.5); })),
    ultra: still(() => siegel(wachs('#a47cc8', '#4c2670', '#1c0a30'), 6, (b) => { stern(b, 15, 6, 0.44); krone(b, 1, 0.5); })),
  }),
];
