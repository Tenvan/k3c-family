// Laternengeist: bauchige Papierlaterne mit schwarzen Lackringen, einem Riesenauge und aufgerissenem Papiermaul, aus dem die Zunge hängt. Papierstreifen mit Bannzeichen schlagen wie Flügel.
import { fbm, glied, hex, klemme, kurve, mix, mix3, type Gl, type Pt, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, kreuz, strecke, type Abb, type P2 } from '../foes/rig';
import type { Flughaltung } from '../foes-cave/batPose';
import { GOLD, HOHL, LACK, lack, LACK_D, ROT, ROT_D, ROT_H, tuch } from './tones';

const PAPIER = hex('#ff9a3c');
const PAPIER_H = hex('#ffe38c');
const PAPIER_D = hex('#b8321c');
const WEISS = hex('#fbf3e2');
const WEISS_D = hex('#a8928e');
const RIPPE = hex('#7a3d20');
/** Halbe Breite und halbe Höhe des Papierleibs. */
const B = 134, H = 172;
/** Großes Auge im Laternenkreuz. */
export const AUGE = { u: 26, v: -64, r: 46 };

/** L = Kreuz der Laterne (y nach unten, unterhalb des Mauls um `auf` gezogen), w = Neigung im Bogenmaß, auf = Maulöffnung. */
export interface Laterne { h: Flughaltung; L: Abb; roh: Abb; w: number; auf: number; ph: number }
export function laterne(h: Flughaltung, ph: number): Laterne {
  const w = (26 - h.nick) * 0.62 + h.roll * 0.5 + 5 * Math.sin(ph * 6.283), auf = 46 + klemme(h.maul, 0, 2) * 42, platt = klemme((-h.y - 4) / (H + 40), 0.4, 1), K = kreuz([h.x, h.y], w);
  // Liegt sie am Boden, staucht sie sich zusammen wie eine Ziehharmonika
  const roh: Abb = (x, y) => {
    const [a, c] = K(x * (1 + 0.2 * (1 - platt)), y * platt);
    return [a, Math.min(-8, c)];
  };
  return { h, roh, L: roh, w: (w * Math.PI) / 180, auf, ph };
}

/** Halbe Breite des Leibs auf Höhe y (−H … H): oben und unten eingezogen. */
const breite = (y: number): number => B * (0.52 + 0.48 * Math.sqrt(Math.max(0, 1 - (y / (H * 1.02)) ** 2)));

/** Papier mit weichen Querfalten, die mit der Welle wandern. */
const falten = (o: P2, l: number, f: RGB, ph: number) => (x: number, y: number): RGB => mix3(f, WEISS_D, klemme(0.42 - 0.5 * Math.sin(6.283 * ((Math.hypot(x - o[0], y - o[1]) / l) * 1.3 - ph))) * 0.8);

/** Papierstreifen mit Bannzeichen als Flügel: je Seite zwei lange Bahnen, die dem Schlagwinkel nachlaufen; die Enden sind eingerissen. */
function streifen(b: Fellblatt, g: Laterne, nah: boolean): void {
  const { h, roh, ph } = g, s = nah ? -1 : 1, arm = h.arm + (nah ? 0 : h.schief), nach = h.hand - h.arm, falt = klemme(h.falt), lk = nah ? 1 : 0.74, N = 8;
  for (let i = 1; i >= 0; i--) {
    const l = (i ? 226 : 262) * (1 - 0.24 * falt), br = 43 - i * 5, w0 = s * (90 + arm * 0.95 - i * 40 + 12), oben: P2[] = [], unten: P2[] = [], mitte: P2[] = [];
    let [x, y] = roh(s * (B * 0.72), -84 + i * 92);
    for (let j = 0; j <= N; j++) {
      const t = j / N, w = ((w0 + s * (nach * 0.9 * t - falt * 54 * t) + 26 * t * Math.sin(6.283 * (ph * 2 - t * 0.8 + i * 0.27))) * Math.PI) / 180, c = Math.sin(w), d = Math.cos(w), q = br * (0.86 + 0.14 * Math.cos(6.283 * (ph * 2 - t * 0.9) + i));
      const P = (u: number, v: number): P2 => [x + c * u + d * v, Math.min(-5, y + d * u - c * v)];
      mitte.push(P(0, 0));
      oben.push(P(0, q));
      unten.push(P(0, -q));
      if (j === N) oben.push(P(26, q), P(6, q * 0.3), P(20, -q * 0.3), P(2, -q * 0.7));
      x += (c * l) / N;
      y += (d * l) / N;
    }
    const rand = [...oben.map(([u, v], j): Pt => [u, v, j > N - 1 ? 1 : 0]), ...unten.reverse().map(([u, v], j): Pt => [u, v, j ? 0 : 1])];
    b.form(kurve(rand, true, 4), { f: falten(mitte[0], l, mix3(WEISS, WEISS_D, nah ? 0 : 0.35), ph * 2 + i * 0.27), rund: 4, flach: 0.35, lk, ao: 0.5, aoR: 9 });
    // Roter Rand und ein einzelnes Siegel, sonst flimmert es in Spielgröße
    for (const seite of [oben, unten]) b.haar(seite.slice(0, N).map(([u, v]): Gl => [u, v, 2.6]), mix3(WEISS_D, RIPPE, 0.5), undefined, { lk, nk: 0.2 });
    const [u, v] = mitte[4], r = strecke(mitte[3], mitte[5]);
    b.form(glied([[u - Math.cos(r) * 22, v - Math.sin(r) * 22, 13], [u + Math.cos(r) * 22, v + Math.sin(r) * 22, 13]]), { f: ROT, rund: 3, flach: 0.35, lk, nur: true, a: 0.9 });
  }
}

/** Lackring mit Goldkante; `s` = −1 oben, 1 unten. */
function ring(b: Fellblatt, L: Abb, y: number, s: number): void {
  const r = B * 0.58;
  b.form(kurve(F([[-r, y - 15, 1], [0, y - 15 + 9], [r, y - 15, 1], [r, y + 15, 1], [0, y + 15 + 10], [-r, y + 15, 1]], L), true, 6), { f: lack(LACK, LACK_D, 4, L(0, y)), rund: 15, ao: 0.6, aoR: 9, glanz: 1.3 });
  b.strich(G([[-r, y + 15 * s * -1 + 2, 4], [0, y + 15 * s * -1 + 10, 5], [r, y + 15 * s * -1 + 2, 4]], L), GOLD, { glanz: 1 });
}

/** Papierhaut: von innen warm durchleuchtet, am Rand dunkler, mit Flecken. */
function papier(L: Abb): (x: number, y: number) => RGB {
  const m = L(10, 10), r = L(10 + B, 10), R = Math.hypot(r[0] - m[0], r[1] - m[1]);
  return (x, y) => {
    const d = Math.hypot(x - m[0], (y - m[1]) * 0.86) / R, n = fbm((x - m[0]) / 30 + 50, (y - m[1]) / 30 + 50, 3, 12);
    return mix3(mix3(PAPIER_H, PAPIER, klemme(d * 1.5)), PAPIER_D, klemme(d * 1.1 - 0.42 + (n - 0.5) * 0.9));
  };
}

/** Papierhälfte zwischen zwei Höhen; `zacken` reißt die Kante zum Maul hin auf. */
function haelfte(b: Fellblatt, g: Laterne, oben: boolean): void {
  const d = oben ? 0 : g.auf, y0 = oben ? -H : 26, y1 = oben ? 26 : H, L: Abb = (x, y) => g.L(x, y + d), f = papier(L), links: Pt[] = [], rechts: Pt[] = [], riss: Pt[] = [], n = 12;
  for (let i = 0; i <= 5; i++) {
    const y = mix(y0, y1, i / 5), w = breite(y);
    links.push([...L(-w, y), 0]);
    rechts.push([...L(w, y), 0]);
  }
  for (let i = 0; i <= n; i++) {
    const u = i / n, x = mix(-breite(26), breite(26), u), z = klemme((u - 0.12) * 5) * (i % 2 ? 20 : -6);
    riss.push([...L(x, 26 + 16 * Math.sin(Math.PI * u) + (oben ? z : -z)), 1]);
  }
  const p = oben ? [...links, ...riss.slice(1, -1), ...rechts.reverse()] : [...riss, ...rechts.slice(1), ...links.reverse().slice(0, -1)];
  b.form(kurve(p, true, 5), { f, rund: 74, ao: 0.5, win: 0.2 });
  for (let i = 1; i < (oben ? 7 : 5); i++) {
    const y = oben ? mix(-H, 26, i / 7.4) : mix(44, H, i / 5), w = breite(y) - 3;
    const q = [-1, -0.6, 0, 0.6, 1].map((u) => [u * w, y + 15 * (1 - u * u), 3.4] as Gl);
    b.strich(G(q, L), RIPPE, { nur: true, a: 0.75 });
    b.wulst(glied(G(q.map(([x, v]) => [x, v + 13, 7] as Gl), L)), 0.8, 9, 0.1);
  }
}

/** Rachen hinter dem Riss, darin die Zunge. */
function rachen(b: Fellblatt, g: Laterne): void {
  const { L, auf } = g, w = breite(26) * 0.97;
  b.form(kurve(F([[-w * 0.7, 20], [0, 34], [w, 14], [w * 0.98, 32 + auf], [0, 60 + auf], [-w * 0.7, 36 + auf]], L)), { f: (x, y) => mix3(hex('#c2381a'), hex('#22060c'), klemme(Math.hypot(x - L(30, 60 + auf)[0], y - L(30, 60 + auf)[1]) / 70)), rund: 12, ao: 0.7, lk: 0.6 });
}
function zunge(b: Fellblatt, g: Laterne): void {
  const { L, auf, ph, h } = g, p: Gl[] = [], lang = 200 + 50 * klemme(h.maul, 0, 2), fliegt = klemme((26 - h.nick) / 50, 0, 1);
  let [x, y] = L(22, 40 + auf * 0.5), w = 66 + 20 * klemme(h.maul, 0, 1);
  for (let i = 0; i <= 9; i++) {
    const t = i / 9;
    p.push([x, Math.min(-6, y), mix(27, 20, t) * (i === 9 ? 0.55 : 1)]);
    const q = ((w + 22 * Math.sin(6.283 * (ph - t * 0.9)) * t) * Math.PI) / 180;
    x += (Math.sin(q) * lang) / 9;
    y += (Math.cos(q) * lang) / 9;
    w = mix(w, t < 0.35 ? 50 : mix(-4, -52, fliegt), 0.3);
  }
  b.form(glied(p, 5), { f: tuch(hex('#d8405a'), hex('#6e1230'), 8, L(0, 0)), rund: 19, ao: 0.7, aoR: 12, win: strecke([p[3][0], p[3][1]], [p[9][0], p[9][1]]), glanz: 1.2 });
  b.haar(p.map(([a, c, d], i) => [a, c, i === 9 ? 0.5 : d * 0.16] as Gl), hex('#7c1532'), undefined, { nk: 0.4 });
  b.haar(p.map(([a, c, d], i) => [a + d * 0.45, c - d * 0.35, i < 2 || i > 7 ? 0.5 : 3] as Gl), hex('#ffb0b4'), undefined, { nk: 0.3, glanz: 1.5, deck: 0.8 });
}

function auge(b: Fellblatt, g: Laterne): void {
  const { L, h } = g, { u, v, r } = AUGE, zu = klemme(0.75 - h.maul * 0.5, 0, 0.5), kreis = (q: number, x = u, y = v): Pt[] => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => L(x + q * Math.cos((i * Math.PI) / 4), y + q * 0.94 * Math.sin((i * Math.PI) / 4)) as unknown as Pt);
  b.feinform(kurve(kreis(r + 9)), { f: RIPPE, rund: 12, ao: 0.5 });
  b.feinform(kurve(kreis(r)), { f: (x, y) => mix3(hex('#fff8e6'), hex('#d9a58c'), klemme((Math.hypot(x - L(u, v)[0], y - L(u, v)[1]) / r) ** 3)), rund: 26, ao: 0.4, glanz: 1.2 });
  b.feinform(kurve(kreis(24, u + 9, v + 1)), { f: hex('#b0206a'), rund: 9, ao: 0.3, glanz: 0.8 });
  b.feinform(kurve(kreis(12, u + 12, v + 1)), { f: HOHL, rund: 4, ao: 0.2 });
  // Schweres Lid aus Papier
  const t = v - r + r * 0.9 * zu;
  b.feinform(kurve(F([[u - r - 12, v - 2, 1], [u - r * 0.7, v - r * 0.9], [u, v - r - 13], [u + r * 0.8, v - r * 0.86], [u + r + 12, v + 4, 1], [u + r * 0.5, t + 8], [u - r * 0.5, t + 2]], L)), { f: mix3(PAPIER, PAPIER_D, 0.45), rund: 12, ao: 0.7, aoR: 9 });
  b.strich(G([[u - r - 14, v - 4, 4], [u - r * 0.5, t + 4, 6], [u + r * 0.5, t + 10, 6], [u + r + 14, v + 6, 3]], L), LACK_D, { a: 0.9 });
}

export function male(b: Fellblatt, g: Laterne): void {
  const { L, auf, ph, h } = g, unten: Abb = (x, y) => L(x, y + auf);
  streifen(b, g, false);
  // Quaste und Papierstreifen unten
  const [qx, qy] = unten(0, H + 30), zug = (26 - h.nick) * 1.6;
  for (let i = 0; i < 9; i++) {
    const s = (i - 4) * 7 + 10 * Math.sin(6.283 * (ph - i * 0.05));
    b.haar([[qx + (i - 4) * 2, qy, 7], [qx + s * 0.5 - zug * 0.4, Math.min(-6, qy + 44), 8], [qx + s - zug, Math.min(-5, qy + 92), 1]], ROT_D, mix3(ROT, ROT_H, (i % 3) / 3), { nk: 0.7 });
  }
  // Bügel und Strick oben
  b.haar(G([[-62, -H - 20, 5], [-48, -H - 62, 6], [0, -H - 82, 7], [48, -H - 62, 6], [62, -H - 20, 5]], L), LACK, hex('#5a5068'), { glanz: 1 });
  rachen(b, g);
  haelfte(b, g, false);
  haelfte(b, g, true);
  ring(b, unten, H + 8, 1);
  ring(b, L, -H - 8, -1);
  // Wappen: drei rote Kommas an der Seite
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + 0.4, m = (q: number, r: number): P2 => [-82 + Math.cos(a + q) * r * 0.62, -46 + Math.sin(a + q) * r];
    b.strich(G([[...m(0, 15), 12], [...m(0.5, 23), 8], [...m(1.1, 29), 2]], L), ROT, { nur: true, a: 0.9 });
  }
  auge(b, g);
  zunge(b, g);
  streifen(b, g, true);
}
