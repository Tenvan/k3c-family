// Königskogge von Britannien in vier Bauzuständen: hoher Klinkerrumpf mit geraden Steven, Kastelle mit Zinnen vorn und achtern, Schilde an der Reling, blau-weißes Rahsegel und Löwenkopf.
// Deckhöhe, Länge und Merkpunkte wie `houses/ship.ts`, weil das Spiel die Fracht auf dieselbe Stelle setzt.
import { fbm, glied, klemme, kurve, mix, type Gl, type Pt } from '../../core';
import { krone } from '../shared/build/cloth';
import { BLAU, GOLD, HOLZ_FRISCH, LEINEN, SEIL, stimme, type Ton } from '../shared/build/materials';
import { fass, holzstoss, kiste, seilrolle, streu } from '../houses/goods';
import { DECK, Rumpf } from '../houses/hull';
import { Haus } from '../houses/sheet';
import { balken, leiter, stange } from '../houses/timber';
import { maser } from '../houses/tones';
import { saegebock } from '../houses/tools';
import { lampe } from './home';
import { kreuzfenster, rundschild } from './parts';
import { ART, EICHE, EICHE_ALT } from './stuffs';
import { KOENIG, OCKER, WEIN } from './troops';

const MX = 6;

/** Rumpf der Kogge: bauchig, Heck fast senkrecht, Bug gerade und schräg. */
class Kogge extends Rumpf {
  override p(s: number, u: number): [number, number] {
    const x = mix(mix(-244, -270, u), mix(178, 262, u), s), a = Math.max(0, (-x - 112) / 160), b = Math.max(0, (x - 116) / 146);
    return [x, mix(-3 - 10 * a ** 2 - 14 * b ** 2, DECK - 26 * a ** 1.5 - 34 * b ** 1.5, u) - this.hub];
  }
}

function stapel(h: Haus, hub: number): void {
  for (const [i, x] of [-150, -56, 38, 124].entries()) for (let l = 0; l < 3; l++) balken(h, [x - 16 + l * 2, 1 - l * (hub / 3), x + 16 - l * 2, 1 - l * (hub / 3)], hub / 5.4, 10 + i * 3 + l, l % 2 ? HOLZ_FRISCH : EICHE);
  for (const [i, x] of [-214, -96, 88, 188].entries()) stange(h, [[x + (i < 2 ? -30 : 30), 5, 3.4], [x, -84 - (i % 3 ? 0 : 20), 2.6]], 30 + i, EICHE_ALT);
}

function werkplatz(h: Haus): void {
  holzstoss(h, -272, 5, 4, 3, 7.5, 40, EICHE_ALT);
  saegebock(h, 240, 5, 46, 34, 44);
  seilrolle(h, -164, -9, 11, 46);
  kiste(h, 150, 5, 26, 20, 47);
  streu(h, -280, 280, 110, 49, HOLZ_FRISCH);
}

/** Vorder- und Achtersteven als kräftige gerade Balken. */
function steven(h: Haus, r: Kogge, t: Ton): void {
  for (const s of [0, 1]) h.form(glied([-0.02, 0.5, 1.12].map((u): Gl => [...r.p(s, u), 6.4 - u]), 5), { f: maser(170 + s, t, s ? -1.2 : 1.4, 0.15), rund: 4, ao: 0.5, aoR: 3 });
}

function gerippe(): Haus {
  const h = new Haus(620, 200, 12), r = new Kogge(h, 18);
  stapel(h, 18);
  r.planken(0.02, 0.36, 3, HOLZ_FRISCH, 85);
  for (let i = 0; i < 13; i++) r.spant(0.07 + i * 0.0715, HOLZ_FRISCH, 90 + i);
  for (const u of [0, 0.62, 1]) h.form(glied(r.linie(u, u ? 2.6 : 5, 0.004, 0.996, 24), 4), { f: maser(110 + u * 9, u ? HOLZ_FRISCH : EICHE_ALT, 0, 0.3), rund: 2.6, ao: 0.5, aoR: 2.6, win: 0 });
  steven(h, r, EICHE_ALT);
  leiter(h, [-60, 5, -78, -108], 9, 125, EICHE_ALT);
  werkplatz(h);
  return h;
}

/** Brüstung aus Bohlen mit Zinnen zwischen x0 und x1; `y` = Boden der Plattform. */
function zinnen(h: Haus, x0: number, x1: number, y: number, t: Ton, seed: number, zier: boolean): void {
  const n = Math.round((x1 - x0) / 14), w = (x1 - x0) / n;
  balken(h, [x0 - 4, y, x1 + 4, y], 3.2, seed, t);
  for (let i = 0; i < n; i++) { const X = x0 + i * w, o = y - (i % 2 ? 13 : 23); h.form([[X + 0.4, y - 2], [X + 0.4, o], [X + w - 0.4, o], [X + w - 0.4, y - 2]], { f: maser(seed + i, t, 1.57, 0.2), rund: 2, ao: 0.4, aoR: 3 }); if (zier && !(i % 2)) h.strich([[X, o - 0.6, 1.5], [X + w, o - 0.6, 1.5]], stimme(GOLD, 0.1), { glanz: 0.6 }); }
  h.strich([[x0 - 2, y - 11, 1.2], [x1 + 2, y - 11, 1.2]], zier ? stimme(GOLD, 0) : stimme(EICHE, 0), { glanz: zier ? 0.5 : 0, ao: 0.4, aoR: 2 });
}

/** Kastelle vorn und achtern, dazwischen die Reling; `fertig` bringt Wände, Fenster und Gold. */
function aufbauten(h: Haus, d: number, fertig: boolean): void {
  const t = fertig ? EICHE_ALT : HOLZ_FRISCH;
  for (const [x0, x1, hoch, n] of [[-262, -138, 62, 6], [168, 250, 48, 4]] as const) {
    const y = d - hoch - 14, w = (x1 - x0) / n;
    if (fertig) {
      h.form([[x0 + 2, d - 6], [x0 + 2, y], [x1 - 2, y], [x1 - 2, d - 6]], { f: maser(130 + hoch, EICHE_ALT, 0, -0.2), rund: 3, ao: 0.5, aoR: 5 });
      for (let i = 0; i < n; i++) kreuzfenster(h, 5, x0 + (i + 0.5) * w, d - 32, w * 0.28, hoch > 50 ? 24 : 16);
    } else for (let i = 0; i < n; i++) balken(h, [x0 + i * w, y + 4, x0 + (i + 1) * w, d - 10], 1.8, 133 + i, t);
    for (let i = 0; i <= n; i++) balken(h, [x0 + i * w, d - 4, x0 + i * w, y], 2.6, 137 + i, t);
    zinnen(h, x0 - 5, x1 + 5, y, t, 150 + hoch, fertig);
  }
  for (let x = -124; x <= 156; x += 20) balken(h, [x, d, x, d - 17], 1.9, 160 + x, t);
  balken(h, [-130, d - 17, 160, d - 17], 2.2, 161, t);
}

function bemalung(h: Haus, r: Kogge, d: number): void {
  r.farbe(0.76, 0.92, BLAU, 195);
  for (const u of [0.75, 0.93]) h.form(glied(r.linie(u, 1.4, 0, 1, 24), 4), { f: GOLD.g, rund: 1, ao: 0.4, aoR: 1.4, glanz: 0.6 });
  h.form(r.gang(0, 0.32).map(([x, y]): [number, number] => [x, y]), { f: (x, y) => stimme({ g: [0.18, 0.27, 0.23], d: [0.1, 0.16, 0.15], h: [0.32, 0.4, 0.28] }, fbm(x / 9, y / 5, 3, 4) * 2 - 1), a: 0.4, rund: 0.5, ao: 0 });
  for (let i = 0; i < 9; i++) rundschild(h, -106 + i * 28, d - 9, 10.4, [KOENIG, OCKER, WEIN][i % 3]);
}

function rumpf(h: Haus, r: Kogge, fertig: boolean): void {
  const d = DECK - r.hub;
  aufbauten(h, d, fertig);
  r.planken(0.02, 1, 9, fertig ? EICHE_ALT : HOLZ_FRISCH, 180);
  for (const u of [0, 1]) h.form(glied(r.linie(u, u ? 4 : 4.6, 0, 1, 24), 4), { f: maser(196 + u, EICHE_ALT, 0, 0.3), rund: 3, ao: 0.5, aoR: 3, win: 0 });
  if (fertig) bemalung(h, r, d);
  steven(h, r, EICHE_ALT);
}

function roh(): Haus {
  const h = new Haus(620, 260, 12), r = new Kogge(h, 18);
  stapel(h, 18);
  rumpf(h, r, false);
  leiter(h, [8, 5, -10, DECK - 30], 9, 220, EICHE_ALT);
  werkplatz(h);
  return h;
}

/** Breites Rahsegel in Blau und Weiß mit der Krone des Königs. */
function segel(h: Haus): void {
  const o = -430, u = -192, l = MX - 118, B = 252, p = (a: number, v: number): [number, number] => [l + a * B + Math.sin(v * 2.9) * 20 * (0.5 + a) - (a - 0.5) * 12 * v, mix(o, u, v) + Math.sin(a * Math.PI) * (v * 18 - 5)], rand: Pt[] = [];
  for (const f of [(t: number) => p(t, 0), (t: number) => p(1, t), (t: number) => p(1 - t, 1), (t: number) => p(0, 1 - t)]) for (let i = 0; i < 8; i++) rand.push([...f(i / 8), i ? 0 : 1]);
  h.form(kurve(rand, true, 4), { f: (x, y) => { const v = klemme((y - o) / (u - o)), bahn = Math.floor((x - l - Math.sin(v * 2.9) * 20) / (B / 9)); return stimme(bahn % 2 ? LEINEN : BLAU, (fbm(x / 26, y / 40, 3, 8) - 0.5) * 1.1 + 0.25 - v * 0.3); }, rund: 40, ao: 0.4, aoR: 7, win: 1.57 });
  for (let i = 1; i < 9; i++) h.wulst(glied([0, 0.33, 0.66, 1].map((v): Gl => [...p(i / 9, v), 1.6 + v * 1.6])), i % 2 ? 0.45 : -0.45, 3, i % 2 ? 0.1 : -0.1);
  h.form(glied([0, 0.33, 0.66, 1].map((a): Gl => [...p(a, 0.78), 1.1])), { f: SEIL, rund: 1, ao: 0.4, aoR: 2 });
  for (let i = 0; i < 12; i++) { const [x, y] = p((i + 0.5) / 12, 0.78); h.strich([[x, y, 0.8], [x + 1.6, y + 9, 0.6]], SEIL); }
  // Wappenschild mit Krone in der Mitte
  const [x, y] = p(0.5, 0.4), schild = (k: number): [number, number][] => kurve([[x - 40 * k, y - 42 * k, 1], [x + 40 * k, y - 42 * k, 1], [x + 38 * k, y + 8 * k], [x, y + 50 * k, 1], [x - 38 * k, y + 8 * k]], true, 6);
  h.form(schild(1.06), { f: GOLD.g, rund: 2, glanz: 0.5, ao: 0.4, aoR: 3 }).form(schild(0.98), { f: (X, Y) => stimme(KOENIG, (fbm(X / 14, Y / 14, 2, 5) - 0.5) - 0.1), rund: 2 });
  krone(h, x, y, 26);
  for (const [a, e, f] of [[0, -150, -118], [1, 158, -114]]) h.strich([[...p(a, 1), 1], [e, f, 1]], SEIL, { ao: 0.2, aoR: 1 });
  h.form(glied([[l - 12, o + 1, 3], [MX, o - 4, 5.4], [l + B + 12, o + 1, 3]]), { f: maser(240, EICHE_ALT, 0, 0.2), rund: 3.4, ao: 0.5, aoR: 4, win: 0 });
}

/** Goldener Löwenkopf am Vordersteven. */
function loewe(h: Haus, x: number, y: number): void {
  for (let i = 0; i < 13; i++) { const w = 1.3 + i * 0.32; h.form(glied([[x + Math.cos(w) * 7, y + Math.sin(w) * 8, 4], [x + Math.cos(w + 0.25) * 16, y + Math.sin(w + 0.25) * 18, 2.8], [x + Math.cos(w + 0.6) * 21, y + Math.sin(w + 0.6) * 23, 0.5]], 5), { f: stimme(GOLD, i % 2 ? -0.7 : -0.2), rund: 3, glanz: 0.5, ao: 0.5, aoR: 3 }); }
  h.form(kurve([[x - 9, y - 8], [x + 1, y - 13], [x + 10, y - 9], [x + 20, y - 3, 1], [x + 21, y + 3], [x + 13, y + 5], [x + 18, y + 9, 1], [x + 9, y + 13], [x - 6, y + 10]], true, 6), { f: stimme(GOLD, 0.35), rund: 7, glanz: 0.7, ao: 0.5, aoR: 4 });
  h.strich([[x + 8, y - 4, 1.5], [x + 9, y - 4, 1.5]], [0.16, 0.08, 0.05]).strich([[x + 19, y - 1, 1.6], [x + 20.4, y - 0.4, 1.6]], [0.2, 0.1, 0.06]);
}

function fertig(): Haus {
  const h = new Haus(620, 514, 8), r = new Kogge(h, 0), top: [number, number] = [MX, -470], seil = (p: Gl[]) => h.strich(p, SEIL, { ao: 0.25, aoR: 1.2 });
  h.form(glied([[MX, DECK, 7.6], [MX, -290, 6], [MX, -486, 3.4]]), { f: maser(230, EICHE_ALT, 1.57, 0.2), rund: 5, ao: 0.4, aoR: 3 });
  for (const y of [-126, -168]) h.strich([[MX - 7.4, y, 2.4], [MX + 7.4, y, 2.4]], stimme(ART[5].stoff.zier, 0.1), { glanz: 0.6 });
  rumpf(h, r, true);
  for (const [x, y] of [[-256, -178], [-134, -112], [246, -150], [150, -110]]) seil([[...top, 1], [x, y, 1]]);
  segel(h);
  // Mastkorb und Flagge
  h.form([[MX - 15, -446], [MX - 19, -468], [MX + 19, -468], [MX + 15, -446]], { f: maser(241, EICHE_ALT, 1.57, 0.1), rund: 6, ao: 0.6, aoR: 4 }).strich([[MX - 19.5, -468, 1.8], [MX + 19.5, -468, 1.8]], stimme(GOLD, 0), { glanz: 0.6 });
  const p: Pt[] = [0, 0.25, 0.5, 0.75, 1].map((u) => [MX + 2 + u * 76, -504 + Math.sin(u * 5.2) * 4 + u * 6]), q: Pt[] = [1, 0.75, 0.5, 0.25, 0].map((u) => [MX + 2 + u * 76, -486 + Math.sin(u * 5.2) * 4 - u * 6]);
  h.form(kurve([...p, ...q], true, 5), { f: (x, y) => stimme(BLAU, (fbm(x / 10, y / 12, 3, 5) - 0.4) * 1.2), rund: 3, ao: 0.3, aoR: 2 });
  h.form(glied([[MX, -480, 2.4], [MX, -507, 2]]), { f: GOLD.g, rund: 2, glanz: 0.7 });
  loewe(h, 270, -142);
  // Ruder am Heck mit eisernen Bändern
  h.form(kurve([[-282, -96, 1], [-268, -96, 1], [-250, -6, 1], [-280, -4, 1]], true, 4), { f: maser(253, EICHE_ALT, 1.5, 0.3), rund: 4, ao: 0.6, aoR: 4 });
  for (const y of [-78, -34]) h.strich([[-284, y, 1.8], [-256, y, 1.8]], stimme(ART[4].stoff.zier, 0.2), { glanz: 0.5 });
  fass(h, 146, DECK - 1, 20, 25, 254);
  balken(h, [-276, -150, -276, -224], 2.2, 256, EICHE_ALT);
  lampe(h, 5, -276, -196, 'licht', 1.7, 120, 0.7);
  balken(h, [214, -150, 214, -190], 2, 258, EICHE_ALT);
  lampe(h, 5, 214, -163, 'licht2', 1.2, 80, 0.55);
  return h;
}

export const schiff = (nr: number): Haus => (nr === 1 ? gerippe() : nr === 2 ? roh() : fertig());
