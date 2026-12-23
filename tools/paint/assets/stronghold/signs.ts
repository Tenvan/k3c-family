// Bauschilder am Pfahl, 54 Punkte hoch: Haus für Siedlung, Schild mit Schwert für Wehr, Stufen für die Treppe. Ohne Buchstaben lesbar.
// Die Zeichen sind hell eingelegt und dunkel gerandet, damit sie auch in Spielgröße stehen.
import { glied, hex, kurve, type Ebenen, type Pt, type RGB, type Stueck } from '../../core';
import { fussgras } from '../shared/build/greenery';
import { HOLZ, HOLZ_FRISCH, stimme } from '../shared/build/materials';
import { Bau } from '../shared/build/sheet';
import { balken, seilbund } from '../shared/build/timber';

const HELL: RGB = hex('#f0dcae');
const RAND: RGB = hex('#2a1a12');

/** Vergrößerung der Zeichen um die Mitte des Bretts. */
const GROSS = 1.2;
const MITTE = -40;
const ort = (x: number, y: number): [number, number] => [x * GROSS, MITTE + (y + 39) * GROSS];

/** Zeichen mit dunklem Rand: erst dicker Umriss, dann die helle Form. */
function zeichen(b: Bau, p: Pt[], f: RGB = HELL): void {
  const zug = kurve(p.map(([x, y, e]): Pt => [x * GROSS, MITTE + (y + 39) * GROSS, e]), true, 3);
  b.form(glied([...zug, zug[0], zug[1]].map(([x, y]) => [x, y, 1.1]), 1), { f: RAND, rund: 1, ao: 0 });
  b.form(zug, { f, rund: 1.4, ao: 0 });
}

const ZEICHEN: Record<string, { grund: RGB; male: (b: Bau) => void }> = {
  siedlung: {
    grund: hex('#7a5a36'),
    male: (b) => {
      zeichen(b, [[-8, -31, 1], [8, -31, 1], [8, -39, 1], [-8, -39, 1]]);
      zeichen(b, [[-11.5, -38.5, 1], [0, -48, 1], [11.5, -38.5, 1]], hex('#e08a4a'));
      b.form([ort(-2.4, -31), ort(-2.4, -36.5), ort(2.4, -36.5), ort(2.4, -31)], { f: RAND, rund: 0.8, ao: 0 });
    },
  },
  wehr: {
    grund: hex('#5a3a34'),
    male: (b) => {
      zeichen(b, [[-8, -47, 1], [8, -47, 1], [8, -39], [0, -30, 1], [-8, -39]], hex('#5f83c0'));
      b.strich([[...ort(0, -45), 1.5], [...ort(0, -34.5), 1.4]], HELL).strich([[...ort(-3.6, -41), 1.2], [...ort(3.6, -41), 1.2]], HELL);
    },
  },
  treppe: {
    grund: hex('#47505a'),
    male: (b) => zeichen(b, [[-11, -31, 1], [-11, -35, 1], [-5.5, -35, 1], [-5.5, -39, 1], [0, -39, 1], [0, -43, 1], [5.5, -43, 1], [5.5, -47, 1], [11, -47, 1], [11, -31, 1]]),
  },
};

function schild(name: string): Ebenen {
  const b = new Bau(54, 60, 8), z = ZEICHEN[name];
  balken(b, [0, 7], [0.6, -53], 2.8, 12);
  b.form(kurve([[-20, -26.5, 1], [-20.5, -52, 1], [19.6, -53, 1], [20.4, -27.4, 1]], true, 4), { f: stimme(HOLZ, -0.5), rund: 2, ao: 0.5, aoR: 2.5 });
  b.grund(kurve([[-18.2, -28, 1], [-18.6, -50.4, 1], [18, -51.2, 1], [18.6, -28.8, 1]], true, 4), { f: z.grund, rund: 2, ao: 0 });
  for (const y of [-44, -36]) b.wulst(glied([[-18, y, 0.6], [18, y - 0.4, 0.6]]), -0.8, 0.8, -0.35);
  z.male(b);
  for (const [x, y] of [[-18.6, -50], [18, -50.6], [-18, -28.6], [18.4, -29.4]]) b.strich([[x, y, 0.9], [x + 0.2, y, 0.9]], stimme(HOLZ_FRISCH, 0.6), { glanz: 0.5 });
  seilbund(b, 0.4, -23.5, 3.4, 4);
  fussgras(b, -12, 12, 12, 3, 7);
  return b.fertig();
}

export const bauschilder: Stueck[] = Object.keys(ZEICHEN).map((name) => ({ id: `objekte/bauschild-${name}`, bewegungen: { idle: { frames: 1, fps: 1, male: () => schild(name) } } }));
