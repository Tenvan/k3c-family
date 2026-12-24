// Rüstzeug des Goblin-Anführers: Hörnerhelm mit Goldreif, Schulterplatte mit Dornen, Schädelkette und die Streitaxt mit Runen.
import { fbm, glied, hex, klemme, kurve, mix, mix3, type Gl, type Pt, type RGB } from '../../core';
import type { Fellblatt } from './fur';
import { F, G, kreuz, type Abb, type P2 } from './rig';
import { HOLZ, HOLZ_D, knochen, LEDER, type Farbe } from './tones';

const STAHL = hex('#8b929e');
const STAHL_D = hex('#3d424d');
const GOLD = hex('#d2a24a');
const GOLD_D = hex('#7d5626');
const HORN = hex('#cdb995');
const HORN_D = hex('#4a3a34');
/** Zerkratztes, rostfleckiges Eisen. */
export const eisen = ([ox, oy]: P2): Farbe => (x, y) => mix3(STAHL, mix3(STAHL_D, hex('#6d4a3a'), 0.35), klemme(fbm((x - ox) / 26 + 30, (y - oy) / 40 + 30, 4, 9) * 1.9 - 0.6));

/** Horn von der Wurzel zur Spitze, mit dunklen Ringen. */
function horn(b: Fellblatt, K: Abb, p: Gl[], lk: number): void {
  const [wx, wy] = K(p[0][0], p[0][1]), [sx, sy] = K(p[p.length - 1][0], p[p.length - 1][1]), l = Math.hypot(sx - wx, sy - wy);
  b.form(glied(G(p, K), 10), { f: (x, y) => {
    const t = klemme(Math.hypot(x - wx, y - wy) / l);
    return mix3(HORN_D, HORN, klemme(0.15 + t * 0.95 + 0.14 * Math.sin(t * 30)));
  }, rund: 26, lk, ao: 0.45, aoR: 16, glanz: 0.3 });
}

/** Fernes Horn: liegt hinter dem Kopf. */
export function fernhorn(b: Fellblatt, K: Abb): void {
  horn(b, K, [[70, -140, 34], [128, -196, 30], [196, -226, 21], [250, -286, 9], [262, -338, 2]], 0.6);
}

/** Eisenhaube über der Stirnplatte, Goldreif mit Zacken, nahes Horn. */
export function helm(b: Fellblatt, K: Abb): void {
  const f = eisen(K(0, 0));
  b.form(kurve(F([[-146, -40], [-138, -120], [-74, -186], [22, -204], [112, -180], [162, -120], [170, -78, 1], [96, -92], [0, -84], [-70, -56, 1], [-104, -20]], K)), { f, rund: 46, ao: 0.6, glanz: 0.7, win: 0.3 });
  b.wulst(glied(G([[-30, -200, 9], [10, -150, 10], [18, -96, 9]], K)), 0.8, 12, 0.14);
  const reif: Gl[] = [[-108, -34, 15], [-60, -72, 17], [10, -98, 18], [100, -104, 17], [172, -90, 13]];
  for (const [x, y, l] of [[-30, -96, 44], [38, -114, 56], [104, -116, 50], [156, -104, 36]]) b.form(kurve(F([[x - 20, y + 6, 1], [x - 6, y - l * 0.4], [x + 6, y - l, 1], [x + 12, y - l * 0.35], [x + 24, y + 4, 1]], K)), { f: mix3(GOLD, GOLD_D, 0.15), rund: 10, ao: 0.4, aoR: 9, glanz: 1 });
  b.form(glied(G(reif, K)), { f: (x, y) => mix3(GOLD, GOLD_D, klemme(fbm(x / 18, y / 18, 3, 5) * 1.6 - 0.5)), rund: 13, ao: 0.6, aoR: 12, glanz: 1 });
  horn(b, K, [[-66, -104, 46], [-128, -178, 42], [-120, -270, 31], [-50, -346, 17], [36, -374, 3]], 1);
  b.form(glied(G([[-84, -86, 24], [-50, -122, 25]], K)), { f: GOLD_D, rund: 16, ao: 0.6, aoR: 10, glanz: 0.8 });
}

/** Schulterplatte auf der nahen Schulter: drei Schuppen und Dornen. */
export function schulterplatte(b: Fellblatt, s: P2, w: number, lk = 1): void {
  const A = kreuz(s, w), f = eisen(s);
  for (const [i, y] of [96, 40, -20].entries()) {
    const q = 158 - (2 - i) * 14;
    b.form(kurve(F([[-q, y + 30, 1], [-q * 0.94, y - 30], [-q * 0.45, y - 84], [q * 0.35, y - 88], [q * 0.92, y - 36], [q, y + 26, 1], [q * 0.4, y + 52], [-q * 0.4, y + 54]], A)), { f, rund: 46, lk, ao: 0.6, aoR: 16, glanz: 0.7, win: 0.2 });
    b.strich(G([[-q + 4, y + 30, 7], [-q * 0.4, y + 52, 8], [q * 0.4, y + 50, 8], [q - 4, y + 26, 7]], A), GOLD, { lk, glanz: 1, ao: 0.4, aoR: 8 });
  }
  for (const [x, y, dx, l] of [[-96, -62, -0.5, 112], [-6, -98, -0.06, 134], [82, -66, 0.4, 108]]) {
    b.form(kurve(F([[x - 25, y + 10, 1], [x - 10 + dx * l * 0.4, y - l * 0.5], [x + dx * l, y - l, 1], [x + 12 + dx * l * 0.4, y - l * 0.44], [x + 26, y + 8, 1]], A)), { f: mix3(STAHL, hex('#c8ced6'), 0.4), rund: 14, lk, ao: 0.4, aoR: 10, glanz: 1.4 });
  }
}

/** Kette aus kleinen Schädeln quer über die Brust. */
export function schaedelkette(b: Fellblatt, B: Abb): void {
  const p: Pt[] = [[-120, -170], [-20, -60], [110, 10], [230, 0]], linie = kurve(p, false, 12);
  b.strich(G(p.map(([x, y]) => [x, y, 11] as Gl), B), LEDER, { ao: 0.5, aoR: 10 });
  for (const t of [0.24, 0.47, 0.7, 0.92]) {
    const [x, y] = linie[Math.round(t * (linie.length - 1))], K = kreuz(B(x, y + 26), (t - 0.5) * 30), s = 1.05;
    b.feinform(kurve(F([[-34 * s, -34], [0, -46 * s], [34 * s, -34], [36 * s, -2], [18, 16], [15, 38], [-15, 38], [-18, 16], [-36 * s, -2]], K)), { f: knochen(K(0, 0), 14), rund: 17, ao: 0.65, aoR: 12 });
    for (const q of [-15, 15]) b.feinform(glied(G([[q, -10, 9.5], [q * 0.9, -4, 8]], K)), { f: hex('#120a12'), rund: 5, ao: 0 });
  }
}

/** Länge der Axt von der Hand bis über das Blatt. */
export const AXT = 760;
/** Runen auf dem Blatt in Axteinheiten (y negativ zum Kopf): Züge für die Glut. */
export const RUNEN: Gl[][] = [
  [[86, -640, 6], [150, -600, 8], [108, -548, 8], [172, -510, 5]], [[206, -664, 5], [222, -580, 8], [204, -490, 5]], [[-70, -622, 5], [-116, -576, 7], [-76, -528, 5]],
];
/** Kreuz der Axt: Ursprung an der greifenden Hand, w wie bei allen Waffen. */
export const axtkreuz = (hand: P2, w: number): Abb => kreuz(hand, 180 - w);

function blatt(b: Fellblatt, K: Abb, s: 1 | -1, lk: number): void {
  const g = s > 0 ? 1 : 0.62, p: Pt[] = [[24, -640, 1], [110, -676], [214, -764, 1], [282, -668], [296, -576], [276, -484], [204, -396, 1], [112, -486], [24, -520, 1]], X = (q: Pt[]) => F(q.map(([x, y, e]) => [x * s * g, -578 + (y + 578) * g, e] as Pt), K);
  b.form(kurve(X(p)), { f: eisen(K(0, -578)), rund: 40, lk, ao: 0.5, glanz: 0.8 });
  // Schneide: blank geschliffen
  b.form(kurve(X([[214, -764, 1], [282, -668], [296, -576], [276, -484], [204, -396, 1], [246, -484], [262, -576], [250, -668]])), { f: hex('#dde3ea'), rund: 9, lk, ao: 0, glanz: 1.6 });
}

export function axt(b: Fellblatt, hand: P2, w: number, lk = 1): void {
  const K = axtkreuz(hand, w), rad = ((90 - w) * Math.PI) / 180, holz = (x: number, y: number): RGB => mix3(HOLZ, HOLZ_D, klemme(fbm((x - hand[0]) / 16 + 40, (y - hand[1]) / 16 + 40, 3, 6) * 1.7 - 0.5));
  blatt(b, K, -1, lk * 0.9);
  b.form(glied(G([[4, 190, 24], [-3, 60, 21], [4, -200, 23], [0, -480, 26], [0, -700, 28]], K)), { f: holz, rund: 20, lk, ao: 0.4, win: rad });
  blatt(b, K, 1, lk);
  for (const y of [-528, -628]) b.form(glied(G([[-40, y, 17], [40, y, 17]], K)), { f: GOLD_D, rund: 13, lk, ao: 0.5, aoR: 9, glanz: 0.9 });
  b.form(kurve(F([[-26, -690, 1], [-14, -760], [0, -806, 1], [14, -760], [26, -690, 1]], K)), { f: hex('#aab0ba'), rund: 13, lk, ao: 0.4, glanz: 1.3 });
  for (let i = 0; i < 6; i++) b.strich(G([[-26, -70 + i * 26, 7], [0, -62 + i * 26, 8], [26, -56 + i * 26, 7]], K), i % 2 ? LEDER : mix3(LEDER, HORN, 0.3), { lk });
  b.form(glied(G([[4, 176, 34], [4, 200, 30]], K)), { f: GOLD_D, rund: 20, lk, ao: 0.4, glanz: 0.9 });
}

/** Zotteliger Fellumhang vom Nacken herab. */
export const umhangbahn = (B: Abb, schw: number) => (u: number, v: number): P2 => {
  const [x, y] = B(mix(-250, 60, u), mix(-90, -210, u)), w = ((-schw * (0.4 + 0.8 * v)) * Math.PI) / 180, l = 760 * v * (1 - 0.12 * u);
  return [x + Math.sin(w) * l - 70 * v * (1 - u), Math.min(-20, y + Math.cos(w) * l)];
};
