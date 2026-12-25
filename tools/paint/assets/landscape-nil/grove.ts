// Der Palmenhain als „Waldwand“ der Welt Nil: Stämme in drei Tiefen, die oben aus dem Bild laufen, und Kronen aus hängenden Wedeln.
import { zufall, type Ebenen, type Stueck } from '../../core';
import { GEH } from '../landscape/common';
import { Tonbild } from '../landscape/toneImage';
import { reihe, type Macher } from './kit/world';
import { alsStamm, datteln, lage, palmstamm, schopf, wedel, type Stamm } from './palms';

const OBEN = -60;
const FUSS = GEH + 5;

/** Ein Stamm oder ein Paar aus einem Wurzelstock; `[Versatz am Fuß, Dicke, Versatz der Spitze]` je Stamm. */
interface Stand { seed: number; staemme: [number, number, number][] }

/** Wurzelfuß: viele dünne Wurzeln, die am Boden aus dem Stamm laufen. */
function fuss(b: Tonbild, x: number, q: Stamm): void {
  const r = zufall(q.seed + 3), y = FUSS - OBEN;
  for (let i = 0; i < q.dick * 1.6; i++) {
    const s = r() * 2 - 1, l = q.dick * (0.14 + r() * 0.3);
    b.zug([[x + s * q.dick * 0.5, y - l, 1.1], [x + s * q.dick * 0.68, y - l * 0.4, 1], [x + s * q.dick * 0.8, y + 2, 0.5]], (t) => [0.1 + r() * 0.16 + t * 0.03, 0.5 + s * 0.4, 0], 0.9);
  }
}

function stand(q: Stand): Ebenen {
  const weit = Math.ceil(Math.max(...q.staemme.map(([x, d, n]) => Math.max(Math.abs(x), Math.abs(x + n)) + d * 1.4))) + 6, b = new Tonbild(weit * 2, FUSS - OBEN + 8);
  q.staemme.forEach(([x, dick, neigung], i) => {
    const s: Stamm = { h: FUSS - OBEN, dick, neigung, seed: q.seed + i * 7 };
    palmstamm(b, weit + x, FUSS - OBEN, s, alsStamm);
    fuss(b, weit + x, s);
  });
  return { farbe: b.ebene(), fx: weit, fy: GEH - OBEN };
}

const TIEF: Stand[] = [
  { seed: 41, staemme: [[0, 13, 14]] }, { seed: 99, staemme: [[0, 10, -16]] }, { seed: 157, staemme: [[-6, 12, -26], [6, 11, 22]] }, { seed: 219, staemme: [[0, 11, -10]] }, { seed: 325, staemme: [[0, 9, 30]] },
];
const MITTE: Stand[] = [
  { seed: 118, staemme: [[0, 24, 34]] }, { seed: 300, staemme: [[-9, 21, -52], [9, 20, 30]] }, { seed: 470, staemme: [[0, 25, -26]] }, { seed: 622, staemme: [[0, 20, 58]] },
];
const VORN: Stand[] = [
  { seed: 23, staemme: [[0, 48, -40]] }, { seed: 29, staemme: [[-17, 38, -86], [17, 36, 62]] }, { seed: 31, staemme: [[0, 42, 56]] }, { seed: 37, staemme: [[22, 38, 104], [-24, 40, -96], [0, 46, 12]] }, { seed: 53, staemme: [[0, 44, -84]] },
];

/** Krone im Hain: Breite, Höhe, Köpfe als [x, y (Anteil), Wedellänge]. */
interface Dach { w: number; h: number; seed: number; koepfe: [number, number, number][]; hell: number; datteln?: boolean }
const RAND = 140;

function dach(q: Dach): Ebenen {
  const b = new Tonbild(q.w + RAND * 2, q.h + RAND * 2), r = zufall(q.seed), dicht = q.w > 355 ? 5.4 : 5;
  q.koepfe.forEach(([u, v, l], i) => {
    const x = RAND + u * q.w, y = RAND + v * q.h;
    schopf(b, x, y, l, 11, q.seed + i * 17, { fall: 0.092, dicht, hell: q.hell, weit: 2.45 });
    if (q.datteln) datteln(b, x, y, l * 0.12, q.seed + i);
    for (let k = 0; k < 5; k++) wedel(b, { x, y: y + 4, win: Math.PI / 2 + (r() - 0.5) * 2, l: l * (0.5 + r() * 0.24), hell: q.hell - 0.03, fall: 0.02, dicht }, r);
  });
  return { farbe: b.ebene(), fx: b.w / 2, fy: b.h / 2 };
}

const KRONEN: Dach[] = [
  { w: 390, h: 320, seed: 221, hell: 0.02, koepfe: [[0.22, 0.3, 215], [0.76, 0.22, 225], [0.5, 0.44, 235]], datteln: true }, { w: 370, h: 330, seed: 232, hell: 0, koepfe: [[0.7, 0.34, 230], [0.3, 0.42, 225]], datteln: true },
  { w: 420, h: 300, seed: 223, hell: 0.03, koepfe: [[0.16, 0.36, 205], [0.84, 0.38, 210], [0.5, 0.24, 230], [0.44, 0.52, 200]] }, { w: 360, h: 330, seed: 224, hell: 0, koepfe: [[0.5, 0.36, 250], [0.2, 0.2, 200]], datteln: true },
  { w: 400, h: 340, seed: 225, hell: 0.02, koepfe: [[0.28, 0.24, 220], [0.72, 0.42, 235], [0.4, 0.52, 210]], datteln: true }, { w: 350, h: 310, seed: 236, hell: 0, koepfe: [[0.34, 0.3, 215], [0.72, 0.26, 215]] },
];
const KRONEN_TIEF: Dach[] = [
  { w: 330, h: 230, seed: 201, hell: -0.02, koepfe: [[0.25, 0.4, 150], [0.72, 0.3, 160]] }, { w: 300, h: 245, seed: 202, hell: -0.02, koepfe: [[0.5, 0.36, 180]] },
  { w: 350, h: 220, seed: 203, hell: -0.02, koepfe: [[0.18, 0.34, 145], [0.52, 0.5, 150], [0.84, 0.3, 145]] },
];

/** Höhe, bis zu der ein Stamm reicht; für Tests. */
export const spitze = (s: Stamm) => lage(s, 1);

export const hain = (ruhend: Macher): Stueck[] => [
  ...reihe(ruhend, 'stamm-tief', TIEF, stand), ...reihe(ruhend, 'stamm-mitte', MITTE, stand), ...reihe(ruhend, 'stamm-vorn', VORN, stand),
  ...reihe(ruhend, 'krone', KRONEN, dach), ...reihe(ruhend, 'krone-tief', KRONEN_TIEF, dach),
];
