// Arme und Beine des Zombies: geflickte Hose in schweren Stiefeln, zerrissener Ärmel, darunter faulige Haut und eine Klaue.
import { fbm, glied, hex, klemme, kurve, mix, mix3, zufall, type Pt, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, kreuz, neben, strecke, zwischen, type Abb, type P2 } from '../foes/rig';
import type { Arm, Bein } from '../foes/skeleton';
import { stoff, type Farbe } from '../foes/tones';

export const HAUT = hex('#b4bf92');
export const HAUT_D = hex('#566148');
const HAUT_H = hex('#e6e9c2');
const FAUL = hex('#6e4a50');
// Drei Helligkeiten, die auch im warmen Licht der Mine getrennt bleiben: helles graues Hemd, dunkle Weste, kühle Hose dazwischen
export const HEMD = hex('#bfbbad');
export const HEMD_D = hex('#5f5b55');
export const HEMD_H = hex('#eae4d2');
export const HOSE = hex('#6a80a2');
export const HOSE_D = hex('#293447');
export const HOSE_H = hex('#a6b8c8');
const STIEFEL = hex('#7a5236');
const STIEFEL_D = hex('#2c1c16');
const KNOCHEN = hex('#dccfa8');
export const DUNKEL = hex('#120c10');

/** Tote Haut: graugrün, fleckig, hier und da blutunterlaufen. Das Muster hängt am Punkt o. */
export const faul = ([ox, oy]: P2, s = 34): Farbe => (x, y) => {
  const n = fbm((x - ox) / s + 30, (y - oy) / (s * 1.3) + 30, 3, 6), m = fbm((x - ox) / (s * 1.7) + 70, (y - oy) / (s * 1.7) + 70, 2, 9);
  return mix3(mix3(HAUT, HAUT_D, klemme(n * 2 - 0.75)), FAUL, klemme(m * 3 - 1.75) * 0.7);
};
/** Ferne Glieder liegen eine Stufe dunkler und kühler. */
const SCHATTEN = hex('#1c2230');
const fern = (f: Farbe | RGB, k: number): Farbe => (x, y) => mix3(typeof f === 'function' ? f(x, y) : f, SCHATTEN, k > 0.9 ? 0 : 0.34);

/** Bergmannsstiefel: Schaft mit Umschlag, Kappe mit Eisen, Nagelsohle; rollt über den Ballen ab. */
function stiefel(b: Fellblatt, l: Bein, lk: number, seed: number): void {
  const d = l.dreh, A = kreuz(l.knoechel, d), Z = kreuz(A(60, 40), d > 0 ? Math.max(0, d - 30) : d), f = fern(stoff(STIEFEL, STIEFEL_D, 30, seed, l.knoechel), lk), schaft = kreuz(l.knoechel, d * 0.35 + ((strecke(l.knie, l.knoechel) * 180) / Math.PI - 90) * 0.7);
  b.feinform(kurve(F([[-30, -36], [4, -44], [34, -34], [54, -12], [52, 12, 1], [-30, 12, 1]], Z)), { f, rund: 20, lk, ao: 0.35, aoR: 9, win: 0.3, glanz: 0.35 });
  b.feinform(kurve(F([[-46, -78], [-4, -86], [38, -76], [42, -30], [60, -4], [70, 40, 1], [-50, 42, 1], [-54, 4]], A)), { f, rund: 26, lk, ao: 0.4, aoR: 9, win: 1.1, glanz: 0.35 });
  b.feinform(kurve(F([[10, -32], [38, -28], [56, -8], [54, 10, 1], [14, 10, 1]], Z)), { f: fern(mix3(STIEFEL, hex('#8d8a84'), 0.55), lk), rund: 14, lk, ao: 0.35, aoR: 6, glanz: 0.9 });
  b.strich([[...A(-54, 47), 8], [...A(30, 48), 8]], STIEFEL_D, { lk }).strich([[...Z(-10, 7), 8], [...Z(52, 7), 7]], STIEFEL_D, { lk });
  // Schnürung und umgeschlagener Schaft
  for (const y of [-46, -24, -4]) b.strich(G([[20, y, 3], [44 + (y + 46) * 0.35, y + 8, 3.6]], A), hex('#c8b48e'), { lk, a: 0.8 });
  b.feinform(glied(G([[-46, -76, 15], [0, -70, 17], [44, -76, 14]], schaft)), { f: fern(mix3(STIEFEL, hex('#b08a60'), 0.35), lk), rund: 13, lk, ao: 0.55, aoR: 9, win: 0.1 });
}

/** Bein: weite Hose mit Flicken und Riss am Knie, `riss` zeigt die Haut darunter. */
export function bein(b: Fellblatt, l: Bein, lk: number, seed: number, riss: boolean): void {
  const { huefte: h, knie: k, knoechel: a } = l, w1 = strecke(h, k), w2 = strecke(k, a), tuch = fern(stoff(HOSE, HOSE_D, 46, seed, k), lk), unten = zwischen(k, a, 0.72), r = zufall(seed), q = (t: number, v: number) => neben(k, a, t, v), o = (t: number, v: number) => neben(h, k, t, v);
  stiefel(b, l, lk, seed + 1);
  b.form(glied([[...h, 74], [...zwischen(h, k, 0.45), 68], [...k, 56], [...q(0.35, 4), 54], [...unten, 50]]), { f: tuch, rund: 40, lk, ao: 0.45, win: (_x, y) => (y < k[1] ? w1 : w2) });
  // Falten: quer über dem Knie gestaucht, längs am Schenkel
  b.wulst(glied([[...o(0.2, 24), 12], [...o(0.8, 30), 9]]), 0.7, 12, 0.14).wulst(glied([[...o(0.12, -30), 8], [...o(0.75, -20), 6]]), -0.8, 9, -0.25);
  for (const [t, v] of [[-0.12, 1], [0.12, -1], [0.3, 1], [0.5, -1]]) b.wulst(glied([[...q(t, -40 * v), 4], [...q(t + 0.07, 4 * v), 8], [...q(t + 0.03, 44 * v), 4]]), -0.9, 7, -0.28);
  b.strich([[...o(0.1, -56), 2], [...o(0.6, -52), 5], [...q(0, -46), 5], [...q(0.5, -40), 2]], HOSE_H, { lk, a: 0.55 });
  if (riss) {
    b.feinform(kurve(F([[-30, -28, 1], [6, -36], [32, -22, 1], [22, 4], [36, 26, 1], [2, 20], [-26, 30, 1], [-18, 2]], kreuz(q(0.02, -8), (w1 * 180) / Math.PI - 90))), { f: faul(k, 20), rund: 13, lk: lk * 0.9, ao: 0, win: w1 }, 0.7);
    for (let i = 0; i < 5; i++) b.haar([[...q(-0.1 + i * 0.03, -34 + i * 16), 3], [...q(0.06 + r() * 0.08, -30 + i * 15), 0.8]], HEMD_H, HOSE_H, { lk, deck: 0.8 });
  } else {
    b.feinform(kurve(F([[-30, -30, 1], [30, -34, 1], [34, 26, 1], [-26, 30, 1]], kreuz(q(0, -6), (w1 * 180) / Math.PI - 86))), { f: fern(stoff(hex('#7c6248'), hex('#3a2a22'), 20, 9, k), lk), rund: 10, lk, ao: 0.35, aoR: 6, win: 0.3 });
  }
  // Ausgefranster Saum über dem Stiefel
  for (let i = 0; i < 8; i++) {
    const v = mix(-50, 50, i / 7);
    b.haar([[...q(0.68, v), 9], [...q(0.8 + r() * 0.14, v * 0.98), 1]], mix3(HOSE, HOSE_D, r()), undefined, { lk: lk * 0.9, nk: 0.6 });
  }
}

/** Hand: `greift` 1 schließt sie um den Stiel, 0 spreizt sie zur Klaue. w = Richtung des Unterarms. */
export function hand(b: Fellblatt, h: P2, w: number, lk: number, greift: number, haut: Farbe = faul(h, 18)): void {
  const A = kreuz(h, (w * 180) / Math.PI), f = fern(haut, lk), zu = greift > 0.5;
  if (!zu) b.feinform(glied(G([[-4, 18, 10], [24, 34, 8], [46, 34, 6], [60, 24, 2]], A), 5), { f, rund: 7, lk: lk * 0.85, ao: 0.4, aoR: 5, win: w });
  b.feinform(kurve(F([[-28, -20], [2, -30], [28, -24], [34, 4], [24, 26], [-4, 27], [-28, 18]], A)), { f, rund: 15, lk, ao: 0.5, aoR: 7, win: w + 1.4 }, 0.75);
  for (let i = 0; i < 4; i++) {
    const v = -23 + i * 15, spreiz = (i - 1.2) * 10, z: [number, number, number][] = zu ? [[16, v, 9], [44, v - 1, 10], [54, v + 9, 9], [34, v + 14, 6]] : [[20, v, 8.5], [54, v + spreiz * 0.7, 7.5], [74, v + spreiz + 6, 8], [98, v + spreiz + 24, 6]];
    b.feinform(glied(G(z, A), 5), { f, rund: 7, lk, ao: 0.6, aoR: 6, win: w }, 0.75);
    if (!zu) b.haar(G([[96, v + spreiz + 20, 5.5], [112, v + spreiz + 38, 0.8]], A), hex('#2a2420'), undefined, { lk, fein: 0.8 });
  }
  b.wulst(glied(G([[-10, -12, 5], [18, -18, 5]], A)), 0.8, 6, 0.2);
}

/** Zerrissener Ärmel: kantig über der Schulter, am Ellbogen quer gestaucht, bis zum Anteil `bis` des Unterarms. */
function aermel(b: Fellblatt, a: Arm, lk: number, seed: number, bis: number): void {
  const { schulter: s, ellbogen: e, hand: h } = a, w = strecke(s, e), f = fern(stoff(HEMD, HEMD_D, 52, seed, e), lk), q = (t: number, v: number) => neben(e, h, t, v), o = (t: number, v: number, ecke?: number): Pt => [...neben(s, e, t, v), ecke];
  saum(b, q, f, lk, seed, bis);
  // Die Pinselstriche liegen quer zum Arm: längs lasen sie sich als Pelz
  b.form(kurve([o(-0.23, -22), o(-0.25, 22, 1), o(-0.08, 55, 1), o(0.3, 56), o(0.72, 45), o(0.98, 49), [...q(bis, 41), 1], [...q(bis, -41), 1], o(0.92, -44), o(0.5, -47), o(0.12, -58), o(-0.1, -52, 1)]), { f, rund: 26, lk, ao: 0.6, aoR: 13, win: w + 1.35 });
  // Naht am Armloch, darunter hängt der Stoff in einer schrägen Falte
  b.wulst(glied([[...neben(s, e, 0.02, 52), 4], [...neben(s, e, 0.1, 0), 6], [...neben(s, e, 0.02, -52), 4]]), -0.9, 7, -0.3);
  b.wulst(glied([[...neben(s, e, 0.22, 48), 4], [...neben(s, e, 0.5, 4), 9], [...neben(s, e, 0.62, -40), 4]]), -0.8, 10, -0.24).wulst(glied([[...neben(s, e, 0.34, 40), 6], [...neben(s, e, 0.62, -4), 10]]), 0.8, 10, 0.12);
  // Drei Falten laufen fächerförmig aus der Ellenbeuge: So staucht sich Tuch, nicht Fell
  for (const [t, u, k] of [[0.68, 0.84, 0.9], [0.9, 0.92, 1.2], [1.12, 1, 1]]) b.wulst(glied([[...neben(s, e, t, 46), 3], [...neben(s, e, mix(t, u, 0.6), 6), 7], [...neben(s, e, u, -40), 3]]), -k, 7, -0.3 * k);
  b.strich([[...neben(s, e, 0.72, 38), 1.5], [...neben(s, e, 0.82, 4), 4], [...neben(s, e, 0.87, -28), 1.5]], HEMD_H, { lk, a: 0.4 });
  b.strich([[...neben(s, e, -0.2, 26), 2], [...neben(s, e, -0.06, 48), 4.5], [...neben(s, e, 0.28, 51), 2]], HEMD_H, { lk, a: 0.8 });
}

/** Ausgerissener Saum: Zacken über dem Unterarm, darunter ein dunkler Rand, der ihn von der Haut trennt. */
function saum(b: Fellblatt, q: (t: number, v: number) => P2, f: Farbe, lk: number, seed: number, bis: number): void {
  const r = zufall(seed), N = 5, zacken: Pt[] = [];
  for (let i = 0; i < N; i++) {
    const v = mix(39, -39, (i + 0.5) / N);
    zacken.push([...q(bis + 0.15 + r() * 0.16, v + 3), 1], [...q(bis + 0.03 + r() * 0.04, v - 39 / N), 1]);
  }
  b.feinform(kurve([[...q(bis - 0.12, 43), 1], ...zacken, [...q(bis - 0.12, -43), 1]]), { f, rund: 9, lk: lk * 0.94, ao: 0.95, aoR: 10, win: strecke(q(0, 0), q(1, 0)) }, 0.6);
  for (let i = 0; i < zacken.length - 1; i++) b.strich([[zacken[i][0], zacken[i][1], 2.6], [zacken[i + 1][0], zacken[i + 1][1], 2.6]], HEMD_D, { lk: lk * 0.8, a: 0.8 });
}

/** Arm bis zum Handgelenk: dürrer Unterarm mit Sehnen, offener Stelle und Lumpenwickel. */
export function arm(b: Fellblatt, a: Arm, lk: number, seed: number): void {
  const { ellbogen: e, hand: h } = a, w = strecke(e, h), f = fern(faul(e, 30), lk), q = (t: number, v: number) => neben(e, h, t, v);
  b.feinform(glied([[...e, 36], [...q(0.3, -4), 37], [...q(0.7, 0), 25], [...q(0.98, 0), 22]]), { f, rund: 22, lk, ao: 0.45, aoR: 10, win: w }, 0.5);
  b.strich([[...q(0.34, -26), 2], [...q(0.6, -18), 4], [...q(0.95, -15), 2]], HAUT_H, { lk, a: 0.6 });
  b.wulst(glied([[...q(0.3, 8), 5], [...q(0.9, 5), 3]]), -0.9, 5, -0.24);
  // Offene Stelle: Elle und Speiche liegen frei
  b.feinform(kurve([q(0.42, -12), q(0.55, -16), q(0.72, -8), q(0.66, 8), q(0.5, 8)] as [number, number][]), { f: hex('#4a1f24'), rund: 6, lk: lk * 0.7, ao: 0, nur: true }, 0.8);
  b.strich([[...q(0.46, -4), 3.5], [...q(0.68, -2), 3.5]], KNOCHEN, { lk, a: 0.9 });
  for (let i = 0; i < 2; i++) b.strich([[...q(0.84 + i * 0.09, -24), 5], [...q(0.87 + i * 0.09, 0), 6.5], [...q(0.83 + i * 0.09, 23), 5]], mix3(HEMD_H, HEMD, i * 0.5), { lk, ao: 0.4, aoR: 5 });
  aermel(b, a, lk, seed + 5, 0.16);
}

/** Schulterkreuz, das dem Oberarm folgt. */
export const schulterkreuz = (a: Arm, bw: number): Abb => kreuz(a.schulter, bw * 0.6 + ((strecke(a.schulter, a.ellbogen) * 180) / Math.PI - 90) * 0.25);
