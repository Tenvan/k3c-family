// Goblin-Bogenschütze: schmales Knochengesicht mit Hakennase in einer Kapuze aus Wolfsfell.
import { glatt, glied, hex, kurve, mix, mix3, zufall, type Pt } from '../../core';
import type { Fellblatt } from './fur';
import { F, G, kreuz, strecke, type Abb } from './rig';
import { zottel } from './shag';
import { HAUT, HAUT_D, knochen, PELZ, PELZ_D, PELZ_H, pelzton, stoff } from './tones';

const HOHL = hex('#0a050b');

export function ohr(b: Fellblatt, K: Abb, fern: boolean, w: number): void {
  const a = K(fern ? -14 : -66, fern ? -112 : -58), Q = kreuz(a, (strecke(K(0, 0), K(1, 0)) * 180) / Math.PI + w), k = fern ? 0.8 : 1;
  const p: Pt[] = [[30, -26], [-50, -62], [-140, -92], [-250, -104, 1], [-190, -58], [-124, -20], [-132, -8, 1], [-60, 24], [16, 28]];
  b.form(kurve(F(p.map(([x, y, e]) => [x * k, y * k, e] as Pt), Q)), { f: stoff(HAUT, HAUT_D, 34, 21, a), rund: 13, lk: fern ? 0.5 : 1, ao: 0.4, win: 0.4 });
  if (!fern) b.form(kurve(F([[4, -12], [-70, -52], [-206, -90, 1], [-120, -40], [-40, 6]], Q)), { f: hex('#4a2742'), rund: 9, lk: 0.7, ao: 0, win: 0.4 });
}

function gesicht(b: Fellblatt, K: Abb, maul: number): void {
  const kn = knochen(K(0, 0), 20), g = kreuz([26, 34], maul * 24), J: Abb = (x, y) => K(...g(x - 26, y - 34));
  const fein = (p: Pt[], f: typeof kn | typeof HOHL, rund: number, ao: number, lk = 1) => b.feinform(kurve(F(p, K)), { f, rund, ao, lk, win: 1 }, 0.75);
  b.feinform(kurve(F([[20, 44], [60, 62], [112, 58], [126, 72], [104, 106], [78, 132, 1], [40, 104], [16, 76]], J)), { f: kn, rund: 14, ao: 0.35, lk: 0.9 });
  for (let i = 0; i < 4; i++) b.haar([[...J(66 + i * 13, 62), 5], [...J(68 + i * 13, 44 - (i % 2) * 6), 0.8]], hex('#e5d8c0'));
  fein([[22, -86], [74, -100], [112, -72], [124, -34], [150, -8], [196, 32], [212, 74, 1], [176, 58], [146, 46], [116, 50], [70, 56], [30, 44], [12, -20]], kn, 26, 0.5);
  b.wulst(glied(G([[104, -40, 11], [146, 4, 12], [196, 46, 7]], K)), 0.9, 10, 0.18).wulst(glied(G([[34, 14, 10], [80, 22, 11], [112, 34, 8]], K)), 0.7, 10, 0.12);
  fein([[44, -40, 1], [76, -46], [100, -26], [92, -4], [60, -8]], HOHL, 7, 0, 0.4);
  fein([[114, -38], [130, -36, 1], [138, -14], [122, -10]], HOHL, 5, 0, 0.4);
  fein([[30, -56, 1], [72, -72], [112, -56], [134, -36, 1], [104, -40], [70, -48]], kn, 10, 0.6);
}

export function kopf(b: Fellblatt, K: Abb, maul: number, zipf: number): void {
  const m = K(0, 0), r = zufall(33), fell = (seed: number) => stoff(PELZ, PELZ_D, 36, seed, m);
  // Kapuzenzipfel, hängt nach hinten
  b.form(glied(G([[-70, -96, 62], [-150, -92 + zipf * 0.5, 44], [-218, -44 + zipf, 26], [-256, 34 + zipf * 1.5, 5]], K)), { f: fell(51), rund: 26, ao: 0.4, win: 2.6 });
  for (let i = 0; i < 16; i++) {
    const t = i / 15;
    zottel(b, { ort: K(mix(-90, -240, t), mix(-140, -20, t) + zipf * t + r() * 40), w: -62 + (r() - 0.5) * 40 + 30 * t, l: 40 + r() * 34, b: 10, f: pelzton(r, 0.5) });
  }
  b.form(kurve(F([[-20, -112], [70, -116], [112, -70], [112, 10], [92, 96], [30, 120], [-40, 60]], K)), { f: hex('#120c14'), rund: 24, ao: 0.5, lk: 0.5 });
  gesicht(b, K, maul);
  // Fellkapuze mit ausgefranstem Rand
  b.form(kurve(F([[86, -112], [64, -150], [-10, -172], [-90, -146], [-138, -76], [-146, 20], [-126, 112], [-50, 150], [28, 142], [44, 112], [18, 60], [6, -10], [26, -76]], K)), { f: fell(52), rund: 46, ao: 0.6, win: 1.7 });
  b.wulst(glied(G([[70, -116, 14], [20, -70, 15], [2, 0, 15], [20, 70, 14], [38, 120, 10]], K)), 0.8, 12, 0.14);
  for (let i = 0; i < 52; i++) {
    const x = mix(-138, 30, r()), v = r();
    zottel(b, { ort: K(x, mix(-160, 130, v)), w: mix(-120, -14, glatt(0, 0.7, v)) + (r() - 0.5) * 44, l: 42 + r() * 30, b: 10, f: pelzton(r, 0.55), lk: 0.95, deck: 0.85 });
  }
  const rand = kurve([[92, -112], [40, -92], [14, -30], [12, 40], [44, 116]], false, 5);
  for (let i = 0; i < 20; i++) {
    const [x, y] = rand[Math.round((i / 19) * (rand.length - 1))];
    zottel(b, { ort: K(x, y), w: mix(118, 30, i / 19) + (r() - 0.5) * 44, l: 30 + r() * 22, b: 10, f: mix3(PELZ, PELZ_H, 0.3 + r() * 0.7) });
  }
}

/** Augen im Kopfkreuz: nah und fern. */
export const AUGEN = [{ u: 76, v: -24, l: 15 }, { u: 126, v: -25, l: 11 }];
