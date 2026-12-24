// Die Burg in vier steinernen Stufen, von Mal zu Mal höher und reicher; Tor, Torhaus und Wehrgang stehen in jeder Stufe am selben Platz.
// Darauf bauen `burg-ausbau` (Banner, Torfackeln, Wehrtürmchen) und das Gerüst auf.
import { type Ebenen, type Stueck } from '../../core';
import { zinnenkranz } from '../shared/build/battlements';
import { wimpel } from '../shared/build/cloth';
import { druse } from '../shared/build/crystals';
import { efeu, fussgras } from '../shared/build/greenery';
import { wand } from '../shared/build/masonry';
import { stimme, STUFEN, type Stoff } from '../shared/build/materials';
import { decke, first, flaeche } from '../shared/build/roofs';
import { Bau } from '../shared/build/sheet';
import { burgturm, kurtine, loch, palas, torhaus, type Burgturm } from './castleParts';
import { reif } from './towers';

/** Feste Maße der Front, für Ausbau und Gerüst. */
export const FRONT = { torhaus: 92, torkranz: -226, mauerkranz: -172, ecke: 282 };

type Nr = 2 | 3 | 4 | 5;

/** Was eine Stufe ausmacht: Höhen über dem Boden, Halbmesser der Ecktürme und welche Türme dazukommen. */
interface Plan {
  hoch: number; breit: number;
  ecken: [Partial<Burgturm>, Partial<Burgturm>];
  bergfried: { kranz: number; first: number };
  /** Schlanker Treppenturm, der höchste Punkt. */
  spitze: { kranz: number; dach: number; kristall?: number };
  neben: Partial<Burgturm>[];
}

const PLAENE: Record<Nr, Plan> = {
  2: { hoch: 500, breit: 640, ecken: [{ kranz: -262, halb: 42, fahne: 62 }, { kranz: -232, halb: 40, fahne: 52 }], bergfried: { kranz: -336, first: -404 }, spitze: { kranz: -398, dach: 82 }, neben: [] },
  3: { hoch: 540, breit: 650, ecken: [{ kranz: -274, halb: 43, dach: 92 }, { kranz: -246, halb: 41, dach: 86 }], bergfried: { kranz: -350, first: -424 }, spitze: { kranz: -424, dach: 96 }, neben: [{ x: -196, halb: 23, kranz: -296, dach: 74, ueber: true }] },
  4: { hoch: 572, breit: 664, ecken: [{ kranz: -288, halb: 46, dach: 104 }, { kranz: -262, halb: 44, dach: 98 }], bergfried: { kranz: -366, first: -446 }, spitze: { kranz: -444, dach: 108 }, neben: [{ x: -196, halb: 25, kranz: -322, dach: 84, ueber: true }, { x: 186, halb: 24, kranz: -300, dach: 80, ueber: true }] },
  5: { hoch: 602, breit: 680, ecken: [{ kranz: -298, halb: 48, dach: 104, kristall: 38 }, { kranz: -272, halb: 46, dach: 98, kristall: 34 }], bergfried: { kranz: -376, first: -452 }, spitze: { kranz: -450, dach: 100, kristall: 54 }, neben: [{ x: -192, halb: 26, kranz: -334, dach: 84, ueber: true, kristall: 26 }, { x: 188, halb: 25, kranz: -312, dach: 80, ueber: true, kristall: 24 }] },
};

/** Bergfried hinter dem Torhaus mit Walmdach zwischen den Zinnen, daneben der Treppenturm; er steckt drei Punkte tief in der Wand, sonst scheint der Himmel durch die Fuge. */
function kern(b: Bau, s: Stoff, p: Plan): void {
  const { kranz, first: f } = p.bergfried, x0 = -86, x1 = 26;
  burgturm(b, { x: 50, halb: 27, stoff: s, seed: 104, ueber: true, ...p.spitze, fenster: [{ x: 2, y: p.spitze.kranz + 44, w: 4.5, h: 20 }, { x: -4, y: p.spitze.kranz + 104, art: 'scharte' }] });
  wand(b, { x0, x1, oben: kranz, unten: -190, stoff: s, seed: 101, dicht: 0.45 });
  b.dunkle([[x0, kranz], [x1, kranz], [x1, kranz + 12], [x0, kranz + 12]], 0.4, 6);
  for (const [i, x] of [-62, -30, 2].entries()) loch(b, s, { x, y: kranz + 58, w: 7, h: 31, dunkel: s.nr === 2 && i === 2 });
  const d = flaeche([x0 + 34, f], [x1 - 34, f], [x1 - 5, kranz - 12], [x0 + 5, kranz - 12]);
  decke(b, d, s, 102);
  first(b, d, s);
  wimpel(b, { x: x0 + 34, y: f + 2, h: 46, l: 32, seed: 105 });
  zinnenkranz(b, { x0: x0 - 7, x1: x1 + 7, y: kranz, stoff: s, seed: 103, n: 5, schaft: 56, krag: 12 });
}

/** Türme und Wohnhäuser im Hof; die Häuser reichen auf beiden Seiten hinter ihre Nachbarn. */
function hof(b: Bau, s: Stoff, p: Plan): void {
  for (const [i, t] of p.neben.entries()) burgturm(b, { x: 0, halb: 24, kranz: -300, stoff: s, seed: 150 + i * 7, dunkel: 0.06, fenster: [{ x: 0, y: (t.kranz ?? 0) + 46, w: 4.5, h: 19 }], ...t });
  palas(b, { x0: -248, x1: -80, traufe: -226 - s.nr * 3, first: -282 - s.nr * 5, stoff: s, seed: 110, fenster: 3 });
  palas(b, { x0: 84, x1: 250, traufe: -214 - s.nr * 3, first: -262 - s.nr * 5, stoff: s, seed: 116, fenster: 3, schorn: true });
}

function front(b: Bau, s: Stoff, p: Plan): void {
  const { torhaus: t, torkranz, mauerkranz, ecke } = FRONT;
  kurtine(b, { x0: -262, x1: -t + 4, kranz: mauerkranz, stoff: s, seed: 120, n: 7 });
  kurtine(b, { x0: t - 4, x1: 262, kranz: mauerkranz, stoff: s, seed: 124, n: 7 });
  for (const [i, e] of p.ecken.entries()) {
    const q = i ? 1 : -1, kranz = e.kranz ?? -260;
    burgturm(b, { x: q * ecke, halb: 42, kranz, stoff: s, seed: 160 + i * 9, anlauf: 9, fenster: [{ x: q * -4, y: kranz + 60, w: 6, h: 26 }, { x: q * 6, y: kranz + 128, art: 'scharte' }], ...e });
    if (s.nr > 2) reif(b, q * ecke, kranz + 74, e.halb ?? 42, s, 2.4);
  }
  torhaus(b, s, torkranz, t);
  if (s.nr > 3) for (const y of [-58, -112]) for (const q of [-1, 1]) b.strich([[q * 60, y, 2], [q * (t + 1), y, 2]], stimme(s.zier, 0), { glanz: s.zierGlanz, ao: 0.4, aoR: 2 });
}

function burg(nr: Nr): Ebenen {
  const p = PLAENE[nr], s = STUFEN[nr], b = new Bau(p.breit + 16, p.hoch + 6, 10);
  kern(b, s, p);
  hof(b, s, p);
  front(b, s, p);
  if (nr === 2) efeu(b, { x: -248, y: 2, hoch: 150, breit: 60, zug: 30, n: 340, seed: 21 });
  if (nr < 4) efeu(b, { x: 214, y: 2, hoch: 110, breit: 44, zug: -16, n: 210, seed: 27 });
  if (nr === 5) for (const [x, w, h, n] of [[-226, 20, 58, 6], [232, 16, 44, 5], [-112, 11, 30, 4], [116, 11, 28, 4]] as const) {
    druse(b, x, 5, w, h, n, 200 + x);
    b.licht(x, -h * 0.4, h * 1.6, 0.5, undefined, [0.4, 0.85, 1]);
  }
  fussgras(b, -p.breit / 2 + 10, -58, 90, 5);
  fussgras(b, 58, p.breit / 2 - 10, 90, 6);
  return b.fertig();
}

const stand = (nr: Nr) => ({ frames: 1, fps: 1, punkte: () => ({ tor: [0, -1] as [number, number], ...(nr === 5 ? { kristall: [1.15, -12.6] as [number, number] } : {}) }), male: () => burg(nr) });

export const burgen: Stueck = { id: 'gebaeude-paper/burg', bewegungen: { 'stand.s2': stand(2), 'stand.s3': stand(3), 'stand.s4': stand(4), 'stand.s5': stand(5) } };
