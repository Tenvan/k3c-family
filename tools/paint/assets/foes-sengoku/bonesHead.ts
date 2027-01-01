// Kopf des Knochensamurai: Schädel des Skeletts unter einem Helm (Kabuto) mit Nackenschirm und gebrochener Mondsichel.
import { glied, hex, kurve, type Gl } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, type Abb, type P2 } from '../foes/rig';
import { kopf as schaedel } from '../foes-cave/skeletonHead';
import { platte } from './gear';
import { GOLD, GOLD_D, GOLD_H, lack, LACK_D, ROT, STAHL_D, STAHL_H } from './tones';

const HELM = hex('#33474f');

/** Mondsichel an der Stirn: das hintere Horn steht, das vordere ist abgebrochen. */
function sichelmond(b: Fellblatt, K: Abb): void {
  const horn = (p: P2[], k: number) => b.feinform(kurve(F(p.map(([x, y], i) => [x, y, i === k ? 1 : 0]), K)), { f: GOLD, rund: 9, ao: 0.6, aoR: 7, glanz: 1.5 }, 0.9);
  horn([[66, -104], [30, -128], [-6, -178], [-14, -244], [10, -292], [14, -236], [34, -184], [70, -150], [104, -138], [100, -108]], 4);
  b.feinform(kurve(F([[92, -106, 1], [96, -142, 1], [126, -152], [150, -172, 1], [144, -152, 1], [158, -146, 1], [134, -118]], K)), { f: GOLD, rund: 9, ao: 0.6, aoR: 7, glanz: 1.5 }, 0.9);
  b.haar(G([[62, -116, 2], [22, -150, 4], [2, -206, 4], [6, -262, 1]], K), GOLD_H, undefined, { glanz: 1.6 });
  b.form(glied(G([[88, -118, 15], [91, -118, 15]], K)), { f: GOLD_D, rund: 11, ao: 0.6, aoR: 6, glanz: 1 });
}

export function kopf(b: Fellblatt, K: Abb, maul: number, weh: number): void {
  schaedel(b, K, maul);
  const f = lack(HELM, LACK_D, 7, K(0, 0)), s = Math.max(-14, Math.min(20, weh * 0.5));
  // Nackenschirm aus drei Reihen, schwingt leicht nach
  platte(b, { ecken: [K(-84, -62), K(0, -46), K(-26 - s, 58), K(-146 - s, 40)], n: 4, f: hex('#2c5a60'), schnur: hex('#c98a3c'), kante: GOLD, bauch: 7, seed: 3, luecke: 0.3 });
  b.feinform(kurve(F([[-100, -40], [-92, -100], [-44, -146], [20, -154], [80, -134], [116, -86], [124, -52, 1], [60, -62], [-10, -52], [-60, -30]], K)), { f, rund: 46, ao: 0.6, win: 1.3, glanz: 1 });
  for (let i = 0; i < 7; i++) {
    const x = -84 + i * 31;
    b.haar(G([[x, -46 - 10 * Math.sin(i * 0.5), 3], [x * 0.66 + 4, -104 - 8 * Math.sin(i * 0.5), 3.6], [x * 0.16 + 6, -150, 2]] as Gl[], K), i % 2 ? STAHL_D : STAHL_H, undefined, { deck: 0.75, glanz: 0.8 });
  }
  // Delle mit Loch, Stirnschirm, aufgebogenes Ohrblatt
  b.feinform(kurve(F([[-40, -116, 1], [-22, -108, 1], [-26, -92, 1], [-46, -98, 1]], K)), { f: LACK_D, rund: 4, ao: 0.2, lk: 0.4 });
  b.feinform(kurve(F([[-66, -38], [20, -66], [96, -66], [146, -46, 1], [148, -34, 1], [90, -48], [20, -44], [-56, -18, 1]], K)), { f, rund: 9, ao: 0.6, aoR: 9, glanz: 1.1 });
  b.strich(G([[-58, -24, 4], [20, -48, 5], [90, -52, 5], [146, -38, 4]], K), GOLD, { glanz: 1 });
  b.form(kurve(F([[-62, -34, 1], [-22, -46, 1], [-26, -10], [-50, 6, 1], [-78, -6]], K)), { f: lack(hex('#2c5a60'), LACK_D, 9, K(0, 0)), rund: 11, ao: 0.6, aoR: 7, glanz: 0.9 });
  b.strich(G([[-40, -6, 4], [-10, 54, 4], [30, 112 + maul * 20, 4]], K), ROT, { ao: 0.4, aoR: 4 });
  sichelmond(b, K);
}
