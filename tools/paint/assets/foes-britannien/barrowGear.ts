// Grabbeigaben des Hügelgrabkriegers: Hörnerhelm und Blattschwert aus Bronze, goldener Halsreif, Buckelschild, karierter Umhang.
import { glied, hex, kurve, mix, mix3, zufall, type Gl, type Pt } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, kreuz, type Abb, type P2 } from '../foes/rig';
import { stoff } from '../foes/tones';
import { moos } from '../foes-worlds/bogHead';
import { BRONZE, BRONZE_D, GOLD, GOLD_D, grabbronze, karo, LEDER_D, MOOS, MOOS_H, PATINA, type Karo } from './tones';

const GLANZ = hex('#ffe0a0'), ERDE = hex('#4a3626');
export const PLAID: Karo = { grund: hex('#cc4c3c'), streif: hex('#2f6a5c'), linie: hex('#f2cc70') };
/** Abstand von der Hand bis zur Klingenspitze. */
export const KLINGE = 470;

/** Blattschwert: in der unteren Hälfte am breitesten, mit Mittelgrat und Scharten. w = Winkel (0 hängt, 90 vorn, 180 hoch). */
export function blattschwert(b: Fellblatt, h: P2, w: number, lk = 1): void {
  const K = kreuz(h, 180 - w), win = ((90 - w) * Math.PI) / 180, fest = grabbronze([0, 0], 30, 0.45), c = Math.cos(((180 - w) * Math.PI) / 180), s = Math.sin(((180 - w) * Math.PI) / 180);
  const f = (x: number, y: number) => fest((x - h[0]) * c + (y - h[1]) * s, (-(x - h[0]) * s + (y - h[1]) * c) * 0.5);
  b.feinform(kurve(F([[-34, -42, 1], [-20, -84], [-19, -170], [-33, -290], [-37, -350, 1], [-28, -362, 1], [-33, -384, 1], [-18, -436], [0, -KLINGE, 1], [20, -430], [37, -340], [32, -272], [26, -262, 1], [30, -248, 1], [19, -160], [21, -84], [34, -42, 1]], K), true, 6), { f, rund: 13, lk, glanz: 1, ao: 0.5, aoR: 9, win }, 0.75);
  b.haar(G([[0, -52, 6], [0, -250, 8], [0, -440, 2]], K), BRONZE, GLANZ, { lk, nk: 0.9, glanz: 0.9 });
  b.strich(G([[-20, -90, 3], [-20, -180, 3], [-34, -310, 3.4], [-22, -430, 1.5]], K), GLANZ, { lk, glanz: 1.3, a: 0.9 });
  for (const x of [-17, 0, 17]) b.form(glied(G([[x, -56, 5.5], [x + 1, -56, 5.5]], K)), { f: GOLD, rund: 4, lk, ao: 0.4, aoR: 4, glanz: 1 });
  b.strich(G([[0, -36, 10], [0, 36, 10]], K), LEDER_D, { lk });
  b.form(kurve(F([[-26, 34], [26, 34], [34, 54], [0, 62], [-34, 54]], K)), { f: grabbronze(h, 20, 0.3), rund: 11, lk, glanz: 0.7, ao: 0.5, aoR: 7 });
}

/** Buckelschild am fernen Arm: getriebene Ringe und Nieten, schräg gesehen. */
export function buckelschild(b: Fellblatt, h: P2, w: number, lk: number): void {
  const K0 = kreuz(h, (w * 180) / Math.PI - 90), K: Abb = (x, y) => K0(x * 0.66 + 16, y - 6), rund = (r: number, n = 18): Pt[] => Array.from({ length: n }, (_v, i) => [...K(Math.cos((i / n) * 6.283) * r, Math.sin((i / n) * 6.283) * r)] as Pt), f = grabbronze(K(0, 0), 34, 0.62);
  b.form(kurve(rund(128)), { f, rund: 30, lk, ao: 0.5, glanz: 0.6, win: 1.5 });
  for (const r of [112, 74]) b.strich([...rund(r), rund(r)[0]].map(([x, y]) => [x, y, 6] as Gl), mix3(BRONZE, GOLD, 0.4), { lk, glanz: 0.9, ao: 0.4, aoR: 6 });
  for (let i = 0; i < 12; i++) b.form(glied([[...K(Math.cos(i * 0.5236) * 93, Math.sin(i * 0.5236) * 93), 8], [...K(Math.cos(i * 0.5236) * 93 + 2, Math.sin(i * 0.5236) * 93), 8]]), { f: GOLD, rund: 6, lk, ao: 0.4, aoR: 5, glanz: 1 });
  b.form(kurve(rund(44, 12)), { f: grabbronze(K(0, 0), 20, 0.2), rund: 30, lk, ao: 0.6, glanz: 1 });
}

/** Goldener Halsreif aus gedrehtem Draht, vorn zwei Kugeln. H = Kreuz am Hals. */
export function torques(b: Fellblatt, H: Abb): void {
  const p: Gl[] = [[-62, -22, 17], [-52, 14, 18], [-12, 38, 19], [34, 38, 19]];
  b.form(glied(G(p, H)), { f: GOLD_D, rund: 15, ao: 0.7, aoR: 14, glanz: 0.6 });
  for (let i = 0; i < 11; i++) {
    const t = i / 10, x = mix(-62, 34, t), y = -22 + 62 * Math.sin(Math.min(1, t * 1.35) * 1.571);
    b.haar(G([[x - 9, y - 13, 5], [x, y, 7], [x + 9, y + 13, 4]], H), GOLD, GLANZ, { nk: 0.8, glanz: 1, fein: 0.6 });
  }
  for (const [x, y, r] of [[78, 16, 17], [44, 36, 24]]) b.form(glied(G([[x, y, r], [x + 2, y, r]], H)), { f: stoff(GOLD, GOLD_D, 18, 7, H(0, 0)), rund: r * 0.9, ao: 0.6, aoR: 9, glanz: 1.3 });
}

/** Horn des Helms: langer Kegel, zur Spitze heller. */
function horn(b: Fellblatt, K: Abb, x: number, y: number, dx: number, l: number, lk: number): void {
  const p: Gl[] = [[x, y, 34], [x + dx * 0.42, y - l * 0.34, 27], [x + dx * 0.82, y - l * 0.7, 17], [x + dx, y - l, 6]];
  b.feinform(glied(G(p, K)), { f: grabbronze(K(x, y), 26, 0.4), rund: 22, lk, ao: 0.5, aoR: 12, glanz: 0.9 }, 0.6);
  b.form(glied(G([[x - 26, y - 6, 9], [x + 2, y + 4, 10], [x + 28, y - 4, 9]], K)), { f: GOLD, rund: 8, lk, ao: 0.5, aoR: 7, glanz: 0.9 });
  b.form(glied(G([[x + dx, y - l - 4, 9], [x + dx + 2, y - l - 4, 9]], K)), { f: GOLD, rund: 7, lk, ao: 0.3, glanz: 1.2 });
}
/** Kalotte mit Stirnband und Ranken, darunter bleibt das Gesicht des Schädels frei. */
export function helm(b: Fellblatt, K: Abb): void {
  const m = K(0, 0);
  horn(b, K, 74, -132, 96, 128, 0.7);
  b.form(kurve(F([[122, -66], [116, -112], [76, -156], [10, -174], [-62, -156], [-112, -104], [-122, -40], [-112, 20], [-90, 34, 1], [-78, -30], [-40, -58], [40, -72]], K)), { f: grabbronze(m, 46, 0.5), rund: 52, ao: 0.6, win: 1.9, glanz: 0.6 });
  b.form(glied(G([[-112, 20, 13], [-104, -34, 15], [-44, -64, 16], [40, -78, 16], [122, -70, 13]], K)), { f: mix3(BRONZE, GOLD, 0.35), rund: 12, ao: 0.6, aoR: 10, glanz: 0.9 });
  for (let i = 0; i < 7; i++) b.form(glied(G([[-84 + i * 32, -46 - i * 5.5 + (i < 2 ? 6 - i * 4 : 0), 5.5], [-83 + i * 32, -46 - i * 5.5 + (i < 2 ? 6 - i * 4 : 0), 5.5]], K)), { f: BRONZE_D, rund: 4, ao: 0.3, aoR: 3 });
  // Keltische Ranke auf der Kalotte
  for (const [x, y, s] of [[40, -118, 1], [-46, -106, -1]]) b.strich(Array.from({ length: 16 }, (_v, i): Gl => [...K(x + s * Math.cos(i * 0.62) * (30 - i * 1.7), y + Math.sin(i * 0.62) * (26 - i * 1.5)), 4.6]), PATINA, { a: 0.95, glanz: 0.5 });
  horn(b, K, -36, -150, -92, 138, 1);
  const r = zufall(31);
  moos(b, r, (u, v) => K(mix(-112, -20, u), mix(-150, -60, v) + 40 * (1 - u)), 26, 13);
}

/** Karierter Umhang: hängt vom Rücken bis zu den Waden, zerschlissen; `schwung` in Grad nach hinten. */
export function umhang(b: Fellblatt, B: Abb, schwung: number, lang: number): void {
  const r = zufall(53), w = (schwung * Math.PI) / 180, a = B(-118, -84), c = B(20, -126), H = (u: number, v: number): P2 => {
    const bieg = w * (0.35 + 0.85 * v), l = lang * v;
    return [mix(a[0], c[0], u) + Math.sin(bieg) * l - (1 - u) * 150 * v + 26 * v * Math.sin(u * 9 + 1), Math.min(-6, mix(a[1], c[1], u) + Math.cos(bieg) * l)];
  };
  const saum: Pt[] = [];
  for (let i = 0; i < 7; i++) {
    const u = 1 - (i + 0.5) / 7, tief = 0.84 + r() * 0.16;
    saum.push([...H(u + 0.05, tief - 0.06), 1], [...H(u, tief), 1], [...H(u - 0.06, 0.74 + r() * 0.12), 1]);
  }
  b.form(kurve([[...H(0, 0)], [...H(0.5, -0.04)], [...H(1, 0)], [...H(1.03, 0.4)], ...saum, [...H(-0.03, 0.4)]], true, 5), { f: karo(PLAID, a, schwung * -0.8 - 6, 112), rund: 40, lk: 0.86, ao: 0.5, win: Math.PI / 2 - w });
  for (let i = 0; i < 5; i++) {
    const u = 0.1 + i * 0.2;
    b.wulst(glied([[...H(u, 0.08), 6], [...H(u + 0.03, 0.45), 13], [...H(u, 0.82), 9]]), i % 2 ? 0.9 : -1, 16, i % 2 ? 0.14 : -0.24);
  }
  // Zwei Löcher, durch die man ins Dunkle sieht, und Erde am Saum
  for (const [u, v] of [[0.3, 0.55], [0.62, 0.72]]) b.form(kurve([[...H(u - 0.05, v), 1], [...H(u, v - 0.05)], [...H(u + 0.06, v + 0.01), 1], [...H(u + 0.01, v + 0.07), 1]] as Pt[]), { f: hex('#140e12'), rund: 4, ao: 0, lk: 0.4 });
  moos(b, r, (x, y) => H(x, 0.66 + 0.24 * y), 40, 11, 0.7);
}
/** Umgeschlagenes Tuch über Schultern und Brust mit Ringfibel. */
export function ueberwurf(b: Fellblatt, B: Abb): void {
  b.form(kurve(F([[-124, -70], [-92, -128], [-20, -152], [52, -138], [98, -96], [92, -58], [44, -60], [-6, -28], [-48, 22], [-92, 48, 1], [-126, 8]], B)), { f: karo(PLAID, B(0, 0), 32, 92), rund: 34, ao: 0.7, aoR: 18, win: 0.4 });
  for (const p of [[[-104, -40, 6], [-46, -84, 11], [60, -98, 7]], [[-100, 4, 6], [-40, -46, 11], [60, -74, 6]]] as Gl[][]) b.wulst(glied(G(p, B)), -0.9, 13, -0.2);
  const ring = Array.from({ length: 11 }, (_v, i): Gl => [...B(54 + Math.cos(0.9 + i * 0.52) * 24, -76 + Math.sin(0.9 + i * 0.52) * 26), 7]);
  b.strich(ring, GOLD, { glanz: 1.2, ao: 0.6, aoR: 7 }).strich(G([[38, -116, 4], [66, -40, 5]], B), GOLD, { glanz: 1.1, ao: 0.4 });
  moos(b, zufall(29), (u, v) => B(mix(-118, -40, u), mix(-116, -60, v) - 26 * u), 30, 14);
}

/** Grasbüschel und Wurzeln, die aus der Erde hängen. */
export function graeser(b: Fellblatt, ort: (t: number) => P2, n: number, seed: number, wind: number): void {
  const r = zufall(seed);
  for (let i = 0; i < n; i++) {
    const [x, y] = ort((i + 0.5) / n), k = r(), oben = k > 0.45, l = oben ? 34 + 34 * r() : 26 + 30 * r(), s = (r() - 0.5) * 24 - wind;
    b.bogenhaar([[x, y, 5], [x + s * 0.4, y + (oben ? -0.6 : 0.6) * l, 4], [x + s, y + (oben ? -1 : 1) * l, 0.6]], oben ? MOOS : ERDE, oben ? MOOS_H : hex('#8c6c4a'), { nk: 0.5 });
  }
}
