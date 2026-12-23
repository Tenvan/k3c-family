// Teile der Burg, die jede Stufe benutzt: runder Turm mit Kranz und Dach, Mauer mit Wehrgang, Palas und das große Tor.
import { glied, kurve, mix3, zufall, type RGB } from '../../core';
import { zinnenkranz } from '../shared/build/battlements';
import { krone, wimpel } from '../shared/build/cloth';
import { kristall } from '../shared/build/crystals';
import { wand } from '../shared/build/masonry';
import { DUNKEL, GOLD, HOLZ, maserung, STEIN, stimme, type Stoff } from '../shared/build/materials';
import { fenster, oeffnung, scharte, type Bogen } from '../shared/build/openings';
import { dachspitze, decke, first, flaeche, kegel } from '../shared/build/roofs';
import type { Bau } from '../shared/build/sheet';

export interface Fensterplatz { x: number; y: number; w?: number; h?: number; art?: 'fenster' | 'scharte'; dunkel?: boolean }

/** Turm der Burg: `kranz` = Unterkante der Brüstung; `dach` = Höhe des Kegels (0 = offen); `ueber` lässt das Dach ohne Zinnen überstehen. */
export interface Burgturm { x: number; halb: number; kranz: number; stoff: Stoff; seed: number; dach?: number; ueber?: boolean; fenster?: Fensterplatz[]; dunkel?: number; anlauf?: number; fahne?: number; unten?: number; kristall?: number }

export function burgturm(b: Bau, t: Burgturm): void {
  const { x, halb, kranz, stoff: s, seed } = t, aussen = halb + 7;
  wand(b, { x0: x - halb, x1: x + halb, oben: kranz, unten: t.unten, stoff: s, seed, anlauf: t.anlauf ?? 0, rund: true, dicht: 0.45, dunkel: t.dunkel });
  for (const f of t.fenster ?? []) loch(b, s, { ...f, x: x + f.x });
  if (t.fahne) wimpel(b, { x, y: kranz - (t.dach ? 0 : 6), h: t.fahne, l: 34, seed });
  if (t.ueber) {
    const d = kegel({ x, y: kranz + 4, r: aussen + 2, h: t.dach!, schwung: 0.35 });
    b.dunkle([[x - halb, kranz], [x + halb, kranz], [x + halb, kranz + 10], [x - halb, kranz + 10]], 0.6, 4);
    decke(b, d, s, seed + 1);
    kroenung(b, t, kranz + 4 - t.dach!);
    return;
  }
  if (t.dach) decke(b, kegel({ x, y: kranz - 12, r: aussen - 3, h: t.dach, schwung: 0.35 }), s, seed + 1);
  zinnenkranz(b, { x0: x - aussen, x1: x + aussen, y: kranz, stoff: s, seed: seed + 2, rund: true, n: Math.max(4, Math.round(halb / 9)), schaft: halb, dunkel: t.dunkel, rueck: !t.dach, kristalle: false });
  if (t.dach) kroenung(b, t, kranz - 12 - t.dach);
}

/** Knauf auf dem Dach, in der Kristallstufe ein leuchtender Kristall. */
function kroenung(b: Bau, t: Burgturm, y: number): void {
  dachspitze(b, t.x, y + 1, t.stoff, t.halb > 34 ? 1 : 0.8);
  if (t.kristall) {
    kristall(b, { x: t.x, y: y + 3, h: t.kristall, b: t.kristall * 0.17, seed: t.seed });
    b.licht(t.x, y - t.kristall / 2, 40 + t.kristall, 0.8, undefined, [0.4, 0.85, 1]);
  }
}

export function loch(b: Bau, s: Stoff, f: Fensterplatz): void {
  const k = f.dunkel ? 0 : 0.95;
  if (f.art === 'scharte') scharte(b, f.x, f.y, f.h ?? 18, s, k);
  else {
    fenster(b, { x: f.x, y: f.y, w: f.w ?? 6, h: f.h ?? 24, stoff: s, licht: k });
    if (k) b.licht(f.x, f.y - 12, 34, 0.45);
  }
}

/** Mauer zwischen Torhaus und Eckturm mit Wehrgang und Scharten. */
export function kurtine(b: Bau, o: { x0: number; x1: number; kranz: number; stoff: Stoff; seed: number; n: number }): void {
  const { x0, x1, kranz, stoff, seed } = o, m = (x0 + x1) / 2, w = (x1 - x0) / 2;
  wand(b, { x0, x1, oben: kranz, stoff, seed, dicht: 0.4, ecken: false });
  b.dunkle([[x0, kranz], [x1, kranz], [x1, kranz + 16], [x0, kranz + 16]], 0.35, 7);
  for (const u of [-0.5, 0.5]) scharte(b, m + u * w, -78, 20, stoff, 0);
  zinnenkranz(b, { x0, x1, y: kranz, stoff, seed: seed + 1, n: o.n, krag: 9, kristalle: false });
}

/** Wohnhaus im Hof: nur Obergeschoss und Dach schauen über die Mauer. */
export function palas(b: Bau, o: { x0: number; x1: number; traufe: number; first: number; stoff: Stoff; seed: number; fenster: number; schorn?: boolean }): void {
  const { x0, x1, traufe, stoff: s, seed } = o, b0 = x1 - x0;
  if (o.schorn) wand(b, { x0: x0 + b0 * 0.72, x1: x0 + b0 * 0.72 + 15, oben: o.first - 20, unten: traufe, stoff: s, seed: seed + 4, reihe: 7 });
  wand(b, { x0, x1, oben: traufe - 4, unten: -150, stoff: s, seed, dunkel: 0.1, dicht: 0.35 });
  for (let i = 0; i < o.fenster; i++) loch(b, s, { x: x0 + (b0 * (i + 0.5)) / o.fenster, y: traufe + 32, w: 5, h: 19 });
  const d = flaeche([x0 + 12, o.first], [x1 - 10, o.first + 1], [x1 + 7, traufe + 3], [x0 - 7, traufe + 3], { hang: 2 });
  decke(b, d, s, seed + 2);
  first(b, d, s);
}

/** Keilsteine um den Torbogen. */
function torbogen(b: Bau, w: number, h: number, art: Bogen, s: Stoff): void {
  const r = zufall(77), innen = oeffnung(0, 3, w, h, art), aussen = oeffnung(0, 3, w + 13, h + 13, art), n = innen.length;
  b.grund(aussen, { f: stimme(s.mauer, -0.5), rund: 3, ao: 0.55, aoR: 6 });
  for (let i = 0; i < n - 1; i += 2) {
    const j = Math.min(n - 1, i + 2);
    b.platte([innen[i], aussen[i], aussen[j], innen[j]], { f: stimme(s.mauer, 0.2 + r() * 0.65), hoch: 0.7, r: 1.6, fuge: 0.5 });
  }
}

/** Fallgitter, halb hochgezogen: hängt mit Spitzen im Bogen. */
function fallgitter(b: Bau, w: number, h: number, s: Stoff): void {
  const f = s.nr > 2 ? stimme(s.zier, 0) : stimme(HOLZ, -0.35), gl = s.nr > 2 ? s.zierGlanz : 0, bis = -h * 0.63;
  for (let i = -3; i <= 3; i++) {
    const x = (i / 3.6) * w, oben = -h + 6 + Math.abs(i) ** 2 * 1.9;
    b.form(glied([[x, oben, 1.9], [x, bis, 1.9], [x, bis + 9, 0.4]]), { f, rund: 1.6, glanz: gl, ao: 0.5, aoR: 2 });
  }
  for (const y of [-h * 0.88, -h * 0.76, -h * 0.665]) b.form(glied([[-w + 3 + (y < -h * 0.8 ? 7 : 0), y, 1.6], [w - 3 - (y < -h * 0.8 ? 7 : 0), y, 1.6]]), { f, rund: 1.4, glanz: gl, ao: 0.4, aoR: 1.6, win: 0 });
}

/** Offene Torflügel an den Seiten des Durchgangs. */
function torfluegel(b: Bau, w: number, h: number, s: Stoff): void {
  for (const q of [-1, 1]) {
    b.grund([[q * w, 3], [q * w, -h * 0.72], [q * (w - 13), -h * 0.66], [q * (w - 13), -3]], { f: stimme(HOLZ, -0.6), rund: 2, ao: 0.4, aoR: 3 });
    for (let i = 0; i < 3; i++) b.platte([[q * (w - i * 4.4), 3], [q * (w - i * 4.4), -h * 0.74], [q * (w - 4 - i * 4.4), -h * 0.72], [q * (w - 4 - i * 4.4), 1]], { f: maserung(i * 7 + q), hoch: 0.7, r: 1 });
    for (const v of [0.16, 0.5]) b.strich([[q * (w - 1), -h * v, 1.8], [q * (w - 12), -h * v + 2, 1.5]], stimme(s.zier, 0.1), { glanz: s.zierGlanz, ao: 0.4, aoR: 1.4 });
  }
}

/** Blick durch das Tor: Gewölbe aus hellen und dunklen Ringen, hinten der Hof, an der Kette eine Laterne. */
function durchgang(b: Bau, w: number, h: number, art: Bogen, innen: RGB): void {
  const ly = -h * 0.53, schein = (x: number, y: number, k: number): RGB => { const v = k * Math.max(0, 1 - Math.hypot(x / 40, (y - ly) / 72)) ** 1.6; return [v, v * 0.56, v * 0.22]; };
  for (let i = 1; i <= 4; i++) {
    const t = i / 4, f = mix3(DUNKEL, innen, i % 2 ? 0.75 : 0.4);
    b.form(oeffnung(0, 3 - t * 13, w * (1 - 0.48 * t), h * (1 - 0.42 * t), art), { f, rund: 2, ao: 0.3, aoR: 3, lk: 0.6 }).leuchte((x, y) => schein(x, y, i % 2 ? 0.5 : 0.24));
  }
  b.form(oeffnung(0, -10, w * 0.42, h * 0.5, art), { f: (_x, y) => mix3([0.1, 0.12, 0.13], [0.2, 0.21, 0.17], -y / 80), rund: 3, ao: 0.4, aoR: 3, lk: 0.6 });
  b.form([[-w * 0.96, 4], [-w * 0.44, -10], [w * 0.44, -10], [w * 0.96, 4]], { f: (x, y) => stimme(STEIN, -0.55 + 0.5 * Math.sin(x * 0.5 + y) * 0.4), rund: 2, ao: 0, flach: 0, lk: 0.7 }).leuchte((x, y) => schein(x, y + 40, 0.3));
  b.strich([[0, -h * 0.8, 0.6], [0, ly - 7, 0.6]], [0.1, 0.1, 0.11]);
  b.form(kurve([[-4.4, ly + 5, 1], [-5, ly - 5, 1], [0, ly - 9, 1], [5, ly - 5, 1], [4.4, ly + 5, 1]], true, 4), { f: [0.5, 0.33, 0.15], rund: 2, ao: 0 }).leuchte([1, 0.74, 0.34]);
}

/** Großes Tor des Torhauses bei x = 0: Bogen, warm beleuchteter Durchgang, Gitter, Flügel und Wappen darüber. */
export function burgtor(b: Bau, s: Stoff, w = 44, h = 150): void {
  const art: Bogen = s.nr > 3 ? 'spitz' : 'rund', innen: RGB = [0.42, 0.25, 0.13];
  torbogen(b, w, h, art, s);
  b.form(oeffnung(0, 3, w, h, art), { f: mix3(DUNKEL, innen, 0.25), rund: 6, flach: -0.5, ao: 0, lk: 0.5 });
  durchgang(b, w, h, art, innen);
  torfluegel(b, w, h, s);
  b.dunkle([[-w, -h * 0.6], [-w * 0.6, -h * 0.95], [w * 0.6, -h * 0.95], [w, -h * 0.6]], 0.5, 6);
  fallgitter(b, w, h, s);
  const t = s.nr > 2 ? s.zier : STEIN, y = -h - 27;
  b.form(kurve([[-13, y - 14, 1], [13, y - 14, 1], [13, y + 2], [0, y + 17, 1], [-13, y + 2]], true, 6), { f: stimme(t, -0.15), rund: 4, glanz: s.zierGlanz, ao: 0.55, aoR: 4 });
  krone(b, 0, y - 1, 7.5, s.nr > 2 ? stimme(GOLD, 0.2) : stimme(STEIN, 0.8), s.nr > 2 ? 0.7 : 0);
}

/** Torhaus: vorspringender Block mit kräftigen Ecken, Fenstern und Zinnen. */
export function torhaus(b: Bau, s: Stoff, kranz: number, halb: number): void {
  wand(b, { x0: -halb, x1: halb, oben: kranz, stoff: s, seed: 130 + s.nr, anlauf: 4, dicht: 0.45 });
  b.dunkle([[-halb, kranz], [halb, kranz], [halb, kranz + 12], [-halb, kranz + 12]], 0.4, 7);
  for (const x of [-34, 34]) loch(b, s, { x, y: kranz + 40, w: 5.5, h: 22 });
  burgtor(b, s);
  zinnenkranz(b, { x0: -halb - 7, x1: halb + 7, y: kranz, stoff: s, seed: 140 + s.nr, n: 7, schaft: halb, krag: 12, hoch: 17, zinne: 17, kristalle: false });
}

