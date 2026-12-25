// Zeichen des Radars im Fluss (`anzeige/radar`): je Marke ein Bild, unterscheidbar am Umriss, nicht nur an der Farbe. Band und Unterlage: radarLight.ts.
import { Bild, hex, klemme, mix3, type Ebenen, type Stueck } from '../../core';
import { still, stueck } from './common';
import { blau, boss, gegner, rot, schar } from './radarFolk';
import { DICHTE } from './radarKit';
import { radarband } from './radarLight';
import { ADERN, ausgang, burg, hafen, portal, treppe } from './radarPlaces';

/** Laternenring auf dem Wasser unter dem eigenen König: liegendes Oval mit weichem Schein, Mitte auf der Wasserlinie. */
function eigen(): Ebenen {
  const w = 76 * DICHTE, h = 30 * DICHTE, z = new Bild(w, h).fuelle((x, y) => {
    const u = (x + 0.5 - w / 2) / (w / 2), v = (y + 0.5 - h / 2) / (h / 2), d = Math.hypot(u, v), ringe = klemme(1 - Math.abs(d - 0.72) / 0.13) ** 1.2, innen = 0.4 * klemme(1 - d / 0.72), hof = 0.34 * klemme(1 - Math.abs(d - 0.72) / 0.28), a = klemme(ringe + innen + hof);
    return d < 1 && a > 0.003 ? [...mix3(hex('#f0b95b'), hex('#fff0bc'), ringe), a] : null;
  });
  return { farbe: z, fx: w / 2, fy: h / 2 };
}

export const radar: Stueck[] = [
  stueck('radar', DICHTE, {
    burg: still(burg), portal: still(portal), ausgang: still(ausgang), 'treppe-auf': still(() => treppe(false)), 'treppe-ab': still(() => treppe(true)), hafen: still(hafen),
    gegner: still(gegner), schar: still(schar), boss: still(boss),
    'koenig-blau': still(() => blau(true)), 'koenig-rot': still(() => rot(true)), 'koenig-blau-gestuerzt': still(() => blau(false)), 'koenig-rot-gestuerzt': still(() => rot(false)), eigen: still(eigen),
    ...Object.fromEntries(Object.entries(ADERN).map(([name, male]) => [name, still(male)])),
  }),
  radarband,
];
