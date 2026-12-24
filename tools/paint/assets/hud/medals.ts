// Medaillons der Skills: Email in der Farbe der Linie, darauf ein erhabenes Zeichen. Der Goldkranz ist ein eigenes Bild, damit die Abdunklung der
// Abklingzeit zwischen Email und Kranz liegt.
import { Blatt, fbm, glied, hex, klemme, kurve, mix3, type Ebenen, type Gl, type Pt, type RGB, type Stueck } from '../../core';
import { klinge } from './celestial';
import { fertig, GOLD, GOLD_D, GOLD_H, goldlauf, lage, muenze, oval, SILBER, SILBER_D, SILBER_H, still, stueck, type P2 } from './common';

const DICHTE = 2.5, R = 25;
/** Email je Linie: hell, mitte, tief. */
type Email = [RGB, RGB, RGB];
const TANK: Email = [hex('#7fa9d8'), hex('#2f5a94'), hex('#122848')], MAGIER: Email = [hex('#c4623c'), hex('#6c2018'), hex('#240a12')];
const HEILER: Email = [hex('#c6e2a2'), hex('#3a8a58'), hex('#103c2c')], DIEB: Email = [hex('#aebcc8'), hex('#52647a'), hex('#1a2230')];
const BEUTEL: Email = [hex('#d2a866'), hex('#7c4e26'), hex('#30190c')];
const WEISS: RGB = [1, 0.97, 0.9], EIS = hex('#bfeaf6'), EIS_D = hex('#4a9cc4'), HERZ = hex('#e8485a'), HERZ_D = hex('#8c1430'), FEUER = [hex('#d8401c'), hex('#ff8b2a'), hex('#ffd25a'), hex('#fff3c4')];

type Zeichen = (b: Blatt) => void;
const relief = { rund: 2.4, ao: 0.75, aoR: 2.6, glanz: 1 };
const schraeg = (a: RGB, c: RGB, d: number) => (x: number, y: number): RGB => mix3(a, c, klemme((x + y + d) / (2 * d)));

/** Schild in Wappenform, Mitte (x, y). */
function schild(b: Blatt, x: number, y: number, s: number, f: (x: number, y: number) => RGB): void {
  const l = lage(x, y, 0, s), p: Pt[] = [[-11, -12, 1], [0, -14.4], [11, -12, 1], [11.4, 0], [7, 9], [0, 14.6, 1], [-7, 9], [-11.4, 0]];
  b.form(kurve(l.pt(p)), { f: goldlauf(y - 14 * s, y + 15 * s), ...relief });
  b.form(kurve(l.pt(p.map(([u, v, e]): Pt => [u * 0.78, v * 0.78, e]))), { f, rund: 4 * s, ao: 0.4, aoR: 1.4, glanz: 0.8 });
}

/** Zacken eines Aufpralls um (x, y). */
function zacken(b: Blatt, x: number, y: number, r: number, n: number, f: RGB, innen = 0.42): void {
  const p = Array.from({ length: n * 2 }, (_v, i): P2 => { const w = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2, q = i % 2 ? r * innen : r; return [x + Math.cos(w) * q, y + Math.sin(w) * q]; });
  b.form(p, { f, ...relief, rund: r * 0.2 });
}

function herz(b: Blatt, x: number, y: number, s: number): void {
  const p: Pt[] = [[0, -5.4, 1], [4.6, -10.4], [10.6, -8.4], [11.4, -2], [6.6, 5], [0, 11.4, 1], [-6.6, 5], [-11.4, -2], [-10.6, -8.4], [-4.6, -10.4]];
  b.form(kurve(lage(x, y, 0, s).pt(p)), { f: (_u, v) => mix3(HERZ, HERZ_D, klemme((v - y + 6 * s) / (18 * s))), rund: 5 * s, ao: 0.75, aoR: 2.4, glanz: 1 });
  b.strich(lage(x, y, 0, s).gl([[-8, -4, 0.6], [-6.6, -7, 1.1], [-3.8, -7.6, 0.6]]), WEISS, { glanz: 1, a: 0.85 });
}

function kreuz(b: Blatt, x: number, y: number, r: number, f: RGB): void {
  const d = r * 0.36;
  b.form([[x - d, y - r], [x + d, y - r], [x + d, y - d], [x + r, y - d], [x + r, y + d], [x + d, y + d], [x + d, y + r], [x - d, y + r], [x - d, y + d], [x - r, y + d], [x - r, y - d], [x - d, y - d]], { f, rund: d * 0.8, ao: 0.6, aoR: 1.6, glanz: 1 });
}

/** Flammenzunge vom Fuß (x, y) zur Spitze, `s` neigt sie. */
function flamme(b: Blatt, x: number, y: number, h: number, w: number, s: number, f: RGB, ao = 0.5): void {
  b.form(kurve([[x, y], [x - w, y - h * 0.24], [x - w * 0.62 + s * 0.3, y - h * 0.6], [x + s, y - h, 1], [x + w * 0.5 + s * 0.4, y - h * 0.62], [x + w, y - h * 0.24]]), { f, rund: w * 0.5, ao, aoR: 2, glanz: 0.4, win: 1.57 });
}

/** Bogen aus Licht um (x, y) vom Winkel w0 bis w1, in der Mitte am dicksten. */
function bogen(b: Blatt, x: number, y: number, r: number, [w0, w1]: P2, q: number, f: RGB): void {
  const l: Gl[] = Array.from({ length: 9 }, (_v, i): Gl => { const w = w0 + ((w1 - w0) * i) / 8; return [x + Math.cos(w) * r, y + Math.sin(w) * r, q * (0.35 + 0.65 * Math.sin((i / 8) * Math.PI))]; });
  b.strich(l, f, { glanz: 1, ao: 0.5, aoR: 1.4 });
}

/** Strahlenkranz über dem Punkt (x, y). */
function strahlen(b: Blatt, x: number, y: number, n: number, innen: number, r: number): void {
  for (let i = 0; i < n; i++) { const w = -Math.PI + ((i + 0.5) / n) * Math.PI; b.form(lage(x, y, w).li([[innen, -1.2], [i % 2 ? r - 3 : r, 0], [innen, 1.2]]), { f: hex('#fff0b4'), rund: 1.2, ao: 0.4, aoR: 1.4, glanz: 1 }); }
}

/** Brustpanzer mit Grat und Gürtel, Mitte (x, y). */
function panzer(b: Blatt, x: number, y: number, s: number, hell: RGB, dunkel: RGB, rand: RGB): void {
  const l = lage(x, y, 0, s);
  b.form(kurve(l.pt([[-15, -11, 1], [-8, -14.6, 1], [-5, -10], [0, -8.4], [5, -10], [8, -14.6, 1], [15, -11, 1], [12.4, -3], [12.6, 5], [9.6, 14, 1], [0, 16.4], [-9.6, 14, 1], [-12.6, 5], [-12.4, -3]])), { f: schraeg(hell, dunkel, 20 * s), ...relief, rund: 5 * s });
  b.form(kurve(l.pt([[-11.8, 6], [0, 9.6], [11.8, 6], [11, 10.4], [0, 13.8], [-11, 10.4]])), { f: rand, rund: 1.6, ao: 0.5, aoR: 1.4, glanz: 1 });
  b.strich(l.gl([[0, -7, 0.5], [0, 1, 1], [0, 9, 0.5]]), hell, { glanz: 1, ao: 0.5, aoR: 1.4 });
  for (const q of [-1, 1]) b.strich(l.gl([[q * 2.6, 1.4, 0.4], [q * 7, 2.4, 0.9], [q * 10.4, -1.6, 0.4]]), dunkel, { ao: 0 });
}

/** Schneeflocke um (x, y). */
function flocke(b: Blatt, x: number, y: number, r: number): void {
  for (let i = 0; i < 6; i++) {
    const l = lage(x, y, (i / 6) * Math.PI * 2 + Math.PI / 6, r / 10);
    b.strich(l.gl([[0, 0, 1.3], [10, 0, 0.9]]), WEISS, { glanz: 1, ao: 0.6, aoR: 1.4 });
    for (const q of [-1, 1]) b.strich(l.gl([[5, 0, 0.9], [8, q * 3.4, 0.6]]), EIS, { glanz: 1, ao: 0.4, aoR: 1 });
  }
}

/** Geldbeutel mit Kordel, Fuß bei (x, y). */
function sack(b: Blatt, x: number, y: number, s: number): void {
  const l = lage(x, y, 0, s);
  b.form(kurve(l.pt([[-5, -21], [-8.4, -26, 1], [-3, -24.4], [0, -27, 1], [3.4, -24.4], [8.4, -26, 1], [5, -21]])), { f: hex('#a8683a'), ...relief });
  b.form(kurve(l.pt([[-4.6, -20.4], [-12, -13], [-14.4, -5], [-9, 0], [0, 1.4], [9, 0], [14.4, -5], [12, -13], [4.6, -20.4]])), { f: schraeg(hex('#e0a262'), hex('#6c3a1c'), 22 * s), ...relief, rund: 6 * s });
  b.strich(l.gl([[-6, -20.6, 1.4], [0, -19.4, 1.7], [6, -20.6, 1.4]]), GOLD, { glanz: 1, ao: 0.7, aoR: 1.4 });
  b.strich(l.gl([[4.6, -20, 0.9], [8.6, -15.4, 0.9], [8, -11.6, 1.3]]), GOLD_H, { glanz: 1, ao: 0.6, aoR: 1.2 });
}

const ZEICHEN: Record<string, [Email, Zeichen]> = {
  armorAura: [TANK, (b) => { for (const [r, q] of [[17, 1.3], [21, 0.9]]) for (const w of [0, Math.PI]) bogen(b, 0, 0, r, [w - 0.95, w + 0.95], q, GOLD_H); schild(b, 0, 0.4, 1, schraeg(hex('#dfeaf4'), hex('#54789c'), 16)); }],
  thickSkin: [TANK, (b) => panzer(b, 0, -0.6, 1.2, SILBER_H, SILBER_D, GOLD)],
  regeneration: [TANK, (b) => {
    // Münze, die immer wiederkommt
    muenze(b, 0, 0, 10, 1, 0, 0.8);
    for (const w of [0, Math.PI]) {
      bogen(b, 0, 0, 16.6, [w - 2.5, w - 0.5], 2.6, hex('#d8f0a8'));
      const l = lage(Math.cos(w - 0.34) * 16.6, Math.sin(w - 0.34) * 16.6, w - 0.34 + Math.PI / 2);
      b.form(l.li([[-4.4, -5], [4.8, 0], [-4.4, 5]]), { f: hex('#d8f0a8'), ...relief, rund: 1.6 });
    }
  }],
  guardian: [TANK, (b) => {
    // Helm mit Busch
    b.form(kurve([[2, -12], [-5, -19.4], [-14, -15], [-18, -4], [-17, 6, 1], [-12.6, -2], [-6, -8]]), { f: schraeg(hex('#f07a5c'), hex('#8c1c24'), 18), ...relief, rund: 4 });
    b.form(kurve([[-10, 14, 1], [-11.4, 0], [-7, -10], [2, -13.4], [10.6, -9], [14, 0], [13, 9, 1], [6, 15.4, 1]]), { f: schraeg(SILBER_H, SILBER_D, 20), ...relief, rund: 6 });
    b.form([[1, -2], [14, -1.4], [14, 1.6], [6, 2.4], [6.4, 12], [3.6, 12.6], [3, 2.6], [1, 2]], { f: hex('#141a26'), rund: 1.2, flach: -1, ao: 0 });
    b.strich([[-7.6, -9.4, 1], [3, -5.6, 1.4], [14, -5, 1]], GOLD, { glanz: 1, ao: 0.6, aoR: 1.2 });
  }],
  fortified: [TANK, (b) => {
    const stein = (x: number, y: number): RGB => mix3(hex('#e4e6e8'), hex('#76808e'), klemme((x + 13) / 28 + (fbm(x / 6, y / 5, 3, 7) - 0.5) * 0.7));
    b.form([[-9.6, 17], [-8.4, -5], [8.4, -5], [9.6, 17]], { f: stein, ...relief, glanz: 0.6 });
    b.form([[-12.6, -5], [-12.6, -17], [-7.6, -17], [-7.6, -12.6], [-2.6, -12.6], [-2.6, -17], [2.6, -17], [2.6, -12.6], [7.6, -12.6], [7.6, -17], [12.6, -17], [12.6, -5]], { f: stein, ...relief, glanz: 0.6 });
    b.form(kurve([[-4, 17, 1], [-4, 8], [0, 3.4, 1], [4, 8], [4, 17, 1]]), { f: hex('#3a2418'), rund: 1.4, flach: -1, ao: 0 });
    b.form(oval(0, -1.6, 1.5, 2.6), { f: hex('#ffd87a'), rund: 0.8, ao: 0.5, aoR: 1 });
  }],
  arcanePower: [MAGIER, (b) => {
    zacken(b, 0, 0, 21, 8, GOLD_H, 0.46);
    b.form(oval(0, 0, 9.4, 9.4), { f: GOLD_D, ...relief }).form(oval(0, 0, 7.8, 7.8), { f: (x, y) => mix3(hex('#ffe9b8'), hex('#d8381c'), klemme(Math.hypot(x + 2.8, y + 3.2) / 9)), rund: 5, ao: 0.4, aoR: 1.4, glanz: 1 });
  }],
  spellEcho: [MAGIER, (b) => {
    for (const [r, q] of [[13, 2.2], [19, 1.7], [25, 1.2]]) bogen(b, -9, 1, r, [-0.95, 0.95], q, mix3(FEUER[3], FEUER[1], (r - 13) / 14));
    flamme(b, -9, 12, 25, 8.6, 3, FEUER[1]);
    b.form(oval(-9.2, 5, 5.8, 5.8), { f: FEUER[3], rund: 3.4, ao: 0.3, aoR: 1.4, glanz: 1 });
  }],
  frostArmor: [MAGIER, (b) => { panzer(b, 0, -0.6, 1.2, mix3(EIS, WEISS, 0.5), EIS_D, hex('#e8f8ff')); flocke(b, 0, -0.6, 8.4); }],
  elementalMastery: [MAGIER, (b) => {
    flamme(b, 0, 1, 20, 7, 2.4, FEUER[1]); flamme(b, 0.2, 1, 12, 4, 1.2, FEUER[3], 0.2);
    b.form([[-15.6, 14], [-14, 4], [-9.4, -2.6], [-9, 15]], { f: mix3(EIS, WEISS, 0.45), ...relief }).form([[-9, 15], [-9.4, -2.6], [-4.4, 5], [-3.4, 14]], { f: EIS_D, rund: 2, ao: 0, glanz: 1 });
    b.form([[12.4, -1.6], [3.6, 8.2], [8, 8.2], [5.8, 17], [15.6, 5.4], [10.6, 5.4], [15, -1.6]], { f: (_x, y) => mix3(WEISS, hex('#ffc62e'), klemme(y / 14)), ...relief });
  }],
  healingAura: [HEILER, (b) => { for (const [r, q] of [[17, 1.4], [21, 1]]) for (let i = 0; i < 4; i++) bogen(b, 0, 0, r, [i * 1.571 + 0.16, i * 1.571 + 1.41], q, hex('#fff4c0')); herz(b, 0, 0, 1.02); }],
  blessings: [HEILER, (b) => {
    // Beflügeltes Schwert: schneller und stärker
    for (const q of [-1, 1]) for (const [w, n, v] of [[0.62, 14, 3.6], [0.24, 17, 0], [-0.14, 18.6, -4]]) {
      const l = lage(q * 2.4, v + 1, q > 0 ? -w : Math.PI + w);
      b.form(kurve(l.pt([[0, -2.6], [n * 0.6, -3.6], [n, 0, 1], [n * 0.6, 3.2], [0, 2.8]])), { f: mix3(WEISS, hex('#e8cf88'), klemme(0.4 - w * 0.5)), ...relief, rund: 2 });
    }
    klinge(b, 0, 9, 0, 0.62);
  }],
  holyGround: [HEILER, (b) => {
    strahlen(b, 0, 6, 9, 14, 23);
    b.form(kurve([[-19, 15], [-11, 8.6], [0, 6.6], [11, 8.6], [19, 15], [8, 19], [-8, 19]]), { f: schraeg(hex('#bfe07a'), hex('#3c7a34'), 22), ...relief });
    const mauer = (x: number): RGB => mix3(hex('#fff8e6'), hex('#b8a88c'), klemme((x + 9) / 20));
    b.form([[-9.6, 11], [-9.6, -1], [9.6, -1], [9.6, 11]], { f: mauer, ...relief, glanz: 0.6 });
    for (const x of [-9, 9]) { b.form([[x - 3, 11], [x - 3, -4], [x + 3, -4], [x + 3, 11]], { f: mauer, ...relief, glanz: 0.6 }); b.form([[x - 4, -4], [x, -12], [x + 4, -4]], { f: hex('#d8923c'), ...relief }); }
    b.form(kurve([[-3, 11, 1], [-3, 5], [0, 2, 1], [3, 5], [3, 11, 1]]), { f: hex('#4a2c1a'), rund: 1.2, flach: -1, ao: 0 });
  }],
  purseMedium: [BEUTEL, (b) => { sack(b, 0, 14, 1.14); muenze(b, -9.6, 14.6, 5.4, 0.94, 0.2, 0.9); }],
  purseLarge: [BEUTEL, (b) => {
    for (const [x, y] of [[-12, -7], [12.4, -8], [0, -15.6]]) muenze(b, x, y, 4.6, 0.9, 0.3, 0.9);
    sack(b, 0, 16, 1.3);
    for (const [x, y, r] of [[-14, 11.6, 5.4], [13.6, 12, 5.4], [-5.4, 16.6, 5.6], [5.6, 17, 5.6]]) muenze(b, x, y, r, 0.92, 0.2, 0.9);
  }],
  // Horn, aus dem der Ruf schallt
  taunt: [TANK, (b) => {
    const leib: Gl[] = [[-16, -7, 1.6], [-13, 3, 3], [-5, 8.6, 4.6], [3, 5, 6.4], [6, -4, 8]], l = lage(7.4, -7, 0.36);
    b.form(glied(leib), { f: schraeg(hex('#fff2d6'), hex('#b0834e'), 20), ...relief, rund: 4 });
    b.form(oval(7.4, -7, 9.2, 3.8, 0.36), { f: GOLD_H, ...relief }).form(kurve(l.pt([[-6.6, 0], [0, -2.2], [6.6, 0], [0, 2.2]])), { f: hex('#2a1812'), rund: 1.4, flach: -1, ao: 0 });
    b.strich([[-11.4, 1.6, 1], [-10, 5.4, 1.2], [-6.6, 4.8, 1]], GOLD, { glanz: 1, ao: 0.6, aoR: 1 });
    for (const [r, q] of [[6, 1.1], [11, 1]]) b.strich([[9 - r * 0.7, -13 - r * 0.42, q * 0.6], [10 + r * 0.2, -13.4 - r * 0.62, q], [11 + r * 0.8, -11.6 - r * 0.3, q * 0.6]], WEISS, { glanz: 1, ao: 0.5, aoR: 1.4 });
  }],
  shieldBash: [TANK, (b) => { zacken(b, 9, -7, 13, 8, FEUER[2]); schild(b, -3, 2, 1.02, schraeg(hex('#e2564a'), hex('#7c1722'), 16)); }],
  ironWall: [TANK, (b) => {
    const stein = (x: number, y: number): RGB => mix3(hex('#d7dbe0'), hex('#7f8894'), klemme((y + 14) / 30 + (fbm(x / 6, y / 5, 3, 5) - 0.5) * 0.8));
    b.form([[-16, 13], [-16, -11], [-9.4, -11], [-9.4, -6], [-3.4, -6], [-3.4, -11], [3.4, -11], [3.4, -6], [9.4, -6], [9.4, -11], [16, -11], [16, 13]], { f: stein, ...relief, glanz: 0.6 });
    for (const y of [-0.6, 6]) b.strich([[-15, y, 0.6], [15, y, 0.6]], hex('#3e4652'), { ao: 0 });
    for (const [x, y] of [[-6, -6], [6, -6], [0, -0.6], [-11, -0.6], [11, -0.6], [-6, 6], [6, 6]]) b.strich([[x, y, 0.6], [x, y + 6, 0.6]], hex('#3e4652'), { ao: 0 });
  }],
  lastStand: [TANK, (b) => { for (const [x, s] of [[-9, -3], [9, 3]]) flamme(b, x, 15, 25, 6, s, FEUER[1]); flamme(b, 0, 16, 30, 9, 0, FEUER[0]); klinge(b, 0, 7.6, 0, 0.6); }],
  fireball: [MAGIER, (b) => {
    flamme(b, -1, 15, 31, 13, 9, FEUER[0]); flamme(b, -1.4, 15, 24, 10, 5, FEUER[1], 0.2);
    b.form(oval(-1.6, 6, 8.6, 8.6), { f: (x, y) => mix3(FEUER[3], FEUER[1], klemme(Math.hypot(x + 3.4, y - 4) / 10)), rund: 5, ao: 0.3, aoR: 1.6, glanz: 1 });
  }],
  iceWall: [MAGIER, (b) => {
    for (const [x, h, w, s] of [[-10.6, 21, 5, -4], [10.6, 19, 5, 4], [0, 30, 6.6, 0]]) {
      b.form([[x - w, 14], [x - w + s * 0.5, 14 - h * 0.7], [x + s, 14 - h], [x + s * 0.4, 14]], { f: mix3(EIS, WEISS, 0.45), ...relief });
      b.form([[x + s * 0.4, 14], [x + s, 14 - h], [x + w + s * 0.5, 14 - h * 0.66], [x + w, 14]], { f: EIS_D, rund: 2, ao: 0, glanz: 1 });
    }
  }],
  lightningStorm: [MAGIER, (b) => {
    b.form([[5, -19], [-10, 1.6], [-1.6, 1.6], [-6, 19], [11, -4.4], [2, -4.4], [10, -19]], { f: (_x, y) => mix3(WEISS, hex('#ffc62e'), klemme((y + 16) / 26)), ...relief });
    for (const [x, y, s] of [[-13, -8, 1], [14, 6, -1]]) b.strich([[x, y, 0.8], [x + 2.6 * s, y + 3, 0.9], [x + 0.4 * s, y + 4, 0.8], [x + 2.6 * s, y + 8, 0.3]], hex('#fff0a8'), { glanz: 1, ao: 0.5, aoR: 1.2 });
  }],
  meteor: [MAGIER, (b) => {
    for (const [x, y, l, w] of [[0, -4, 26, 5.4], [6, 1, 22, 4.4], [-6, -8, 19, 4]]) b.form(lage(x, y, -0.78).li([[-2, -w], [l * 0.55, -w * 0.5], [l, 0], [l * 0.55, w * 0.5], [-2, w]]), { f: (u, v) => mix3(FEUER[2], FEUER[0], klemme((u - v) / 32)), rund: 2.4, ao: 0.4, aoR: 1.6, glanz: 0.5 });
    b.form(kurve([[-15, 3], [-10, -4.4], [-2, -4], [3, 2.6], [2, 10.6], [-4.6, 15], [-12.6, 12]]), { f: (x, y) => mix3(hex('#a5806c'), hex('#3a2422'), klemme((x + y + 14) / 24)), ...relief, rund: 5, glanz: 0.3 });
    for (const [x, y, r] of [[-8.6, 3, 2.6], [-3, 9, 2.1], [-10.6, 9, 1.5]]) b.form(oval(x, y, r, r), { f: hex('#4a2c26'), rund: 1.2, flach: -1, ao: 0 });
  }],
  heal: [HEILER, (b) => { herz(b, 0, 0.6, 1.36); kreuz(b, 0, 0, 5.4, WEISS); }],
  groupHeal: [HEILER, (b) => { herz(b, -9, -3.6, 0.74); herz(b, 9, -3.6, 0.74); herz(b, 0, 6, 1); }],
  divineShield: [HEILER, (b) => { zacken(b, 0, 0, 21, 12, GOLD_H, 0.7); schild(b, 0, 0.6, 1.06, schraeg(hex('#fffaf0'), hex('#a9c6da'), 18)); kreuz(b, 0, -0.6, 6.4, GOLD); }],
  resurrection: [HEILER, (b) => {
    strahlen(b, 0, 9, 7, 12, 26);
    const l = lage(0, 7, 0, 1.9);
    b.form(kurve(l.pt([[-5.6, 4.2, 1], [-6.8, -3.6, 1], [-2.9, 0, 1], [0, -6, 1], [2.9, 0, 1], [6.8, -3.6, 1], [5.6, 4.2, 1]]), true, 3), { f: goldlauf(-4, 16), ...relief });
    for (const [u, v] of [[-6.8, -4], [0, -6.6], [6.8, -4]]) b.form(oval(...l.p(u, v), 2, 2), { f: HERZ, rund: 1.4, ao: 0.4, aoR: 0.8, glanz: 1 });
  }],
  backstab: [DIEB, (b) => { b.form(kurve([[-8, 16], [-15, 8], [-13, -1], [-6, 5]]), { f: hex('#a01c2c'), rund: 2.4, ao: 0.4, aoR: 2, glanz: 0.8 }); klinge(b, 5.6, -5.4, Math.PI + 0.74, 0.62); }],
  smokeBomb: [DIEB, (b) => {
    for (const [x, y, r] of [[-11, -7, 6.4], [0, -11, 8], [11, -6, 6.6], [14, 4, 5]]) b.form(oval(x, y, r, r * 0.92), { f: hex('#c9d2d6'), rund: r * 0.7, ao: 0.4, aoR: 2 });
    b.form(oval(-1, 6, 10.6, 10.6), { f: (x, y) => mix3(hex('#6b7480'), hex('#14181e'), klemme((x + y + 6) / 20)), ...relief, rund: 7 });
    b.form(glied([[4.4, -2.4, 2.6], [6.4, -4.8, 2.6]]), { f: GOLD, ...relief, rund: 1.6 }).strich([[7, -6, 0.9], [10.6, -10.6, 0.9], [15, -10, 0.7]], hex('#e8d6a8'), { ao: 0.6, aoR: 1 });
    zacken(b, 15.6, -10.6, 5.6, 6, FEUER[2]);
  }],
};

/** Gewölbtes Email mit dem Zeichen. */
function email([hell, mitte, tief]: Email, zeichen: Zeichen): Ebenen {
  const b = new Blatt(64, 64, 9, -32, -32);
  b.form(oval(0, 0, R, R, 0, 60), { f: (x, y) => { const d = Math.hypot(x + 6, y + 9) / (R * 1.35) + (fbm(x / 9, y / 9, 3, 11) - 0.5) * 0.3; return d < 0.45 ? mix3(hell, mitte, klemme(d / 0.45)) : mix3(mitte, tief, klemme((d - 0.45) / 0.5)); }, rund: 9, glanz: 0.35, win: (x, y) => Math.atan2(y, x) + 1.57 });
  zeichen(b);
  return fertig(b, DICHTE, [0, 0], 0);
}

type Metall = { hell: RGB; mitte: RGB; tief: RGB };
const IM_GOLD: Metall = { hell: GOLD_H, mitte: GOLD, tief: GOLD_D }, IM_SILBER: Metall = { hell: SILBER_H, mitte: SILBER, tief: SILBER_D };
const IM_EISEN: Metall = { hell: hex('#8a8f9a'), mitte: hex('#4a4e5a'), tief: hex('#22242e') };
const metallauf = (m: Metall, oben: number, unten: number) => (_x: number, y: number): RGB => { const t = klemme((y - oben) / (unten - oben)); return t < 0.45 ? mix3(m.hell, m.mitte, t / 0.45) : mix3(m.mitte, m.tief, (t - 0.45) / 0.7); };

/** Kreisring vom Halbmesser r mit halber Breite w. */
function ring(r: number, w: number): P2[] {
  const p: P2[] = [];
  for (let i = 0; i <= 60; i++) p.push([Math.cos((i / 60) * Math.PI * 2) * (r + w), Math.sin((i / 60) * Math.PI * 2) * (r + w)]);
  for (let i = 60; i >= 0; i--) p.push([Math.cos((i / 60) * Math.PI * 2) * (r - w), Math.sin((i / 60) * Math.PI * 2) * (r - w)]);
  return p;
}

/** Vier Rauten auf dem Kreis vom Halbmesser r. */
function rauten(b: Blatt, r: number, s: number, m: Metall): void {
  for (const w of [-Math.PI / 2, 0, Math.PI / 2, Math.PI]) {
    const l = lage(Math.cos(w) * r, Math.sin(w) * r);
    b.form(l.li([[-s, 0], [0, -s], [s, 0], [0, s]]), { f: metallauf(m, l.p(0, -s)[1], l.p(0, s * 1.2)[1]), rund: 2, ao: 0.6, aoR: 1.4, glanz: 1 });
  }
}

/** Kranz mit Perlen, innen offen; der schlichte (`perlen` falsch) rahmt Gesperrtes. */
function kranz(m: Metall, perlen = true): Ebenen {
  const b = new Blatt(76, 76, 9, -38, -38);
  b.form(ring(R + 2.6, perlen ? 4 : 2.8), { f: metallauf(m, -R - 6, R + 7), rund: 3, glanz: perlen ? 1 : 0.5, win: (x, y) => Math.atan2(y, x) + 1.57 });
  b.form(ring(R - 0.6, 0.9), { f: m.tief, rund: 0.8, ao: 0.3, aoR: 0.8 });
  if (perlen) {
    for (let i = 0; i < 20; i++) { const w = (i / 20) * Math.PI * 2; b.form(oval(Math.cos(w) * (R + 3), Math.sin(w) * (R + 3), 1.5, 1.5, 0, 14), { f: m.hell, rund: 1.2, ao: 0.6, aoR: 1, glanz: 1 }); }
    rauten(b, R + 4, 5, m);
  }
  return fertig(b, DICHTE, [0, 0], 3.2);
}

/** Schmaler Goldreif mit Rauten um das gewählte Medaillon. */
function wahl(): Ebenen {
  const b = new Blatt(100, 100, 8, -50, -50);
  b.form(ring(38, 1.1), { f: metallauf(IM_GOLD, -40, 42), rund: 1, glanz: 1, win: (x, y) => Math.atan2(y, x) + 1.57 });
  rauten(b, 38, 6.4, IM_GOLD);
  return fertig(b, DICHTE, [0, 0], 3.2);
}

/** Uhrzeiger: Nadel von der Mitte nach oben, am Fuß eine Perle. */
function zeiger(): Ebenen {
  const b = new Blatt(24, 48, 10, -12, -36);
  b.form([[-1.7, 0], [-1.3, -16], [0, -R + 0.6], [1.3, -16], [1.7, 0]], { f: goldlauf(-R, 4), rund: 1.4, ao: 0.5, glanz: 1 });
  b.form(oval(0, 0, 3.6, 3.6), { f: GOLD_H, rund: 2.4, ao: 0.6, aoR: 1.4, glanz: 1 });
  return fertig(b, DICHTE, [0, 0], 1.8);
}

export const medaillons: Stueck[] = [
  stueck('medaillon', DICHTE, { ...Object.fromEntries(Object.entries(ZEICHEN).map(([n, [f, z]]) => [n, still(() => email(f, z))])), kranz: still(() => kranz(IM_GOLD)), 'kranz-silber': still(() => kranz(IM_SILBER)), 'kranz-dunkel': still(() => kranz(IM_EISEN, false)), wahl: still(wahl), zeiger: still(zeiger) }),
];
