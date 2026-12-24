// Was die Bergleute der Mine tragen: Grubenhelm mit Karbidlampe, Spitzhacke, zerschlissener Stoff. Zombie und Grubengeist teilen es sich.
import { fbm, glied, hex, klemme, kurve, mix, mix3, zufall, type Gl, type Pt, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, kreuz, type Abb, type P2 } from '../foes/rig';
import { stoff, type Farbe } from '../foes/tones';

/** Farben eines Geräts: Metall, Rost hell und dunkel, blanke Kante, Holz hell und dunkel. */
export interface Metall { eisen: RGB; rost: RGB; rostD: RGB; blank: RGB; holz: [RGB, RGB]; /** Rost am Helm, üblich 0,5. */ helmrost?: number }
export const ALT: Metall = { eisen: hex('#9a9c98'), rost: hex('#b0683a'), rostD: hex('#4c2a1e'), blank: hex('#ece6d6'), holz: [hex('#a9794a'), hex('#4a2f1e')] };

/** Rostfleckiges Eisen, dessen Muster am Punkt o hängt; `alt` = Anteil des Rosts. */
export const rostig = (m: Metall, [ox, oy]: P2, s: number, alt: number): Farbe => (x, y) => {
  const n = fbm((x - ox) / s + 40, (y - oy) / s + 40, 3, 15), k = klemme((n - 0.62 + alt * 0.36) * 4);
  return mix3(m.eisen, mix3(m.rost, m.rostD, klemme(fbm((x - ox) / (s * 0.6) + 9, (y - oy) / (s * 0.6) + 9, 2, 16) * 2.2 - 0.65)), k);
};

/** Länge des Stiels hinter der führenden Hand. */
const KNAUF = 74;
/** Halbe Spannweite des Hackenblatts. */
export const BLATT = 176;
/** Spitzhacke: w = Richtung des Stiels von der Hand zum Blatt (0 hängt, 90 vorn, 180 hoch), `l` = Abstand der Hand vom Blatt. */
export function hacke(b: Fellblatt, hand: P2, w: number, l: number, m: Metall, lk = 1): void {
  const K = kreuz(hand, 180 - w), win = ((90 - w) * Math.PI) / 180, fest = rostig(m, [0, 0], 40, 0.42), c = Math.cos(((180 - w) * Math.PI) / 180), s = Math.sin(((180 - w) * Math.PI) / 180);
  // Muster hängen am Gerät, nicht am Bild
  const innen = (x: number, y: number): P2 => [(x - hand[0]) * c + (y - hand[1]) * s, -(x - hand[0]) * s + (y - hand[1]) * c + l];
  const eisen: Farbe = (x, y) => fest(...innen(x, y)), holz: Farbe = (x, y) => {
    const [u, v] = innen(x, y);
    return mix3(m.holz[0], m.holz[1], klemme(fbm(u / 6 + 20, v / 90 + 20, 3, 4) * 2 - 0.6));
  };
  b.feinform(glied(G([[2, KNAUF, 15], [-2, 0, 14], [3, -l * 0.5, 13.5], [0, -l - 30, 16]], K)), { f: holz, rund: 11, lk, ao: 0.5, aoR: 9, win, glanz: 0.15 }, 0.55);
  b.strich(G([[-6, KNAUF - 14, 2.5], [-8, -l * 0.4, 3.6], [-6, -l + 40, 2]], K), mix3(m.holz[0], m.blank, 0.35), { lk, a: 0.8 });
  blatt(b, (x, y) => K(x, y - l), eisen, m, lk, win);
}

/** Blatt der Hacke: vorn spitz, hinten schmal ausgeschmiedet, in der Mitte das Auge mit Keil. */
function blatt(b: Fellblatt, B: Abb, f: Farbe, m: Metall, lk: number, win: number): void {
  b.feinform(kurve(F([[BLATT, 66, 1], [130, 4], [70, -26], [0, -36], [-72, -26], [-132, 4], [-BLATT, 58, 1], [-140, 50], [-84, 22], [-34, 16, 1], [-28, 34, 1], [28, 34, 1], [34, 16, 1], [82, 22], [138, 48]], B)), { f, rund: 17, lk, glanz: 0.9, ao: 0.6, aoR: 10, win: win + 1.57 }, 0.75);
  // Dunkle Kehle, darüber die blank gescheuerte Oberkante und Spitzen
  b.strich(G([[-120, 24, 3], [-60, 8, 6], [0, 4, 7], [60, 8, 6], [122, 26, 3]], B), m.rostD, { lk, a: 0.75 });
  b.strich(G([[-BLATT + 6, 52, 1.5], [-130, 6, 6], [-66, -20, 6], [-20, -30, 4]], B), m.blank, { lk, a: 0.85, glanz: 1 });
  b.strich(G([[8, -30, 4], [70, -20, 6], [132, 8, 7], [BLATT - 4, 60, 2]], B), m.blank, { lk, a: 0.95, glanz: 1 });
  b.feinform(glied(G([[-14, -34, 7], [12, -35, 7]], B)), { f: m.holz[1], rund: 5, lk, ao: 0.3, aoR: 5 });
}

/** Grubenhelm: genietete Kalotte mit Kamm, Krempe und zerbrochener Lampe. K = Kopfkreuz, der Rand liegt bei y = -44. */
export function helm(b: Fellblatt, K: Abb, m: Metall, lampe: RGB, lk = 1): void {
  const f = rostig(m, K(0, 0), 42, m.helmrost ?? 0.5), r = zufall(61);
  b.feinform(kurve(F([[-116, -40, 1], [-118, -92], [-84, -146], [-22, -172], [48, -164], [98, -122], [114, -70], [114, -34, 1], [0, -26]], K)), { f, rund: 54, glanz: 0.75, ao: 0.55, aoR: 12, lk, win: 0.4 }, 0.6);
  // Eine Beule mit Schatten und hellem Grat, ein Sprung bis zum Rand
  b.wulst(glied(G([[-54, -96, 15], [-34, -84, 13]], K)), -1, 12, -0.32);
  b.strich(G([[-74, -108, 2], [-48, -114, 4.5], [-22, -98, 2]], K), m.blank, { lk, a: 0.7, glanz: 0.8 });
  b.strich(G([[30, -44, 5], [22, -70, 4], [36, -88, 3], [28, -108, 0.8]], K), m.rostD, { lk: lk * 0.7 });
  b.feinform(glied(G([[-104, -92, 7], [-74, -142, 11], [-12, -174, 13], [54, -164, 12], [100, -116, 9]], K)), { f, rund: 9, glanz: 0.9, ao: 0.4, aoR: 8, lk, win: 0.3 }, 0.6);
  b.strich(G([[-84, -142, 2.5], [-14, -182, 5], [50, -172, 4], [84, -144, 2]], K), m.blank, { lk, a: 0.75, glanz: 1 });
  // Krempe: hinten tief gezogen, vorn aufgebogen, an einer Stelle ausgebrochen
  b.feinform(kurve(F([[-154, -26], [-120, -52], [0, -50], [112, -56], [160, -44, 1], [152, -26], [104, -20], [64, -16, 1], [56, -27, 1], [42, -14, 1], [-20, -10], [-112, -8], [-150, -12]], K)), { f, rund: 11, glanz: 0.9, ao: 0.75, aoR: 13, lk, win: 0.05 }, 0.7);
  b.strich(G([[-144, -28, 2.5], [-90, -40, 5], [0, -40, 5], [100, -46, 5], [154, -42, 2.5]], K), m.blank, { lk, a: 0.7, glanz: 0.9 });
  karbid(b, K, f, m, lampe, lk);
  // Steinstaub der Verschüttung auf allem, was oben liegt
  for (let i = 0; i < 26; i++) {
    const t = r(), x = mix(-96, 92, t), y = -166 + 0.0084 * (x - 4) ** 2 + r() * 26, l = 6 + r() * 12;
    b.haar(G([[x, y, 3.4], [x + l, y + (x > 0 ? 3 : -3), 1]], K), hex('#c9beaa'), undefined, { deck: 0.55, nk: 0.2, lk });
  }
}

/** Karbidlampe am Helm: Blechtopf, Schirm mit gesprungenem Glas. */
function karbid(b: Fellblatt, K: Abb, f: Farbe, m: Metall, lampe: RGB, lk: number): void {
  b.feinform(kurve(F([[84, -126, 1], [118, -130], [126, -84], [116, -62, 1], [88, -64, 1]], K)), { f, rund: 13, glanz: 0.9, ao: 0.6, aoR: 8, lk, win: 1.5 }, 0.8);
  b.feinform(kurve(F([[118, -132, 1], [146, -138], [158, -98], [148, -60], [120, -66, 1], [128, -98]], K)), { f: mix3(m.eisen, m.blank, 0.35), rund: 9, glanz: 1.3, ao: 0.5, aoR: 6, lk, win: 1.4 }, 0.85);
  b.feinform(kurve(F([[142, -126], [152, -100], [144, -74], [134, -98]], K)), { f: lampe, rund: 6, ao: 0, lk: lk * 0.8, glanz: 0.8 }, 0.9);
  b.strich(G([[144, -122, 1.6], [138, -102, 2.6], [147, -92, 2.4], [141, -78, 1]], K), hex('#120a10'), { lk: 0.6 });
}

/** Ein Streifen Stoff, breit angesetzt von a nach b, unten in Zacken ausgefranst; `schwung` in Grad. */
export interface Fetzen { a: P2; b: P2; l: number; schwung: number; f: [RGB, RGB]; lk: number; seed: number; zacken: number }
export function fetzen(b: Fellblatt, o: Fetzen): void {
  const r = zufall(o.seed), w = (o.schwung * Math.PI) / 180, H = (u: number, v: number): P2 => {
    const l = o.l * v, bieg = w * (0.45 + 0.75 * v);
    return [mix(o.a[0], o.b[0], u) + Math.sin(bieg) * l, Math.min(-5, mix(o.a[1], o.b[1], u) + Math.cos(bieg) * l)];
  };
  const saum: Pt[] = [];
  for (let i = 0; i < o.zacken; i++) {
    const u = 1 - (i + 0.5) / o.zacken, tief = 0.72 + r() * 0.28;
    saum.push([...H(klemme(u + 0.3 / o.zacken), tief - 0.12), 1], [...H(u, tief), 1], [...H(klemme(u - 0.42 / o.zacken), 0.55 + r() * 0.14), 1]);
  }
  b.form(kurve([H(0, 0), H(0.5, -0.03), H(1, 0), H(1.02, 0.32), ...saum, H(-0.02, 0.3)] as Pt[], true, 5), { f: stoff(o.f[0], o.f[1], 34, o.seed, o.a), rund: 20, lk: o.lk, ao: 0.5, win: Math.PI / 2 - w });
  for (let i = 0; i < 3; i++) {
    const u = 0.2 + i * 0.3 + r() * 0.08, falte: Gl[] = [[...H(u, 0.06), 4], [...H(u + 0.03, 0.4), 8], [...H(u, 0.72), 5]];
    b.wulst(glied(falte), i % 2 ? 0.8 : -0.9, 9, i % 2 ? 0.14 : -0.24);
  }
}
