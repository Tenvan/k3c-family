// Königsbarke vom Nil in vier Bauzuständen: Papyrusform mit hochgezogenen Enden, Rahsegel am Doppelmast und Lotosknauf am Heck.
// Deckhöhe, Länge und Merkpunkte wie `houses/ship.ts`, weil das Spiel die Fracht auf dieselbe Stelle setzt.
import { fbm, glied, klemme, kurve, mix, type Gl, type Pt } from '../../core';
import { krone } from '../shared/build/cloth';
import { BLAU, GOLD, HOLZ_FRISCH, LEINEN, SEIL, stimme, type Ton } from '../shared/build/materials';
import { holzstoss, seilrolle, streu } from '../houses/goods';
import { DECK, Rumpf } from '../houses/hull';
import { laterne } from '../houses/openings';
import { Haus } from '../houses/sheet';
import { balken, leiter, stange } from '../houses/timber';
import { maser } from '../houses/tones';
import { saegebock } from '../houses/tools';
import { saeule } from './columns';
import { block, krug, stoff } from './home';
import { LAPIS, OCKER, OCKERROT, PALMHOLZ, SCHILFROHR, TUERKIS } from './stuffs';

const ZEDER: Ton = { g: [0.56, 0.36, 0.2], d: [0.29, 0.17, 0.1], h: [0.77, 0.55, 0.34] };
const MX = 14;

/** Sichelrumpf: flach in der Mitte, an Bug und Heck laufen Kiel und Reling weit nach oben zusammen. */
export class Sichel extends Rumpf {
  override p(s: number, u: number): [number, number] {
    const x = mix(mix(-250, -286, u), mix(226, 276, u), s), a = Math.max(0, (-x - 100) / 186), b = Math.max(0, (x - 96) / 180);
    const oben = DECK - 82 * a ** 2.1 - 74 * b ** 2.1, unten = -3 - 118 * a ** 2 - 106 * b ** 2;
    return [x, mix(unten, oben, u) - this.hub];
  }
}

function stapel(h: Haus, hub: number): void {
  for (const [i, x] of [-120, -40, 40, 116].entries()) for (let l = 0; l < 3; l++) balken(h, [x - 15 + l * 2, 1 - l * (hub / 3), x + 15 - l * 2, 1 - l * (hub / 3)], hub / 5.4, 10 + i * 3 + l, l % 2 ? HOLZ_FRISCH : PALMHOLZ);
  for (const [i, x] of [-196, -84, 80, 188].entries()) stange(h, [[x + (i < 2 ? -30 : 30), 4, 4], [x, -86 - (i % 3 ? 0 : 34), 3.4]], 30 + i, PALMHOLZ);
}

function werkplatz(h: Haus): void {
  holzstoss(h, -270, 5, 4, 3, 7.5, 40, PALMHOLZ);
  saegebock(h, 234, 5, 46, 34, 44);
  seilrolle(h, -160, -9, 11, 46);
  krug(h, 126, 5, 11, 32, 47);
  krug(h, 146, 5, 9, 25, 48, OCKER);
  streu(h, -280, 280, 110, 49, HOLZ_FRISCH);
}

/** Steven an Bug und Heck: decken die Enden der Planken ab. */
function steven(h: Haus, r: Sichel, t: Ton): void {
  for (const s of [0, 1]) h.form(glied([-0.02, 0.2, 0.45, 0.7, 1.02].map((u): Gl => [...r.p(s, u), 5.6 - Math.abs(u - 0.5)]), 5), { f: maser(170 + s, t, s ? -1.2 : 1.2, 0.1), rund: 4, ao: 0.5, aoR: 3 });
}

function gerippe(): Haus {
  const h = new Haus(620, 200, 12), r = new Sichel(h, 18), spanten = Array.from({ length: 13 }, (_v, i) => 0.07 + i * 0.0715);
  stapel(h, 18);
  r.planken(0.02, 0.34, 3, HOLZ_FRISCH, 85);
  for (const [i, s] of spanten.entries()) r.spant(s, HOLZ_FRISCH, 90 + i);
  for (const u of [0, 0.6, 1]) h.form(glied(r.linie(u, u ? 2.6 : 5, 0.004, 0.996, 24), 4), { f: maser(110 + u * 9, u ? HOLZ_FRISCH : ZEDER, 0, 0.3), rund: 2.6, ao: 0.5, aoR: 2.6, win: 0 });
  steven(h, r, ZEDER);
  leiter(h, [-60, 5, -78, -112], 9, 125, PALMHOLZ);
  werkplatz(h);
  return h;
}

/** Kajüte am Heck aus bunt gewebten Matten, am Bug ein kleiner Baldachin. */
function aufbauten(h: Haus, d: number, bemalt: boolean): void {
  h.form([[-216, d - 28], [-214, d - 74], [-128, d - 74], [-126, d + 2]], { f: (x, y) => bemalt ? stimme([OCKERROT, OCKER, LAPIS, OCKER][Math.floor((x + 300) / 10) % 4], Math.sin(y * 0.9) * 0.4 - 0.1) : stimme(SCHILFROHR, Math.sin(x * 1.1 + Math.floor(y / 5) * 1.6) * 0.5), rund: 3, ao: 0.6, aoR: 6 });
  for (const x of [-190, -152]) h.form([[x - 9, d - 34], [x - 9, d - 56], [x + 9, d - 56], [x + 9, d - 34]], { f: [0.3, 0.17, 0.08], rund: 1.5, lk: 0.7, ao: 0.5, aoR: 3 }).leuchte(bemalt ? [0.9, 0.58, 0.24] : [0.1, 0.06, 0.03]);
  if (bemalt) block(h, { x0: -218, x1: -126, oben: d - 73, unten: d - 68, st: stoff(5), seed: 132, anlauf: 0, band: false, sims: 10 });
  else balken(h, [-222, d - 76, -122, d - 76], 3.4, 133, PALMHOLZ);
  for (const x of [136, 196]) {
    if (bemalt) saeule(h, { x, y0: d - (x > 150 ? 22 : 4), y1: d - 62, d: 3.4, stoff: stoff(5), seed: 134 + x, kopf: 'knospe' });
    else balken(h, [x, d - 4, x, d - 62], 2.6, 134 + x, PALMHOLZ);
  }
  h.form(kurve([[126, d - 62, 1], [128, d - 70], [166, d - 74], [204, d - 70], [206, d - 62, 1]], true, 5), { f: (x) => stimme(bemalt && Math.floor(x / 9) % 2 ? OCKERROT : LEINEN, 0.1), rund: 3, ao: 0.5, aoR: 4, win: 0 });
}

/** Farbband mit Lotosblüten unter der Reling, am Kiel Algen. */
function bemalung(h: Haus, r: Sichel): void {
  r.farbe(0.7, 0.9, TUERKIS, 195);
  for (let i = 0; i < 26; i++) { const [x, y] = r.p(0.06 + i * 0.0352, 0.8); h.form(kurve([[x - 5, y + 5], [x, y - 6], [x + 5, y + 5], [x, y + 2]], true, 4), { f: stimme(i % 2 ? OCKERROT : OCKER, 0.2), rund: 1.6, ao: 0.4, aoR: 1.6 }); }
  for (const u of [0.69, 0.91]) h.form(glied(r.linie(u, 1.4, 0, 1, 24), 4), { f: GOLD.g, rund: 1, ao: 0.4, aoR: 1.4, glanz: 0.6 });
  h.form(r.gang(0, 0.32).map(([x, y]): [number, number] => [x, y]), { f: (x, y) => stimme({ g: [0.18, 0.27, 0.23], d: [0.1, 0.16, 0.15], h: [0.32, 0.4, 0.28] }, fbm(x / 9, y / 5, 3, 4) * 2 - 1), a: 0.4, rund: 0.5, ao: 0 });
}

function rumpf(h: Haus, r: Sichel, bemalt: boolean): void {
  const t = bemalt ? ZEDER : HOLZ_FRISCH, d = DECK - r.hub;
  for (let x = -112; x < 118; x += 15) stange(h, [[x, d, 1.6], [x, d - 20, 1.5]], 130 + x, bemalt ? ZEDER : PALMHOLZ, { lk: 0.7 });
  balken(h, [-118, d - 21, 122, d - 21], 2.4, 131, bemalt ? LAPIS : PALMHOLZ, { lk: 0.85 });
  aufbauten(h, d, bemalt);
  r.planken(0.02, 1, 8, t, 180);
  if (bemalt) bemalung(h, r);
  for (const u of [0, 1]) h.form(glied(r.linie(u, u ? 4 : 4.6, 0, 1, 24), 4), { f: maser(196 + u, bemalt ? ZEDER : PALMHOLZ, 0, 0.2), rund: 3, ao: 0.5, aoR: 3, win: 0 });
  steven(h, r, bemalt ? ZEDER : PALMHOLZ);
  balken(h, [-118, d - 1, 122, d - 1], 3, 198, HOLZ_FRISCH);
}

function roh(): Haus {
  const h = new Haus(620, 260, 12), r = new Sichel(h, 18);
  stapel(h, 18);
  rumpf(h, r, false);
  leiter(h, [8, 5, -10, DECK - 30], 9, 220, PALMHOLZ);
  werkplatz(h);
  return h;
}

/** Breites Rahsegel; der Wind bläht es nach rechts. */
function segel(h: Haus): void {
  const o = -430, u = -214, l = MX - 118, B = 236, p = (a: number, v: number): [number, number] => [l + a * B + Math.sin(v * 2.7) * 15 * (0.5 + a) - (a - 0.5) * 16 * v, mix(o, u, v) + Math.sin(a * Math.PI) * (v * 15 - 5)], rand: Pt[] = [];
  for (const f of [(t: number) => p(t, 0), (t: number) => p(1, t), (t: number) => p(1 - t, 1), (t: number) => p(0, 1 - t)]) for (let i = 0; i < 8; i++) rand.push([...f(i / 8), i ? 0 : 1]);
  h.form(kurve(rand, true, 4), { f: (x, y) => { const v = klemme((y - o) / (u - o)); return stimme(v > 0.86 || (v > 0.06 && v < 0.13) ? OCKERROT : v > 0.8 || (v > 0.03 && v < 0.16) ? OCKER : LEINEN, (fbm(x / 26, y / 40, 3, 8) - 0.5) * 1.2 + 0.25 - v * 0.3); }, rund: 34, ao: 0.4, aoR: 7, win: 1.57 });
  for (let i = 1; i < 8; i++) h.wulst(glied([0, 0.33, 0.66, 1].map((v): Gl => [...p(i / 8, v), 1.6 + v * 1.6])), i % 2 ? 0.5 : -0.5, 3.4, i % 2 ? 0.1 : -0.1);
  const [x, y] = p(0.5, 0.5);
  for (const q of [-1, 1]) for (let i = 0; i < 9; i++) h.form(glied([[x + q * (24 + i * 7), y - 9 + i * 0.6, 3.4], [x + q * (27 + i * 7.6), y + 16 - i * 1.5, 2.6]]), { f: stimme([LAPIS, TUERKIS, OCKERROT][i % 3], 0.1), rund: 1.6, ao: 0.3, aoR: 1.6 });
  const rund = Array.from({ length: 14 }, (_v, i): Pt => [x + Math.cos(i * 0.4488) * 27, y + Math.sin(i * 0.4488) * 26]);
  h.form(kurve(rund, true, 5), { f: stimme(BLAU, 0), rund: 3, ao: 0.3, aoR: 2 }).strich([...rund, rund[0]].map(([a, b]): Gl => [a, b, 1.7]), GOLD.g, { glanz: 0.5 });
  krone(h, x, y + 2, 16);
  for (const [a, e, f] of [[0, -114, -116], [1, 118, -116]]) h.strich([[...p(a, 1), 1], [e, f, 1]], SEIL, { ao: 0.2, aoR: 1 });
  h.form(glied([[l - 10, o + 1, 3], [MX, o - 4, 5], [l + B + 10, o + 1, 3]]), { f: maser(240, ZEDER, 0, 0.2), rund: 3.4, ao: 0.5, aoR: 4, win: 0 });
}

/** Lotosblüte aus Gold am Ende eines Stevens. */
function lotos(h: Haus, x: number, y: number, w: number, k: number): void {
  const p = (u: number, v: number): [number, number] => [x + (Math.cos(w) * v - Math.sin(w) * u) * k, y + (Math.sin(w) * v + Math.cos(w) * u) * k];
  for (const [i, u] of [-1, 1, -0.5, 0.5, 0].entries()) h.form(glied([[...p(u * 4, 0), 3.6 * k], [...p(u * 11, 14), 4.6 * k], [...p(u * 15, 28), 0.5]]), { f: stimme(i < 2 ? TUERKIS : i < 4 ? OCKER : GOLD, 0.25), rund: 3, glanz: 0.6, ao: 0.5, aoR: 3 });
  h.form(glied([[...p(-6, 0), 2.6 * k], [...p(6, 0), 2.6 * k]]), { f: stimme(OCKERROT, 0.2), rund: 2, ao: 0.5, aoR: 2 });
}

function fertig(): Haus {
  const h = new Haus(620, 514, 8), r = new Sichel(h, 0), top: [number, number] = [MX, -474];
  const seil = (p: Gl[]) => h.strich(p, SEIL, { ao: 0.25, aoR: 1.2 });
  for (const q of [-1, 1]) h.form(glied([[MX + q * 22, DECK, 5.4], [MX + q * 12, -290, 4.6], [top[0] + q * 3, top[1], 3]]), { f: maser(230 + q, ZEDER, 1.57, 0.2), rund: 4, ao: 0.4, aoR: 3 });
  for (let y = -124; y > -420; y -= 30) { const w = mix(20, 4, (-y - 94) / 380); balken(h, [MX - w, y, MX + w, y], 1.8, 231 - y, PALMHOLZ); }
  rumpf(h, r, true);
  for (const x of [-270, -236]) seil([[...top, 1], [x, x < -250 ? -176 : -166, 1]]);
  for (const x of [270, 226]) seil([[...top, 1], [x, x > 250 ? -166 : -140, 1]]);
  segel(h);
  const p: Pt[] = [0, 0.25, 0.5, 0.75, 1].map((u) => [MX + 2 + u * 82, -494 + Math.sin(u * 5.2) * 5 + u * 6]), q: Pt[] = [1, 0.75, 0.5, 0.25, 0].map((u) => [MX + 2 + u * 82, -478 + Math.sin(u * 5.2) * 5 - u * 7]);
  h.form(kurve([...p, ...q], true, 5), { f: (x, y) => stimme(BLAU, (fbm(x / 10, y / 12, 3, 5) - 0.4) * 1.2), rund: 3, ao: 0.3, aoR: 2 });
  h.form(glied([[MX, -470, 2.4], [MX, -496, 2.2]]), { f: GOLD.g, rund: 2, glanz: 0.7 });
  // Steven, Ruder, Laternen
  const [hx, hy] = r.p(0, 0.6), [bx, by] = r.p(1, 0.6);
  h.form(glied([[hx + 8, hy + 6, 9], [hx - 1, hy - 12, 7], [hx + 5, hy - 24, 5]]), { f: maser(250, ZEDER, 1, 0.2), rund: 5, ao: 0.5, aoR: 4 });
  h.form(glied([[bx - 10, by + 6, 9], [bx - 1, by - 12, 7], [bx + 1, by - 26, 5]]), { f: maser(251, ZEDER, 1, 0.2), rund: 5, ao: 0.5, aoR: 4 });
  lotos(h, hx + 6, hy - 25, -0.75, 1);
  lotos(h, bx + 1, by - 26, -1.35, 0.9);
  for (const x of [-232, -208]) { stange(h, [[x + 34, -192, 2.6], [x - 14, -42, 2.6]], 252 + x, ZEDER); h.form(kurve([[x - 7, -62, 1], [x - 19, -58], [x - 32, -14], [x - 22, -6], [x - 10, -16], [x - 3, -56, 1]], true, 6), { f: (X, Y) => stimme(OCKER, (fbm(X / 5, Y / 9, 2, x) - 0.5) * 1.4), rund: 4, ao: 0.6, aoR: 4 }); }
  balken(h, [-276, -190, -276, -218], 1.8, 256, ZEDER);
  laterne(h, -276, -214, stoff(3), 'licht', { gross: 1.4, r: 120, k: 1 });
  balken(h, [209, -118, 209, -180], 2, 258, ZEDER);
  laterne(h, 214, -176, stoff(3), 'licht2', { gross: 1, r: 80, k: 0.8 });
  // großes Auge am Bug, das über den Fluss wacht
  const [ax, ay] = r.p(0.86, 0.5);
  h.form(kurve([[ax - 17, ay + 2], [ax - 4, ay - 9], [ax + 12, ay - 8], [ax + 19, ay], [ax + 4, ay + 7]], true, 6), { f: LEINEN.h, rund: 3, ao: 0.4, aoR: 2 }).strich([[ax - 19, ay + 2, 1.6], [ax - 4, ay - 10, 1.9], [ax + 13, ay - 9, 1.8], [ax + 24, ay - 1, 1.2]], LAPIS.d).strich([[ax + 1, ay - 2, 5], [ax + 2, ay - 2, 5]], [0.08, 0.07, 0.1]);
  return h;
}

export const schiff = (nr: number): Haus => (nr === 1 ? gerippe() : nr === 2 ? roh() : fertig());
