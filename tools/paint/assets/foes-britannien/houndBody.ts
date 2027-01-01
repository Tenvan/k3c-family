// Leib des Schwarzen Hunds: lange nasse Zotteln, die vom Rücken hängen, eisernes Halsband, zwei gerissene Ketten.
import { fbm, glatt, glied, hex, klemme, kurve, mix, mix3, zufall, type Gl, type Pt, type RGB } from '../../core';
import { bueschel, type Fellblatt } from '../foes/fur';
import { TAU, zwischen, type P2 } from '../foes/rig';
import { huelle, type Huelle } from '../foes/wolfBody';
import type { Wolfsart } from '../foes/wolfCoat';
import { hinterlauf, vorderlauf } from '../foes/wolfLegs';
import type { Gerippe } from '../foes/wolfPose';
import { kopf, MOND, PECH, PECH_D, PECH_H } from './houndHead';
import { EISEN, EISEN_D } from './tones';

/** Farben der Läufe nach dem Schema des Wolfs. */
const HUND: Wolfsart = { fell: PECH, tief: PECH_D, sattel: hex('#171826'), hell: PECH_H, silber: MOND, maske: PECH, kamm: PECH_D, glanz: 0.03, maehne: 1, narben: false };
const ROST = hex('#8a4a30');
type Zufall = () => number;

/** Glieder einer Kette ab `von`: Sie schleppt nach (`zug` 0..1), pendelt und legt sich auf den Boden. */
export function kette(g: Gerippe, von: P2, n: number, seed: number): [number, number, number][] {
  const { o } = g, zug = o.zug ?? 0, aus = o.pendel ?? 0.12, glieder: [number, number, number][] = [];
  let [x, y] = von;
  for (let i = 0; i < n; i++) {
    const t = i / n, w = Math.PI / 2 + zug * (0.55 + 0.5 * t) + aus * (0.5 + t) * Math.sin(TAU * (o.wph * (o.schlag ?? 1) - t * 0.22) + seed), dy = Math.sin(w) * 31;
    glieder.push([x, y, w]);
    x += y + dy > -14 ? Math.sign(Math.cos(w) || -1) * 30 : Math.cos(w) * 31;
    y = Math.min(-14, y + dy);
  }
  return glieder;
}
function kettenbild(b: Fellblatt, glieder: [number, number, number][], lk: number): void {
  for (const [i, [x, y]] of glieder.entries()) {
    const n = glieder[i + 1] ?? [2 * x - glieder[i - 1][0], 2 * y - glieder[i - 1][1]], w = Math.atan2(n[1] - y, n[0] - x), c = Math.cos(w), s = Math.sin(w), f = mix3(EISEN, ROST, 0.25 + 0.3 * ((i * 7) % 3)), letzt = i === glieder.length - 1;
    const P = (u: number, v: number): P2 => [x + u * c - v * s, y + u * s + v * c];
    if (i % 2) b.strich([[...P(-5, 0), 7], [...P(36, 0), 7]], mix3(f, EISEN_D, 0.35), { lk, ao: 0.4, aoR: 6, glanz: 0.8 });
    // Das letzte Glied ist aufgebogen
    else for (const v of letzt ? [1] : [-1, 1]) b.strich([[...P(-6, 0), 6], [...P(4, 14 * v), 7], [...P(26, 14 * v), 7], [...P(37, letzt ? 20 : 0), 6]], f, { lk, ao: 0.4, aoR: 6, glanz: 1 });
  }
}

/** Halsband mit Dornen quer über den Hals. */
function halsband(b: Fellblatt, h: Huelle): void {
  const U = 0.8, reif = [-0.96, -0.55, 0, 0.55, 0.96].map((v): Gl => [...h.haut(U + 0.018 * (1 - v * v), v), 24]);
  b.form(glied(reif), { f: (x, y) => mix3(mix3(EISEN_D, EISEN, 0.55), ROST, klemme(fbm(x / 22, y / 22, 2, 5) * 1.5 - 0.5)), rund: 14, ao: 0.7, aoR: 18, glanz: 0.7 });
  for (const v of [-0.78, -0.3, 0.2, 0.68]) {
    const p = h.haut(U + 0.018 * (1 - v * v), v), q = h.haut(U + 0.08, v * 1.05);
    b.feinform(glied([[...p, 11], [...zwischen(p, q, 0.5), 7], [...zwischen(p, q, 0.95), 1.5]]), { f: EISEN, rund: 8, ao: 0.4, aoR: 6, glanz: 1 }, 0.8);
  }
}

/** Zotteln in Lagen vom Hinterteil zum Hals: am Rücken flach, an Flanke und Bauch hängen sie lang herab. */
function zotteln(b: Fellblatt, g: Gerippe, h: Huelle, teil: (v: number) => boolean, seed: number): void {
  const r = zufall(seed), { o } = g, lagen = Array.from({ length: 300 }, () => ({ u: 0.02 + 0.94 * r(), v: -0.96 + 1.96 * r(), k: r(), q: r() })).sort((x, y) => x.u - 0.16 * x.v - (y.u - 0.16 * y.v));
  for (const { u, v, k, q } of lagen) {
    if (!teil(v)) continue;
    const tief = klemme((v + 0.5) / 1.3), hals = glatt(0.62, 0.85, u), zug = (o.zug ?? 0) * 0.5, weht = 0.1 * Math.sin(TAU * (o.wph * (o.schlag ?? 1) - u * 0.8) + q * 2);
    const w = mix(h.win(u) + Math.PI - 0.12, Math.PI / 2 + 0.28 + zug, tief * 0.86) + weht + (q - 0.5) * 0.34;
    bueschel(b, r, { ort: h.haut(u, v), w, l: (54 + 50 * k) * (1 + 0.55 * tief + 0.35 * hals), b: 10 + 3 * hals, grund: mix3(PECH_D, PECH, 0.15 + 0.75 * k * (1 - 0.4 * tief)), licht: k > 0.9 ? MOND : mix3(PECH, PECH_H, 0.35 + 0.65 * q), n: 2, nk: 0.5, deck: 0.94, bg: 0.22 });
  }
}

/** Gesträubter Kamm vom Widerrist zum Nacken und Mondlicht auf dem Rücken. */
function kamm(b: Fellblatt, g: Gerippe, h: Huelle): void {
  const r = zufall(93);
  for (let i = 0; i < 70; i++) {
    const u = 0.02 + (0.95 * i) / 70, k = g.o.kamm * glatt(0.3, 0.7, u), q = r();
    bueschel(b, r, { ort: h.haut(u, -0.86 + 0.1 * q), w: h.win(u) + Math.PI + 0.1 + 0.6 * k + (q - 0.5) * 0.4, l: (44 + 34 * r()) * (1 + 1.1 * k), b: 9 + 3 * k, grund: PECH_D, licht: q > 0.62 ? MOND : PECH_H, n: 2, nk: 0.8, bg: -0.3 });
  }
}

/** Zottige Rute, hängt tief. */
function rute(b: Fellblatt, g: Gerippe, r: Zufall): void {
  const k = g.rute, m = kurve(k.map((q) => [q[0], q[1]] as Pt), false, 5), N = m.length - 1;
  b.form(glied(k.map((q, i) => [q[0], q[1], [22, 26, 26, 22, 16, 6][i]] as Gl)), { f: PECH_D, rund: 20, ao: 0.4 });
  for (let i = 0; i < 70; i++) {
    const t = 1 - i / 70, j = Math.min(N - 1, Math.floor(t * N)), w = Math.atan2(m[j + 1][1] - m[j][1], m[j + 1][0] - m[j][0]), q = r(), v = (r() - 0.5) * 30;
    bueschel(b, r, { ort: [m[j][0] - Math.sin(w) * v, m[j][1] + Math.cos(w) * v], w: w + 0.3 * Math.atan2(Math.cos(w), Math.sin(w)) * Math.abs(Math.cos(w)) + (q - 0.5) * 0.5, l: 56 + 50 * r(), b: 9, grund: PECH_D, licht: q > 0.85 ? MOND : PECH_H, n: 2, nk: 0.5, bg: 0.2 });
  }
}

/** Haarfahnen an den Läufen: Ellbogen und Keule tragen lange Strähnen. */
function fahnen(b: Fellblatt, k: P2[], von: number, n: number, lk: number, seed: number): void {
  const r = zufall(seed);
  for (let i = 0; i < n; i++) {
    const t = 1 - i / n, s = von + t * 1.25, j = Math.min(k.length - 2, Math.floor(s)), [x, y] = zwischen(k[j], k[j + 1], s - j), q = r();
    bueschel(b, r, { ort: [x - 20 + 52 * (q - 0.5) * (1.3 - 0.6 * t), y], w: Math.PI / 2 + 0.3 + (r() - 0.5) * 0.4, l: 62 + 44 * r(), b: 9, grund: mix3(PECH_D, PECH, q * 0.7), licht: q > 0.9 ? MOND : PECH_H, n: 2, nk: 0.5, lk, bg: 0.15 });
  }
}

export function male(b: Fellblatt, g: Gerippe): void {
  const r = zufall(91), h = huelle(g.rumpf), { o, bein } = g, [, my] = h.haut(0.5, 0), farbe = (_x: number, y: number): RGB => mix3(PECH, PECH_D, 0.35 + 0.5 * glatt(-40, 120, y - my));
  hinterlauf(b, HUND, bein.hf, o.hfw, false, r);
  fahnen(b, bein.hf, 0.2, 18, 0.5, 94);
  vorderlauf(b, HUND, bein.vf, o.vfw, false, r);
  fahnen(b, bein.vf, 1.2, 14, 0.5, 95);
  rute(b, g, r);
  b.form(h.rand(), { f: farbe, rund: 90, win: 2.9 + o.neig });
  b.wulst(glied([[...h.haut(0.6, -0.7), 24], [...h.haut(0.66, 0.4), 44]]), 0.5, 30, 0.1);
  hinterlauf(b, HUND, bein.hn, o.hnw, true, zufall(45));
  fahnen(b, bein.hn, 0.1, 30, 1, 96);
  vorderlauf(b, HUND, bein.vn, o.vnw, true, zufall(46));
  fahnen(b, bein.vn, 0.9, 20, 1, 97);
  zotteln(b, g, h, () => true, 92);
  kamm(b, g, h);
  halsband(b, h);
  kettenbild(b, kette(g, h.haut(0.8, 0.3), 7, 1.2), 0.85);
  kopf(b, g, zufall(98));
  kettenbild(b, kette(g, h.haut(0.81, 0.8), 10, 0), 1);
}
