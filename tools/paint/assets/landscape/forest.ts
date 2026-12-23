// Die Bäume des alten Waldes als Liste: dünne Stangen in der Tiefe, schlanke Stämme in der Mitte, mächtige vorn.
import type { Stueck } from '../../core';
import { ruhend } from './common';
import { stamm, type Stamm } from './trunks';

const TIEF: Stamm[] = [
  { b: 13, neigung: 8, seed: 41 }, { b: 9, neigung: -10, seed: 99 }, { b: 15, neigung: 4, seed: 157 }, { b: 11, neigung: -6, seed: 219 }, { b: 8, neigung: 12, seed: 325 },
];

const MITTE: Stamm[] = [
  { b: 27, neigung: 14, seed: 118, wurzeln: 4, aeste: [{ y: 250, s: 1, l: 120, dick: 0.18 }, { y: 190, s: -1, l: 110, dick: 0.16 }] },
  { b: 24, neigung: -10, seed: 300, wurzeln: 4, aeste: [{ y: 268, s: 1, l: 110, dick: 0.18 }, { y: 176, s: -1, l: 120, dick: 0.16 }] },
  { b: 30, neigung: 16, seed: 470, wurzeln: 4, aeste: [{ y: 236, s: -1, l: 130, dick: 0.17 }] },
  { b: 20, neigung: 26, seed: 622, wurzeln: 4, aeste: [{ y: 246, s: 1, l: 130, dick: 0.2 }, { y: 200, s: 1, l: 90, dick: 0.14 }] },
];

const VORN: Stamm[] = [
  { b: 88, neigung: -18, seed: 23, wurzeln: 7, moos: 1, aeste: [{ y: 210, s: 1, l: 210, dick: 0.14 }, { y: 150, s: -1, l: 190, dick: 0.12 }] },
  { b: 50, neigung: 40, seed: 29, wurzeln: 6, moos: 0.9, aeste: [{ y: 190, s: 1, l: 230, dick: 0.2 }, { y: 262, s: 1, l: 120, dick: 0.12 }] },
  { b: 60, neigung: 12, seed: 31, wurzeln: 6, moos: 0.8, aeste: [{ y: 230, s: -1, l: 150, dick: 0.16 }] },
  { b: 122, neigung: -14, seed: 37, wurzeln: 7, moos: 1 },
  { b: 72, neigung: -30, seed: 53, wurzeln: 7, moos: 0.7, wetter: 1, aeste: [{ y: 180, s: -1, l: 220, dick: 0.15 }, { y: 244, s: 1, l: 130, dick: 0.11 }] },
];

const reihe = (name: string, liste: Stamm[]): Stueck[] => liste.map((q, i) => ruhend(`stamm-${name}-${i + 1}`, () => stamm(q)));

export const staemme = [...reihe('tief', TIEF), ...reihe('mitte', MITTE), ...reihe('vorn', VORN)];
