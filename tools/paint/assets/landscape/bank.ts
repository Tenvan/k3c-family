// Ufer als Panorama, Art „ufer“: Erde in Schichten, Buchten mit Kies, Steine und Wurzeln. Rot = Ton im Schatten, Grün = Zuwachs, Blau = Stein.
import { fbm, glatt, klemme, mix, rausch, ringfbm, zufall, type Ebenen } from '../../core';
import { rohr, type Knoten } from './bark';
import { BREITE, GEH, spalte } from './common';
import { bucht, inBucht, LINIE, NARBE, STEINE, type Stein } from './shoreline';
import { Tonbild } from './toneImage';

const OBEN = 622;
const HOEHE = 110;

/** Erde: oben hell und trocken, zum Wasser dunkel und nass; in den Buchten Sand. */
function erde(b: Tonbild): void {
  b.fuelle((x, j) => {
    const y = j + OBEN, tief = y - NARBE[x], rest = LINIE[x] + 3 - y;
    if (tief < 0 || rest < 0) return null;
    const s = tief / (tief + rest), schicht = ringfbm(x + s * 180, y + ringfbm(x, 1, BREITE, 40, 1, 2, 5) * 36, BREITE, 90, 9, 4, 41);
    const t = klemme(0.5 - s * 0.34 + (schicht - 0.5) * 0.66, 0.05, 0.95), sand = klemme(0.2 + 0.34 * (ringfbm(x, y, BREITE, 26, 3, 3, 14) - 0.5) - 0.2 * glatt(0.7, 1, s), 0.05);
    const w = glatt(0.3, 0.7, bucht(x) + (schicht - 0.5) * 0.5);
    return [mix(t * 0.55, sand * 0.45, w), mix(t * 0.68, sand * 0.55, w), 0.8 * w, Math.min(1, tief) * klemme(rest)];
  });
  b.uebermale({ abstand: 5, l: 13, b: 2.4, winkel: (x, j) => (1 - bucht(x)) * (ringfbm(x, j, BREITE, 60, 20, 2, 9) - 0.5) * 1.8, dreh: 0.5, seed: 8, deck: 0.75, ton: 0.16, sperre: true });
}

/** Krumen und kleine Löcher. */
function krumen(b: Tonbild, r: () => number): void {
  for (let i = 0; i < 2600; i++) {
    const x = r() * BREITE, s = spalte(x), y = NARBE[s] + 8 + r() * (LINIE[s] - NARBE[s] - 8), t = r() < 0.6 ? 0.06 : 0.42;
    b.strich(x, y - OBEN, r() * 3, 1 + r() * 2.6, 0.7 + r() * 1.2, [t * 0.5, t * 0.6, 0], 0.5, i, { form: 2, sperre: true });
  }
}

/** Ton eines Steinpunkts (u, v = Lage im Stein): Flächen, Körnung, heller Rand oben, feine Sprünge. */
function steinton(u: number, v: number, st: Stein, korn: number): [number, number] {
  const q = u * u + v * v, lage = (v * 1.5 + u * 0.7 + st.seed) * 1.5 + rausch(u * 2 + st.seed, v * 2, 7) * 1.1, i = Math.floor(lage);
  const flaeche = mix(rausch(i * 3.7, st.seed, 9), rausch((i + 1) * 3.7, st.seed, 9), glatt(0.75, 1, lage - i)) - 0.5;
  const rand = glatt(0.35, 0.8, q) * glatt(-0.1, -0.6, v), sprung = st.s > 7 ? glatt(0.06, 0, Math.abs(rausch(u * 2.3 + st.seed, v * 2.3 + st.seed, 19) - 0.5)) : 0;
  const ton = 0.13 - v * 0.08 + flaeche * 0.2 + (korn - 0.5) * 0.24 + 0.1 * rand - 0.1 * sprung;
  return [klemme(ton, 0.02), klemme(0.1 - v * 0.17 + 0.3 * rand - 0.06 * sprung)];
}

function stein(b: Tonbild, st: Stein): void {
  const weit = Math.ceil(st.s * 1.5), hell = klemme(NARBE[spalte(st.x)] + 14 - st.y, 0, 10) / 10;
  for (let j = -weit; j <= weit; j++) for (let k = -weit; k <= weit; k++) {
    const w = Math.atan2(k, j), R = st.s * (0.86 + 0.3 * rausch(Math.cos(w) * 1.6 + st.seed, Math.sin(w) * 1.6, 3)), u = j / R, v = k / (R * st.flach), q = u * u + v * v;
    if (q > 1.15) continue;
    const [ton, licht] = steinton(u, v, st, fbm((st.x + j) / 5, (st.y + k) / 3.5, 3, 4));
    b.punkt(st.x + j, st.y + k - OBEN, [ton * (1 - 0.3 * hell), licht * (1 - 0.5 * hell), 1], klemme((1.04 - Math.sqrt(q)) * st.s * 0.6));
  }
}

/** Kies: viele kleine Steine in den Buchten, wenige in der Erde. */
function kies(r: () => number): Stein[] {
  return Array.from({ length: 780 }, (_v, i) => {
    const indieBucht = i >= 240, x = indieBucht ? inBucht(r) : r() * BREITE, s = spalte(x), platz = LINIE[s] - NARBE[s], groesse = indieBucht ? 0.9 + r() ** 3 * 3.6 : 1.2 + r() ** 2 * 3.6;
    return { x, y: indieBucht ? NARBE[s] + 9 + r() * (platz - 6) : NARBE[s] + 10 + r() * (platz - 14), s: groesse, flach: 0.55 + r() * 0.25, seed: r() * 99 };
  });
}

/** Wurzeln, die aus der Uferkante hängen: wenige dicke, viele feine; dichter an drei waldigen Stellen. */
function wurzeln(b: Tonbild, r: () => number): void {
  for (let i = 0; i < 190; i++) {
    const dick = i < 34, x = r() * BREITE, s = spalte(x), waldig = ringfbm(x, 5, BREITE, 420, 1, 2, 44);
    if (bucht(x) > 0.4 || waldig + r() * 0.25 < (dick ? 0.62 : 0.56)) continue;
    const l = dick ? 34 + r() * 36 : 16 + r() * 36, w = dick ? 2.2 + r() * 2.2 : 0.5 + r() * 1.3, p: Knoten[] = [];
    let a = 1.57 + (r() - 0.5) * (dick ? 2.2 : 1.5), px = x, py = NARBE[s] + 1 + r() * 6 - OBEN;
    for (let k = 0; k <= 11 && py < LINIE[spalte(px)] - OBEN - 2; k++) {
      p.push([px, py, w * (1 - k / 11) ** 0.7 + 0.35]);
      a += (r() - 0.5) * 0.8 + (1.57 - a) * 0.12;
      px += (Math.cos(a) * l) / 11;
      py += (Math.sin(a) * l) / 11;
    }
    if (p.length > 3) rohr(b, p, 0.24, i, (ton, _nx, hoch) => [ton * 0.5, klemme(ton * (0.5 + hoch)), 0]);
  }
}

export function ufer(): Ebenen {
  const b = new Tonbild(BREITE, HOEHE, true, true), r = zufall(55);
  erde(b);
  krumen(b, r);
  for (const s of [...kies(r), ...STEINE]) stein(b, s);
  wurzeln(b, r);
  b.stimme(([ton, licht, art], x, j) => {
    const f = 1 - 0.5 * klemme(1 - (j + OBEN - NARBE[x] - 3) / 13) * (1 - bucht(x) * 0.6);
    return [ton * f, licht * f, art];
  });
  return { farbe: b.ebene(), fx: 0, fy: GEH - OBEN };
}
