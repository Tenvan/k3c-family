// Troll-König: ein Berg von Troll mit Buckel und Wanst, darüber Mantel, Pelzkragen und Knochenplatten. Einheiten: Kronenspitze im Stand bei HOCH.
import { glied, hex, kurve } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { mal } from '../foes/goblinBody';
import { F, G, strecke } from '../foes/rig';
import type { Gerippe, Mass, Waffenhaltung } from '../foes/skeleton';
import { zapfen } from './dripstone';
import { keule, keulenort, kragen, mantel, schurz } from './trollKingGear';
import { kopf } from './trollKingHead';
import { arm, bein, falte, haut, matt, pranke, rauh, schulterstein, warzen } from './trollKingSkin';

export const HOCH = 1440;
/** Größe des Kopfs. */
export const KOPF = 1.2;
export const MASS: Mass = { bein: [252, 226], arm: [318, 306], rumpf: 372, schulterN: [-168, -96], schulterF: [226, -84], huefteN: [-118, 34], huefteF: [122, 26], knoechel: 62, ballen: 96, ferse: 72 };
type G1 = Gerippe<Waffenhaltung>;

function rumpf(b: Fellblatt, g: G1): void {
  const { brust: B, becken: P, h } = g, o = B(0, 0), w = (h.bw * Math.PI) / 180;
  b.form(kurve([...F([[40, -286], [214, -236], [322, -110], [356, 50]], B), ...F([[392, -176], [388, -30], [280, 104], [30, 142], [-210, 112], [-306, 0], [-326, -150]], P), ...F([[-372, 60], [-360, -120], [-206, -268]], B)]), { f: haut(o, w, 11, 0.1), rund: 150, ao: 0.5, win: (x) => 1.2 + (x - o[0]) / 640 });
  rauh(b, o, w, 12, 0.8);
  // Brust, Wanst, Falten
  b.wulst(glied(G([[80, -70, 76], [220, -60, 80]], B)), 0.34, 60, 0.08).wulst(glied(G([[120, -150, 150], [220, -130, 140]], P)), 0.3, 90, 0.1);
  falte(b, G([[0, 40, 7], [160, 74, 12], [330, 30, 7]], B));
  falte(b, G([[-40, 190, 5], [170, 236, 10], [350, 190, 5]], B), 0.8);
  falte(b, G([[-300, 90, 6], [-200, 150, 9], [-90, 140, 5]], B), 0.7);
  matt(b, 0.56);
  b.strich(G([[196, 150, 5], [204, 168, 8], [200, 184, 4]], B), [0.12, 0.13, 0.14]);
  b.strich(G([[250, -24, 5], [200, 60, 8], [214, 130, 4]], B), hex('#bfa08c'));
  warzen(b, B, [[60, 110, 12], [290, 100, 10], [130, 20, 9], [-60, 60, 11]]);
}

/** Ein Tropfstein, der ihm aus dem Buckel gewachsen ist. */
function buckel(b: Fellblatt, g: G1): void {
  const { brust: B, h } = g;
  for (const [x, y, n, l, d] of [[-330, -130, -50, 150, 48]]) zapfen(b, { fuss: B(x, y), w: n + h.bw * 0.8, l, b: d, seed: x + 500, tief: [0.24, 0.31, 0.31], hell: [0.74, 0.79, 0.71] });
}

export function male(b: Fellblatt, g: G1): void {
  const { h } = g, haelt = h.keule > 0.5, zwei = h.zwei > 0.5, vorn = h.kvorn > 0.5, waffen = () => keule(b, keulenort(h), h.kwi);
  mantel(b, g);
  if (!vorn) waffen();
  arm(b, g.armF, 0.62, 13);
  pranke(b, g.armF.hand, strecke(g.armF.ellbogen, g.armF.hand), 0.62, zwei ? 1 : h.faust);
  bein(b, g.beinF, 0.62, 15);
  rumpf(b, g);
  bein(b, g.beinN, 1, 17);
  schurz(b, g);
  mantel(b, g, true);
  buckel(b, g);
  kragen(b, g);
  kopf(b, mal(g.kopf, KOPF), h);
  arm(b, g.armN, 1, 19);
  schulterstein(b, g.armN.schulter, h.bw * 0.5 - 14);
  // Die Keule liegt auf dem Schulterstein, erst die Hand schließt sich darüber
  if (vorn) waffen();
  pranke(b, g.armN.hand, strecke(g.armN.ellbogen, g.armN.hand), 1, haelt ? 1 : 0);
  if (zwei && vorn) pranke(b, g.armF.hand, strecke(g.armF.ellbogen, g.armF.hand), 0.88, 1);
}
