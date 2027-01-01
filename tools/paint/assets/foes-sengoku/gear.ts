// Ausrüstung, die mehrere Gegner von Sengoku teilen: Katana, Zehensocke mit Strohsandale, weite Hose, geschnürte Platten und Fransen.
import { glied, hex, kurve, mix, mix3, zufall, type Gl, type Pt, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, kreuz, neben, strecke, zwischen, type Abb, type P2 } from '../foes/rig';
import type { Arm, Bein } from '../foes/skeleton';
import { ELFENBEIN, fern, GOLD, LACK, LACK_D, lack, STAHL, STAHL_D, STAHL_H, STROH, STROH_D, tuch } from './tones';

/** Klinge ab der Hand: Länge bis zur Spitze, halbe Breite, Länge des Griffs hinter der Hand, Farbe der Wicklung. */
export interface Klinge { l: number; breit: number; griff: number; band?: RGB; lk?: number; stahl?: RGB }
/** Punkt auf der gebogenen Klinge: t = 0 in der Hand, 1 an der Spitze. */
export const schneidenpunkt = (hand: P2, w: number, l: number, t = 1): P2 => kreuz(hand, 180 - w)(-l * 0.075 * t * t, -l * t);
/** Katana mit Stichblatt, Härtelinie und umwickeltem Griff; w = Winkel (0 hängt, 90 vorn, 180 hoch), Schneide unten, wenn es nach vorn zeigt. */
export function katana(b: Fellblatt, hand: P2, w: number, o: Klinge): void {
  const K = kreuz(hand, 180 - w), win = ((90 - w) * Math.PI) / 180, lk = o.lk ?? 1, a = 44, L = o.l, q = o.breit, bieg = (t: number) => -L * 0.075 * t * t, y = (t: number) => -mix(a, L, t), m = o.stahl ?? STAHL;
  const schneide = [0, 0.3, 0.6, 0.9].map((t): Pt => [q + bieg(t), y(t)]), ruecken = [0.96, 0.6, 0.3, 0].map((t): Pt => [-q * 0.8 + bieg(t), y(t)]);
  b.feinform(kurve(F([...schneide, [-q * 0.75 + bieg(1), y(1), 1], ...ruecken], K), true, 5), { f: mix3(m, STAHL_D, 0.18), rund: q * 0.7, lk, ao: 0.45, aoR: 8, glanz: 1.2, win }, 0.8);
  const linie = (v: number, d: number, bis = 0.94): Gl[] => G([0.02, 0.35, 0.7, bis].map((t, i): Gl => [v * q + bieg(t), y(t), i === 3 ? d * 0.4 : d]), K);
  b.strich(linie(-0.45, q * 0.22), STAHL_D, { lk, a: 0.7 }).strich(linie(0.62, q * 0.34), STAHL_H, { lk, glanz: 1.3 });
  b.form(glied(G([[0, o.griff, q * 0.8], [0, -a + 8, q * 0.72]], K)), { f: LACK, rund: q * 0.6, lk, ao: 0.45, aoR: 7 });
  for (let i = 0; i < 6; i++) {
    const v = mix(o.griff - 8, -a + 22, i / 5);
    b.strich(G([[-q * 0.75, v + 7, 4], [q * 0.75, v - 7, 4]], K), o.band ?? ELFENBEIN, { lk });
  }
  b.feinform(glied(G([[-q * 1.9, -a, 7], [0, -a - 3, 9], [q * 1.9, -a, 7]], K)), { f: GOLD, rund: 7, lk, ao: 0.5, aoR: 6, glanz: 1 });
}

/** Scheide am Gürtel, leicht gebogen; w zeigt zum unteren Ende. */
export function scheide(b: Fellblatt, ort: P2, w: number, l: number, f: RGB, lk = 1): void {
  const K = kreuz(ort, 180 - w), p = (t: number, v: number, d: number): Gl => [v + l * 0.07 * t * t, -t * l, d];
  b.form(glied(G([p(-0.12, 0, 16), p(0.3, 0, 16), p(0.7, 0, 15), p(1, 0, 12)], K)), { f: lack(f, mix3(f, LACK_D, 0.7), 4, ort), rund: 13, lk, ao: 0.5, glanz: 0.9 });
  b.strich(G([p(0, -6, 3), p(0.5, -6, 3), p(0.94, -5, 2)], K), mix3(f, [1, 0.9, 0.85], 0.6), { lk, glanz: 1, a: 0.7 });
  for (const t of [-0.1, 0.16, 0.97]) b.strich(G([[-16 + l * 0.07 * t * t, -t * l, 6], [16 + l * 0.07 * t * t, -t * l, 6]], K), GOLD, { lk, glanz: 0.9 });
}

/** Fuß: `k` = Höhe des Knöchels über der Sohle, `zahn` = Höhe des Stegs einer Geta (0 = Strohsandale). */
export interface Schuh { k: number; lk: number; seed: number; socke: RGB; riemen: RGB; lang?: number; zahn?: number }
/** Zehensocke auf Strohsandale oder Steg; rollt über den Ballen ab, die Sohle liegt genau `k` unter dem Knöchel. */
export function schuh(b: Fellblatt, l: Bein, o: Schuh): void {
  const s = o.lang ?? 1, A = kreuz(l.knoechel, l.dreh), u = o.k - 12 - (o.zahn ?? 0), lk = o.lk, hell = fern(o.socke, lk), X = (x: number, y: number): P2 => A(x * s, y);
  if (o.zahn) b.form(kurve(F([[16, u + 6, 1], [48, u + 6, 1], [44, o.k, 1], [22, o.k, 1]], X)), { f: fern(hex('#5a3a24'), lk), rund: 8, lk, ao: 0.3 });
  b.form(kurve(F([[-50, u - 6], [20, u - 2], [98, u - 2], [104, u + 7], [96, u + 13], [-46, u + 13], [-56, u + 4]], X)), { f: fern(o.zahn ? hex('#7c5232') : mix3(STROH, STROH_D, 0.35), lk), rund: 7, lk, ao: 0.3 });
  b.form(kurve(F([[-30, -28], [12, -32], [44, u - 34], [84, u - 20], [98, u - 6], [90, u + 2], [-40, u + 2], [-48, u - 20]], X)), { f: tuch(hell, mix3(hell, LACK_D, 0.5), o.seed, l.knoechel), rund: 17, lk, ao: 0.4, win: 0.4 });
  b.strich(F([[70, u - 24, 1], [84, u - 1, 1]], X).map(([x, y]) => [x, y, 2.4] as Gl), LACK_D, { lk, a: 0.7 });
  for (const [x, y, v, w] of [[30, u - 26, 62, u - 2], [56, u - 28, 34, u], [-34, u - 22, 22, -26]]) b.strich([[...X(x, y), 5], [...X(v, w), 5]], fern(o.riemen, lk), { lk, ao: 0.35, aoR: 5, nur: true });
}

/** Weite Hose, unter dem Knie gebunden; darunter gewickelte Wade. `weit` = halbe Breite am Knie. */
export interface Hose { lk: number; seed: number; weit: number; hell: RGB; dunkel: RGB; wickel: RGB; band: RGB; bis?: number }
export function hosenbein(b: Fellblatt, l: Bein, o: Hose): void {
  const { huefte: h, knie: k, knoechel: a } = l, { lk, weit: W } = o, q = (t: number, v: number) => neben(k, a, t, v), n = strecke(k, a), w1 = strecke(h, k), bis = o.bis ?? 0.42, wf = fern(o.wickel, lk), c = tuch(fern(o.hell, lk), fern(o.dunkel, lk), o.seed, k);
  b.form(glied([[...q(0.1, 0), W * 0.62], [...q(0.45, 3), W * 0.62], [...q(0.8, 0), W * 0.44], [...a, W * 0.4]]), { f: tuch(wf, mix3(wf, LACK_D, 0.55), o.seed + 1, k), rund: 24, lk, ao: 0.4, win: n + 1.4 });
  for (let i = 0; i < 5; i++) {
    const t = bis + 0.04 + i * 0.115, v = W * mix(0.64, 0.42, i / 4);
    b.strich([[...q(t, v), 3], [...q(t + 0.05, 0), 4], [...q(t + 0.1, -v), 3]], mix3(wf, LACK_D, 0.6), { lk, nur: true });
  }
  b.form(glied([[...h, W * 1.02], [...zwischen(h, k, 0.45), W * 1.06], [...k, W], [...q(bis * 0.55, 6), W * 1.02], [...q(bis, 2), W * 0.7]]), { f: c, rund: W * 0.6, lk, ao: 0.5, win: (_x, y) => (y < k[1] ? w1 : n) });
  for (const [v, s] of [[0.5, 0.8], [0.05, -0.9], [-0.45, 0.7]]) b.wulst(glied([[...neben(h, k, 0.15, v * W * 0.6), 6], [...neben(h, k, 0.8, v * W), 9], [...q(bis * 0.9, v * W * 0.8), 6]]), s, 10, s < 0 ? -0.26 : 0.1);
  b.strich([[...q(bis, W * 0.72), 7], [...q(bis + 0.02, 0), 8], [...q(bis, -W * 0.72), 7]], fern(o.band, lk), { lk, ao: 0.4, aoR: 6 });
}

/** Weiter Ärmel bis über den Ellbogen mit hängendem Saum (`hang` = Länge der Tasche, `weh` zieht sie nach hinten); darunter ein gewickelter Unterarm. */
export interface Aermel { lk: number; seed: number; breit: number; hell: RGB; dunkel: RGB; saum?: RGB; hang: number; weh: number; bis?: number; wickel?: RGB; band?: RGB }
export function aermel(b: Fellblatt, a: Arm, o: Aermel): void {
  const { schulter: s, ellbogen: e, hand: h } = a, { lk, breit: B } = o, bis = o.bis ?? 0.3, q = (t: number, v: number) => neben(e, h, t, v), w1 = strecke(s, e), w2 = strecke(e, h), c = tuch(fern(o.hell, lk), fern(o.dunkel, lk), o.seed, e), wf = fern(o.wickel ?? LACK, lk);
  b.form(glied([[...e, B * 0.6], [...q(0.4, 0), B * 0.62], [...q(0.8, 0), B * 0.46], [...h, B * 0.38]]), { f: tuch(wf, mix3(wf, LACK_D, 0.5), o.seed + 2, e), rund: 20, lk, ao: 0.4, win: w2 + 1.4 });
  for (let i = 0; i < 4; i++) {
    const t = bis + 0.14 + i * 0.13, v = B * mix(0.6, 0.44, i / 3);
    b.strich([[...q(t - 0.02, v), 3.4], [...q(t + 0.03, 0), 4.4], [...q(t - 0.02, -v), 3.4]], fern(o.band ?? mix3(wf, LACK_D, 0.6), lk), { lk, nur: true });
  }
  if (o.hang > 0) {
    const m = q(bis * 0.4, 0), r: P2 = [e[0] - o.weh * 0.6, Math.min(-16, Math.max(e[1], m[1]) + B * 0.5 + o.hang)];
    b.form(kurve([[...zwischen(s, e, 0.45), 0], [...q(bis, 0), 0], [q(bis, 0)[0] - o.weh * 0.45, Math.min(-16, q(bis, 0)[1] + B * 0.4 + o.hang * 0.8), 1], [...r, 1], [e[0] - o.weh * 0.5 - B * 0.9, Math.min(-16, e[1] + o.hang * 0.5), 0]] as Pt[]), { f: c, rund: 22, lk: lk * 0.9, ao: 0.45, win: 1.6 });
  }
  b.form(glied([[...s, B * 1.1], [...zwischen(s, e, 0.5), B * 1.06], [...e, B], [...q(bis, 0), B * 1.04]]), { f: c, rund: B * 0.6, lk, ao: 0.5, win: (x, y) => (Math.hypot(x - h[0], y - h[1]) < Math.hypot(x - s[0], y - s[1]) ? w2 : w1) });
  b.wulst(glied([[...neben(s, e, 0.1, B * 0.5), 8], [...neben(s, e, 0.7, B * 0.3), 11]]), 0.8, 12, 0.1).wulst(glied([[...neben(s, e, 0.3, -B * 0.4), 6], [...neben(s, e, 0.95, -B * 0.2), 9]]), -0.9, 9, -0.26);
  if (o.saum) b.strich([[...q(bis, B), 6], [...q(bis + 0.03, 0), 7], [...q(bis, -B), 6]], fern(o.saum, lk), { lk, ao: 0.35, aoR: 6 });
}

/** Geschnürte Platte: Lackreihen mit Goldkante, dazwischen die Schnur. Viereck oben links, oben rechts, unten rechts, unten links. */
export interface Platte { ecken: [P2, P2, P2, P2]; n: number; f: RGB; schnur: RGB; lk?: number; bauch?: number; kante?: RGB; seed?: number; luecke?: number }
export function platte(b: Fellblatt, o: Platte): void {
  const [ol, or, ur, ul] = o.ecken, lk = o.lk ?? 1, bauch = o.bauch ?? 8, r = zufall(o.seed ?? 5), an = (u: number, t: number): P2 => {
    const l = zwischen(ol, ul, t), q = zwischen(or, ur, t), m = zwischen(l, q, u), w = strecke(ol, ul), k = bauch * 4 * u * (1 - u);
    return [m[0] + Math.cos(w) * k, m[1] + Math.sin(w) * k];
  };
  const hoch = Math.hypot(ul[0] - ol[0], ul[1] - ol[1]) / o.n, f = lack(fern(o.f, lk), fern(mix3(o.f, LACK_D, 0.6), lk), o.seed ?? 5, ol);
  for (let i = o.n - 1; i >= 0; i--) {
    const t0 = i / o.n, t1 = (i + 1.14) / o.n, weg = o.luecke !== undefined && r() < o.luecke ? 0.55 + r() * 0.2 : 1;
    b.form(kurve([[...an(0, t0), 1], an(0.5, t0), [...an(weg, t0), 1], [...an(weg, t1), 1], an(weg * 0.5, t1), [...an(0, t1), 1]] as Pt[], true, 5), { f, rund: hoch * 0.5, lk, ao: 0.6, aoR: 8, win: strecke(ol, or), glanz: 0.8 });
    const n = Math.max(3, Math.round(Math.hypot(or[0] - ol[0], or[1] - ol[1]) / 24));
    for (let j = 0; j < n; j++) {
      const u = ((j + 0.5) / n) * weg;
      b.strich([[...an(u, mix(t0, t1, 0.2)), 5], [...an(u, mix(t0, t1, 0.72)), 5]], fern(o.schnur, lk), { lk, nur: true });
    }
    b.strich([[...an(0.02, t1), 2.6], [...an(weg * 0.5, t1), 3.2], [...an(weg * 0.98, t1), 2.6]], fern(o.kante ?? GOLD, lk), { lk, glanz: 0.9 });
  }
}

/** Ausgefranster Saum: kurze Fetzen entlang a → b, hängen in Richtung w (Grad, 0 = nach unten, + nach vorn). */
export function fransen(b: Fellblatt, a: P2, c: P2, o: { n: number; l: number; b: number; w: number; f: RGB; d: RGB; seed: number; lk?: number }): void {
  const r = zufall(o.seed);
  for (let i = 0; i < o.n; i++) {
    const [x, y] = zwischen(a, c, (i + r() * 0.8) / o.n), w = ((o.w + (r() - 0.5) * 26) * Math.PI) / 180, l = o.l * (0.5 + r() * 0.8), k = r();
    b.haar([[x, y, o.b], [x + Math.sin(w) * l * 0.5, Math.min(-5, y + Math.cos(w) * l * 0.5), o.b * 0.8], [x + Math.sin(w * 1.2) * l, Math.min(-4, y + Math.cos(w * 1.2) * l), 0.8]], mix3(o.f, o.d, k), mix3(o.f, o.d, k * 0.7), { lk: o.lk, nk: 0.7 });
  }
}

/** Wehendes Band: hängt an `ort`, läuft in Richtung w (Grad wie `richtung`), eine Welle je Umlauf `ph`. */
export interface Band { ort: P2; l: number; b: number; w: number; ph: number; f: RGB; d: RGB; lk?: number; wellig?: number; seed?: number; biegt?: number }
export function band(b: Fellblatt, o: Band): void {
  const p: Gl[] = [], N = 9, s = o.seed ?? 0;
  let [x, y] = o.ort;
  for (let i = 0; i <= N; i++) {
    const t = i / N, w = ((o.w + (o.biegt ?? 0) * t) * Math.PI) / 180 + (o.wellig ?? 0.5) * t ** 0.7 * Math.sin(2 * Math.PI * (o.ph - t * 0.9 + s * 0.31));
    p.push([x, y, o.b * mix(0.7, 1.1, t) * (0.78 + 0.22 * Math.cos(t * 8 + s - 6.283 * o.ph))]);
    x += (Math.sin(w) * o.l) / N;
    y = Math.min(-8, y + (Math.cos(w) * o.l) / N);
  }
  b.form(glied(p, 4), { f: tuch(o.f, o.d, 7 + s, o.ort), rund: o.b * 0.8, lk: o.lk ?? 1, ao: 0.4, aoR: 9, win: strecke(o.ort, [x, y]) });
  b.haar(p.map(([u, v, q], i) => [u, v - q * 0.45, i < 1 || i === N ? 1 : q * 0.22] as Gl), mix3(o.f, [1, 0.85, 0.8], 0.35), undefined, { lk: o.lk, nk: 0.4, deck: 0.7 });
}

/** Kopfkreuz, gestreckt um s. */
export const gross = (m: Abb, s: number): Abb => (x, y) => m(x * s, y * s);
