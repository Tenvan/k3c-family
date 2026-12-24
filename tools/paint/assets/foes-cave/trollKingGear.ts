// Was den Troll-König schmückt: Zepterkeule aus einem abgebrochenen Tropfstein, Mantel aus Fledermaushaut, Pelzkragen, Gürtel mit Schädeln.
import { fbm, glatt, glied, hex, klemme, kurve, mix, mix3, zufall, type Gl } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { mal, schnalle } from '../foes/goblinBody';
import { F, G, kreuz, plus, richtung, type Abb, type P2 } from '../foes/rig';
import { zottel } from '../foes/shag';
import { waffe, type Gerippe, type Waffenhaltung } from '../foes/skeleton';
import { stoff, type Farbe } from '../foes/tones';
import { zapfen } from './dripstone';
import { bruch, kerbe } from './glimmer';

type G1 = Gerippe<Waffenhaltung>;
/** Länge der Keule von der Hand bis zur Spitze. */
export const KEULE = 640;
/** Kreuz der Keule: Ursprung an der greifenden Hand, Kopf bei negativem y. */
export const keulenkreuz = (hand: P2, w: number): Abb => kreuz(hand, 180 - w);
/** Ursprung der Keule: Die Hand gleitet am Stiel, `kzug` = wie weit sie zum Knauf hin gerutscht ist. */
export const keulenort = (h: Waffenhaltung): P2 => plus(waffe(h), richtung(h.kwi, h.kzug));
/** Glühender Riss im Stein der Keule. */
export const KEULENRISS: Gl[][] = [bruch([[-30, -230], [22, -320], [-26, -420], [28, -540]], 17, 61), bruch([[-24, -420], [-76, -478]], 9, 62)];

/** Tropfstein mit Wachstumsringen, Muster im Kreuz der Keule. */
const sinter = ([ox, oy]: P2, w: number): Farbe => {
  const c = Math.cos(w), s = Math.sin(w);
  return (x, y) => {
    const u = (x - ox) * c + (y - oy) * s, v = -(x - ox) * s + (y - oy) * c, n = fbm(v / 17 + 60, u / 70 + 60, 3, 44), ring = Math.sin(u / 15 + 4 * fbm(v / 50 + 9, u / 60 + 40, 2, 45));
    return mix3(hex('#1f282d'), hex('#66757a'), klemme(n * 1.6 - 0.35 + 0.16 * ring));
  };
};

export function keule(b: Fellblatt, hand: P2, w: number): void {
  const K = keulenkreuz(hand, w), rad = ((90 - w) * Math.PI) / 180, f = sinter(hand, rad), n = 180 - w;
  for (const [x, y, q, l, d] of [[70, -300, 64, 92, 30], [-84, -380, -58, 100, 34], [88, -470, 48, 104, 32], [-70, -520, -30, 96, 30]]) zapfen(b, { fuss: K(x * 0.6, y), w: n + q, l, b: d, seed: x + 100, tief: hex('#28333a'), hell: hex('#a3afa8'), ringe: 2 });
  b.form(glied(G([[0, 200, 30], [0, 60, 27], [0, -90, 30], [0, -180, 46]], K)), { f: stoff(hex('#6a4a36'), hex('#2c1f1c'), 18, 46, hand), rund: 24, ao: 0.5, win: rad + 1.4 });
  for (let i = 0; i < 7; i++) b.strich(G([[-34, 136 - i * 40, 6], [0, 120 - i * 40, 8], [34, 132 - i * 40, 6]], K), hex('#8d6a4c'), { ao: 0.4, aoR: 6 });
  b.form(glied(G([[0, -168, 54], [6, -250, 76], [-4, -350, 98], [4, -450, 104], [0, -540, 80], [10, -640, 14]], K), 9), { f, rund: 66, ao: 0.6, aoR: 26, win: rad, lk: 0.9 });
  for (const [y, d] of [[-250, 76], [-318, 92], [-398, 102], [-486, 98], [-566, 66]]) b.wulst(glied(G([[-d, y - 8, 9], [0, y + 16, 12], [d, y - 4, 9]], K)), 1, 12, 0.14).wulst(glied(G([[-d, y + 18, 6], [0, y + 42, 8], [d, y + 22, 6]], K)), -1, 9, -0.34);
  for (const r of KEULENRISS) kerbe(b, G(r, K));
  // Fassung: Knochenringe und Gold am Hals
  for (const [y, d, g] of [[-176, 58, 0], [-146, 46, 1]]) b.form(glied(G([[-d, y, 16], [0, y + 12, 18], [d, y, 16]], K)), { f: g ? hex('#c0913f') : hex('#dccfae'), rund: 13, ao: 0.6, aoR: 9, glanz: g ? 1.1 : 0.2 });
  b.form(glied(G([[-10, 198, 27], [10, 198, 27]], K)), { f: hex('#8f7d62'), rund: 22, ao: 0.5, aoR: 9 });
}

/** Mantel: q 0 hinten bis 1 vorn, t 0 Schulter bis 1 Saum; schwingt mit `schw` und `weh`. */
function mantelbahn(g: G1): (q: number, t: number) => P2 {
  const { brust: B, h } = g, a = B(-372, -120), z = B(110, -230), s = Math.sin((h.schw * Math.PI) / 180), [hx, hy] = g.becken(-370, -40), th = klemme((hy - a[1]) / (-88 - a[1]), 0.2, 0.9);
  // Beugt er sich vor, liegt der Stoff auf dem Gesäß auf und fällt erst dort senkrecht
  const auf = Math.max(0, a[0] - 210 * th - hx);
  return (q, t) => {
    const x = -auf * glatt(0, th, t) * (1 - 0.6 * q) + mix(a[0], z[0], q) - (170 * (1 - q) + 40) * t - s * 760 * t ** 1.4 - Math.sin((h.weh * Math.PI) / 180) * 160 * t * t * (1 - q);
    return [x, mix(mix(a[1], z[1], q), -88 - 60 * Math.abs(s) - (q * 5) % 1 * 24, t ** 0.94) + 30 * Math.sin(q * 3) * t];
  };
}
export function mantel(b: Fellblatt, g: G1, vorn = false): void {
  const M = mantelbahn(g), H = (q: number, t: number) => M(vorn ? q * 0.4 : q, t), r = zufall(51), flug = stoff(hex('#7a4460'), hex('#2c1826'), 90, 52, g.brust(0, 0)), rand: P2[] = [];
  for (let i = 0; i <= 14; i++) rand.push(H(i / 14, i % 2 ? 1.03 : 0.9 - 0.06 * r()));
  b.form([...kurve([[...H(1, 0)], [...H(0.5, 0)], [...H(0, 0)], [...H(0, 0.35)], [...H(0, 0.7)], [...rand[0]]], false), ...rand, H(1, 0.6)], { f: flug, rund: 60, ao: vorn ? 0.6 : 0.4, lk: vorn ? 1 : 0.7, win: 1.6 });
  // Rippen der Flughaut und Falten dazwischen
  for (const q of vorn ? [0.3, 0.92] : [0.04, 0.28, 0.52, 0.76]) {
    b.wulst(glied([[...H(q + 0.1, 0.1), 18], [...H(q + 0.11, 0.5), 30], [...H(q + 0.12, 0.9), 34]]), -0.8, 24, -0.3);
    b.strich([[...H(q, 0.02), 12], [...H(q - 0.01, 0.45), 10], [...H(q, 0.98), 4]], hex('#a77a80'), { lk: 1, ao: 0.4, aoR: 12 });
  }
}

/** Kragen aus hellem Höhlenpelz mit dunklen Spitzen. */
export function kragen(b: Fellblatt, g: G1): void {
  const r = zufall(53), { brust: B, h } = g;
  for (let q = 0; q < 2; q++) for (let i = 0; i < 30; i++) {
    const t = (i + r()) / 30, w = mix(-62, 46, t) - h.bw - h.weh * 0.5 + (r() - 0.5) * 26, ort = B(mix(-330, 200, t), mix(-150, -206, Math.sin(Math.PI * t)) - 40 + q * 36), dunkel = r() < 0.28;
    zottel(b, { ort, w, l: 90 + r() * 56, b: 27, f: dunkel ? mix3(hex('#2b2527'), hex('#5b4b48'), r()) : mix3(hex('#a8a296'), hex('#ece6d4'), r()), lk: 0.8 + 0.2 * q, bieg: -h.weh * 0.4 });
  }
  // Kette mit Knochen und goldener Schließe
  const kette: Gl[] = [[-110, -120, 9], [40, -40, 10], [190, -40, 10], [292, -100, 8]];
  b.strich(G(kette, B), hex('#b98a3e'), { glanz: 1, ao: 0.5, aoR: 8 });
  for (const [x, y, l] of [[20, -46, 66], [92, -26, 84], [166, -30, 70], [232, -62, 50]]) b.haar(G([[x, y, 9], [x + 3, y + l * 0.6, 12], [x - h.schw * 0.4, y + l, 1.5]], B), hex('#e8dcc0'), hex('#a89878'), { glanz: 0.3 });
}

/** Schurz aus Pelz und Gürtel mit drei Schädeln. */
export function schurz(b: Fellblatt, g: G1): void {
  const { h, becken: P } = g, r = zufall(55);
  for (let q = 0; q < 3; q++) for (let i = 0; i < 18; i++) {
    const x = mix(-280, 320, (i + r()) / 18);
    zottel(b, { ort: P(x, -16 + q * 46 + r() * 20), w: -h.schw + x * 0.05 + (r() - 0.5) * 20, l: 100 + r() * 90 - q * 10, b: 27, f: mix3(hex('#2a201f'), hex('#7d6550'), r() * (0.6 + 0.15 * q)), lk: 0.72 + 0.12 * q, bieg: -h.schw * 0.6 });
  }
  b.form(glied(G([[-292, -62, 30], [-130, -26, 34], [30, -12, 36], [190, -28, 34], [330, -78, 29]], P)), { f: stoff(hex('#54382c'), hex('#251815'), 30, 56, [h.hx, h.hy]), rund: 22, ao: 0.65, aoR: 16, win: 0.1 });
  b.strich(G([[-286, -84, 5], [-130, -50, 6], [30, -38, 6], [190, -54, 6], [322, -100, 5]], P), hex('#b98a3e'), { glanz: 1 });
  b.form(kurve(F([[40, -60], [96, -70], [152, -56], [160, 0], [98, 34], [36, 2]], P)), { f: hex('#c0913f'), rund: 18, ao: 0.6, aoR: 12, glanz: 1.1 });
  schnalle(b, mal(kreuz(P(98, -14), h.pw), 0.72));
  for (const [x, y, s] of [[-96, 34, 1.05], [238, 26, 1]]) schnalle(b, mal(kreuz(P(x, y), h.pw + h.schw * 0.6), s));
}
