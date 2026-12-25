// Kopf des Elefanten: hohe Stirn, kluges kleines Auge, großes Ohr, geringelter Rüssel und lange Stoßzähne mit Goldringen.
import { fbm, glied, hex, klemme, mix, mix3, zufall, type Gl, type Pt, type RGB } from '../../core';
import type { Abb, P2 } from '../king/chain';
import { GOLD, GOLD_HELL } from '../king/measures';
import type { Figurenblatt } from '../king/sheet';
import { haut, HAUT_D, runzel } from './elephantBody';
import { ruesselbreite, type Elefant } from './elephantPose';

const ROSA = hex('#c08a78');
const ELFENBEIN = hex('#efdfb8');
const ELFENBEIN_D = hex('#a98350');

const KOPF: Pt[] = [
  [900, 170], [934, 110], [986, 70], [1044, 64], [1094, 96], [1124, 160], [1138, 236], [1146, 320], [1150, 400], [1112, 452], [1070, 486], [1024, 494], [978, 470], [934, 420], [902, 340], [890, 250],
];
export function kopf(b: Figurenblatt, e: Elefant): void {
  const { K } = e;
  // Unterlippe unter dem Stoßzahn
  b.teil('pferdekopf').flaeche([[1010, 440], [1070, 460], [1110, 500], [1120, 540], [1100, 552], [1060, 528], [1016, 500]], K, { f: (x, y) => haut(x, y, 0.8), rund: 18, ao: 0.3 });
  b.flaeche(KOPF, K, { f: (X, Y) => haut(X, Y, 1.04), rund: 74, ao: 0.35, aoR: 26, win: 1.1 });
  // Schläfenhöcker, Mulde dahinter, Jochbogen, Wange
  b.falte([[1010, 96, 34], [1066, 126, 34]], K, 0.6, 26, 0.12).falte([[1006, 170, 22], [1024, 214, 20]], K, -0.75, 20, -0.16).falte([[1070, 210, 16], [1096, 300, 18]], K, 0.55, 18, 0.12);
  b.falte([[960, 330, 30], [1024, 380, 34]], K, 0.55, 26, 0.1).falte([[1086, 396, 22], [1118, 440, 18]], K, 0.6, 16, 0.12);
  const r = zufall(25);
  for (let i = 0; i < 16; i++) {
    const x = 960 + 150 * r(), y = 300 + 130 * r();
    runzel(b, K, [[x, y, 1], [x + 14, y + 12 + 8 * r(), 2], [x + 34, y + 14, 0.9]], 0.8);
  }
}
/** Auge mit Lidfalten; liegt über dem Rüsselansatz. */
export function auge(b: Figurenblatt, { K }: Elefant): void {
  b.teil('pferdekopf');
  b.falte([[1046, 246, 12], [1080, 250, 12]], K, 0.6, 8, -0.1);
  for (const [i, l] of [[0, 1], [1, 1.25], [2, 1.5], [-1, 0.9]] as const) runzel(b, K, [[1062 - 26 * l, 262 + i * 9, 1.2], [1062, 272 + i * 11 + (i < 0 ? -14 : 4), 2.2], [1062 + 24 * l, 264 + i * 9, 1]], 1);
  b.zug([[1040, 264, 5], [1062, 256, 13], [1086, 266, 5]], K, hex('#241a18')).zug([[1056, 261, 9], [1070, 261, 9]], K, hex('#8a4f1e'), { glanz: 0.7 }).zug([[1064, 261, 5.4], [1066, 261, 5.4]], K, hex('#0c0807')).zug([[1067, 256, 3.4], [1069, 256, 3.2]], K, hex('#fff1d2'), { glanz: 1 });
  b.zug([[1034, 260, 3], [1060, 241, 6], [1090, 260, 3]], K, haut(1040, 200, 1.05)).zug([[1040, 268, 2], [1064, 275, 4], [1088, 268, 2]], K, haut(1040, 260, 1.15));
  for (let i = 0; i < 6; i++) b.zug([[1068 + i * 4, 249 + i * 1.6, 1.6], [1078 + i * 5, 258 + i * 2.4, 0.6]], K, hex('#1a1211'));
}

/** Rüssel mit Querringen; vorn wölbt er sich, hinten liegt er im Schatten. */
export function ruessel(b: Figurenblatt, e: Elefant): void {
  const s = e.ruessel, n = 15, mitte = Array.from({ length: n }, (_v, i): Gl => [...s(i / (n - 1), 0), ruesselbreite(i / (n - 1))]);
  b.teil('schweif').form(glied(mitte, 4), { f: (X, Y) => haut(X, Y - 300, 1), rund: 44, ao: 0.35, aoR: 16, win: 0.15 });
  for (let i = 0; i < 40; i++) {
    const t = 0.1 + 0.88 * (i / 40) ** 0.92, k = 0.9 - 0.3 * t, p = (q: number, w: number, dt: number): Gl => [...s(t + dt, q), w];
    b.falte([p(-0.95, 1.6, 0), p(0, 3.4 * k + 0.6, 0.012), p(0.95, 1.6, 0)], (x, y) => [x, y], -0.6, 3, -0.2);
    b.strich([p(-0.97, 1, 0), p(-0.1, 2.3 * k, 0.012), p(0.97, 1, 0)], HAUT_D, { a: 0.4 });
  }
  // Übergang in die Stirn: keine Kante, nur Falten; vorn an der Spitze der Finger
  for (let i = 0; i < 6; i++) runzel(b, e.K, [[1064 + i * 4, 306 + i * 18, 1.2], [1110, 318 + i * 19, 2.6], [1144, 300 + i * 20, 1.2]], 0.9);
  const [x, y] = s(1, 0), [u, v] = s(0.93, 0), w = Math.atan2(y - v, x - u);
  b.strich([[x - 4, y, 9], [x + Math.cos(w - 0.4) * 15, y + Math.sin(w - 0.4) * 15, 3]], haut(1000, 600)).strich([[x, y + 3, 4], [x + Math.cos(w) * 6, y + Math.sin(w) * 6 + 3, 2.6]], ROSA);
}

const ZAHN: Gl[] = [[1070, 424, 25], [1104, 486, 24], [1162, 538, 21], [1232, 552, 16.5], [1296, 526, 11], [1336, 478, 2]];
/** Stoßzahn mit zwei Goldringen; die Spitze ist blank. */
export function zahn(b: Figurenblatt, K: Abb, fern: boolean): void {
  const m: Abb = fern ? (x, y) => K(1070 + 34 + (x - 1070) * 0.93, 424 - 12 + (y - 424) * 0.93) : K, lk = fern ? 0.55 : 1, zu = (c: RGB): RGB => (fern ? mix3([c[0] * 0.66, c[1] * 0.66, c[2] * 0.66], hex('#2c3340'), 0.2) : c);
  const an = (t: number): [P2, number, number] => {
    const g = klemme(t) * (ZAHN.length - 1), i = Math.min(ZAHN.length - 2, Math.floor(g)), f = g - i, a = ZAHN[i], c = ZAHN[i + 1];
    return [[mix(a[0], c[0], f), mix(a[1], c[1], f)], mix(a[2], c[2], f), Math.atan2(c[1] - a[1], c[0] - a[0])];
  };
  b.teil('geraet').glied(ZAHN, m, { f: (X, Y) => zu(mix3(ELFENBEIN, ELFENBEIN_D, klemme(fbm(X / 34, Y / 9, 2, 8) * 0.9 - 0.25))), rund: 17, lk, ao: fern ? 0 : 0.4, aoR: 10, glanz: 0.5, win: 0.4 });
  for (const [t, breit] of [[0.36, 13], [0.43, 5], [0.62, 9]]) {
    const [p, r, w] = an(t), c = Math.cos(w), s = Math.sin(w), q = (u: number, v: number): Pt => [...m(p[0] + u * c - v * s, p[1] + u * s + v * c), 1];
    b.form([q(-breit, -r - 3), q(breit, -r - 2), q(breit, r + 2), q(-breit, r + 3)].map(([x, y]): [number, number] => [x, y]), { f: zu(GOLD), rund: 12, lk, glanz: 1, ao: 0.4, aoR: 5, win: w + 1.57 });
    if (breit > 8) b.strich([[q(0, -r)[0], q(0, -r)[1], 1.8], [q(0, r)[0], q(0, r)[1], 1.8]], zu(GOLD_HELL), { lk, glanz: 1 });
  }
}

const OHR: Pt[] = [
  [968, 126], [930, 84], [872, 66], [806, 78], [752, 122], [722, 190], [716, 262], [738, 328], [760, 372], [774, 426], [806, 470], [842, 502], [870, 494], [886, 448], [910, 404], [938, 340], [966, 250],
];
/** Ohr von der Größe eines Schilds: oben umgeschlagen, zum Rand dünn und rosig, mit Adern. */
export function ohr(b: Figurenblatt, e: Elefant): void {
  const { O } = e;
  b.teil('maehne').flaeche(OHR, O, { f: (X, Y) => haut(X + 300, Y, 0.98), rund: 34, ao: 0.6, aoR: 30, win: (X, Y) => 1.2 + (X - 850) / 400 + (Y - 280) / 900 });
  // Umgeschlagener Oberrand, Mulden zwischen den Adern
  b.falte([[948, 116, 14], [880, 84, 17], [806, 98, 15], [752, 156, 10], [736, 220, 6]], O, 0.95, 12, 0.18).falte([[930, 144, 10], [870, 118, 12], [806, 134, 11], [774, 190, 7]], O, -0.8, 12, -0.2);
  b.falte([[900, 190, 22], [842, 230, 30], [772, 240, 18]], O, -0.55, 24, -0.12).falte([[900, 300, 20], [836, 352, 28], [782, 372, 14]], O, -0.55, 24, -0.14).falte([[916, 350, 14], [872, 416, 22], [846, 474, 10]], O, -0.5, 18, -0.12);
  const adern: Gl[][] = [[[944, 190, 7], [880, 170, 6], [812, 164, 4], [764, 186, 1.4]], [[942, 230, 8], [866, 260, 6], [800, 290, 4], [744, 300, 1.4]], [[812, 288, 4], [784, 330, 3], [772, 366, 1]], [[938, 272, 7], [880, 330, 6], [826, 392, 4], [800, 440, 1.4]], [[930, 310, 6], [896, 384, 5], [858, 450, 3], [850, 486, 1]], [[876, 264, 4], [830, 230, 3], [776, 226, 1]]];
  for (const p of adern) b.falte(p, O, 0.95, 6, 0.16);
  const rand: Gl[] = [[724, 200, 4], [722, 262, 7], [744, 328, 8], [766, 376, 8], [782, 424, 9], [812, 462, 10], [844, 488, 8], [868, 482, 4]];
  b.zug(rand, O, ROSA, { a: 0.5, nur: true });
  // Kleine Kerben am dünnen Rand
  for (const [x, y] of [[727, 304], [770, 412], [826, 492]]) b.zug([[x - 6, y + 3, 5], [x + 9, y - 2, 1]], O, HAUT_D, { nur: true, a: 0.8 });
  const r = zufall(26);
  for (let i = 0; i < 34; i++) {
    const t = r(), x = 770 + 140 * r(), y = mix(160, 430, t);
    runzel(b, O, [[x, y, 1], [x - 10, y + 14, 1.7], [x - 12, y + 32 * r() + 10, 0.8]], 0.6);
  }
}
