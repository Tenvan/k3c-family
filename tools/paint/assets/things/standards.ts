// Banner des Angriffs, das der Monarch trägt (Fahne am Stab im Wind, B-1543), in den Farben der vier Spieler.
import { Blatt, hex, type Bewegung, type Ebenen, type Stueck } from '../../core';
import { fertig, stueck } from './common';
import { fahnenstab, fahnentuch, schnur } from './flag';
import { WAPPEN, type Wappen } from './shield';

/** Der Stab ab der Faust (0, 0): so weit hinauf und hinab. */
const OBEN = -132, UNTEN = 58;
const HANDSCHUH = hex('#7a4f34');

/** Faust um den Stab; sie deckt die Zügelhand des Reiters. */
function faust(b: Blatt): void {
  b.form([[-4.4, -3.8], [2.6, -4.6], [5, -2.4], [5.2, 2.4], [2.8, 4.8], [-4, 4.2], [-5.4, 0.4]], { f: HANDSCHUH, rund: 3.2, ao: 0.5, aoR: 2.4, win: 0.3 });
  for (const y of [-1.6, 1, 3.2]) b.strich([[-3.8, y, 0.5], [1.4, y - 0.3, 0.5]], hex('#4c2f20'));
  b.strich([[1.6, -2.6, 1.7], [3.8, 0.4, 1.4]], hex('#8d5f40'), { ao: 0.4, aoR: 1 });
}

/** Banner für einen Reiter, der nach links schaut: Das Tuch weht hinter ihm. */
function banner(w: Wappen, i: number, n: number): Ebenen {
  const b = new Blatt(74, 206, 5, -14, -146);
  fahnenstab(b, 0, UNTEN, OBEN, 1.7);
  fahnentuch(b, { x: 1.4, y: OBEN + 3, l: 52, h: 37, t: i / n }, w);
  for (const y of [OBEN + 5, OBEN + 21, OBEN + 37.5]) schnur(b, 0, y, 1.7);
  faust(b);
  return fertig(b);
}

const farben = Object.entries(WAPPEN).filter(([n]) => n);
// In der Dichte der Figuren: Das Spiel beleuchtet es wie den Reiter und gibt ihm sein Eigenlicht aus demselben Bild
export const feldzeichen: Stueck[] = [
  stueck('objekte/banner-angriff', Object.fromEntries(farben.map(([n, w]): [string, Bewegung] => [`idle${n}`, { frames: 12, fps: 10, male: (i, k) => banner(w, i, k) }]))),
];
