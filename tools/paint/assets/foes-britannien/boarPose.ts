// Wildeber: Gerippe des Wolfs unter einem viel schwereren Leib. Der Widerrist ragt hoch, der Bauch hängt tief, der Kopf sitzt ohne Hals vor den Schultern.
import { mix } from '../../core';
import { gerippe as wolfsgerippe, type Gerippe, type Pose, type Rumpfglied } from '../foes/wolfPose';

/** Halbe Dicken über und unter der Mittellinie, von der Kruppe bis zum Nacken. */
const DICK: [number, number][] = [[62, 96], [112, 170], [124, 196], [134, 214], [170, 236], [214, 250], [206, 214], [168, 150], [118, 104]];

export function ebergerippe(o: Pose): Gerippe {
  const g = wolfsgerippe(o), rumpf = g.rumpf.map(([x, y, oben, unten], i): Rumpfglied => {
    const [a, b] = DICK[i], hoch = oben / [34, 64, 60, 60, 82, 112, 118, 104, 70][i], tief = unten / [46, 92, 78, 84, 158, 202, 160, 112, 74][i];
    return [i > 6 ? x - (i - 6) * 34 : x, y, a * mix(1, hoch, 0.4), b * mix(1, tief, 0.8)];
  });
  // Der Kopf setzt tief und weit hinten an, sein Rücken führt die Linie des Nackens weiter
  const hals = g.hals, dx = -74, kopf = g.kopf;
  return { ...g, rumpf, hals: [hals[0] + dx, hals[1]], kopf: (x, y) => {
    const [a, b] = kopf(x, y);
    return [a + dx, b];
  } };
}
