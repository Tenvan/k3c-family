// Boden der Halle: hinter den Figuren kantige Platten mit Rissen und Splittern, davor die Kristallkante des Ufers aus Felsblöcken.
// Art „ufer“: Rot trägt den Ton im Schatten, Grün was das Bodenlicht zugibt, Blau den Stein.
import { glatt, hash2, klemme, rausch, ringfbm, zufall, type Ebenen, type Stueck } from '../../core';
import { Tonbild, type Werte } from '../landscape/toneImage';
import { BREITE, GEH, linie, ruhend, spalte, type Buckel } from './common';
import { block, brocken } from './rock';

const wellen = (tief: number, liste: readonly number[]): Buckel[] => liste.map((x, i) => [x, 80 + (i % 3) * 40, (i % 2 ? -1 : 1) * tief * (0.6 + 0.2 * (i % 3))]);
/** Hinterkante des Bodens gegen die Halle, Kante des Ufers und Wasserlinie. */
export const RAND = linie(593, wellen(4, [240, 700, 1180, 1690, 2200, 2650, 3140, 3580]), 7, 21);
export const KANTE = linie(643, wellen(6, [150, 470, 900, 1290, 1700, 2100, 2520, 2930, 3400]), 5, 61);
export const WASSER = linie(697, wellen(16, [330, 760, 1180, 1570, 1990, 2430, 2860, 3270, 3650]), 6, 62);

/** Gebrochene Platte an der Stelle (u, v) im Raster `n` Spalten breit: Nummer, Abstand zum Riss, Lage im Feld (oben < 0). */
function feld(u: number, v: number, n: number, seed: number): [number, number, number] {
  let d1 = 9, d2 = 9, id = 0, lage = 0;
  const iu = Math.floor(u), iv = Math.floor(v);
  for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
    const a = (((iu + i) % n) + n) % n, b = iv + j, px = iu + i + 0.12 + 0.76 * hash2(a, b, seed), py = b + 0.12 + 0.76 * hash2(a, b, seed + 1), d = Math.abs(u - px) * 0.8 + Math.abs(v - py);
    if (d < d1) [d2, d1, id, lage] = [d1, d, a * 13.7 + b * 71.3, v - py];
    else if (d < d2) d2 = d;
  }
  return [id, d2 - d1, lage];
}

const ring = (x: number, y: number, sx: number, sy: number, o: number, seed: number) => ringfbm(x, y, BREITE, sx, sy, o, seed) - 0.5;

/** Ton einer Stelle der Platten; nach vorn werden sie größer. */
function platte(x: number, y: number): Werte {
  const s = (y - RAND[spalte(x)]) / 58, tz = 1 / (s + 0.24), n = 46, u = ((x + ring(x, y, 30, 9, 2, 12) * 16) / BREITE) * n, [id, riss, oben] = feld(u, tz * 4.4 + ring(x, 2, 120, 1, 2, 13) * 1.4, n, 5);
  const eigen = rausch(id, 3, 4) - 0.5, kipp = rausch(id, 7, 6) - 0.5, fern = glatt(0.06, 0.4, s), korn = ring(x, y, 12, 3, 3, 9), dunkel = 1 - 0.65 * fern * glatt(0.1, 0, riss), saum = fern * glatt(0.05, 0.12, riss) * glatt(0.34, 0.14, riss) * glatt(-0.02, -0.3, oben);
  const blank = eigen > 0.16 ? 0.16 : 0;
  return [klemme((0.13 + eigen * 0.1 * fern + korn * 0.09 - kipp * oben * 0.12) * dunkel, 0.01, 0.9), klemme((0.24 - 0.05 * s + eigen * 0.2 * fern + korn * 0.12 - kipp * oben * 0.2 + 0.26 * saum + blank) * dunkel), 0.8];
}

/** Risse quer über mehrere Platten: dunkler Zug, darunter ein heller Rand. */
function risse(b: Tonbild, oben: number): void {
  const r = zufall(91);
  for (let i = 0; i < 96; i++) {
    let x = r() * BREITE, y = RAND[spalte(x)] + 12 + r() * 38, w = (r() - 0.5) * 1.2;
    const P: [number, number, number][] = [], n = 4 + Math.floor(r() * 4);
    for (let k = 0; k <= n; k++) {
      P.push([x, y - oben, 0.35 + 0.6 * (1 - k / n)]);
      x += Math.cos(w) * (7 + r() * 13);
      y += Math.sin(w) * (3 + r() * 4);
      w += (r() - 0.5) * 1.5;
    }
    b.zug(P, () => [0, 0, 0.8], 0.6, true);
    b.zug(P.map(([a, c, d]) => [a, c + 1.1, d * 0.5]), () => [0.2, 0.42, 0.8], 0.5, true);
  }
}

/** Geröll in Gruppen, dazwischen freie Strecken. */
function geroell(b: Tonbild, oben: number): void {
  const r = zufall(93);
  for (let i = 0; i < 52; i++) {
    const X = r() * BREITE, t = 0.15 + r() * 0.85, n = 2 + Math.floor(r() * 6);
    for (let k = 0; k < n; k++) {
      const x = X + (r() - 0.5) * 70 * (0.4 + t), y = RAND[spalte(x)] + 6 + t * 42 + (r() - 0.5) * 6, s = (1.6 + r() ** 2.2 * 8) * (0.4 + 0.7 * t);
      brocken(b, x, y - oben, s, i * 17 + k, undefined, 0.9);
    }
  }
}

function boden(): Ebenen {
  const oben = 574, b = new Tonbild(BREITE, 92, true, true).fuelle((x, j) => {
    const y = j + oben, d = y - RAND[x];
    if (d < 0 || y > KANTE[x] + 12) return null;
    const [t, g, s] = platte(x, y);
    return [t, g, s, glatt(0, 13, d)];
  });
  b.uebermale({ abstand: 4.6, l: 7, b: 1.6, winkel: (x, y) => ring(x, y, 34, 10, 2, 14) * 1.3, dreh: 0.5, seed: 8, deck: 0.5, ton: 0.12, sperre: true });
  risse(b, oben);
  const r = zufall(95);
  for (let i = 0; i < 520; i++) {
    const x = r() * BREITE, t = r(), y = RAND[spalte(x)] + 5 + t * 42;
    if (ring(x, 5, 74, 1, 2, 89) > 0.06) b.strich(x, y - oben, 0, (5 + 15 * r()) * (0.5 + t), 0.6 + 1.1 * t, [0.2, 0.72, 0.8], 0.4, i, { form: 1, var: 0.06, sperre: true });
  }
  geroell(b, oben);
  return { farbe: b.ebene(), fx: 0, fy: GEH - oben };
}

/** Blöcke der Uferkante in wechselnder Höhe und Breite, vorn einzelne Stufen am Wasser. */
function bloecke(b: Tonbild, oben: number): void {
  const r = zufall(57), reihe: [number, number, number][] = [];
  for (let x = 0; x < BREITE - 30;) {
    const w = Math.min(44 + r() ** 1.6 * 150, BREITE - x + 20);
    reihe.push([x + w * 0.5, w * 1.12, r()]);
    x += w * (0.86 + r() * 0.2);
  }
  reihe.sort((a, c) => a[2] - c[2]);
  reihe.forEach(([x, w, u], i) => {
    const o = KANTE[spalte(x)], h = WASSER[spalte(x)] - o;
    umlauf(x, w, (X) => block(b, X, o + 1 + (u - 0.35) * Math.min(14, h * 0.26) - oben, w, h + 8, i + 7));
  });
  for (let x = 20, i = 0; x < BREITE - 60; x += 34 + r() * 60, i++) {
    const o = KANTE[spalte(x)], l = WASSER[spalte(x)], h = l - o, w = 40 + r() ** 1.5 * 110, y = o + h * (0.34 + r() * 0.24);
    if (h > 40 && ring(x, 4, 120, 1, 2, 77) > 0) umlauf(x, w, (X) => block(b, X, y - oben, w, l - y + 8, i + 613, 0.75));
  }
}

/** Was über den Rand des Rings ragt, kommt auf der anderen Seite noch einmal. */
function umlauf(x: number, w: number, f: (x: number) => void): void {
  f(x);
  if (x - w < 0) f(x + BREITE);
  if (x + w > BREITE) f(x - BREITE);
}

/** Nester am Wasser: ein großer Stein, daneben kleinere. */
function nester(b: Tonbild, oben: number): void {
  const r = zufall(303);
  for (let x = 40, i = 0; x < BREITE - 40; x += 60 + r() ** 1.5 * 240, i++) {
    const s = 7 + r() ** 1.5 * 24;
    for (let k = 0; k < (s > 12 ? 4 : 2); k++) {
      const X = x + (r() < 0.5 ? -1 : 1) * s * (0.9 + r()), q = s * (0.2 + 0.24 * r());
      brocken(b, X, WASSER[spalte(X)] + 1 - r() * 4 - oben, q, i * 9 + k + 3, undefined, 0.8);
    }
    brocken(b, x, WASSER[spalte(x)] - r() * 6 - oben, s, i + 1200, undefined, 0.85);
  }
}

function ufer(): Ebenen {
  const oben = 628, b = new Tonbild(BREITE, 100, true, true).fuelle((x, j) => {
    const y = j + oben, d = y - KANTE[x] - 2;
    return d < 0 || y > WASSER[x] + 3 ? null : [0.07 + 0.06 * (ring(x, y, 20, 8, 3, 4) + 0.5), 0.08 * Math.exp(-d / 14), 0.8, Math.min(1, d + 0.2)];
  });
  bloecke(b, oben);
  b.uebermale({ abstand: 3.4, l: 4.6, b: 1.2, winkel: (x, y) => ring(x, y, 26, 12, 2, 9) * 1.6, dreh: 0.5, seed: 8, deck: 0.42, ton: 0.14, sperre: true });
  nester(b, oben);
  // Unter der Wasserlinie endet der Fels, dicht darüber ist er dunkel und nass
  for (let x = 0; x < BREITE; x++) for (let y = Math.floor(WASSER[x]) + 5; y < oben + 100; y++) b.leere(x, y - oben);
  b.stimme(([t, g, s], x, y) => {
    const k = 0.45 + 0.55 * glatt(0, 12, WASSER[x] + 3 - y - oben);
    return [t * k, g * k, s];
  });
  return { farbe: b.ebene(), fx: 0, fy: GEH - oben };
}

/** Heller Saum, wo das stille Wasser die Steine berührt; wird addiert. */
function wassersaum(): Ebenen {
  const oben = 660, b = new Tonbild(BREITE, 60, true), r = zufall(311);
  for (let i = 0; i < 1500; i++) {
    const x = r() * BREITE, nest = ring(x, 3, 46, 1, 2, 91), w = Math.atan2(WASSER[spalte(x + 8)] - WASSER[spalte(x - 8)], 16), k = r();
    if (nest > 0.03) b.strich(x, WASSER[spalte(x)] + 4 + r() * 4 - oben, w, 4 + r() * 12, 0.6 + k * 1.1, [0.36, 0.8, 0.9], 0.45, i, { form: 1, var: 0 });
  }
  const f = b.ton.kopie();
  for (let i = 0; i < f.d.length; i += 4) [f.d[i], f.d[i + 1], f.d[i + 2]] = [0.36 * f.d[i + 3], 0.8 * f.d[i + 3], 0.9 * f.d[i + 3]];
  return { farbe: f, fx: 0, fy: GEH - oben };
}

const rund = { ring: true };
export const grund: Stueck[] = [ruhend('boden', boden, rund), ruhend('ufer', ufer, rund), ruhend('wassersaum', wassersaum, rund)];
