// Kopf der Ratten-Königin: Ursprung am Nacken, x zur Nase, y nach unten. Nagezähne, zerbissene Ohren, Schnurrhaare und die Krone aus Nägeln und Knochen.
import { fbm, glatt, glied, hex, klemme, kurve, mix3, zufall, type Gl, type Pt } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, kreuz, type Abb, type P2 } from '../foes/rig';
import { knochen, KNOCHEN } from '../foes/tones';
import { FELL, FELL_D, FELL_H, haut, HAUT, HAUT_D, HAUT_H, straehne } from './ratQueenFur';
import type { Koerper } from './ratQueenPose';

export const AUGE = { u: 212, v: -84, l: 25 };
const ZAHN = hex('#e0a746');
const ZAHN_H = hex('#fbe2a0');
const STAHL = hex('#a3a5a8');
const STAHL_D = hex('#35343a');
const ROST = hex('#8a4c2c');

/** Unterkiefer: klappt um das Gelenk unter dem Ohr. */
const kieferkreuz = (K: Abb, maul: number): Abb => {
  const w = maul * 34, D = kreuz([96, 56], w);
  return (x, y) => K(...D(x - 96, y - 56));
};

function ohr(b: Fellblatt, K: Abb, k: Koerper, nah: boolean): void {
  const O = (() => {
    const A = kreuz(nah ? [6, -112] : [84, -140], -k.h.ohr * 42 - (nah ? 14 : -4));
    return (x: number, y: number): P2 => K(...A(x, y));
  })(), lk = nah ? 1 : 0.55, f = haut(O(0, 0), nah ? 41 : 42), s = nah ? 1 : 0.86;
  // Rand mit zwei Bissen
  const rand: Pt[] = [[30, 24], [50, -50], [34, -120], [4, -150, 1], [-10, -126, 1], [-34, -150, 1], [-92, -128], [-124, -78, 1], [-98, -68, 1], [-116, -40], [-78, 10], [-24, 34]];
  b.feinform(kurve(F(rand.map(([x, y, e]) => [x * s, y * s, e] as Pt), O)), { f: (x, y) => mix3(f(x, y), FELL_D, 0.35), rund: 14, lk, ao: 0.4, aoR: 16, win: 1 }, 0.4);
  b.feinform(kurve(F([[22, 4], [34, -52], [16, -104], [-32, -122], [-76, -98], [-84, -46], [-52, -4]].map(([x, y]) => [x * s, y * s] as Pt), O)), { f: (x, y) => mix3(f(x, y), HAUT_H, 0.25), rund: 26, flach: -0.8, lk: lk * 0.92, ao: 0.3, aoR: 8, win: 1.2 }, 0.4);
  for (const [x, y] of [[-10, -104], [-46, -84], [8, -72]]) b.strich(G([[4, -4, 5], [x * 0.6, y * 0.6, 4], [x * s, y * s, 1.5]], O), HAUT_D, { lk });
}

function zahn(b: Fellblatt, p: Gl[], lk: number): void {
  b.haar(p, ZAHN, ZAHN_H, { nk: 1, glanz: 0.7, fein: 1, lk });
}

function kiefer(b: Fellblatt, K: Abb, k: Koerper): void {
  const J = kieferkreuz(K, k.h.maul), r = zufall(44), offen = klemme(k.h.maul * 2);
  if (offen > 0.05) {
    b.form(kurve([K(110, 44), K(230, 34), K(352, 24), J(330, 40), J(220, 56), J(120, 74)]), { f: (x, y) => mix3(hex('#2a0d18'), hex('#7a2c42'), klemme(fbm(x / 40, y / 40, 2, 3))), rund: 16, ao: 0, lk: 0.6 });
    b.form(glied(G([[140, 62, 16], [220, 44 - 14 * k.h.maul, 22], [292, 40 - 24 * k.h.maul, 14]], J)), { f: hex('#c0647a'), rund: 12, ao: 0.4, aoR: 8, lk: 0.9 });
  }
  b.feinform(kurve(F([[60, 40], [150, 56], [240, 46], [318, 34], [346, 42], [338, 66], [262, 96], [160, 124], [60, 130]], J)), { f: (x, y) => mix3(FELL_D, FELL, 0.35 + 0.5 * fbm(x / 30, y / 30, 2, 6)), rund: 24, ao: 0.4, aoR: 12, lk: 0.85, win: 0 }, 0.3);
  for (const x of [318, 334]) zahn(b, G([[x, 48, 11], [x + 9, 12, 10], [x + 6, -28, 3]], J), 1);
  for (let i = 0; i < 26; i++) {
    const x = 60 + 250 * r(), t = x / 310;
    straehne(b, r, { ort: J(x, 116 - 46 * t - 20 * r()), w: Math.PI - 0.6 + (k.h.kw * Math.PI) / 180, l: 44 - 18 * t, b: 9, ton: 0.3 + 0.5 * r(), lk: 0.9, bauch: 0.4 });
  }
}

/** Schädel mit langer Schnauze, Backe, Nase und Nagezähnen. */
function schaedel(b: Fellblatt, K: Abb, k: Koerper): void {
  const r = zufall(43), dreh = (k.h.kw * Math.PI) / 180, o = K(0, 0);
  for (const x of [366, 350]) zahn(b, G([[x, 14, 16], [x + 4, 70, 16], [x - 14, 138, 5]], K), x > 360 ? 0.8 : 1);
  b.feinform(kurve(F([[-90, -30], [-60, -128], [30, -178], [130, -170], [212, -134], [300, -92], [376, -66], [418, -44], [432, -14], [416, 16], [384, 34], [320, 34], [240, 46], [172, 70], [110, 104], [20, 126], [-70, 80]], K)), {
    f: (x, y) => {
      const n = fbm((x - o[0]) / 36 + 30, (y - o[1]) / 30 + 30, 3, 9);
      return mix3(FELL_D, mix3(FELL, FELL_H, 0.3), klemme(0.15 + n));
    }, rund: 52, ao: 0.55, aoR: 26, win: dreh + 0.2,
  }, 0.25);
  // Stirnhöcker, Nasenrücken, Backe, Falten der Schnauze
  b.wulst(glied(G([[120, -132, 30], [196, -112, 26], [262, -84, 14]], K)), 0.8, 20, 0.1).wulst(glied(G([[40, 20, 60], [120, 34, 50]], K)), 0.6, 34, 0.1).wulst(glied(G([[196, -20, 8], [240, 0, 10], [262, 30, 8]], K)), -0.8, 12, -0.26);
  for (const x of [318, 344, 368]) b.wulst(glied(G([[x, -62, 5], [x + 10, -36, 7], [x + 2, -12, 4]], K)), -0.9, 7, -0.3);
  const lagen = Array.from({ length: 150 }, () => ({ x: -80 + 450 * r(), v: r(), z: r() })).sort((p, q) => q.x - p.x);
  for (const { x, v, z } of lagen) {
    const t = klemme((x + 80) / 450), y0 = -150 + 95 * t ** 1.4 + 60 * klemme(-x / 80), y1 = 96 - 70 * t, y = y0 + (y1 - y0) * v;
    if (Math.hypot(x - AUGE.u, y - AUGE.v) < 34 || (x > 170 && y > 12)) continue;
    straehne(b, r, { ort: K(x, y), w: Math.PI - 0.12 - 0.75 * klemme(v - 0.3) + dreh, l: (54 - 34 * t) * (0.7 + 0.6 * z), b: 11 - 5 * t, ton: 0.2 + 0.7 * z * (1 - 0.4 * v), nk: 0.36, bg: -0.25 });
  }
  b.feinform(kurve(F([[404, -46], [434, -40], [446, -16], [428, 8], [406, 2], [396, -22]], K)), { f: mix3(HAUT, hex('#c0606c'), 0.5), rund: 12, ao: 0.45, aoR: 8, glanz: 0.8, win: dreh }, 0.8);
  b.haar(G([[424, -20, 5], [414, -8, 7], [402, -8, 3]], K), hex('#2a1016'), undefined, { fein: 0.9, lk: 0.6 });
  b.haar(G([[392, 32, 4], [300, 40, 5], [214, 58, 5], [150, 88, 2]], K), hex('#20100f'), undefined, { deck: 0.8, fein: 0.7, lk: 0.6, nk: 0.4 });
}

/** Augenhöhle unter schwerer Braue, eine Narbe quer darüber. */
function auge(b: Fellblatt, K: Abb): void {
  const { u, v } = AUGE;
  b.feinform(kurve(F([[u - 50, v + 4], [u - 16, v - 26], [u + 30, v - 12], [u + 52, v + 16], [u + 10, v + 26], [u - 34, v + 22]], K)), { f: hex('#0d070c'), rund: 10, ao: 0.6, aoR: 14, lk: 0.4 }, 0.9);
  b.haar(G([[u - 62, v - 22, 10], [u - 6, v - 36, 17], [u + 40, v - 14, 13], [u + 66, v + 8, 2]], K), FELL_D, FELL, { nk: 0.9, fein: 0.5 });
  b.haar(G([[u - 56, v - 34, 4], [u - 4, v - 48, 6], [u + 44, v - 26, 2]], K), FELL_H, undefined, { nk: 0.7, fein: 0.5 });
  b.haar(G([[u + 76, v - 34, 2], [u + 58, v + 24, 7], [u + 30, v + 88, 2]], K), HAUT_H, undefined, { deck: 0.8, fein: 0.7 });
}

function schnurrhaare(b: Fellblatt, K: Abb, schnur: number): void {
  for (const [y, w, l] of [[-22, -34, 210], [-8, -14, 250], [2, 8, 240], [10, 30, 190]]) {
    const a = ((w + schnur * (w < 0 ? -1 : 1) * 10) * Math.PI) / 180, x0 = 352, c = Math.cos(a), s = Math.sin(a);
    b.haar(G([[x0, y, 5], [x0 + c * l * 0.4, y + s * l * 0.4 - 8, 5], [x0 + c * l * 0.75, y + s * l * 0.75, 4], [x0 + c * l, y + s * l + 22, 2]], K), hex('#efe4d0'), undefined, { deck: 0.72, nk: 0.8 });
  }
}

/** Nägel und Knochen der Krone: Fuß auf dem Reif, Neigung, Länge, Art (n Nagel, k Knochen). */
const ZACKEN: [number, number, number, 'n' | 'k'][] = [[-108, -24, 150, 'n'], [108, 22, 156, 'n'], [-72, -15, 196, 'k'], [74, 13, 190, 'k'], [-36, -6, 236, 'n'], [40, 6, 226, 'n'], [2, 0, 292, 'n']];
const KRONENFUSS: P2 = [112, -184];

/** Drehung der Krone in Grad: Beim Fallen kippt sie nach vorn, am Boden rollt sie aus. */
const kronendrehung = (k: Koerper): number => k.h.kw + 4 + 92 * glatt(0, 1.05, k.h.krone) + 90 * Math.max(0, k.h.krone - 1);
/** Kreuz der Krone: Sie sitzt schief auf dem Kopf; beim Sterben fällt sie über die Stirn herab und rollt. */
export function kronenkreuz(k: Koerper): Abb {
  const auf = k.kopf(...KRONENFUSS), f = k.h.krone;
  if (f <= 0) return kreuz(auf, k.h.kw + 4);
  const t = klemme(f), y = Math.min(-70, auf[1] - 330 * t * (1 - t) + (-70 - auf[1]) * t ** 2.2);
  return kreuz([auf[0] + 390 * t ** 0.7 + 110 * (f - t), y], kronendrehung(k));
}

function nagel(b: Fellblatt, Z: Abb, l: number): void {
  const f = (x: number, y: number) => mix3(mix3(STAHL_D, STAHL, klemme(fbm(x / 14, y / 20, 2, 5) * 1.6 - 0.2)), ROST, 0.75 * klemme(fbm(x / 22 + 9, y / 26, 2, 7) * 3 - 1.3));
  b.feinform([Z(-21, 16), Z(-18, -l * 0.6), Z(0, -l), Z(18, -l * 0.6), Z(21, 16)], { f, rund: 9, ao: 0.5, aoR: 10, glanz: 0.8, win: 1.5 }, 0.8);
  b.haar(G([[-8, 0, 4], [-7, -l * 0.55, 4], [-1, -l * 0.9, 1]], Z), hex('#d6d4cc'), undefined, { fein: 0.8, deck: 0.8, glanz: 1 });
}

export function krone(b: Fellblatt, k: Koerper): void {
  const C = kronenkreuz(k), o = C(0, 0), bein = knochen(o, 22, KNOCHEN);
  b.feinform(kurve(F([[-124, -22], [0, -44], [124, -22], [118, 12], [0, 6], [-118, 12]], C)), { f: hex('#1f1a1c'), rund: 10, ao: 0.5, aoR: 18, lk: 0.6 }, 0.6);
  for (const [x, w, l, art] of ZACKEN) {
    const Z = kreuz(C(x, -8 - 12 * (1 - Math.abs(x) / 110)), w + kronendrehung(k));
    if (art === 'n') nagel(b, Z, l);
    else {
      b.feinform(glied(G([[0, 10, 17], [2, -l * 0.5, 13], [0, -l * 0.86, 17]], Z)), { f: bein, rund: 11, ao: 0.5, aoR: 10, win: 1.5 }, 0.7);
      for (const s of [-1, 1]) b.feinform(glied(G([[s * 6, -l * 0.84, 14], [s * 17, -l * 0.97, 15]], Z)), { f: bein, rund: 10, ao: 0.3, aoR: 6 }, 0.7);
    }
  }
  // Reif aus geschlagenem Eisen mit Nieten, vorn eine Münze
  b.feinform(kurve(F([[-128, -26, 1], [-60, 8], [0, 16], [64, 8], [128, -26, 1], [124, 24, 1], [62, 58], [0, 66], [-62, 58], [-124, 24, 1]], C)), { f: (x, y) => mix3(mix3(STAHL_D, STAHL, 0.25 + 0.6 * fbm((x - o[0]) / 26 + 9, (y - o[1]) / 26 + 9, 3, 5)), ROST, 0.7 * klemme(fbm((x - o[0]) / 40 + 30, (y - o[1]) / 30, 2, 8) * 3 - 1.2)), rund: 14, ao: 0.65, aoR: 14, glanz: 0.7, win: 0 }, 0.6);
  for (const x of [-100, -56, 100]) b.feinform(glied(G([[x - 3, 14 + 26 * (1 - Math.abs(x) / 128), 11], [x + 3, 14 + 26 * (1 - Math.abs(x) / 128), 11]], C), 4), { f: hex('#c9c3b6'), rund: 8, ao: 0.5, aoR: 6, glanz: 1 }, 0.8);
  // Gestohlene Goldmünze als Stirnstein
  b.feinform(glied(G([[24, 30, 34], [28, 30, 34]], C), 6), { f: hex('#d9a544'), rund: 12, ao: 0.65, aoR: 12, glanz: 1 }, 0.8);
  b.feinform(glied(G([[25, 30, 19], [28, 30, 19]], C), 6), { f: hex('#a9742c'), rund: 8, flach: -0.8, ao: 0, glanz: 0.8 }, 0.8);
}

export function kopf(b: Fellblatt, k: Koerper): void {
  const K = k.kopf;
  ohr(b, K, k, false);
  kiefer(b, K, k);
  schaedel(b, K, k);
  auge(b, K);
  if (k.h.krone <= 0) krone(b, k);
  ohr(b, K, k, true);
  schnurrhaare(b, K, k.h.schnur);
}
