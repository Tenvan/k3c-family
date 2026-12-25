// Burg der Welt Sengoku: weißer Hauptturm mit gestaffelten Dächern auf hohem Steinwall, zwei Ecktürme, Schildmauer und ein großes Torhaus.
// Maße, Fußpunkt und Merkpunkte wie `stronghold/castle.ts`, damit sie den Platz der Waldburg einnimmt.
import { glied, kurve, MASSSTAB, type Ebenen, type Stueck } from '../../core';
import { druse } from '../shared/build/crystals';
import { fussgras } from '../shared/build/greenery';
import { DUNKEL, HOLZ, HOLZ_FRISCH, KRISTALLLICHT, stimme } from '../shared/build/materials';
import { tuer } from '../shared/build/openings';
import { Bau } from '../shared/build/sheet';
import { balken } from '../shared/build/timber';
import { huettenhof } from './courtyard';
import { karpfen, lampion, standarte } from './goods';
import { dach, fachwand, giebel, papier, schildmauer, steinwall } from './parts';
import { ART } from './stuffs';

type Steinnr = 2 | 3 | 4 | 5;
/** Höhe und Breite wie die Waldburg; Oberkanten von Schildmauer, Torhaus und Ecktürmen, First des Hauptturms und Zahl seiner Geschosse. */
interface Plan { hoch: number; breit: number; mauer: number; tor: number; ecke: number; first: number; n: number }
const PLAN: Record<Steinnr, Plan> = {
  2: { hoch: 500, breit: 640, mauer: -146, tor: -206, ecke: -196, first: -452, n: 3 }, 3: { hoch: 540, breit: 650, mauer: -154, tor: -218, ecke: -212, first: -490, n: 3 },
  4: { hoch: 572, breit: 664, mauer: -160, tor: -226, ecke: -226, first: -522, n: 4 }, 5: { hoch: 602, breit: 680, mauer: -166, tor: -236, ecke: -238, first: -548, n: 4 },
};

/** Hauptturm: jedes Geschoss schmaler als das darunter, Giebel im Wechsel, oben ein Umgang mit rotem Geländer. */
function hauptturm(b: Bau, nr: Steinnr, p: Plan): void {
  const fuss = p.mauer - 46, stock = (fuss - p.first) / (p.n + 0.42), { stoff, stein, holz } = ART[nr];
  steinwall(b, { x0: -146, x1: 146, oben: fuss, unten: -80, anlauf: 34, ton: stein, seed: 20 + nr, lage: 15, moos: stoff.moosig });
  const breit = (i: number) => 134 - (i * 78) / (p.n - 1);
  for (let i = p.n - 1; i >= 0; i--) {
    const y = fuss - i * stock, w = breit(i), oben = y - stock * 0.62, letzt = i === p.n - 1, n = Math.max(3, Math.round(w / 19));
    fachwand(b, nr, { x0: -w, x1: w, oben, unten: y + 1, n, seed: 30 + i, bretter: stock * (nr === 4 ? 0.3 : nr === 5 ? 0.09 : 0.14), dick: 2.4 });
    for (let k = 0; k < n; k++) { const x = -w + (w * 2 * (k + 0.5)) / n; papier(b, nr, x, y - stock * 0.24, Math.min(8, w / n - 6), stock * 0.24, letzt ? 1.2 : 0.9); }
    if (letzt) umgang(b, nr, w + 13, y - 1);
    dach(b, nr, letzt ? { x: 0, y: oben + 2, h: oben + 2 - p.first, first: 46, traufe: w + 37, wand: w, seed: 40 + i, ecke: 13 } : { x: 0, y: oben + 2, h: stock * 0.44, first: breit(i + 1) + 5, traufe: w + 34, wand: w, seed: 40 + i, ecke: 12 });
    if (!letzt) dachgiebel(b, nr, i, oben, stock);
  }
  for (const q of [-1, 1] as const) if (nr > 2) karpfen(b, q * 50, p.first - 1, nr === 5 ? 1.15 : 1.05, q);
  b.licht(0, p.first + stock * 0.9, 120, 0.4);
  balken(b, [-150, fuss + 1], [150, fuss + 1], 3, 58, { ton: holz });
}

/** Giebel im Wechsel: unten ein Paar, darüber der gewölbte Prunkgiebel. */
function dachgiebel(b: Bau, nr: Steinnr, i: number, oben: number, stock: number): void {
  if (i === 1) return giebel(b, 0, oben - 2, 46, stock * 0.5, nr, 55, true);
  for (const q of i ? [0] : [-1, 1]) giebel(b, q * 62, oben - 1, i ? 40 : 38, stock * 0.52, nr, 50 + i + q);
}

/** Umgang mit Geländer um das oberste Geschoss. */
function umgang(b: Bau, nr: Steinnr, w: number, y: number): void {
  const { holz, stoff } = ART[nr];
  b.form([[-w, y], [-w + 3, y - 3], [w - 3, y - 3], [w, y]], { f: stimme(holz, 0.3), rund: 1.5, ao: 0.6, aoR: 4 });
  for (const v of [-7, -14]) balken(b, [-w, y + v], [w, y + v], 1.4, 60 + v, { ton: holz });
  for (let i = 0; i <= 10; i++) { const x = -w + (2 * w * i) / 10; balken(b, [x, y], [x, y - 16], 1.5, 70 + i, { ton: holz }); if (nr > 2) b.strich([[x - 1.6, y - 16.5, 1.5], [x + 1.6, y - 16.5, 1.5]], stimme(stoff.zier, 0.3), { glanz: 0.6 }); }
}

/** Steinwall mit weißer Schildmauer zwischen Torhaus und Eckturm. */
function mauerzug(b: Bau, nr: Steinnr, p: Plan, q: 1 | -1): void {
  const { stein, stoff } = ART[nr], x0 = q > 0 ? 108 : -276, x1 = q > 0 ? 276 : -108, fuss = p.mauer + 54;
  steinwall(b, { x0, x1, oben: fuss, anlauf: 6, ton: stein, seed: 80 + q, lage: 15, moos: stoff.moosig });
  schildmauer(b, nr, x0, x1, fuss, 44, 84 + q);
}

/** Zweigeschossiger Eckturm auf ausschwingendem Sockel. */
function eckturm(b: Bau, nr: Steinnr, p: Plan, q: 1 | -1): void {
  const { stein, stoff } = ART[nr], x = q * 276, fuss = -104, h = fuss - p.ecke;
  steinwall(b, { x0: x - 37, x1: x + 37, oben: fuss, anlauf: 13, ton: stein, seed: 90 + q, lage: 15, moos: stoff.moosig });
  fachwand(b, nr, { x0: x - 25, x1: x + 25, oben: p.ecke, unten: p.ecke + h * 0.5, n: 4, seed: 92 + q, dick: 2.2 });
  for (const u of [-12.5, 12.5]) papier(b, nr, x + u, p.ecke + h * 0.36, 7, h * 0.2);
  dach(b, nr, { x, y: p.ecke + 2, h: 38, first: 17, traufe: 46, wand: 25, seed: 94 + q });
  fachwand(b, nr, { x0: x - 34, x1: x + 34, oben: fuss - h * 0.4, unten: fuss + 1, n: 4, seed: 96 + q, bretter: h * 0.13, dick: 2.4 });
  for (const u of [-17, 17]) papier(b, nr, x + u, fuss - h * 0.17, 8, h * 0.15);
  dach(b, nr, { x, y: fuss - h * 0.4 + 2, h: h * 0.17, first: 29, traufe: 51, wand: 34, seed: 98 + q });
}

/** Torhaus: Steinpfeiler, beschlagene Flügel, darüber ein breites Fachwerkgeschoss mit Prunkgiebel. */
function torhaus(b: Bau, nr: Steinnr, p: Plan): void {
  const { stein, stoff, holz } = ART[nr], sturz = -152;
  b.form([[-52, 4], [-52, sturz], [52, sturz], [52, 4]], { f: DUNKEL, rund: 5, lk: 0.3, ao: 0.4, aoR: 6 });
  b.leuchte((x, y) => { const v = 0.4 * Math.exp(-((x / 34) ** 2) - ((y + 52) / 56) ** 2); return [v, v * 0.6, v * 0.27]; });
  for (const q of [-1, 1]) {
    tuer(b, { x: q * 38, y: 3, w: 7, h: 142, art: 'eckig', stoff: { ...stoff, zier: stoff.zierGlanz ? stoff.zier : ART[3].stoff.zier, zierGlanz: 0.5 }, seed: 100 + q, rahmen: holz, holz: nr === 4 ? HOLZ : HOLZ_FRISCH });
    steinwall(b, { x0: q > 0 ? 48 : -112, x1: q > 0 ? 112 : -48, oben: sturz + 6, anlauf: 7, ton: stein, seed: 102 + q, lage: 16, moos: stoff.moosig });
    for (const x of [48, 60]) balken(b, [q * x, 4], [q * x, sturz], 4.4, 104 + x + q, { ton: holz });
  }
  balken(b, [-122, sturz], [122, sturz], 6, 107, { ton: holz, ao: 0.7 });
  for (let x = -108; x <= 108; x += 18) balken(b, [x, sturz - 7], [x, sturz + 7], 2.6, 108 + x, { ton: nr > 2 ? ART[nr].holz : HOLZ_FRISCH });
  fachwand(b, nr, { x0: -112, x1: 112, oben: p.tor, unten: sturz - 7, n: 5, seed: 110, bretter: 12 });
  for (let i = 0; i < 5; i++) papier(b, nr, -89.6 + i * 44.8, sturz - 25, 14, (sturz - p.tor) * 0.36);
  dach(b, nr, { x: 0, y: p.tor + 2, h: 42, first: 104, traufe: 146, wand: 112, seed: 112, ecke: 13 });
  giebel(b, 0, p.tor + 1, 52, 38, nr, 114, nr > 3);
  if (nr > 2) for (const q of [-1, 1]) lampion(b, q * 72, sturz + 34, undefined, 1.9, 70, 0.5);
  b.licht(0, -64, 120, 0.5);
}

/** Fahnen vor der Mauer, auf der letzten Stufe Kristalle am Fuß und am First. */
function schmuck(b: Bau, nr: Steinnr): void {
  for (const x of [-226, -190, -152, 146, 184, 220]) standarte(b, x, 3, 128 + (Math.abs(x) % 5) * 3, 76, 9, Math.abs(x));
  if (nr !== 5) return;
  b.form(glied([[52, -546, 5], [52, -552, 6.4]]), { f: stimme(ART[5].stoff.zier, 0.1), rund: 3, glanz: 0.8, ao: 0.4, aoR: 3 });
  druse(b, 52, -549, 9, 34, 5, 5, 1.2);
  b.licht(52, -571, 90, 0.8, 'kristall', [0.4, 0.85, 1]);
  for (const [x, h, n] of [[-206, 34, 5], [204, 30, 5], [-326, 24, 4], [326, 26, 4]] as const) druse(b, x, 5, h * 0.42, h, n, Math.abs(x), 0.9);
  b.licht(-206, -14, 50, 0.4, undefined, KRISTALLLICHT).licht(204, -14, 50, 0.4, undefined, KRISTALLLICHT);
}

function burg(nr: Steinnr): Ebenen {
  const p = PLAN[nr], b = new Bau(p.breit + 16, p.hoch + 6, 10);
  hauptturm(b, nr, p);
  for (const q of [-1, 1] as const) mauerzug(b, nr, p, q);
  for (const q of [-1, 1] as const) eckturm(b, nr, p, q);
  torhaus(b, nr, p);
  schmuck(b, nr);
  // Feldsteine am Weg
  for (const q of [-1, 1]) b.form(kurve([[q * 60 - 9, 5], [q * 60 - 6, -5], [q * 60 + 5, -6], [q * 60 + 10, 5]], true, 5), { f: stimme(ART[nr].stein, 0.2), rund: 5, ao: 0.6, aoR: 4 });
  fussgras(b, -326, -56, 110, 3);
  fussgras(b, 56, 326, 110, 4);
  return b.fertig();
}

const einmal = (male: () => Ebenen, punkte?: Record<string, [number, number]>) => ({ frames: 1, fps: 1, ...(punkte ? { punkte: () => punkte } : {}), male });
const TOR: [number, number] = [0, -45 / MASSSTAB];

export const burgen: Stueck = {
  id: 'gebaeude-sengoku/burg',
  bewegungen: {
    stand: einmal(huettenhof), 'stand.s2': einmal(() => burg(2), { tor: TOR }), 'stand.s3': einmal(() => burg(3), { tor: TOR }), 'stand.s4': einmal(() => burg(4), { tor: TOR }),
    'stand.s5': einmal(() => burg(5), { tor: TOR, kristall: [52 / MASSSTAB, -571 / MASSSTAB] }),
  },
};
