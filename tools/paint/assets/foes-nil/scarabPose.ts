// Skarabäen: ein Knäuel aus fünf Käfern als ein Tier des Schwarms. Haltung, Krabbeln, Sprung mit Biss und Tod auf dem Rücken. Einheiten wie bei der Ratte, Boden y = 0.
import { glatt, klemme, mix } from '../../core';
import { stuetzen, welle, type Stuetze } from '../foes/keys';
import { kreuz, type Abb, type P2 } from '../foes/rig';

/** Ein Käfer: Mitte des Leibs, Neigung in Grad, Größe, Zangen und Deckflügel offen 0..1, Lage der Beine im Takt, `frei` = Beine hängen in der Luft, 1 = zappelnd auf dem Rücken. */
export interface Kaefer { x: number; y: number; w: number; s: number; zange: number; flug: number; takt: number; frei: number; lk: number; farbe: number; K: Abb; fuesse: P2[] }
export interface Knaeuel { k: Kaefer[]; vorn: Kaefer }
/** Haltung des ganzen Knäuels in Zahlen. */
interface Lage extends Record<string, number> { x: number; y: number; w: number; zange: number; flug: number; enger: number }

/** Höhe der Leibmitte über dem Boden bei Größe 1. */
export const HOCH = 80;
/** Plätze im Knäuel: hintere Reihe dunkler, einer sitzt obenauf, der Anführer vorn mit den größten Zangen. */
const PLATZ = [
  { x: 30, y: -26, w: -2, s: 0.86, lk: 0.58, farbe: 1, v: 0.4 }, { x: -250, y: -22, w: 3, s: 0.8, lk: 0.58, farbe: 2, v: 0.15 },
  { x: -76, y: -128, w: -13, s: 0.84, lk: 0.95, farbe: 2, v: 0.7 }, { x: -172, y: 0, w: 2, s: 0.94, lk: 1, farbe: 1, v: 0.55 }, { x: 122, y: 0, w: 0, s: 1.1, lk: 1, farbe: 0, v: 0 },
];
/** So oft setzt jedes Bein je Umlauf auf; Anteil am Boden. */
const SCHRITTE = 3;
const BODEN = 0.45;
/** Hüften am Leib und Mitte des Auftritts: vorn, mitten, hinten; erst die nahen, dann die fernen. */
export const HUEFTE: P2[] = [[62, 24], [4, 30], [-62, 26], [70, 16], [14, 20], [-50, 18]];
const TRITT = [112, 6, -112, 128, 30, -92];

/** Fuß zur Lage q im Schritt: Am Boden läuft er mit ihm zurück, dann holt er im Bogen aus. */
function tritt(q0: number, schritt: number): P2 {
  const q = ((q0 % 1) + 1) % 1, T = schritt * BODEN;
  if (q < BODEN) return [T / 2 - (T * q) / BODEN, 0];
  const t = (q - BODEN) / (1 - BODEN);
  return [-T / 2 + T * glatt(0, 1, t), -46 * Math.sin(Math.PI * t)];
}

interface Roh { x: number; y: number; w: number; zange: number; flug: number; takt: number; frei: number; schritt: number }
function kaefer(n: number, o: Roh): Kaefer {
  const p = PLATZ[n], s = p.s, K0 = kreuz([o.x, o.y - HOCH * s], o.w), K: Abb = (x, y) => K0(x * s, y * s), grund = o.y > -60 || n === 2 ? Math.min(0, p.y) : 0;
  const fuesse = HUEFTE.map((h, i): P2 => {
    const vor = (i % 3 === 1 ? 0.5 : 0) + (i > 2 ? 0.5 : 0), [dx, dy] = tritt(o.takt + vor, o.schritt), zappel = Math.sin(o.takt * 12 + i * 2.1) * 0.5;
    const steht: P2 = [o.x + TRITT[i] * s + dx, (n === 2 ? o.y : grund) + dy * s + (i > 2 ? -12 : 0)], haengt = K(h[0] * 1.5 + 14 * zappel, h[1] + 62 + 10 * zappel);
    return [mix(steht[0], haengt[0], o.frei), Math.min(-2, mix(steht[1], haengt[1], o.frei))];
  });
  return { x: o.x, y: o.y, w: o.w, s, zange: klemme(o.zange), flug: klemme(o.flug), takt: o.takt, frei: o.frei, lk: p.lk, farbe: p.farbe, K, fuesse };
}
const knaeuel = (f: (n: number, p: (typeof PLATZ)[number]) => Roh): Knaeuel => {
  const k = PLATZ.map((p, n) => kaefer(n, f(n, p)));
  return { k, vorn: k[4] };
};

/** Stand: Sie wimmeln auf der Stelle, die Zangen klappen, der oberste reckt sich. */
export function steht(u: number): Knaeuel {
  return knaeuel((n, p) => {
    const a = welle(u, 1, p.v), c = welle(u, 2, p.v * 0.7), auf = n === 2 ? Math.max(0, welle(u, 1, 0.45)) ** 2 : 0;
    return { x: p.x + 7 * a, y: p.y + (n === 2 ? 5 * c : 2 * c), w: p.w + 2.2 * c - 9 * auf, zange: 0.35 + 0.3 * welle(u, n === 4 ? 2 : 1, p.v + 0.2), flug: 0.28 * auf, takt: 0.05 * a, frei: 0, schritt: 150 };
  });
}

/** Krabbeln: Die Füße stehen fest auf der Welt, das Knäuel wogt, der oberste wippt. */
export function lauf(u: number, weg: number): Knaeuel {
  return knaeuel((n, p) => {
    const a = welle(u, 1, p.v), c = welle(u, SCHRITTE * 2, p.v * 0.3);
    return { x: p.x + (n === 2 ? 12 * a : 0), y: p.y + 4 * c + (n === 2 ? 7 * welle(u, SCHRITTE, 0.1) : 0), w: p.w + 2 * c + (n === 2 ? 3 * a : 0), zange: 0.4 + 0.3 * welle(u, 2, p.v), flug: n === 2 ? 0.14 + 0.1 * a : 0, takt: u * SCHRITTE + p.v, frei: 0, schritt: n === 2 ? 70 : weg / SCHRITTE };
  });
}

/** Auf Bild 6 schließen die Zangen ins Ziel, wie der Biss der Ratte. */
export const BISS = 6;
export const BISSBILDER = 15;
const RUHE: Lage = { x: 0, y: 0, w: 0, zange: 0.35, flug: 0, enger: 0 };
const SPRUNG: Stuetze<Lage>[] = [
  [0, {}],
  [2.4, { x: -62, y: 0, w: 4, zange: 0.8, flug: 0.3, enger: 0.5 }, 'aus'],
  [3.4, { x: -70, w: 7, zange: 1, flug: 0.5 }],
  [5, { x: 74, y: -92, w: -20, zange: 1, flug: 1, enger: 0.2 }, 'wucht'],
  [BISS, { x: 176, y: -56, w: 4, zange: 0.55, flug: 0.9, enger: 0 }, 'gerade'],
  [7, { x: 196, y: -4, w: 12, zange: 0, flug: 0.5 }, 'gerade'],
  [8.3, { x: 200, y: 0, w: -3, zange: 0.05, flug: 0.2 }, 'aus'],
  [9.4, { x: 194, w: 7, zange: 0.02, flug: 0.05 }],
  [10.6, { x: 150, y: 0, w: -2, zange: 0.5, flug: 0 }],
  [12.2, { x: 50, w: 1, zange: 0.4 }],
  [15, RUHE, 'aus'],
];
/** Der Anführer springt voran, der oberste fliegt über ihn hinweg, die übrigen rennen nach. */
export function beisst(i: number): Knaeuel {
  return knaeuel((n, p) => {
    const h = stuetzen(SPRUNG, RUHE, Math.min(15, Math.max(0, i - (n === 4 ? 0 : p.v * glatt(0, 3, i) * glatt(15, 12, i))))), [weit, hoch] = [[0.72, 0], [0.8, 0], [0.98, 0.9], [0.84, 0.12], [1, 1]][n], x = p.x * (1 - 0.12 * h.enger) + h.x * weit;
    const y = p.y + h.y * hoch, frei = glatt(-14, -50, h.y * hoch);
    return { x, y, w: p.w + h.w * (n === 4 || n === 2 ? 1 : 0.35), zange: h.zange, flug: n === 2 || n === 4 ? h.flug : h.flug * 0.2, takt: (h.x * weit) / 150 + 0.05 * welle(0, 1, p.v), frei, schritt: 150 };
  });
}

/** Bild des Aufpralls in der gemalten Zählung. */
export const AUFPRALL = 4;
const JE = 16 / 13;
/** Tod: Der Treffer wirbelt das Knäuel auseinander, jeder Käfer landet auf dem Rücken, die Beine zappeln und ziehen sich ein. */
export function stirbt(i: number): Knaeuel {
  const ziel = [-40, -340, -210, -430, -90], dreh = [-180, -180, -540, -180, -180];
  return knaeuel((n, p) => {
    const s = PLATZ[n].s, los = 0.2 * n * 0.5, dauer = (AUFPRALL + (n === 2 ? 1 : 0)) * JE - los, t = klemme((i - los) / dauer), hopser = 16 * Math.sin(Math.PI * klemme((i - los - dauer) / 2)), bogen = (n === 2 ? 210 : 150) * 4 * t * (1 - t) * 0.8;
    // Auf dem Rücken liegt die Kuppel unten: Die Mitte sinkt auf ihre Höhe
    const liegt = glatt(0.6, 1, t), y = mix(p.y, 6 * s, liegt) - bogen - hopser;
    return { x: mix(p.x, ziel[n], 1 - (1 - t) ** 1.5), y, w: p.w + dreh[n] * glatt(0, 1, t), zange: 0.9 - 0.6 * glatt(6, 11, i), flug: 0.5 * Math.sin(Math.PI * t), takt: i * 0.35 * glatt(12, 6, i), frei: glatt(0, 0.15, t), schritt: 150 };
  });
}
