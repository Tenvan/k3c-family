// Königsschiff von Sengoku in vier Bauzuständen: breiter Rumpf mit hohem Heck, Kampfhaus mit Ziegeldach, großes Mattensegel und Drachenkopf am Bug.
// Deckhöhe, Länge und Merkpunkte wie `houses/ship.ts`, weil das Spiel die Fracht auf dieselbe Stelle setzt.
import { fbm, glied, klemme, kurve, mix, type Gl, type Pt } from '../../core';
import { krone } from '../shared/build/cloth';
import { BLAU, GOLD, HOLZ_FRISCH, LEINEN, SEIL, stimme } from '../shared/build/materials';
import { holzstoss, seilrolle, streu } from '../houses/goods';
import { DECK, Rumpf } from '../houses/hull';
import { Haus } from '../houses/sheet';
import { balken, leiter, stange } from '../houses/timber';
import { maser } from '../houses/tones';
import { saegebock } from '../houses/tools';
import { lampion, reisballen, rohr } from './goods';
import { dach, fachwand, papier } from './parts';
import { ART, BAMBUS_ALT, INDIGO, ZEDER, ZINNOBER } from './stuffs';

const MX = 14;

/** Rumpf: breiter Kasten mit steilem, hohem Heckspiegel und langem, spitz ansteigendem Bug. */
class Schiffsrumpf extends Rumpf {
  override p(s: number, u: number): [number, number] {
    const x = mix(mix(-236, -276, u), mix(196, 268, u ** 1.3), s), a = Math.max(0, (-x - 116) / 160), b = Math.max(0, (x - 122) / 146);
    return [x, mix(-3 - 26 * a ** 2 - 74 * b ** 2.2, DECK - 38 * a ** 1.2 - 50 * b ** 1.7, u) - this.hub];
  }
}

function stapel(h: Haus, hub: number): void {
  for (const [i, x] of [-140, -50, 40, 120].entries()) for (let l = 0; l < 3; l++) balken(h, [x - 15 + l * 2, 1 - l * (hub / 3), x + 15 - l * 2, 1 - l * (hub / 3)], hub / 5.4, 10 + i * 3 + l, l % 2 ? HOLZ_FRISCH : ZEDER);
  for (const [i, x] of [-206, -90, 84, 176].entries()) rohr(h, x + (i < 2 ? -30 : 30), 4, x, -88 - (i % 3 ? 0 : 22), 3.4, 30 + i, BAMBUS_ALT);
}

function werkplatz(h: Haus): void {
  holzstoss(h, -270, 5, 4, 3, 7.5, 40, ZEDER);
  saegebock(h, 236, 5, 46, 34, 44);
  seilrolle(h, -160, -9, 11, 46);
  for (let i = 0; i < 4; i++) rohr(h, 140 + i * 3, 3 - i * 5, 214 + i * 2, 2 - i * 5, 2.8, 47 + i);
  streu(h, -280, 280, 110, 49, HOLZ_FRISCH);
}

/** Vordersteven und Heckbalken: decken die Enden der Planken ab. */
function steven(h: Haus, r: Schiffsrumpf, lackiert: boolean): void {
  for (const s of [0, 1]) h.form(glied([-0.02, 0.2, 0.45, 0.7, 1.04].map((u): Gl => [...r.p(s, u), 6 - Math.abs(u - 0.5)]), 5), { f: lackiert ? stimme(ZINNOBER, 0.1) : maser(170 + s, ZEDER, s ? -1.2 : 1.2, 0.1), rund: 4, ao: 0.5, aoR: 3 });
}

function gerippe(): Haus {
  const h = new Haus(620, 200, 12), r = new Schiffsrumpf(h, 18);
  stapel(h, 18);
  r.planken(0.02, 0.34, 3, HOLZ_FRISCH, 85);
  for (let i = 0; i < 13; i++) r.spant(0.07 + i * 0.0715, HOLZ_FRISCH, 90 + i);
  for (const u of [0, 0.6, 1]) h.form(glied(r.linie(u, u ? 2.6 : 5, 0.004, 0.996, 24), 4), { f: maser(110 + u * 9, u ? HOLZ_FRISCH : ZEDER, 0, 0.3), rund: 2.6, ao: 0.5, aoR: 2.6, win: 0 });
  steven(h, r, false);
  leiter(h, [-60, 5, -78, -112], 9, 125, ZEDER);
  werkplatz(h);
  return h;
}

/** Kampfhaus am Heck und Reling mit Schilden; `fertig` bringt Dach, Lack und Licht. */
function aufbauten(h: Haus, d: number, fertig: boolean): void {
  if (fertig) {
    fachwand(h, 5, { x0: -244, x1: -136, oben: d - 78, unten: d - 14, n: 4, seed: 130, bretter: 20 });
    for (let i = 0; i < 4; i++) papier(h, 5, -230.5 + i * 27, d - 42, 8.5, 22);
    dach(h, 5, { x: -190, y: d - 75, h: 34, first: 40, traufe: 74, wand: 54, seed: 131, ecke: 9 });
  } else for (let i = 0; i < 6; i++) { const x = -242 + i * 21; balken(h, [x, d - 14, x, d - 76], 2.6, 130 + i, HOLZ_FRISCH); if (i < 5) balken(h, [x, d - 74, x + 21, d - 74], 2.2, 137 + i, HOLZ_FRISCH); }
  for (let x = -120; x <= 124; x += 17) balken(h, [x, d, x, d - 20], 1.7, 140 + x, fertig ? ZINNOBER : HOLZ_FRISCH);
  for (const y of [-11, -20]) balken(h, [-122, d + y, 126, d + y], 1.8, 141 - y, fertig ? ZINNOBER : HOLZ_FRISCH);
}

/** Farbband mit Wellen unter der Reling, Schilde mit Krone, am Kiel Algen. */
function bemalung(h: Haus, r: Schiffsrumpf): void {
  r.farbe(0.66, 0.92, INDIGO, 195);
  for (let i = 0; i < 34; i++) { const [x, y] = r.p(0.03 + i * 0.0285, 0.75); h.form(glied([[x - 6, y + 4, 1.1], [x - 3, y - 4, 1.3], [x + 3, y - 4, 1.2], [x + 2, y + 1, 0.7]], 5), { f: LEINEN.h, rund: 1, ao: 0.2, aoR: 1 }); }
  for (const u of [0.65, 0.93]) h.form(glied(r.linie(u, 1.4, 0, 1, 24), 4), { f: GOLD.g, rund: 1, ao: 0.4, aoR: 1.4, glanz: 0.6 });
  h.form(r.gang(0, 0.32).map(([x, y]): [number, number] => [x, y]), { f: (x, y) => stimme({ g: [0.18, 0.27, 0.23], d: [0.1, 0.16, 0.15], h: [0.32, 0.4, 0.28] }, fbm(x / 9, y / 5, 3, 4) * 2 - 1), a: 0.4, rund: 0.5, ao: 0 });
}

function rumpf(h: Haus, r: Schiffsrumpf, fertig: boolean): void {
  const d = DECK - r.hub;
  aufbauten(h, d, fertig);
  r.planken(0.02, 1, 8, fertig ? ZEDER : HOLZ_FRISCH, 180);
  if (fertig) bemalung(h, r);
  for (const u of [0, 1]) h.form(glied(r.linie(u, u ? 4 : 4.6, 0, 1, 24), 4), { f: fertig && u ? stimme(ZINNOBER, 0.1) : maser(196 + u, ZEDER, 0, 0.2), rund: 3, ao: 0.5, aoR: 3, win: 0 });
  steven(h, r, fertig);
}

function roh(): Haus {
  const h = new Haus(620, 260, 12), r = new Schiffsrumpf(h, 18);
  stapel(h, 18);
  rumpf(h, r, false);
  leiter(h, [8, 5, -10, DECK - 30], 9, 220, ZEDER);
  werkplatz(h);
  return h;
}

/** Hohes Rahsegel aus senkrechten Bahnen mit Bambuslatten und dem Wappen des Königs. */
function segel(h: Haus): void {
  const o = -436, u = -196, l = MX - 92, B = 200, p = (a: number, v: number): [number, number] => [l + a * B + Math.sin(v * 2.9) * 17 * (0.5 + a) - (a - 0.5) * 8 * v, mix(o, u, v) + Math.sin(a * Math.PI) * (v * 13 - 4)], rand: Pt[] = [];
  for (const f of [(t: number) => p(t, 0), (t: number) => p(1, t), (t: number) => p(1 - t, 1), (t: number) => p(0, 1 - t)]) for (let i = 0; i < 8; i++) rand.push([...f(i / 8), i ? 0 : 1]);
  h.form(kurve(rand, true, 4), { f: (x, y) => { const v = klemme((y - o) / (u - o)), bahn = Math.floor((x - l - Math.sin(v * 2.9) * 17) / (B / 6)); return stimme(bahn === 0 || bahn === 5 ? INDIGO : LEINEN, (fbm(x / 26, y / 40, 3, 8) - 0.5) * 1.1 + 0.3 - v * 0.3); }, rund: 34, ao: 0.4, aoR: 7, win: 1.57 });
  for (let i = 1; i < 6; i++) h.wulst(glied([0, 0.33, 0.66, 1].map((v): Gl => [...p(i / 6, v), 1.6 + v * 1.4])), i % 2 ? 0.5 : -0.5, 3, i % 2 ? 0.1 : -0.1);
  for (const v of [0.25, 0.5, 0.75]) h.form(glied([0, 0.33, 0.66, 1].map((a): Gl => [...p(a, v), 1.5])), { f: stimme(BAMBUS_ALT, 0), rund: 1.2, ao: 0.5, aoR: 2.4 });
  const [x, y] = p(0.5, 0.42), rund = Array.from({ length: 18 }, (_v, i): Pt => [x + Math.cos(i * 0.349) * 38, y + Math.sin(i * 0.349) * 37]);
  h.form(kurve(rund, true, 4), { f: stimme(BLAU, 0), rund: 3, ao: 0.3, aoR: 2 }).strich([...rund, rund[0]].map(([a, b]): Gl => [a, b, 1.9]), GOLD.g, { glanz: 0.5 });
  krone(h, x, y + 2, 23);
  for (const [a, e, f] of [[0, -112, -114], [1, 120, -114]]) h.strich([[...p(a, 1), 1], [e, f, 1]], SEIL, { ao: 0.2, aoR: 1 });
  h.form(glied([[l - 12, o + 1, 3], [MX, o - 4, 5], [l + B + 12, o + 1, 3]]), { f: maser(240, ZEDER, 0, 0.2), rund: 3.4, ao: 0.5, aoR: 4, win: 0 });
}

/** Goldener Drachenkopf am Bug. */
function drache(h: Haus, x: number, y: number): void {
  const p = (a: number, c: number, d: number): Gl => [x + a, y + c, d];
  h.form(glied([p(-16, 16, 10), p(-6, -2, 9), p(0, -18, 8), p(6, -28, 8)], 6), { f: (X, Y) => stimme(GOLD, Math.sin((X + Y) * 0.9) * 0.4), rund: 7, glanz: 0.7, ao: 0.6, aoR: 5 });
  h.form(kurve([[x - 4, y - 34], [x + 6, y - 42], [x + 18, y - 38], [x + 31, y - 32, 1], [x + 29, y - 27, 1], [x + 14, y - 26], [x + 24, y - 20, 1], [x + 12, y - 19], [x + 1, y - 22]], true, 5), { f: stimme(GOLD, 0.2), rund: 5, glanz: 0.8, ao: 0.5, aoR: 4 });
  for (const [a, c] of [[-12, -54], [-4, -58]]) h.form(glied([p(3, -38, 2.4), p(a * 0.4, c * 0.86, 1.8), p(a, c, 0.4)], 5), { f: stimme(GOLD, 0.5), rund: 1.6, glanz: 0.8, ao: 0.4, aoR: 2 });
  for (const v of [0, 1, 2]) h.form(glied([p(-8 - v, -20 + v * 10, 2.6), p(-19 - v * 2, -25 + v * 11, 0.4)]), { f: stimme(ZINNOBER, 0.3), rund: 1.6, ao: 0.4, aoR: 2 });
  h.strich([p(13, -34.5, 1.9), p(14, -34.5, 1.9)], [0.95, 0.3, 0.16]).strich([p(24, -30, 0.7), p(34, -40, 0.4)], stimme(GOLD, 0.6));
}

function fertig(): Haus {
  const h = new Haus(620, 514, 8), r = new Schiffsrumpf(h, 0), top: [number, number] = [MX, -474], seil = (p: Gl[]) => h.strich(p, SEIL, { ao: 0.25, aoR: 1.2 });
  h.form(glied([[MX, DECK, 7], [MX, -290, 5.6], [MX, -482, 3.2]]), { f: maser(230, ZEDER, 1.57, 0.2), rund: 5, ao: 0.4, aoR: 3 });
  for (const y of [-130, -170, -452]) h.strich([[MX - 7, y, 2.4], [MX + 7, y, 2.4]], stimme(ART[5].stoff.zier, 0.1), { glanz: 0.6 });
  rumpf(h, r, true);
  for (const [x, y] of [[-256, -136], [-134, -110], [250, -140], [140, -104]]) seil([[...top, 1], [x, y, 1]]);
  segel(h);
  const p: Pt[] = [0, 0.25, 0.5, 0.75, 1].map((u) => [MX + 2 + u * 82, -498 + Math.sin(u * 5.2) * 5 + u * 6]), q: Pt[] = [1, 0.75, 0.5, 0.25, 0].map((u) => [MX + 2 + u * 82, -482 + Math.sin(u * 5.2) * 5 - u * 7]);
  h.form(kurve([...p, ...q], true, 5), { f: (x, y) => stimme(BLAU, (fbm(x / 10, y / 12, 3, 5) - 0.4) * 1.2), rund: 3, ao: 0.3, aoR: 2 });
  h.form(glied([[MX, -476, 2.4], [MX, -502, 2.2]]), { f: GOLD.g, rund: 2, glanz: 0.7 });
  drache(h, ...r.p(1, 0.94));
  // Ruderblatt am Heck
  stange(h, [[-268, -150, 3], [-284, -30, 3]], 252, ZEDER);
  h.form(kurve([[-292, -74, 1], [-272, -70, 1], [-268, -8, 1], [-300, -6, 1]], true, 4), { f: maser(253, ZEDER, 1.5, 0.3), rund: 4, ao: 0.6, aoR: 4 });
  reisballen(h, 158, DECK - 24, 2, 1, 8, 254);
  balken(h, [-276, -140, -276, -218], 2, 256, ZINNOBER);
  lampion(h, -276, -198, 'licht', 1.9, 120, 0.6);
  balken(h, [206, -122, 206, -184], 2, 258, ZINNOBER);
  balken(h, [204, -182, 218, -182], 1.5, 259, ZINNOBER);
  lampion(h, 214, -164, 'licht2', 1.3, 80, 0.5);
  return h;
}

export const schiff = (nr: number): Haus => (nr === 1 ? gerippe() : nr === 2 ? roh() : fertig());
