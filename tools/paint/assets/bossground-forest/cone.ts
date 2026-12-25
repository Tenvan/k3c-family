// Kegel eines Tipis: Lage auf der Haut (Winkel und Höhe), Umriss und die Farbe der zusammengenähten Häute.
// Einheit = ein Bildpunkt im Spiel, Boden y = 0, Mitte des Zelts x = 0.
import { fbm, glatt, hash2, hex, klemme, mix, mix3, rausch, type Pt, type RGB } from '../../core';

/** halb = halbe Breite am Boden, hoch = Höhe der Haut, schief = Versatz der Spitze, tief = wie weit der Saum vorn tiefer liegt. */
export interface Kegel { halb: number; hoch: number; schief: number; tief: number; seed: number }
/** Lage auf der Haut: Winkel (−π/2 links … π/2 rechts) und Höhe (0 Saum … 1 Spitze). */
export type Lage = [w: number, v: number];

/** Halbe Breite des Rauchlochs an der Spitze. */
const KRAGEN = 15;
export const halbe = (k: Kegel, v: number) => (k.halb - KRAGEN) * (1 - v) * (1 - 0.13 * Math.sin(Math.PI * klemme(v))) + KRAGEN;
export const mitte = (k: Kegel, v: number) => k.schief * v;

/** Punkt der Haut im Blatt. */
export function ort(k: Kegel, [w, v]: Lage): [number, number] {
  return [mitte(k, v) + Math.sin(w) * halbe(k, v), -v * k.hoch + Math.cos(w) * k.tief * (1 - v)];
}

/** Lage unter einem Blattpunkt. */
export function haut(k: Kegel, x: number, y: number): Lage {
  let v = klemme(-y / k.hoch), w = 0;
  for (let i = 0; i < 3; i++) {
    w = Math.asin(klemme((x - mitte(k, v)) / halbe(k, v), -1, 1));
    v = klemme((Math.cos(w) * k.tief - y) / (k.hoch + Math.cos(w) * k.tief));
  }
  return [w, v];
}

/** Umriss der Haut: linke Kante hoch, rechte hinab, Saum mit Zipfeln zwischen den Pflöcken. */
export function umriss(k: Kegel): Pt[] {
  const o: Pt[] = [], n = 14;
  for (let i = 0; i <= n; i++) o.push(ort(k, [-Math.PI / 2, i / n]));
  for (let i = n; i >= 0; i--) o.push(ort(k, [Math.PI / 2, i / n]));
  for (let i = 1; i < 26; i++) {
    const w = Math.PI / 2 - (i / 26) * Math.PI, [x, y] = ort(k, [w, 0]);
    o.push([x, y + (i % 2 ? 0 : 3.4) - hash2(i, k.seed) * 1.6]);
  }
  return o;
}

const HAEUTE: RGB[] = [hex('#a9835a'), hex('#94704b'), hex('#b8956a'), hex('#84603f'), hex('#a27a58'), hex('#bda079')];
const NAHT = hex('#3a271b'), RUSS = hex('#2a211e'), ERDE = hex('#4b3a28'), MOOS = hex('#58642f');

/** Eine Haut im Flickwerk: Reihe und Spalte, dazu der Abstand zur nächsten Naht in Punkten und die Lage längs der Naht. */
function flicken(k: Kegel, [w, v]: Lage): { nr: number; naht: number; laengs: number } {
  const reihen = 6.2, z = v * reihen + (rausch(w * 2.2, 3, k.seed) - 0.5) * 0.9, r = Math.floor(z), spalten = 1.25 - r * 0.1;
  const s = w * spalten + r * 0.47 + (rausch(v * 9, r, k.seed + 2) - 0.5) * 0.3, c = Math.floor(s), quer = Math.min(z - r, 1 - z + r) * (k.hoch / reihen), seite = (Math.min(s - c, 1 - s + c) / spalten) * halbe(k, v) * Math.max(0.2, Math.cos(w));
  return { nr: r * 17 + c + 40, naht: Math.min(quer, seite), laengs: quer < seite ? w * halbe(k, v) : v * k.hoch };
}

/** Haut mit Flecken, Nähten, Ruß an der Spitze und nassem, bemoostem Saum. */
export function haeute(k: Kegel): (x: number, y: number) => RGB {
  return (x, y) => {
    const l = haut(k, x, y), { nr, naht, laengs } = flicken(k, l), v = l[1], n = fbm(x / 19 + nr, y / 26, 3, k.seed) - 0.5, fein = fbm(x / 5, y / 7, 2, k.seed + 5) - 0.5;
    const grund = HAEUTE[Math.floor(hash2(nr, k.seed) * HAEUTE.length)], hell = 1 + n * 0.55 + fein * 0.16 + (hash2(nr, k.seed + 1) - 0.5) * 0.16;
    let c: RGB = [grund[0] * hell, grund[1] * hell, grund[2] * hell];
    c = mix3(c, NAHT, Math.max(glatt(2.1, 0.5, naht) * 0.85, glatt(5.5, 3.5, naht) * (Math.abs(laengs / 7 - Math.round(laengs / 7)) < 0.13 ? 0.7 : 0)));
    c = mix3(c, RUSS, klemme(glatt(0.6, 1, v + n * 0.2) * 0.82));
    return mix3(c, mix3(ERDE, MOOS, klemme(n * 3 + 0.4)), glatt(0.075, 0, v + n * 0.05) * 0.75);
  };
}

/** Bemalung, die abblättert: Farbe `f` in Deckung `a` über der Haut. */
export function bemalt(grund: (x: number, y: number) => RGB, f: RGB, a: number, seed: number): (x: number, y: number) => RGB {
  return (x, y) => mix3(grund(x, y), f, a * mix(0.55, 1, glatt(0.3, 0.52, fbm(x / 7, y / 9, 3, seed))));
}

/** Kurzer Bogen auf der Haut als Punktfolge, z. B. für Ringe und Stangenlinien. */
export const linie = (k: Kegel, von: Lage, bis: Lage, n = 12): [number, number][] => Array.from({ length: n + 1 }, (_v, i) => ort(k, [mix(von[0], bis[0], i / n), mix(von[1], bis[1], i / n)]));
