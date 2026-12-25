// Kopf der Mumie: eingewickelter Schädel mit freier Augenhöhle und gebleckten Zähnen unter einem zerschlissenen Königskopftuch. K: x zur Nase, y nach unten.
import { glied, hex, kurve, mix, mix3, type Pt, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, kreuz, type Abb } from '../foes/rig';
import { stoff } from '../foes/tones';
import { ende, goldton, leinen } from './mummyWrap';
import { FUGE, GOLD, GOLD_D, LAPIS } from './tones';

const HAUT = hex('#7d5a3e');
const HAUT_D = hex('#33211c');
const HOHL = hex('#0e080c');
const ZAHN = hex('#dccf9e');
const LAPIS_D = hex('#16284e');
/** So weit fällt der Kiefer bei `maul` = 1, in Grad. */
const KLAPP = 24;

/** Augen in den Höhlen: nah und fern. */
export const AUGEN = [{ u: 50, v: -8, l: 14 }, { u: 100, v: -9, l: 8 }];

function schaedel(b: Fellblatt, K: Abb, maul: number): void {
  const g = kreuz([-26, 30], maul * KLAPP), J: Abb = (x, y) => K(...g(x + 26, y - 30)), haut = stoff(HAUT, HAUT_D, 26, 6, K(0, 0)), fein = (p: Pt[], A: Abb, f: typeof haut | RGB, rund: number, ao: number, lk = 1) => b.feinform(kurve(F(p, A)), { f, rund, ao, lk, win: 0.8 }, 0.8);
  fein([[-46, 22], [6, 56], [60, 68], [104, 62], [116, 84], [98, 112], [50, 116], [-10, 92], [-44, 60]], J, haut, 20, 0.5);
  b.form(kurve([...F([[-10, 30], [50, 42], [106, 42]], K), ...F([[104, 70], [48, 76], [0, 54]], J)]), { f: HOHL, rund: 8, ao: 0, lk: 0.4 });
  for (const [i, x] of [40, 56, 72, 88, 102].entries()) {
    b.haar(G([[x, 42, 7], [x + 1, 60 - (i % 2) * 5, 4]], K), ZAHN, ZAHN, { fein: 0.8, nk: 0.8 });
    if (i !== 2) b.haar(G([[x - 2, 80, 7], [x, 62 + (i % 2) * 5, 4]], J), ZAHN, ZAHN, { fein: 0.8, nk: 0.8 });
  }
  // Kinnbinde
  b.form(glied(G([[-40, 40, 13], [10, 88, 15], [62, 106, 14], [104, 96, 10]], J)), { f: leinen(K(0, 0), 31), rund: 11, ao: 0.6, aoR: 8, win: 0.5 });
  fein([[-90, -60], [-20, -96], [60, -92], [108, -62], [112, -30], [118, 0], [128, 22, 1], [112, 34], [110, 50], [60, 54], [10, 40], [-60, 30], [-98, -10]], K, haut, 40, 0.6);
  fein([[14, -22], [32, -34, 1], [64, -32], [80, -16], [72, 8], [48, 14], [22, 8]], K, HOHL, 8, 0, 0.3);
  fein([[90, -30, 1], [108, -28], [110, -8], [98, 6], [88, -8]], K, HOHL, 6, 0, 0.3);
  fein([[100, 12, 1], [114, 8], [122, 24], [108, 30, 1]], K, HOHL, 5, 0, 0.4);
}

/** Binden über Stirn, Nase und Wange; dazwischen schaut die gegerbte Haut hervor. */
function gesichtsbinden(b: Fellblatt, K: Abb): void {
  for (const [i, p] of ([[[-90, 34, 13], [-10, 32, 15], [60, 26, 13], [118, 28, 7]], [[-96, -44, 14], [0, -58, 18], [70, -56, 16], [112, -44, 9]], [[-92, -78, 14], [-10, -92, 17], [60, -84, 14], [104, -62, 8]], [[-80, 62, 12], [-30, 44, 13], [6, 14, 11], [18, -40, 9]]] as [number, number, number][][]).entries()) {
    b.form(glied(G(p, K)), { f: leinen(K(0, 0), 41 + i), rund: 13, ao: 0.7, aoR: 10, win: i === 3 ? 1.2 : 0.05 });
    b.haar(G(p.map(([x, y, w]) => [x, y + w * 0.92, 2]), K), FUGE, FUGE, { nk: 0.3, deck: 0.5 });
  }
}

/** Gestreiftes Kopftuch in Gold und Lapis, am Saum zerrissen, mit Stirnreif und Kobra. */
function kopftuch(b: Fellblatt, K: Abb, schw: number): void {
  const gold = goldton(21, K(0, 0)), S = (x: number, y: number): [number, number] => K(x - Math.max(0, y) * 0.004 * schw, y);
  b.form(kurve([S(104, -72), S(70, -124), S(-10, -152), S(-88, -128), S(-126, -56), S(-150, 40), S(-168, 130), S(-120, 152), S(-84, 118), S(-54, 158), S(-14, 128), S(-20, 60), S(-34, -10), S(-6, -56)] as Pt[]), { f: gold, rund: 46, ao: 0.7, win: 1.6, glanz: 0.2 });
  // Streifen laufen fächerförmig von der Stirn in den Nacken
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    b.strich([[...S(mix(76, -30, t), mix(-112, -40, t)), 3], [...S(mix(-10, -66, t), mix(-140, -8, t)), 3.6], [...S(mix(-104, -84, t), mix(-92, 62, t)), 4.4], [...S(mix(-156, -40, t), mix(60, 138, t)), 4]], mix3(LAPIS, LAPIS_D, 0.1 + 0.3 * t), { nur: true, ao: 0.3, aoR: 5 });
  }
  b.wulst(glied([[...S(-34, -60), 10], [...S(-62, 30), 12], [...S(-60, 120), 8]]), -0.9, 14, -0.2);
  b.form(glied(G([[-116, -58, 11], [-30, -88, 13], [60, -92, 13], [112, -72, 10]], K)), { f: GOLD, rund: 11, ao: 0.6, aoR: 9, glanz: 0.6 });
  // Kobra
  b.form(glied(G([[92, -84, 11], [108, -112, 13], [100, -142, 11], [122, -156, 8], [136, -148, 4]], K)), { f: goldton(23, K(92, -90)), rund: 11, ao: 0.4, aoR: 7, glanz: 0.6 });
  b.form(glied(G([[106, -114, 6], [104, -122, 6]], K)), { f: hex('#a8332a'), rund: 5, ao: 0.3, aoR: 4, glanz: 0.6 });
  b.haar(G([[-120, -60, 3], [-30, -96, 5], [60, -100, 4]], K), hex('#ffe9a8'), hex('#ffe9a8'), { nk: 0.5, glanz: 0.6, deck: 0.8 });
  b.strich([[...S(-150, 118), 5], [...S(-110, 140), 6], [...S(-60, 142), 5]], GOLD_D, { nur: true, a: 0.7 });
}

export function kopf(b: Fellblatt, K: Abb, maul: number, schw: number, ph: number): void {
  ende(b, { ort: K(-96, 60), l: 200, b: 17, w: 34 + schw * 1.4, ph, seed: 5, lk: 0.75 });
  schaedel(b, K, maul);
  gesichtsbinden(b, K);
  kopftuch(b, K, schw);
}
