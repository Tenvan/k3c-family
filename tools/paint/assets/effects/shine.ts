// Lichtstücke: Münzglanz, Schwungbogen, Bodenring, weicher Schein, Lichtfunke. Fußpunkt ist die Mitte. Ring, Schein und Funke sind
// farblos, das Spiel tönt sie (Warnung rot, Zauber in der Farbe des Skills). Der Ring deckt in der Farbebene auch ab: Reines Licht bliebe auf
// sonnigem Gras kaum rot.
import { fbm, glatt, glutbild, klemme, mix, mix3, rausch, zufall, type Ebenen, type RGB, type Stueck } from '../../core';
import { bild, dunkel, TAU, type P2 } from './common';
import { GOLD, huelle, Licht, WEISS, type Zugpunkt } from './light';

const NEUTRAL: RGB = [1, 1, 1];

/** Münze aufgehoben: ein Stern blitzt auf, Goldstaub steigt. */
function muenzglanz(i: number, n: number): Ebenen {
  const f = 1.4, e = dunkel(27, 30, f), l = new Licht(e, f), t = (i + 0.3) / n, z = zufall(3);
  l.schein([0, 2], 22, GOLD, 0.3 * huelle(t, 0.12, 0.2));
  l.stern([0, 0], 15 * (0.5 + 0.5 * glatt(0, 0.25, t)), 0.95 * huelle(t, 0.14, 0.22), 0.12 + t * 0.35);
  for (let k = 0; k < 9; k++) {
    const w = -1.57 + (z() - 0.5) * 3.6, v = 9 + 15 * z(), ab = 0.16 * z(), u = klemme((t - ab) / (1 - ab)), q = 1 - (1 - u) ** 2, r = 0.7 + 0.9 * z();
    const p: P2 = [Math.cos(w) * v * q, 3 + Math.sin(w) * v * q - 5 * u], k2 = u > 0 ? (1 - u) ** 0.8 * (0.65 + 0.35 * Math.sin(u * 19 + k)) : 0;
    if (k2 > 0.01) l.schein(p, r * 3.4, GOLD, 0.34 * k2).schein(p, r * 1.2, WEISS, 1.1 * k2, 0.8);
  }
  return e;
}

/** Schwungbogen: feine Sichel von oben nach vorn unten, vorn hell und dünn, hinten in Borsten ausgefranst. */
function schwung(i: number, n: number): Ebenen {
  const f = 1, e = dunkel(66, 66, f), l = new Licht(e, f), t = (i + 0.7) / n, kopf = mix(-1.9, 1, 1 - (1 - klemme(t * 1.6)) ** 2), stark = 1 - glatt(0.4, 1, t);
  for (let k = 0; k < 20; k++) {
    const q = k / 19, r = mix(46, 60, q ** 0.8), vorn = kopf - 0.75 * (1 - q) ** 1.2 - 0.12 * rausch(q * 17, 8.2, 4), lang = (0.7 + 1.1 * rausch(q * 21, 2.4, 7)) * mix(0.6, 1.2, q) * (0.5 + 0.5 * stark), hell = stark * glatt(0, 0.45, q) * (0.12 + 0.3 * rausch(q * 33, 5.1, 3)) * (q > 0.84 ? 2.1 : 1);
    const p = Array.from({ length: 11 }, (_v, j): Zugpunkt => {
      const w = Math.max(-2.3, vorn - lang * (1 - j / 10));
      return [Math.cos(w) * r * 0.94, Math.sin(w) * r, 0.2 + 0.7 * Math.sin(Math.PI * (j / 10) ** 1.6) ** 0.7];
    });
    l.zug(p, (u) => [mix3([0.42, 0.62, 0.86], [0.95, 0.98, 1], u), hell * u ** 1.3 * (1 - glatt(0.9, 1, u) * 0.6)]);
  }
  return e;
}

/** Bodenring: liegender Kranz aus glühenden Strichen, innen ein schwacher Schein. Halbmesser 90 Einheiten = 2 Units. */
export const RINGMASS = { r: 90, platt: 0.17 };
function bodenring(i: number, n: number): Ebenen {
  const f = 1, e = dunkel(104, 24, f), l = new Licht(e, f), { r, platt } = RINGMASS, t = i / n, z = zufall(61);
  l.schein([0, 0], r * 1.14, NEUTRAL, 0.3, 1, platt * 1.3, (dx, dy, d) => {
    const w = Math.atan2(dy, dx), unruhe = 0.35 + 1.15 * fbm(Math.cos(w) * 2.4 + 9, Math.sin(w) * 2.4 + 9 + Math.sin(t * TAU) * 0.25, 2, 5), ab = (d * 1.14 - 0.97) / (d * 1.14 > 0.97 ? 0.09 : 0.24);
    return (Math.exp(-ab * ab) * 1.5 * unruhe) / Math.max(0.1, 1 - d) * glatt(1, 0.88, d) + 0.5 * d;
  });
  for (let k = 0; k < 64; k++) {
    const w = (k / 64) * TAU + z() * 0.12, q = r * (0.965 + 0.07 * z()), lang = 4 + 5 * z(), flackern = 0.65 + 0.35 * Math.sin(TAU * (t + z())), x = Math.cos(w) * q, y = Math.sin(w) * q * platt;
    l.strich([x, y], Math.atan2(Math.cos(w) * platt, -Math.sin(w)), [lang * (0.35 + 0.65 * Math.abs(Math.sin(w))) + 1.5, 1.1], NEUTRAL, 0.3 * flackern * (k % 3 ? 0.55 : 1) * (0.75 + 0.35 * Math.sin(w)), k);
  }
  const g = glutbild(e).d;
  for (let q = 0; q < g.length; q += 4) e.farbe.d.fill(klemme(g[q] * 1.25), q, q + 4);
  return e;
}

/** Weicher Schein mit leichter Pinselunruhe, damit er nicht wie ein Verlauf wirkt. */
function schein(): Ebenen {
  const f = 1, e = dunkel(48, 48, f);
  new Licht(e, f).schein([0, 0], 47, NEUTRAL, 0.8, 1.5, 1, (dx, dy, d) => (1 + d) ** 1.5 * (1 + 0.9 * d * (fbm(dx * 3 + 20, dy * 3 + 20, 3, 31) - 0.5)));
  return e;
}

/** Lichtfunke: kleiner Punkt mit Hof, funkelt. */
function lichtfunke(i: number, n: number): Ebenen {
  const f = 1.4, e = dunkel(9, 9, f), l = new Licht(e, f), k = 0.72 + 0.28 * Math.sin((i / n) * TAU), r = 6.5 * (0.8 + 0.2 * k);
  l.schein([0, 0], 8.6, NEUTRAL, 0.42 * k).schein([0, 0], 2, NEUTRAL, 1.2, 0.7);
  for (const w of [0, Math.PI / 2]) l.zug([[-Math.cos(w) * r, -Math.sin(w) * r, 0.05], [0, 0, 0.6], [Math.cos(w) * r, Math.sin(w) * r, 0.05]], (t) => [NEUTRAL, 0.55 * k * (1 - Math.abs(t - 0.5) * 1.8)]);
  return e;
}

export const lichtstuecke: Stueck[] = [
  bild('muenzglanz', { idle: { frames: 9, fps: 22, male: muenzglanz } }, 1.4),
  bild('schwung', { idle: { frames: 7, fps: 28, male: schwung } }),
  bild('bodenring', { idle: { frames: 6, fps: 8, male: bodenring } }),
  bild('schein', { idle: { frames: 1, fps: 1, male: schein } }),
  bild('lichtfunke', { idle: { frames: 6, fps: 12, male: lichtfunke } }, 1.4),
];
