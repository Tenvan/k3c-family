// Statt Bäumen: genietete Eisenpfeiler in drei Tiefen und Gitterträger, Art „körper“ (Farbe und Normalen, das Licht rechnet das Spiel).
import { type Ebenen, type Stueck } from '../../core';
import { familie, GEH, HALB, OBEN, STOFF } from './common';
import { gitter, pfeiler, type Pfeilerform } from './iron';
import { fleckig, quader } from './masonry';
import { Blech } from './sheet';
import { alsKoerper } from './strokes';

/** Ein Pfeiler: Breite, Seed, Lage der Kopfplatte (0 = keine), Form. */
interface Mass { br: number; seed: number; platte: number; form?: Pfeilerform }

/** Pfeiler von der Decke bis zum Weg; in der geteilten Ansicht schneidet die Zelle ihn oben ab. */
const male = (S: number, fuss = GEH + 8) => (q: Mass): Ebenen => {
  const rand = q.br * 0.9 + 6, b = new Blech({ x: -rand, y: OBEN, w: rand * 2, h: fuss - OBEN + 6, S });
  pfeiler(b, 0, q.br, [fuss, OBEN - 20], q.seed, q.form);
  if (q.platte) b.form(quader(-q.br * 0.58, q.platte, q.br * 0.58, q.platte + 28, q.seed, 5), { f: fleckig(STOFF.stein, STOFF.steinD, 0.6, q.seed), rund: 7, ao: 0.6, win: 0 });
  return alsKoerper(b, [0, GEH], { l: 9, b: 2.4, abstand: 4.2, rau: 0.45, seed: q.seed });
};

const VORN: Mass[] = [{ br: 168, seed: 69, platte: 62, form: { wappen: 0 } }, { br: 146, seed: 175, platte: 0, form: { band: 190 } }, { br: 132, seed: 321, platte: 118 }];
const MITTE: Mass[] = [{ br: 108, seed: 551, platte: 58 }, { br: 92, seed: 1861, platte: 0, form: { band: 128 } }];
const TIEF: Mass[] = [{ br: 74, seed: 27, platte: 96, form: { niet: true } }, { br: 62, seed: 38, platte: 0, form: { niet: false } }, { br: 84, seed: 44, platte: 150, form: { band: 110, niet: true } }];

/** Gitterträger aus Winkeleisen mit fehlenden Streben. */
function mast([br, seed]: readonly [number, number]): Ebenen {
  const rand = br * 1.1 + 6, b = new Blech({ x: -rand, y: OBEN, w: rand * 2, h: GEH - OBEN + 6 });
  gitter(b, 0, br, [GEH - 6, OBEN - 20], seed);
  return alsKoerper(b, [0, GEH], { l: 6, b: 1.5, abstand: 3, rau: 0.45, seed });
}

export const saeulen: Stueck[] = [
  ...familie('pfeiler-vorn', VORN, male(1)), ...familie('pfeiler-mitte', MITTE, male(1)), ...familie('pfeiler-tief', TIEF, male(0.5), { masstab: HALB }), ...familie('mast', [[46, 5], [58, 9]] as const, mast),
];
