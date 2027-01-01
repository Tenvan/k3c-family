// Ronin: tief sitzender Strohhut, darunter nur Schatten und Glut; zerschlissener Reisemantel über Kimono und weiter Hose, rote Scheide am Gürtel. Einheiten: stehend rund 1000 hoch.
import { fbm, glatt, glied, hex, klemme, kurve, mix, mix3, zufall, type Gl, type Pt, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, strecke, zwischen, type Abb, type P2 } from '../foes/rig';
import { waffe, type Gerippe, type Mass, type Waffenhaltung } from '../foes/skeleton';
import { stoff } from '../foes/tones';
import { hand } from '../foes-mine/zombieLimbs';
import { aermel, band, fransen, gross, hosenbein, katana, scheide, schuh } from './gear';
import { ELFENBEIN, HOHL, LACK_D, ROT, ROT_D, STROH, STROH_D, STROH_H, tuch } from './tones';

export const MASS: Mass = { bein: [236, 226], arm: [226, 216], rumpf: 232, schulterN: [-64, -84], schulterF: [84, -80], huefteN: [-44, 18], huefteF: [44, 12], knoechel: 56, ballen: 78, ferse: 58 };
export type Roningerippe = Gerippe<Waffenhaltung> & { ph: number };
/** Langes Schwert: Abstand von der Hand bis zur Spitze. */
export const KLINGE = 640;
/** Augen unter der Krempe: nah und fern. */
export const AUGEN = [{ u: 44, v: 26, l: 14 }, { u: 100, v: 25, l: 9 }];

const MANTEL = hex('#625a6c');
const MANTEL_D = hex('#221c2a');
const MANTEL_H = hex('#8b8494');
const KIMONO = hex('#8d8273');
const KIMONO_D = hex('#40372f');
const HOSE = hex('#6c6a58');
const HOSE_D = hex('#2a2822');
const WICKEL = hex('#a59a84');
const HAUT = hex('#b08c78');
const HAUT_D = hex('#543a38');
const haut = (o: P2) => stoff(HAUT, HAUT_D, 26, 8, o);

/** Reisemantel: hängt von den Schultern bis zur Wade, am Saum zerrissen; weht mit dem Schwung des Leibs. */
function mantel(b: Fellblatt, g: Roningerippe): void {
  const { brust: B, h, ph } = g, t0 = B(40, -128), t1 = B(-104, -96), L = 560, r = zufall(17);
  const H = (u: number, v: number): P2 => {
    const a = zwischen(t1, t0, u), w = ((-h.schw * (0.4 + 0.8 * v) - Math.max(0, h.weh) * 0.9 * v - 20 - 9 * v * Math.sin(6.283 * (ph - v * 0.5 - u * 0.2))) * Math.PI) / 180, l = L * v * (1 - 0.14 * u);
    return [a[0] + Math.sin(w) * l - 120 * v ** 0.7 * (1 - u), Math.min(-14 - 14 * u, a[1] + Math.cos(w) * l)];
  };
  const saum: Pt[] = [];
  for (let i = 0; i <= 7; i++) saum.push([...H(i / 7, 0.94 + 0.07 * r()), 1], ...(i < 7 ? [[...H((i + 0.5) / 7, 0.78 + 0.1 * r()), 1] as Pt] : []));
  b.form(kurve([t0, t1, H(-0.08, 0.25), H(-0.05, 0.6), ...saum, H(1, 0.4)]), { f: tuch(MANTEL, MANTEL_D, 61, B(0, 0)), rund: 50, ao: 0.4, lk: 0.82, win: 1.7 });
  for (let i = 0; i < 4; i++) b.wulst(glied([0.16, 0.45, 0.75, 0.95].map((v, k) => [...H(0.12 + i * 0.24 + 0.03 * Math.sin(v * 5 + i), v), 8 + k * 3] as Gl)), i % 2 ? -1 : 1, 20, i % 2 ? -0.24 : 0.16);
  // Flicken und Löcher
  b.form(kurve(F([[0, 0, 1], [56, 6, 1], [50, 62, 1], [-4, 54, 1]], (x, y) => H(0.32 + x / 300, 0.5 + y / 520))), { f: stoff(hex('#7c5a48'), hex('#3a2622'), 24, 9, B(0, 0)), rund: 9, ao: 0.35, aoR: 5, nur: true });
  b.form(kurve(F([[0, 0, 1], [20, 14, 1], [6, 44, 1], [-12, 20, 1]], (x, y) => H(0.72 + x / 300, 0.66 + y / 520))), { f: HOHL, rund: 6, ao: 0, lk: 0.5, nur: true });
  for (let i = 0; i < 8; i++) fransen(b, H(i / 8, 0.92), H((i + 1) / 8, 0.94), { n: 2, l: 46, b: 7, w: -h.schw - 14, f: MANTEL, d: MANTEL_D, seed: 70 + i, lk: 0.85 });
}

/** Kimono mit Kreuzkragen, darüber die vorderen Bahnen des Mantels und die Schärpe. */
function rumpf(b: Fellblatt, g: Roningerippe): void {
  const { brust: B, becken: P } = g;
  b.form(kurve([...F([[26, -138], [82, -112], [108, -30], [96, 70]], B), ...F([[92, -60], [92, 20], [60, 58], [-60, 56], [-94, 14], [-88, -70]], P), ...F([[-98, 50], [-112, -30], [-92, -110], [-30, -142]], B)]), { f: tuch(KIMONO, KIMONO_D, 11, B(0, 0)), rund: 60, ao: 0.5, win: 1.3 });
  b.form(glied(G([[62, -124, 15], [70, -40, 16], [34, 70, 15]], B)), { f: ELFENBEIN, rund: 10, ao: 0.4, aoR: 7 });
  b.form(glied(G([[20, -136, 15], [54, -46, 18], [88, 44, 15]], B)), { f: tuch(hex('#6a5e70'), MANTEL_D, 12, B(0, 0)), rund: 12, ao: 0.5, aoR: 8 });
  // Mantelbahn vorn, steht offen
  b.form(kurve([...F([[-40, -138], [14, -128], [30, -40], [18, 80]], B), ...F([[10, 20], [-94, 26], [-102, -60]], P), ...F([[-116, -20], [-100, -104]], B)] as Pt[]), { f: tuch(MANTEL, MANTEL_D, 62, B(0, 0)), rund: 44, ao: 0.6, win: 1.4 });
  b.wulst(glied(G([[-20, -100, 12], [-10, 20, 16]], B)), 0.8, 18, 0.14).wulst(glied(G([[-62, -80, 9], [-58, 60, 14]], B)), -0.9, 14, -0.26);
  b.strich(G([[14, -128, 5], [30, -40, 6], [18, 80, 5]], B), MANTEL_H, { a: 0.8 });
}

/** Schärpe mit Knoten und die Schöße darunter. */
function schoss(b: Fellblatt, g: Roningerippe): void {
  const { becken: P, h, ph } = g, w = (-h.schw * 0.8 * Math.PI) / 180, H = (x: number, l: number): P2 => {
    const [a, c] = P(x, 0);
    return [a + Math.sin(w) * l + x * 0.14 * (l / 160), Math.min(-12, c + Math.cos(w) * l)];
  };
  b.form(kurve([P(-98, -40), H(-108, 60), [...H(-114, 168), 1], [...H(-70, 140), 1], [...H(-44, 186), 1], [...H(-8, 150), 1], [...H(14, 120), 1], H(6, 40), P(20, -40)] as Pt[]), { f: tuch(MANTEL, MANTEL_D, 63, P(0, 0)), rund: 26, ao: 0.5, win: 1.6 });
  b.wulst(glied([[...H(-64, 0), 8], [...H(-72, 150), 12]]), -1, 13, -0.24).wulst(glied([[...H(-30, 10), 7], [...H(-30, 140), 10]]), 0.8, 12, 0.1);
  b.form(glied(G([[-98, -34, 23], [0, -16, 26], [100, -40, 23]], P)), { f: tuch(ROT, ROT_D, 41, P(0, 0)), rund: 16, ao: 0.6, aoR: 11 });
  b.wulst(glied(G([[-90, -32, 5], [0, -12, 6], [94, -36, 5]], P)), -0.9, 6, -0.3);
  for (const [i, x] of [30, 50].entries()) band(b, { ort: P(x, -14), l: 190 - i * 40, b: 13, w: -h.schw * 1.2 - 4 + i * 10, ph, f: ROT, d: ROT_D, seed: i, wellig: 0.25, biegt: -Math.max(0, h.weh) });
  b.form(glied(G([[32, -20, 20], [54, -16, 20]], P)), { f: tuch(ROT, ROT_D, 42, P(0, 0)), rund: 14, ao: 0.5, aoR: 8 });
}

/** Gesicht im Schatten: kantiges Kinn mit Stoppeln, der Rest ist Dunkel. */
function gesicht(b: Fellblatt, K: Abb, maul: number): void {
  const t = maul * 16;
  b.form(glied(G([[-36, 130, 46], [-10, 50, 50]], K)), { f: mix3(HAUT_D, LACK_D, 0.4), rund: 26, ao: 0.4, lk: 0.7 });
  b.feinform(kurve(F([[-40, -40], [110, -40], [118, 20], [132, 46], [116, 56], [118, 84 + t], [84, 116 + t], [30, 104], [-20, 60]], K)), { f: haut(K(0, 0)), rund: 26, ao: 0.4, win: 1.2, lk: 0.8 });
  // Schlagschatten der Krempe
  b.feinform(kurve(F([[-50, -50], [124, -50], [124, 40], [70, 52], [0, 52], [-46, 40]], K)), { f: HOHL, rund: 12, ao: 0.5, lk: 0.35 }, 0.8);
  b.haar(G([[84, 78, 2], [104, 76 + t * 0.4, 4 + t * 0.5], [116, 77, 2]], K), hex('#2a1214'), undefined, { fein: 0.8 });
  const r = zufall(8);
  for (let i = 0; i < 16; i++) b.haar(G([[40 + r() * 70, 88 + r() * 14 + t, 3.4], [44 + r() * 66, 112 + r() * 22 + t, 0.8]], K), LACK_D, hex('#4a3c40'), { deck: 0.8 });
}

/** Strohhut (Kasa): flacher Kegel, Halme laufen von der Spitze zur Krempe, vorn ausgebissen. */
function strohhut(b: Fellblatt, K: Abb): void {
  const S: P2 = [-2, -118], r = zufall(41), m = K(0, 0), rand = (t: number): P2 => [mix(-186, 208, t), 6 + 44 * Math.sin(Math.PI * t) + 16 * t];
  const zacken: Pt[] = Array.from({ length: 15 }, (_v, i) => {
    const [x, y] = rand(1 - i / 14);
    return [x, y + (i % 2 ? -7 : 5) + (i === 3 || i === 9 ? -16 : 0), i % 2 ? 1 : 0];
  });
  b.form(kurve(F([S, [70, -84], ...zacken, [-80, -76]], K)), { f: (x, y): RGB => mix3(STROH, STROH_D, klemme(fbm((x - m[0]) / 30 + 20, (y - m[1]) / 20 + 20, 3, 5) * 1.6 - 0.5)), rund: 46, ao: 0.8, aoR: 20, win: 1.4 });
  for (let i = 0; i < 62; i++) {
    const t = (i + r()) / 62, [x, y] = rand(t), k = r(), v = 0.06 + r() * 0.3, l = 0.9 + r() * 0.16, hell = glatt(0.1, 0.62, t) * glatt(1.1, 0.7, t);
    b.haar(G([[mix(S[0], x, v), mix(S[1], y, v) - 3, 2.4], [mix(S[0], x, 0.6), mix(S[1], y, 0.6) - 8, 3.6], [mix(S[0], x, l), mix(S[1], y, l), 1.6]], K), mix3(STROH_D, STROH, k), mix3(STROH, STROH_H, k * hell), { nk: 0.35, deck: 0.85, fein: 0.4 });
  }
  for (const t of [0.36, 0.68, 0.94]) b.strich(G([0, 0.25, 0.5, 0.75, 1].map((u) => {
    const [x, y] = rand(u);
    return [mix(S[0], x, t), mix(S[1], y, t) - 6 * (1 - t), 3.4] as Gl;
  }), K), STROH_D, { a: 0.8, nur: true });
  b.form(glied(G([[-14, -116, 12], [10, -116, 12]], K)), { f: STROH_D, rund: 9, ao: 0.4, aoR: 6 });
}

export function male(b: Fellblatt, g: Roningerippe): void {
  const { h, kopf: K, ph } = g, haelt = h.keule > 0.5, zwei = h.zwei > 0.5, vorn = h.kvorn > 0.5, wF = strecke(g.armF.ellbogen, g.armF.hand), wN = strecke(g.armN.ellbogen, g.armN.hand), weh = h.schw * 2 + Math.max(0, h.weh) * 2;
  const schwert = () => katana(b, waffe(h), h.kwi, { l: KLINGE, breit: 21, griff: 104, band: ROT });
  const bein = { weit: 88, hell: HOSE, dunkel: HOSE_D, wickel: WICKEL, band: KIMONO_D }, fuss = { k: 56, socke: hex('#cfc4ac'), riemen: ROT_D };
  mantel(b, g);
  if (!vorn) schwert();
  aermel(b, g.armF, { lk: 0.66, seed: 3, breit: 54, hell: MANTEL, dunkel: MANTEL_D, hang: 90, weh, wickel: WICKEL });
  if (!zwei) hand(b, g.armF.hand, wF, 0.75, 0, haut(g.armF.hand));
  schuh(b, g.beinF, { ...fuss, lk: 0.6, seed: 12 });
  hosenbein(b, g.beinF, { ...bein, lk: 0.6, seed: 13 });
  schuh(b, g.beinN, { ...fuss, lk: 1, seed: 16 });
  hosenbein(b, g.beinN, { ...bein, lk: 1, seed: 17 });
  rumpf(b, g);
  scheide(b, g.becken(40, -30), 286 - h.pw * 0.4 + h.schw * 0.5, 400, ROT);
  schoss(b, g);
  band(b, { ort: g.brust(-60, -130), l: 230, b: 20, w: -70 - h.weh, ph, f: ROT, d: ROT_D, seed: 3, wellig: 0.5, lk: 0.85, biegt: 24 });
  gesicht(b, K, h.maul);
  b.form(kurve(F([[-84, -112], [-30, -150], [50, -146], [86, -112], [60, -84], [-20, -78], [-76, -84]], g.brust)), { f: tuch(ROT, ROT_D, 44, g.brust(0, 0)), rund: 20, ao: 0.6, win: 0.1 });
  b.wulst(glied(G([[-66, -104, 7], [0, -112, 9], [70, -116, 7]], g.brust)), -0.9, 9, -0.22);
  strohhut(b, gross(K, 1.14));
  if (vorn) schwert();
  aermel(b, g.armN, { lk: 1, seed: 4, breit: 58, hell: MANTEL, dunkel: MANTEL_D, hang: 120, weh, wickel: WICKEL });
  hand(b, g.armN.hand, wN, 1, haelt ? 1 : 0, haut(g.armN.hand));
  if (zwei && vorn) hand(b, g.armF.hand, wF, 0.9, 1, haut(g.armF.hand));
}
