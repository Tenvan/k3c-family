// Sachsenkrieger: Gang, Stand und Axthieb laufen im Takt des Goblins, aber auf einem aufrechteren, breitschultrigen Menschen.
import { glatt, mix } from '../../core';
import { bewaffnet, type Mass, type Waffenhaltung } from '../foes/skeleton';
import { lauf as goblinlauf, schlaegt as goblinschlag, steht as goblinstand, stirbt as goblintod } from '../foes/goblinMoves';

export const MASS: Mass = { bein: [222, 206], arm: [212, 204], rumpf: 268, schulterN: [-62, -84], schulterF: [98, -78], huefteN: [-46, 22], huefteF: [52, 16], knoechel: 56, ballen: 82, ferse: 52 };
/** Breite des Axtblatts im Bild: 1 = quer, 0 = von der Kante, kleiner 0 = nach der anderen Seite. */
export const seite = (h: Waffenhaltung) => h.roll ?? 1;
/** Abstand der zweiten Hand am Schaft. */
const GRIFF = -62;

/** Weniger Buckel, Kopf über den Schultern, Knie gestreckter; was der Goblin im Schlag und im Tod tut, bleibt. */
function aufrecht(h: Waffenhaltung, hoch = 1): Waffenhaltung {
  return { ...h, hy: h.hy - 22 * hoch, bw: h.bw > 0 ? h.bw * (1 - 0.34 * hoch) : h.bw, kx: h.kx - 92, ky: h.ky - 62, kw: h.kw * 0.7 };
}
/** Der Griff sitzt an der neuen Schulter neu. */
const griff = (h: Waffenhaltung) => bewaffnet(h, MASS, GRIFF);

export const steht = (u: number) => griff({ ...aufrecht(goblinstand(u)), al: 372 });
export const lauf = (u: number, weg: number) => {
  const h = aufrecht(goblinlauf(u, weg), 0.7);
  return { ...h, vy: h.vy - 30 };
};
export const schlaegt = (i: number) => {
  // Das Blatt steht quer zum Schaft: Im Aufschlag liegt er darum höher als die Keule des Goblins
  const h = goblinschlag(i), hoch = 7 * glatt(4.2, 5, i) * glatt(9.5, 7.5, i);
  return griff({ ...aufrecht(h), al: h.al * 0.94, kwi: h.kwi + hoch });
};
export const stirbt = (i: number): Waffenhaltung => {
  const h = aufrecht(goblintod(i), 0.6);
  if (h.keule > 0.5) return griff({ ...h, al: h.al * 0.94 });
  // Im Fallen rollt die Axt auf die flache Seite des Blatts
  return { ...h, roll: mix(1, -0.42, glatt(4, 7.2, i)) };
};
