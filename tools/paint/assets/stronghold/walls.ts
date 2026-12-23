// Mauer in fünf Stufen (Palisade, Stein, Kupfer, Eisen, Kristall) und die dunklere Hintergrundmauer, die in x ohne Naht kachelt.
// Jede Stufe ist höher als die vorige; die Hintergrundmauer bleibt immer unter der Mauer davor.
import { fbm, glied, kurve, zufall, type Ebenen, type Stueck } from '../../core';
import { zinnenkranz } from '../shared/build/battlements';
import { krone } from '../shared/build/cloth';
import { druse, kristall } from '../shared/build/crystals';
import { efeu, fussgras } from '../shared/build/greenery';
import { wand } from '../shared/build/masonry';
import { stimme, STUFEN, type Stoff } from '../shared/build/materials';
import { scharte } from '../shared/build/openings';
import { ringbild, umlauf } from '../shared/build/ring';
import { Bau } from '../shared/build/sheet';
import { balken, pfahl, seilbund } from '../shared/build/timber';

type Nr = 1 | 2 | 3 | 4 | 5;
/** Höhe der Mauer und der Hintergrundmauer je Stufe in Punkten. */
const HOEHE: Record<Nr, [number, number]> = { 1: [78, 66], 2: [97, 82], 3: [116, 100], 4: [136, 118], 5: [155, 134] };
const BAHN = 362;

/** Palisade: jeder Pfahl eigen, zwei Querbalken mit Seilbünden, einer ist gebrochen. */
function palisade(b: Bau, hoch: number): void {
  const r = zufall(31), l: { x: number; w: number; h: number }[] = [];
  b.form([[-41, 4], [-41, -hoch * 0.6], [40, -hoch * 0.55], [40, 4]], { f: [0.1, 0.08, 0.07], rund: 4, lk: 0.1 });
  for (let x = -41; x < 41;) {
    const w = 5 + r() * 3.4;
    l.push({ x: x + w, w, h: hoch * (0.8 + r() * 0.2) });
    x += w * 1.86;
  }
  l[2].h = hoch;
  l.forEach((p, i) => pfahl(b, { ...p, h: i === 5 ? hoch * 0.58 : p.h, bruch: i === 5, neig: (r() - 0.5) * 6, seed: 217 + i }));
  for (const [y0, y1, s] of [[-0.63, -0.6, 3], [-0.24, -0.28, 4]] as const) {
    balken(b, [-46, hoch * y0], [46, hoch * y1], 3, s, { ao: 0.6 });
    for (let x = -34 + s * 2; x < 44; x += 21 + s * 2) seilbund(b, x, hoch * (y0 + y1) * 0.5, 5, s * 31 + Math.round(x));
  }
  fussgras(b, -40, 40, 22, 5);
}

/** Platten mit Nieten auf dem unteren Teil der Mauer. */
function beschlag(b: Bau, s: Stoff, oben: number): void {
  for (const [i, x] of [-27, 0, 27].entries()) {
    b.form(kurve([[x - 12.6, 2, 1], [x - 12, oben + (i % 2) * 2, 1], [x + 12, oben + 1, 1], [x + 12.6, 2, 1]], true, 3), { f: (X, Y) => stimme(s.zier, 0.35 - i * 0.12 + (fbm(X / 11, Y / 16, 3, 7) - 0.5) * 1.5), rund: 2.4, glanz: s.zierGlanz, ao: 0.5, aoR: 3 });
    for (const [u, y] of [[-9.6, oben + 5], [9.6, oben + 5], [-10, -5], [10, -5]]) b.strich([[x + u, y, 1.3], [x + u + 0.4, y - 0.4, 1.3]], stimme(s.zier, 0.8), { glanz: 0.7, ao: 0.4, aoR: 1 });
  }
}

/** Metallband quer über die Mauer. */
function band(b: Bau, s: Stoff, y: number, halb: number): void {
  b.form(glied([[-halb, y, 2.6], [halb, y, 2.6]]), { f: stimme(s.zier, 0.1), rund: 2.2, glanz: s.zierGlanz, ao: 0.5, aoR: 2.6, win: 0 });
  for (let x = -halb + 5; x < halb; x += 11) b.strich([[x, y, 1.1], [x + 0.4, y - 0.3, 1.1]], stimme(s.zier, 0.8), { glanz: 0.7 });
}

/** Spitzen, die dem Feind schräg entgegenstehen. */
function dornen(b: Bau, s: Stoff, y: number): void {
  for (const q of [-1, 1]) for (const [i, h] of [0, 15, 30].entries()) b.form(glied([[q * 38, y + h, 2.6], [q * 44, y + h - 3, 1.9], [q * (50 - i * 0.5), y + h - 8, 0.3]]), { f: stimme(s.zier, 0.35), rund: 2, glanz: 0.6, ao: 0.4, aoR: 2 });
}

function mauer(nr: Nr): Ebenen {
  const hoch = HOEHE[nr][0], b = new Bau(104, hoch + 6, 10), s = STUFEN[nr];
  if (nr === 1) {
    palisade(b, hoch);
    return b.fertig();
  }
  const zier = [0, 0, 0, 7, 15, 13][nr], y = -hoch + zier + 26;
  wand(b, { x0: -39, x1: 39, oben: y - 2, stoff: s, seed: 60 + nr, anlauf: 6, dicht: 0.7 });
  if (nr > 2) band(b, s, y + 26, 40);
  if (nr === 4) {
    beschlag(b, s, -46);
    dornen(b, s, y + 36);
  }
  if (nr === 3) {
    b.form(kurve([[-11, -62, 1], [11, -62, 1], [11, -48], [0, -36, 1], [-11, -48]], true, 5), { f: stimme(s.zier, 0.1), rund: 4, glanz: 0.5, ao: 0.5, aoR: 3 });
    krone(b, 0, -53, 5.4, stimme(s.zier, 0.9));
  }
  if (nr === 2) efeu(b, { x: -28, y: 2, hoch: 62, breit: 24, zug: 12, n: 110, seed: 4 });
  if (nr === 5) {
    band(b, s, -34, 43);
    kristall(b, { x: 0, y: -50, h: 34, b: 6.5, seed: 4, k: 1.1 });
    b.licht(0, -66, 60, 0.8, 'kristall', [0.4, 0.85, 1]);
    druse(b, -36, 4, 9, 27, 4, 12, 0.9);
    druse(b, 39, 4, 7, 20, 3, 15, 0.9);
  } else scharte(b, nr === 3 ? 24 : 0, nr === 4 ? -58 : -26, 15, s, nr === 4 ? 0.8 : 0);
  zinnenkranz(b, { x0: -45, x1: 45, y, stoff: s, seed: 70 + nr, n: 3, schaft: 39, krag: 8, hoch: 13, zinne: 13 });
  fussgras(b, -38, 38, 20, 8 + nr);
  return b.fertig();
}

/** Palisade der Bahn: zwei Reihen Pfähle, dunkel, mit durchlaufenden Balken. */
function palisadenbahn(b: Bau, hoch: number): void {
  const r = zufall(9), n = 34, t = { ...STUFEN[1].mauer, g: stimme(STUFEN[1].mauer, -0.45), h: stimme(STUFEN[1].mauer, 0.1) };
  b.form([[-210, 5], [-210, -hoch * 0.62], [210, -hoch * 0.62], [210, 5]], { f: [0.07, 0.055, 0.05], rund: 3, lk: 0.1 });
  for (let i = 0; i < n; i++) {
    const w = 5 + r() * 1.6, h = hoch * (0.82 + r() * 0.18), neig = (r() - 0.5) * 4;
    umlauf(((i + 0.5) / n - 0.5) * BAHN, w, BAHN, (x) => pfahl(b, { x, w, h, neig, seed: 300 + i, ton: t }));
  }
  for (const [y, s] of [[-0.62, 5], [-0.26, 6]] as const) {
    balken(b, [-212, hoch * y], [212, hoch * y], 2.8, s, { ao: 0.6, ton: t });
    for (let i = 0; i < 8; i++) umlauf(((i + 0.3 + r() * 0.4) / 8 - 0.5) * BAHN, 6, BAHN, (x) => seilbund(b, x, hoch * y, 4.6, s * 50 + i));
  }
}

/** Hintergrundmauer: Wandfelder zwischen Pfeilern, Zinnen in gleichem Abstand, alles dunkler als die Mauer davor. */
function hintergrund(nr: Nr): Ebenen {
  const hoch = HOEHE[nr][1], b = new Bau(BAHN + 28, hoch + 4, 10), s = STUFEN[nr], dunkel = 0.36, n = 3, zier = [0, 0, 0, 0, 11, 14][nr];
  if (nr === 1) palisadenbahn(b, hoch);
  else {
    const y = -hoch + zier + 25;
    zinnenkranz(b, { x0: -BAHN * 0.75, x1: BAHN * 0.75, y, stoff: { ...s, zierGlanz: s.zierGlanz * 0.6 }, seed: 80 + nr, n: 27, krag: 0, hoch: 12, zinne: 12, dunkel, zier: false });
    wand(b, { x0: -BAHN * 0.75, x1: BAHN * 0.75, oben: y, stoff: s, seed: 90 + nr, dunkel, ecken: false, dicht: 0.45 });
    b.dunkle([[-212, y], [212, y], [212, y + 7], [-212, y + 7]], 0.5, 4);
    for (let i = 0; i < n; i++) umlauf((i / n - 0.5) * BAHN, 14, BAHN, (x) => pfeiler(b, x, y, nr, s, dunkel, i));
  }
  b.jeder((k) => { b.lk[k] *= 0.8; }, 1, { x0: 0, y0: 0, w: b.w, h: b.h, d: b.a });
  return ringbild(b, BAHN);
}

/** Pfeiler der Bahn mit der Zier seiner Stufe. */
function pfeiler(b: Bau, x: number, y: number, nr: Nr, s: Stoff, dunkel: number, i: number): void {
  wand(b, { x0: x - 9, x1: x + 9, oben: y - 14, stoff: s, seed: 95 + i, anlauf: 4, dunkel: dunkel - 0.06, dicht: 0.8 });
  const kappe = stimme(s.nr > 2 ? s.zier : s.mauer, -0.35);
  b.form(kurve([[x - 11.5, y - 12, 1], [x - 11, y - 15.5, 1], [x, y - 15.5 - (nr > 2 ? 9 : 3), 1], [x + 11, y - 15.5, 1], [x + 11.5, y - 12, 1]], true, 3), { f: kappe, rund: 2.4, ao: 0.45, aoR: 3, glanz: s.zierGlanz * 0.5 });
  if (nr === 4) b.form(glied([[x, y - 22, 1.8], [x, y - 30, 1.2], [x, y - 36, 0.3]]), { f: stimme(s.zier, 0), rund: 1.4, glanz: 0.4 });
  if (nr === 5) kristall(b, { x, y: y - 22, h: 17, b: 3.2, seed: 20 + i, k: 0.5 });
}

const stand = (male: () => Ebenen, punkte?: Record<string, [number, number]>) => ({ frames: 1, fps: 1, ...(punkte ? { punkte: () => punkte } : {}), male });
const NAMEN = ['stand', 'stand.s2', 'stand.s3', 'stand.s4', 'stand.s5'] as const;

export const wehrmauer: Stueck = { id: 'gebaeude-paper/mauer', bewegungen: Object.fromEntries(NAMEN.map((n, i) => [n, stand(() => mauer((i + 1) as Nr), i === 4 ? { kristall: [0, -1.46] } : undefined)])) };
export const hintergrundmauer: Stueck = { id: 'gebaeude-paper/hintergrundmauer', ring: true, bewegungen: Object.fromEntries(NAMEN.map((n, i) => [n, stand(() => hintergrund((i + 1) as Nr))])) };
