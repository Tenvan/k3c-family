// Höhlentroll: Leib mit Buckel und Hängebauch, aus dem Rücken wachsen Tropfsteine und Moos. Einheiten: Buckel im Stand bei rund 860, Zapfen bis 950.
import { fbm, glied, kurve, mix, zufall } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, knick, kreuz, type Abb, type P2 } from '../foes/rig';
import { zottel } from '../foes/shag';
import { gerippe, waffe, type Gerippe, type Mass, type Waffenhaltung } from '../foes/skeleton';
import { keule, schurz } from './trollGear';
import { kopf, ohr } from './trollHead';
import { arm, bein, greifhand, stuetzfaust } from './trollLimbs';
import { aufrauen, falte, hautstellen, moos, rauh, warze, zapfen } from './trollSkin';

export const MASS: Mass = { bein: [172, 168], arm: [312, 290], rumpf: 200, schulterN: [-36, -96], schulterF: [128, -84], huefteN: [-74, 6], huefteF: [112, 0], knoechel: 50, ballen: 96, ferse: 98 };
export type Trollgerippe = Gerippe<Waffenhaltung>;
/** Der Stützarm ist länger als der Schlagarm, wie bei einem Affen: So reicht die Faust weit vor den Fuß. */
const STUETZARM: P2 = [352, 336];
export function trollgerippe(h: Waffenhaltung): Trollgerippe {
  const g = gerippe(h, MASS), { schulter, hand } = g.armF;
  return { ...g, armF: { schulter, ellbogen: knick(schulter, hand, STUETZARM, -1), hand } };
}

function rumpf(b: Fellblatt, g: Trollgerippe): void {
  const { brust: B, becken: P } = g, o = B(0, 0), r = zufall(69);
  b.form(kurve([...F([[60, -300], [150, -240], [220, -130], [250, 20]], B), ...F([[238, -40], [150, 76], [-20, 108], [-176, 50], [-250, -86]], P), ...F([[-258, -60], [-190, -212], [-72, -302]], B)]), {
    f: rauh(o), rund: 105, ao: 0.5, win: (x, y) => 1.9 - (x - o[0]) / 900 + (y - o[1]) / 1400,
  });
  aufrauen(b, o);
  b.wulst(glied(G([[150, -70, 70], [170, 46, 76]], B)), 0.4, 40, 0.08).wulst(glied(G([[150, -40, 86], [20, 0, 96]], P)), 0.3, 50, 0.1).wulst(glied(G([[-150, -120, 50], [-180, 10, 60], [-130, 150, 50]], B)), 0.5, 36, 0.05);
  hautstellen(b, r, { n: 46, ort: (u, v) => B(mix(-220, 215, u), mix(-230, 250, v)), quer: 0.2, lk: 1 });
  for (const p of [[[228, 110, 8], [150, 134, 10], [60, 118, 5]], [[-70, -30, 5], [-120, 30, 8], [-210, 50, 4]], [[-100, 90, 5], [-150, 120, 8], [-230, 110, 4]]] as [number, number, number][][]) falte(b, G(p, B));
  falte(b, G([[60, 90, 5], [-40, 50, 9], [-170, 0, 5]], P));
  for (const [x, y, s] of [[182, 90, 10], [120, 180, 12], [-160, 50, 10], [-216, -10, 9], [-80, 230, 9]]) warze(b, B(x, y), s);
}

/** Tropfsteine und Moospolster auf dem Buckel. */
function buckel(b: Fellblatt, B: Abb, weh: number): void {
  const r = zufall(70);
  for (const [x, y, u, v, w] of [[60, -288, 74, -356, 26], [-96, -262, -110, -372, 30], [-20, -286, -10, -408, 36], [-164, -196, -204, -314, 34], [-216, -100, -270, -176, 27], [-244, -10, -290, -46, 19]]) zapfen(b, B(x, y), B(u, v), w);
  for (let i = 0; i < 330; i++) {
    const t = r(), x = mix(110, -262, t), oben = -300 + 250 * t ** 2.3, y = oben + r() ** 1.6 * 170, l = 26 + r() * 34, s = (r() - 0.5) * 34;
    if (fbm(x / 60 + 20, y / 50 + 20, 3, 31) < 0.47) continue;
    zottel(b, { ort: B(x, y), w: s - weh * 0.5 - t * 24, l, b: 9, f: moos(r), lk: 0.96 });
  }
}

export function male(b: Fellblatt, g: Trollgerippe): void {
  const { h, brust: B, becken: P } = g, haelt = h.keule > 0.5, zwei = h.zwei > 0.5, waffen = () => keule(b, waffe(h), h.kwi);
  if (h.kvorn < 0.5) waffen();
  arm(b, g.armF, 0.5, false);
  if (!zwei) stuetzfaust(b, g.armF, 0.56);
  bein(b, g.beinF, 0.46, false);
  ohr(b, g.kopf, true, h.ohr);
  rumpf(b, g);
  buckel(b, B, h.weh);
  bein(b, g.beinN, 1, true);
  schurz(b, P, h.schw, h.pw);
  ohr(b, g.kopf, false, h.ohr);
  kopf(b, g.kopf, h.maul, h.weh);
  arm(b, g.armN, 1, true);
  if (h.kvorn > 0.5) waffen();
  greifhand(b, g.armN, 1, haelt);
  if (zwei) greifhand(b, g.armF, 0.84, true);
  schulterwarzen(b, g);
}

function schulterwarzen(b: Fellblatt, g: Trollgerippe): void {
  const r = zufall(66), S = kreuz(g.armN.schulter, g.h.bw);
  for (let i = 0; i < 34; i++) {
    const x = mix(-96, 70, r()), y = -112 + (x + 10) ** 2 / 170 + r() * 34;
    zottel(b, { ort: S(x, y), w: (r() - 0.5) * 50, l: 24 + r() * 32, b: 9, f: moos(r), lk: 1 });
  }
}
