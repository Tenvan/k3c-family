// Beine: Hufbahn je Gang, daraus die Gelenke. Im Stand der Hufe läuft der Boden gleichmäßig mit, darum rutscht nichts.
import { glatt, klemme, mix } from '../../core';
import type { Gang, Hufstellung, Zusatz } from './body';
import { dreh, frac, Kette, knick, rund, winkel, type Abb, type P2 } from './chain';
import { FAKTOR } from './measures';

/** Bein in der Haltung: Kette, Huf mit Winkel, Versatz des Hufs zur Ruhelage. */
export interface Bein { kette: Kette; huf: P2; hw: number; rel: number }
/** Vorn und hinten, zugewandt (n) und abgewandt (f); null = ruhende Form des Vorbilds. */
export interface Beine { vn: Bein; hn: Bein; vf: Bein | null; hf: Bein | null }

type Laufgang = Exclude<Gang, 'stand'>;
/** stand = Anteil am Boden, weg = Bildpunkte je Umlauf, heb = Hufhub vorn und hinten, roll = Abrollen über die Zehe, takt = Auffußen je Bein. */
interface Gangart { stand: number; weg: number; heb: [number, number]; roll: number; takt: Record<keyof Beine, number> }
const ART: Record<Laufgang, Gangart> = {
  schritt: { stand: 0.62, weg: 72, heb: [74, 48], roll: 0.5, takt: { hn: 0, vn: 0.25, hf: 0.5, vf: 0.75 } },
  trab: { stand: 0.4, weg: 112, heb: [118, 78], roll: 0.5, takt: { hn: 0, vf: 0.005, hf: 0.5, vn: 0.505 } },
  galopp: { stand: 0.31, weg: 182, heb: [132, 108], roll: 0.6, takt: { hf: 0, hn: 0.17, vf: 0.2, vn: 0.4 } },
};
/** Bildpunkte je Umlauf: so weit läuft der Boden unter dem stehenden Huf durch. */
export const wegPunkte = (g: Laufgang) => ART[g].weg;

/** Abstand Sohlenmitte zu Zehe: Dort rollt der Huf ab. */
const ZEHE = 33;

/** Huf in der Luft, s = 0 beim Abheben bis 1 beim Auffußen; hebt und setzt ohne Sprung in der Geschwindigkeit. */
function schwung(s: number, g: Gangart, hinten: boolean): Hufstellung {
  const T = (g.weg / FAKTOR) * g.stand, m = (-T / g.stand) * (1 - g.stand) * 0.8, s2 = s * s, s3 = s2 * s, von = -T / 2 + ZEHE - ZEHE * Math.cos(g.roll);
  const x = (2 * s3 - 3 * s2 + 1) * von + (s3 - 2 * s2 + s) * m * 1.25 + (3 * s2 - 2 * s3) * (T / 2) + (s3 - s2) * m;
  const y = g.heb[hinten ? 1 : 0] * Math.sin(Math.PI * s ** 0.85) ** 1.2 * (s2 / (s2 + 0.0014)) + ZEHE * Math.sin(g.roll) * (1 - s) ** 3 * (1 + 2 * s);
  const w = g.roll * (1 - glatt(0, 0.4, s)) + (hinten ? 0.75 : 1) * Math.sin(Math.PI * klemme(s / 0.86)) ** 1.3 - 0.16 * glatt(0.72, 0.92, s) * (1 - glatt(0.94, 1, s));
  return { x, y, w, s: Math.sin(Math.PI * s) ** 1.5 };
}

/** Sohlenmitte (y nach oben) und Hufwinkel, `q` = Phase seit dem Auffußen. */
function hufbahn(q: number, g: Gangart, hinten: boolean): Hufstellung {
  const t = frac(q) / g.stand, T = (g.weg / FAKTOR) * g.stand;
  if (t >= 1) return schwung((frac(q) - g.stand) / (1 - g.stand), g, hinten);
  const r = glatt(0.7, 1, t) * g.roll;
  return { x: T / 2 - T * t + ZEHE - ZEHE * Math.cos(r), y: ZEHE * Math.sin(r), w: r, s: 0 };
}

// Ruhegelenke der zugewandten Beine im Vorbild
const RUHE_V: P2[] = [[752, 600], [896, 772], [862, 886], [836, 913]];
const RUHE_H: P2[] = [[320, 420], [325, 500], [400, 650], [246, 806], [237, 942], [251, 960]];
export const HUF_V = 0.95;
export const HUF_H = 1.02;
const OBERARM = 224, ROEHRE_V = 121, OBERSCHENKEL = 168, UNTERSCHENKEL = 219, ROEHRE_H = 136;

const krone = (h: P2, w: number, gr: number): P2 => {
  const d = dreh(-3 * gr, -41 * gr, w);
  return [h[0] + d[0], h[1] + d[1]];
};
/** Fesselgelenk über dem Huf. */
const fessel = (oben: P2, d: P2): P2 => [oben[0] + d[0], oben[1] + d[1]];
/** Nähert sich der Grenze `voll` weich statt hart einzurasten. */
const weichBis = (d: number, ab: number, voll: number) => (d <= ab ? d : ab + (voll - ab) * (1 - Math.exp(-(d - ab) / (voll - ab))));

/** Standort eines Beins: x der Sohle, Höhe der Sohle, Versatz der abgewandten Seite. */
interface Ort { x: number; boden: number; dx: number }

/** Vorderbein: Die Schulter gibt nach, das belastete Bein bleibt gestreckt und wird nie länger. */
function vorderbein(R: Abb, b: Hufstellung, o: Ort): Bein {
  const huf: P2 = [o.x + b.x, o.boden - b.y], oben = krone(huf, b.w, HUF_V), F = fessel(oben, dreh(-13, -19 - 5 * b.s, b.w * (1 + 0.55 * b.s)));
  const e = R(752, 600), E: P2 = [e[0] + o.dx + b.x * 0.29, e[1] - 26 * b.s], wx = E[0] - F[0], L = (OBERARM + ROEHRE_V) * 0.994;
  const hoehe = (l: number) => F[1] - Math.sqrt(Math.max(1, l * l - wx * wx)), weich = hoehe(weichBis(Math.hypot(wx, E[1] - F[1]), L * 0.965, L));
  E[1] += klemme(mix(weich, hoehe(L), 1 - glatt(0, 0.5, b.s)) - E[1], -46, 34);
  return { kette: new Kette(RUHE_V, [E, knick(E, F, OBERARM, ROEHRE_V, -1), F, oben]), huf, hw: b.w, rel: b.x };
}

/** Winkel des Oberschenkels, bei dem Knie und Fessel höchstens gestreckt sind (Kreisschnitt, darum ohne Zittern). */
function schenkel(H: P2, F: P2, soll: number): number {
  const knie = (w: number): P2 => [H[0] + Math.cos(w) * OBERSCHENKEL, H[1] + Math.sin(w) * OBERSCHENKEL], K = knie(soll), d = Math.hypot(K[0] - F[0], K[1] - F[1]);
  const voll = (UNTERSCHENKEL + ROEHRE_H) * 0.985, ab = voll * 0.965;
  if (d <= ab) return soll;
  const de = weichBis(d, ab, voll), f = Math.hypot(F[0] - H[0], F[1] - H[1]), zum = winkel(H, F);
  const ga = Math.acos(klemme((OBERSCHENKEL ** 2 + f * f - de * de) / (2 * OBERSCHENKEL * f), -1, 1));
  return zum + (rund(soll - zum) < 0 ? -ga : ga);
}
function hinterbein(R: Abb, b: Hufstellung, o: Ort): Bein {
  const huf: P2 = [o.x + b.x, o.boden - b.y], oben = krone(huf, b.w, HUF_H), F = fessel(oben, dreh(-14, -18 - 4 * b.s, b.w * (1 + 0.4 * b.s)));
  const a = R(320, 420), h = R(325, 500), A: P2 = [a[0] + o.dx, a[1]], H: P2 = [h[0] + o.dx, h[1]];
  const w = schenkel(H, F, winkel(RUHE_H[1], RUHE_H[2]) + klemme(-(b.x / 600) * 1.5, -0.55, 0.42) - 0.3 * b.s);
  const K: P2 = [H[0] + Math.cos(w) * OBERSCHENKEL, H[1] + Math.sin(w) * OBERSCHENKEL];
  return { kette: new Kette(RUHE_H, [A, H, K, knick(K, F, UNTERSCHENKEL, ROEHRE_H, 1), F, oben]), huf, hw: b.w, rel: b.x };
}

const RUHIG: Hufstellung = { x: 0, y: 0, w: 0, s: 0 };
export function beine(gang: Gang, p: number, R: Abb, geste?: Zusatz): Beine {
  if (gang === 'stand') {
    return { vn: vorderbein(R, geste?.hufV ?? RUHIG, { x: 806, boden: 1003, dx: 0 }), hn: hinterbein(R, geste?.hufH ?? RUHIG, { x: 254, boden: 1001, dx: 0 }), vf: null, hf: null };
  }
  const a = ART[gang], b = (n: keyof Beine) => hufbahn(p - a.takt[n], a, n[0] === 'h');
  return {
    hn: hinterbein(R, b('hn'), { x: 268, boden: 1001, dx: 0 }), vn: vorderbein(R, b('vn'), { x: 778, boden: 1001, dx: 0 }),
    hf: hinterbein(R, b('hf'), { x: 306, boden: 994, dx: 34 }), vf: vorderbein(R, b('vf'), { x: 786, boden: 994, dx: 4 }),
  };
}
