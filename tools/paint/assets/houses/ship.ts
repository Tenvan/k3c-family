// Das Schiff der Familie: erst Kiel und Spanten auf Stapelklötzen, dann der beplankte Rumpf, zuletzt das fertige Schiff mit Segel.
// Das Deck liegt in der Mitte frei und 94 Punkte über dem Kiel, weil das Spiel dort die Fracht hinstellt; das Segel hängt darüber.
import { fbm, glied, kurve, mix, mix3, type Gl, type Pt } from '../../core';
import { krone } from '../shared/build/cloth';
import { BLAU, GOLD, HOLZ, HOLZ_FRISCH, LEINEN, SEIL, stimme, STUFEN, type Ton } from '../shared/build/materials';
import { eimer, holzstoss, kiste, seilrolle, streu } from './goods';
import { BUG, DECK, HECK, Rumpf } from './hull';
import { fenster, laterne } from './openings';
import { Haus } from './sheet';
import { balken, bretter, leiter, seilbund, stange } from './timber';
import { DUNKELHOLZ, maser, ROT, STAHL } from './tones';
import { saegebock } from './tools';
import { rundschild } from './weapons';

const MX = 14;
/** Geöltes Schiffsholz: satter und dunkler als das helle Bauholz. */
const TEAK: Ton = { g: [0.5, 0.31, 0.18], d: [0.25, 0.14, 0.09], h: [0.7, 0.48, 0.29] };
const WEISS: Ton = { g: [0.84, 0.78, 0.66], d: [0.58, 0.52, 0.43], h: [0.95, 0.91, 0.82] };

/** Stapelklötze unter dem Kiel und schräge Stützen gegen den Rumpf. */
function stapel(h: Haus, hub: number, stuetzen: number[]): void {
  for (const [i, x] of [-206, -112, -18, 76, 158].entries()) for (let l = 0; l < 3; l++) balken(h, [x - 15 + l * 2, 1 - l * (hub / 3), x + 15 - l * 2, 1 - l * (hub / 3)], hub / 5.4, 10 + i * 3 + l, l % 2 ? HOLZ_FRISCH : HOLZ);
  for (const [i, x] of stuetzen.entries()) stange(h, [[x + (x < 0 ? -30 : 30), 4, 4], [x, -74 - hub, 3.4]], 30 + i, HOLZ);
}

/** Werkplatz ringsum: Bauholz, Bock, Späne. */
function werkplatz(h: Haus): void {
  holzstoss(h, -266, 5, 4, 3, 7.5, 40, HOLZ_FRISCH);
  saegebock(h, 232, 5, 46, 34, 44);
  seilrolle(h, -152, -10, 11, 46);
  kiste(h, 118, 6, 32, 25, 47);
  eimer(h, 42, 5, 17, 48, [0.16, 0.12, 0.1]);
  streu(h, -280, 280, 130, 49, HOLZ_FRISCH);
}

/** Stufe 1: Kiel, Steven und Spanten; unten sitzen die ersten Planken. */
function gerippe(): Haus {
  const h = new Haus(620, 200, 12), r = new Rumpf(h, 18), spanten = Array.from({ length: 13 }, (_v, i) => 0.055 + i * 0.073);
  for (const [i, s] of spanten.entries()) r.spant(s + 0.012, HOLZ, 60 + i, true);
  h.form(glied(r.linie(0.93, 2.2, 0.03, 0.97), 4), { f: maser(75, HOLZ, 0, -0.5), rund: 1.8, ao: 0.4, aoR: 2, win: 0, lk: 0.8 });
  stapel(h, 18, []);
  r.planken(0.02, 0.3, 3, HOLZ_FRISCH, 85);
  r.kiel(DUNKELHOLZ, 80);
  for (const [i, s] of spanten.entries()) r.spant(s, HOLZ_FRISCH, 90 + i);
  for (const u of [0.56, 0.98]) h.form(glied(r.linie(u, 2.4, 0.01, 0.99), 4), { f: maser(110 + u * 9, HOLZ_FRISCH, 0, 0.3), rund: 2, ao: 0.5, aoR: 2.4, win: 0 });
  for (const s of spanten.filter((_s, i) => i % 3 === 1)) { const [x, y] = r.p(s, 0.98); seilbund(h, x, y, 4, 120 + s * 50, 0.4); }
  leiter(h, [-60, 5, -78, -118], 9, 125, HOLZ_FRISCH);
  werkplatz(h);
  return h;
}

/** Aufbau an Heck oder Bug: Plankenwand über dem Deck mit Rahmen und Geländer. */
function aufbau(h: Haus, r: Rumpf, [x0, x1]: [number, number], [y0, y1]: [number, number], t: Ton, seed: number, bemalt: boolean): void {
  const oben = (x: number) => mix(y0, y1, (x - x0) / (x1 - x0)) - r.hub, unten = (x: number) => r.p((x - HECK) / (BUG - HECK), 1)[1] + 6;
  bretter(h, [x0, x1], oben, unten, seed, t, { breit: 9.5 });
  h.waehle([[x0, oben(x0)], [x1, oben(x1)], [x1, unten(x1)], [x0, unten(x0)]]).neige(x0 < 0 ? -0.12 : 0.14, 0);
  for (const x of [x0 + 2, (x0 + x1) / 2, x1 - 2]) balken(h, [x, unten(x), x, oben(x) - 15], 3, seed + 1 + x, bemalt ? DUNKELHOLZ : HOLZ);
  for (let x = x0 + 9; x < x1 - 4; x += 10.5) stange(h, [[x, oben(x), 1.6], [x, oben(x) - 14, 1.5]], seed + x, bemalt ? TEAK : HOLZ_FRISCH);
  balken(h, [x0 - 4, oben(x0), x1 + 4, oben(x1)], 3.6, seed + 3, bemalt ? TEAK : HOLZ_FRISCH);
  balken(h, [x0 - 5, oben(x0) - 15.5, x1 + 5, oben(x1) - 15.5], 2.8, seed + 4, bemalt ? BLAU : HOLZ_FRISCH);
  if (bemalt) for (const y of [4.6]) h.strich([[x0 - 2, oben(x0) + y, 0.9], [x1 + 2, oben(x1) + y, 0.9]], GOLD.g, { glanz: 0.6 });
}

/** Rumpf mit Deck und Aufbauten, roh oder bemalt. */
function rumpf(h: Haus, r: Rumpf, bemalt: boolean): void {
  const t = bemalt ? TEAK : HOLZ_FRISCH, d = DECK - r.hub;
  // abgewandte Reling, dahinter dunkel: hier steht später die Fracht davor
  for (let x = -116; x < 122; x += 13) stange(h, [[x, d, 1.6], [x, d - 20, 1.5]], 130 + x, bemalt ? DUNKELHOLZ : HOLZ, { lk: 0.7 });
  balken(h, [-122, d - 21, 126, d - 21], 2.6, 131, bemalt ? TEAK : HOLZ, { lk: 0.8 });
  aufbau(h, r, [HECK + 4, -122], [-176, -154], t, 140, bemalt);
  aufbau(h, r, [126, 232], [-138, -146], t, 160, bemalt);
  r.planken(0.02, 1, 9, t, 180);
  if (bemalt) {
    r.nass();
    r.farbe(0.68, 0.88, BLAU, 195);
    for (const u of [0.67, 0.89]) h.form(glied(r.linie(u, 1.3), 4), { f: stimme(GOLD, 0), rund: 1, ao: 0.4, aoR: 1.4, glanz: 0.6 });
  }
  r.kiel(bemalt ? DUNKELHOLZ : HOLZ, 170);
  r.leiste(0.42, 3, bemalt ? DUNKELHOLZ : HOLZ, 196);
  r.leiste(0.985, 4.2, bemalt ? DUNKELHOLZ : HOLZ, 197);
  balken(h, [-120, d - 1, 124, d - 1], 3.2, 198, HOLZ_FRISCH);
  h.waehle([[-120, d - 4], [124, d - 4], [124, d], [-120, d]]).neige(0, -0.35);
  for (const [i, x] of [-242, -200, -158].entries()) fenster(h, x, -124 - r.hub - (2 - i) * 6, 17, 21, STUFEN[1], 200 + i, { k: bemalt ? 1 : 0.15 });
}

/** Stufe 2: Rumpf beplankt, noch roh, auf den Stapelklötzen. */
function roh(): Haus {
  const h = new Haus(620, 260, 12), r = new Rumpf(h, 18);
  stapel(h, 18, []);
  rumpf(h, r, false);
  for (const [i, x] of [-170, -52, 62, 172].entries()) { stange(h, [[x + (i < 2 ? -32 : 32), 5, 4.2], [x, -70, 3.6]], 210 + i, HOLZ); balken(h, [x - 9, -72, x + 9, -72], 3, 215 + i, HOLZ); }
  leiter(h, [8, 5, -10, DECK - 30], 9, 220, HOLZ_FRISCH);
  werkplatz(h);
  return h;
}

/** Wanten und Stage. */
function takelage(h: Haus): void {
  const ys = -432, seil = (p: Gl[]) => h.strich(p, SEIL, { ao: 0.25, aoR: 1.2 });
  seil([[MX, ys - 22, 1.1], [150, -330, 1.1], [294, -190, 1.1]]);
  seil([[MX, ys - 22, 1.1], [-130, -326, 1.1], [HECK + 8, -196, 1.1]]);
  for (const q of [-1, 1]) {
    const fuss = q < 0 ? [-117, -105, -93] : [121, 109, 97], oben = -100;
    for (const x of fuss) seil([[MX + q * 3, ys + 4, 0.9], [x, oben, 0.9]]);
    for (let i = 3; i < 25; i++) { const u = i / 25, y = mix(ys + 4, oben, u), a = mix(MX + q * 3, fuss[0], u), b = mix(MX + q * 3, fuss[2], u); seil([[a, y, 0.6], [b, y + 0.8, 0.6]]); }
  }
}

/** Segeltuch: Maße der Rah und Lage eines Punkts (a von links nach rechts, v von oben nach unten); der Wind bläht es nach rechts. */
const SEGEL = { o: -418, u: -214, l: MX - 104, b: 208 };
const bauch = (v: number) => Math.sin(v * Math.PI * 0.86) * 15;
const tuch = (a: number, v: number): [number, number] => [SEGEL.l + a * SEGEL.b + bauch(v) * (0.5 + a) - (a - 0.5) * 10 * v, mix(SEGEL.o, SEGEL.u, v) + Math.sin(a * Math.PI) * (v * 13 - 4)];
/** Linie quer (v fest) über das Tuch. */
const quer = (v: number, d: number): Gl[] => Array.from({ length: 9 }, (_x, i) => [...tuch(i / 8, v), d]);

/** Umriss des Tuchs mit scharfen Ecken. */
function umriss(): Pt[] {
  const kante = (f: (t: number) => [number, number]): Pt[] => Array.from({ length: 8 }, (_v, i) => [...f(i / 8), i ? 0 : 1]);
  return [...kante((t) => tuch(t, 0)), ...kante((t) => tuch(1, t)), ...kante((t) => tuch(1 - t, 1)), ...kante((t) => tuch(0, 1 - t))];
}

/** Rahsegel in Bahnen, Weiß und Königsblau. */
function segel(h: Haus): void {
  const { o, u, l, b } = SEGEL, r = l + b;
  h.form(kurve(umriss(), true, 4), {
    f: (x, y) => {
      const v = (y - o) / (u - o), a = (x - l - bauch(v) * 0.6 + 5 * v) / (b + bauch(v) - 10 * v), t = Math.floor(a * 7) % 2 ? BLAU : WEISS;
      return mix3(stimme(t, (fbm(x / 26, y / 40, 3, 8) - 0.5) * 1.3 + (v < 0.5 ? 0.2 : 0)), LEINEN.d, Math.max(0, v - 0.8) * 0.8);
    }, rund: 34, ao: 0.4, aoR: 7, win: 1.57,
  });
  h.waehle([[l, o], [r, o], [r + 10, mix(o, u, 0.4)], [l, mix(o, u, 0.4)]]).neige(0, -0.2);
  h.waehle([[l, mix(o, u, 0.62)], [r + 10, mix(o, u, 0.62)], [r, u + 10], [l, u + 10]]).neige(0, 0.24);
  for (let i = 1; i < 7; i++) h.wulst(glied([0, 0.33, 0.66, 1].map((v): Gl => [...tuch(i / 7, v), 1.6 + v * 1.6])), i % 2 ? 0.5 : -0.5, 3.4, i % 2 ? 0.1 : -0.1);
  for (const v of [0.3, 0.55]) {
    h.strich(quer(v, 0.7), stimme(LEINEN, -0.6), { ao: 0.2, aoR: 1 });
    for (let i = 1; i < 14; i++) { const [x, y] = tuch(i / 14, v); h.strich([[x, y - 1, 0.7], [x + 1, y + 8, 0.5]], SEIL, { ao: 0.3, aoR: 1 }); }
  }
  h.strich(quer(0.985, 1.3), SEIL, { ao: 0.3, aoR: 1.4 });
  for (const [a, x, y] of [[0, -118, -166], [1, 122, -140]]) h.strich([[...tuch(a, 1), 1], [x, y, 1]], SEIL, { ao: 0.2, aoR: 1 });
  wappen(h, tuch(0.5, 0.56));
}

/** Goldene Krone im blauen Rund auf dem Segel. */
function wappen(h: Haus, [x, y]: [number, number]): void {
  const p: Pt[] = Array.from({ length: 14 }, (_v, i) => [x + Math.cos(i * 0.4488) * 37, y + Math.sin(i * 0.4488) * 35]);
  h.form(kurve(p, true, 5), { f: (a, b) => stimme(BLAU, (fbm(a / 18, b / 22, 3, 9) - 0.5) * 1.2 - 0.1), rund: 2, ao: 0.2, aoR: 2, win: 1.57 });
  h.strich([...p, p[0]].map(([a, b]): Gl => [a, b, 1.5]), GOLD.g, { glanz: 0.4 });
  krone(h, x, y + 2, 22);
}

/** Mast mit Rah, Krähennest und Wimpel. */
function mast(h: Haus): void {
  h.form(glied([[MX, DECK, 7], [MX, -300, 6], [MX, -486, 3.6]]), { f: maser(230, TEAK, 1.57, 0.2), rund: 5, ao: 0.4, aoR: 3, win: 1.57 });
  for (const y of [-120, -186, -204]) seilbund(h, MX, y, 7.6, 231 + y, 0);
}

function topp(h: Haus): void {
  h.form(glied([[MX - 116, -420, 3], [MX, -424, 5], [MX + 116, -420, 3]]), { f: maser(240, TEAK, 0, 0.2), rund: 3.4, ao: 0.5, aoR: 4, win: 0 });
  for (let i = -5; i <= 5; i++) if (i) h.strich([[MX + i * 20, -426.5, 1.1], [MX + i * 20 + 1, -416.5, 1.1]], SEIL, { ao: 0.4, aoR: 1 });
  seilbund(h, MX, -423, 6.6, 241, 0.5);
  bretter(h, [MX - 15, MX + 15], (x) => -461 + Math.abs(x - MX) * 0.06, () => -442, 242, TEAK, { breit: 6 });
  balken(h, [MX - 18, -462, MX + 18, -462], 2.4, 243, TEAK);
  balken(h, [MX - 14, -441, MX + 14, -441], 2.4, 244, DUNKELHOLZ);
  // langer Wimpel weht nach rechts
  const p: Pt[] = [0, 0.2, 0.4, 0.6, 0.8, 1].map((u) => [MX + 2 + u * 78, -494 + Math.sin(u * 5.2) * 5 + u * 6]), q: Pt[] = [1, 0.8, 0.6, 0.4, 0.2, 0].map((u) => [MX + 2 + u * 78, -494 + 17 * (1 - 0.82 * u) + Math.sin(u * 5.2) * 5 + u * 6]);
  h.form(kurve([...p, ...q], true, 5), { f: (x, y) => stimme(BLAU, (fbm(x / 10, y / 12, 3, 5) - 0.4) * 1.2), rund: 3, ao: 0.3, aoR: 2, win: 0.05 });
  h.strich([[MX, -486, 2.6], [MX + 0.3, -497, 2.4]], GOLD.g, { glanz: 0.7 });
}

/** Bug und Heck: Bugspriet, goldener Steven, Ruder, Hecklaterne, Schilde. */
function zier(h: Haus): void {
  stange(h, [[214, -146, 5.4], [262, -170, 4.4], [298, -191, 3]], 250, TEAK);
  seilbund(h, 250, -164, 5.6, 251, 0.5);
  h.strich([[290, -186, 1], [262, -96, 1]], SEIL);
  h.form(glied([[262, -128, 6], [272, -146, 6.4], [282, -158, 5.8], [292, -156, 4.6], [291, -147, 3.4], [284, -148, 2.6]], 10), { f: (x, y) => stimme(GOLD, (fbm(x / 5, y / 5, 2, 6) - 0.4) * 1.4), rund: 4, ao: 0.5, aoR: 3, glanz: 0.7, win: 0.9 });
  // Ruder
  h.form(kurve([[-262, -104, 1], [-275, -108, 1], [-290, -60], [-292, -14], [-272, -6, 1], [-248, -8, 1]], true, 6), { f: maser(255, DUNKELHOLZ, 1.4, 0.3), rund: 4, ao: 0.5, aoR: 4, win: 1.4 });
  for (const y of [-78, -34]) h.strich([[-288, y, 1.8], [-250, y + 2, 1.8]], stimme(STAHL, -0.4), { ao: 0.5, aoR: 1.4, glanz: 0.4 });
  stange(h, [[-276, -190, 2.4], [-283, -222, 2]], 257, DUNKELHOLZ);
  laterne(h, -276, -214, STUFEN[3], 'licht', { gross: 1.4, r: 120, k: 1 });
  laterne(h, 214, -176, STUFEN[3], 'licht2', { gross: 1, r: 80, k: 0.8 });
  balken(h, [209, -160, 209, -180], 1.8, 258, DUNKELHOLZ);
  for (const [i, x] of [-94, -56, -18, 20, 58, 96].entries()) rundschild(h, x, -66, 13, 260 + i, i % 2 ? ROT : WEISS, i % 2 ? LEINEN : BLAU, GOLD);
}

/** Stufe 3 und 4: fertiges Schiff; das Spiel senkt es ab, der Fluss deckt den untersten Teil. */
function fertig(): Haus {
  const h = new Haus(620, 514, 8), r = new Rumpf(h, 0);
  mast(h);
  rumpf(h, r, true);
  takelage(h);
  segel(h);
  topp(h);
  zier(h);
  return h;
}

export const schiff = (nr: number): Haus => (nr === 1 ? gerippe() : nr === 2 ? roh() : fertig());
