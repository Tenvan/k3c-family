// Orte der Mine, je Chunk-Art einer: Förderschacht mit Korb, Gleisstrecke mit Prellbock und Loren, Kupferbrocken (die Erzwand steht in oreWall.ts).
// Alles liegt hinter den Figuren und bleibt schmal, damit Bauplätze und Rohstoffe daneben Platz haben.
import { fbm, hash2, reihe, zufall, type Ebenen, type Stueck } from '../../core';
import { Bau } from '../shared/build/sheet';
import { EISEN, familie, HOLZ, ruhend } from './common';
import { laterne } from './lantern';
import { lore } from './railway';
import { brocken, halde, rubble } from './rubble';
import { balken, kette, leiter, reif, seil } from './timber';

const kreis = (x: number, y: number, r: number, n = 20): [number, number][] => Array.from({ length: n }, (_v, i) => [x + Math.cos((i / n) * 6.2832) * r, y + Math.sin((i / n) * 6.2832) * r]);

/** Flamme am Förderkorb ab Fußpunkt; Schein und Lampe in den Daten stehen dort. */
const KORB = { x: 0, y: -104 } as const;

/** Förderschacht: vier Pfosten über der Grube, Seilscheibe im Dach, Korb am Seil und die gemauerte Brüstung. */
function schacht(): Ebenen {
  const b = new Bau(330, 390, 16, 2), dach = -318;
  // Schwärze der Grube hinter der Brüstung und die hinteren Hölzer
  b.form([[-96, 4], [-92, -30], [92, -30], [96, 4]], { f: (x, y) => [0.035 + 0.03 * fbm(x / 20, y / 40, 3, 5), 0.03, 0.026], rund: 3, lk: 0.25 });
  for (const e of [-1, 1]) balken(b, [e * 78, 0], [e * 72, dach], 9, { seed: 804 + e, lk: 0.55 });
  leiter(b, [58, 0], [56, dach + 60], 11, 2.6, { seed: 812, lk: 0.6 });
  // Korb
  for (const e of [-1, 1]) balken(b, [e * 40, -22], [e * 40, -164], 4.4, { seed: 820 + e, farben: EISEN });
  balken(b, [-46, -164], [46, -164], 5.4, { seed: 824 });
  balken(b, [-48, -22], [48, -22], 6, { seed: 825 });
  for (const y of [-48, -66]) balken(b, [-40, y], [40, y], 2.8, { seed: 826 - y, farben: EISEN });
  for (const e of [-1, 1]) seil(b, [e * 40, -166], [0, -206], 0, 1.7);
  kette(b, KORB.x, -162, KORB.y - 24, 5, 6);
  laterne(b, KORB.x, KORB.y, 1.15);
  seil(b, [-2, -206], [-2, dach - 26], 0, 2.6);
  // Vordere Pfosten, Dachbalken, Streben, Seilscheibe
  for (const e of [-1, 1]) {
    balken(b, [e * 116, 6], [e * 100, dach + 4], 15, { seed: 830 + e, rund: 0.5 });
    balken(b, [e * 108, dach + 108], [e * 44, dach + 10], 8, { seed: 833 + e });
    reif(b, [e * 101.5, dach + 30], 15, 836 + e, Math.PI / 2, 5);
    reif(b, [e * 113, -52], 15, 839 + e, Math.PI / 2, 5);
  }
  balken(b, [-140, dach], [142, dach + 2], 15, { seed: 842, rund: 0.35 });
  b.form(kreis(0, dach - 24, 34, 30), { f: EISEN[1], rund: 5, ao: 0.4, aoR: 6, glanz: 0.5 }).form(kreis(0, dach - 24, 25, 26), { f: [0.07, 0.055, 0.045], rund: 2, ao: 0 });
  for (let k = 0; k < 3; k++) balken(b, [Math.cos(k * 1.047 + 0.3) * 28, dach - 24 + Math.sin(k * 1.047 + 0.3) * 28], [-Math.cos(k * 1.047 + 0.3) * 28, dach - 24 - Math.sin(k * 1.047 + 0.3) * 28], 3, { seed: 845 + k, farben: EISEN });
  b.form(kreis(0, dach - 24, 7), { f: EISEN[3], rund: 4, ao: 0.6, aoR: 4, glanz: 0.8 });
  for (const e of [-1, 1]) balken(b, [e * 46, dach - 4], [e * 4, dach - 34], 6, { seed: 850 + e });
  // Brüstung
  for (const [y, s] of [[-30, 860], [-12, 861]] as const) balken(b, [-130, y], [130, y + 1], 8.4, { seed: s, rund: 0.35 });
  for (const x of [-126, -44, 40, 126]) balken(b, [x, 8], [x + 1, -46], 7, { seed: 870 + x, rund: 0.5 });
  rubble(b, -128, 60, 16, 880);
  rubble(b, 130, 56, 14, 900);
  return b.fertig();
}

/** Länge einer Gleiskachel (10 Units) und Lage der beiden Schienen über und unter der Gehlinie. */
const KACHEL = 453, HINTEN = -16, VORN = 6;

/** Schwellen und zwei Schienen; `von`, `bis` in Punkten. Muster und Zufall laufen mit der Kachel um. */
function strecke(b: Bau, von: number, bis: number): void {
  const n = 18, takt = KACHEL / n;
  for (let i = Math.floor(von / takt); i <= Math.ceil(bis / takt); i++) {
    const s = 700 + (((i % n) + n) % n), x = (i + 0.5) * takt + (hash2(s, 1) - 0.5) * 4, d = (hash2(s, 2) - 0.5) * 3;
    if (x < von || x > bis) continue;
    b.form([[x - 3 + d, HINTEN - 4], [x + 5 + d, HINTEN - 4], [x + 7, VORN + 5], [x - 5, VORN + 5]], { f: (X, Y) => reihe(HOLZ, 0.3 + (hash2(s, 3) - 0.5) * 0.24 + (fbm((X - i * takt) / 2, Y / 16 + s, 3, s) - 0.5) * 0.7), rund: 2, ao: 0.5, aoR: 4 });
  }
  for (const [y, d] of [[HINTEN, 1.7], [VORN, 2.5]] as const) {
    b.form([[von, y - d], [bis, y - d], [bis, y + d], [von, y + d]], { f: (X, Y) => reihe(EISEN, Y < y - d * 0.3 ? 0.8 : 0.3 + 0.25 * hash2(Math.floor((((X % KACHEL) + KACHEL) % KACHEL) / 3), 4)), rund: d * 0.7, ao: 0.6, aoR: 4, glanz: 0.6 });
  }
}

function gleis(): Ebenen {
  const b = new Bau(KACHEL + 40, 34, 14);
  strecke(b, -KACHEL / 2 - 20, KACHEL / 2 + 20);
  return zuschnitt(b.fertig(), KACHEL);
}

/** Schneidet die Ränder der Kachel ab, damit sie Kante an Kante passt. Die Kachel ist um ihre Mitte gemalt. */
function zuschnitt(e: Ebenen, breit: number): Ebenen {
  const x0 = Math.round(e.fx - breit / 2), schnitt = (q: Ebenen['farbe']) => {
    const z = new (q.constructor as new (w: number, h: number) => Ebenen['farbe'])(breit, q.h);
    for (let y = 0; y < q.h; y++) z.d.set(q.d.subarray((y * q.w + x0) * 4, (y * q.w + x0 + breit) * 4), y * breit * 4);
    return z;
  };
  return { farbe: schnitt(e.farbe), normal: e.normal && schnitt(e.normal), glut: e.glut && schnitt(e.glut), fx: 0, fy: e.fy };
}

/** Prellbock am linken Ende der Strecke; der Fußpunkt ist die Kante, die Gleise schließen rechts an. */
function gleisende(): Ebenen {
  const b = new Bau(190, 74, 16);
  strecke(b, -40, 12);
  for (const [y, k] of [[HINTEN, 0.85], [VORN, 1]] as const) {
    balken(b, [-6, y + 2], [-40, y - 46 * k], 5.4 * k, { seed: 740 + y, lk: k });
    balken(b, [-66, y + 4], [-38, y - 44 * k], 4.6 * k, { seed: 742 + y, lk: k });
  }
  balken(b, [-46, -46], [-32, -34], 9, { seed: 744, rund: 0.4 });
  reif(b, [-39, -40], 9, 745, 0.7, 3);
  rubble(b, -58, 34, 14, 747);
  return b.fertig();
}

const LOREN = [{ s: 1.25, seed: 760, erz: true }, { s: 1.25, seed: 790, erz: false }] as const;
/** Lore auf der Strecke; die Räder stehen auf der hinteren Schiene. */
const wagen = (q: (typeof LOREN)[number]): Ebenen => {
  const b = new Bau(130, 112, 12);
  lore(b, 0, 2, q.s, q.seed);
  if (!q.erz) laterne(b, 46, -34, 0.9);
  return b.fertig();
};

/** Einzelne Kupferbrocken am Fuß der Erzwand, volle Farbe. */
const erz = (seed: number): Ebenen => {
  const b = new Bau(150, 44, 14), r = zufall(seed);
  halde(b, 0, 7, 50, 22, 26, 8, seed, 0.8);
  for (let i = 0; i < 5; i++) brocken(b, (r() * 2 - 1) * 64, 6, 3 + r() * 4, seed + 50 + i, true);
  return b.fertig();
};

export const orte: Stueck[] = [
  ruhend('foerderschacht', schacht), ruhend('gleis', gleis, { ring: true }), ruhend('gleis-ende', gleisende), ...familie('lore', LOREN, wagen),
  ...familie('erzhaufen', [961, 984], erz),
];
