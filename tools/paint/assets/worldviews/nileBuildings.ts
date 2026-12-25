// Pyramiden, Sphinx, Tempeltor und Segelboote der Welt Nil. Maße in Punkten, Grundlinie y.
import { Bild, fbm, glatt, hash2, klemme, reihe, strich, weich, zug, type RGB } from '../../core';
import { flaeche, pinsle } from './build';
import { relief } from './relief';
import { H, W, type P2, type P3 } from './stage';

/** Pyramide mit zwei sichtbaren Seiten; die Kante steht bei `kante` (Anteil der Breite), Licht von `lx`. */
export function pyramide(z: Bild, cx: number, y: number, breit: number, hoch: number, f: RGB[], lx: number, o: { kante: number; lage: number; kappe?: boolean; seed: number }): void {
  const spitze: P2 = [cx, y - hoch], links: P2 = [cx - breit / 2, y], rechts: P2 = [cx + breit / 2, y], fuss: P2 = [cx - breit / 2 + breit * o.kante, y + breit * 0.035];
  const seite = (p: P2[], hell: number, neig: number) => flaeche(z, p, (x, Y) => {
    const t = klemme((Y - spitze[1]) / hoch), l = o.lage, h = Y - spitze[1] + 40 + (x - cx) * neig + (fbm(x / 60, Y / 60, 2, o.seed) - 0.5) * o.lage * 0.5, lage = Math.floor(h / l), v = h / l - lage;
    const stein = hash2(Math.floor((x + (lage % 2) * o.lage) / (o.lage * 2.1) + hash2(lage, 1, 3)), lage, o.seed) - 0.5, glattung = o.kappe ? glatt(0.2, 0.14, t + (fbm(x / 16, Y / 10, 3, o.seed) - 0.5) * 0.08) : 0;
    const grob = stein * 0.12 + (v < 0.35 ? 0.09 : 0) - glatt(0.72, 1, v) * 0.15;
    return reihe(f, hell + grob * (1 - glattung) + (fbm(x / 60, Y / 46, 4, o.seed + 3) - 0.5) * 0.3 - 0.1 * t + glattung * 0.16);
  });
  const licht = lx > 0 ? [0.28, 0.64] : [0.64, 0.28];
  seite([spitze, fuss, links], licht[0], -0.045);
  seite([spitze, rechts, fuss], licht[1], 0.045);
  // Ausgebrochene Kanten: kleine Stufen am Umriss
  for (const [e, s] of [[links, -1], [rechts, 1]] as [P2, number][]) for (let i = 0; i < hoch / o.lage; i++) {
    const t = (i + hash2(i, s, o.seed)) / (hoch / o.lage), x = cx + (e[0] - cx) * t, Y = spitze[1] + hoch * t, g = o.lage * (0.4 + hash2(i, 4 + s, o.seed) * 0.8);
    if (hash2(i, 9 + s, o.seed) < 0.55) flaeche(z, [[x - g * 0.7, Y - g * 0.5], [x + g * 0.7, Y - g * 0.5], [x + g * 0.7, Y + g], [x - g * 0.7, Y + g]], () => reihe(f, licht[s > 0 ? 1 : 0] + 0.05));
  }
  zug(z, [[...spitze, 0.6], [...fuss, 1.6]] as P3[], () => reihe(f, Math.max(...licht) + 0.16), 0.5);
}

/** Umrisse der Sphinx in der Seitenansicht mit Blick nach rechts. */
const LEIB: P2[] = [[-150, 2], [-152, -34], [-140, -58], [-112, -68], [-60, -64], [-10, -60], [14, -70], [26, -84], [58, -84], [64, -60], [62, -34], [84, -26], [150, -24], [166, -16], [168, 2]];
const KOPFTUCH: P2[] = [[8, -58], [12, -96], [20, -124], [38, -138], [60, -138], [74, -128], [78, -114], [72, -100], [64, -88], [66, -58], [52, -52], [34, -64]];
const GESICHT: P2[] = [[56, -132], [75, -127], [80, -116], [83, -108], [80, -103], [82, -96], [78, -86], [66, -82], [58, -92], [54, -112]];

/** Sphinx im Gegenlicht: Der Umriss, weich gezeichnet, ergibt die Wölbung; Oberkanten glühen, die Flanke liegt im Schatten. */
export function sphinx(z: Bild, x: number, y: number, k: number, f: RGB[], lx: number): void {
  const m = new Bild(Math.ceil(350 * k), Math.ceil(170 * k)), ox = Math.floor(x - 165 * k), oy = Math.floor(y - 150 * k), lege = (p: P2[]) => p.map(([u, v]): P2 => [x + u * k - ox, y + v * k - oy]);
  for (const p of [LEIB, KOPFTUCH, GESICHT]) flaeche(m, lege(p), () => [1, 1, 1]);
  const weit = weich(m, 11 * k), eng = weich(m, 3 * k), an = (b: Bild, X: number, Y: number) => b.d[(klemme(Y - oy, 0, b.h - 1) * b.w + klemme(X - ox, 0, b.w - 1)) * 4 + 3];
  const wellen = (u: number, v: number) => Math.exp(-(((u + 96) / 40) ** 2) - ((v + 26) / 26) ** 2) * 16 + Math.exp(-(((v + 13) / 7) ** 2)) * 7 * glatt(20, 60, u);
  relief(z, {
    feld: { x0: ox, y0: oy, w: m.w, h: Math.ceil(151 * k) }, farben: f, grund: 0.06, strich: [8, 1.8], seed: 4, korn: 0.14,
    deck: (X, Y) => an(m, X, Y), licht: () => [{ r: [lx, -0.8, 0.12], k: 0.7 }, { r: [0.3, 0.2, 0.9], k: 0.1 }],
    hoehe: (X, Y) => (an(weit, X, Y) * 26 + an(eng, X, Y) * 7 + wellen((X - x) / k, (Y - y) / k)) * k,
    ton: (X, Y) => { const u = (X - x) / k, v = (Y - y) / k, tuch = v < -60 && u > 6 && u < 54 + (v + 130) * 0.05; return (tuch ? (Math.floor(v / 4.5) % 2 ? -0.09 : 0.07) : 0) - 0.07 * glatt(0.6, 1, (((v + 200) / 13) % 1)) * Number(!tuch); },
  });
  zug(z, [[x + 63 * k, y - 114 * k, 1.5 * k], [x + 73 * k, y - 114 * k, 1.7 * k]], () => reihe(f, 0.02), 0.8);
  zug(z, [[x + 70 * k, y - 95 * k, k], [x + 79 * k, y - 96 * k, 0.7 * k]], () => reihe(f, 0.04), 0.8);
}

/** Tempeltor aus zwei schrägen Türmen, davor zwei Obelisken und Kolosse. */
export function tempel(x: number, y: number, k: number, f: RGB[], lx: number, tuch: RGB[], feuer: RGB): Bild {
  const z = new Bild(W, H), p = (l: P2[]) => l.map(([u, v]): P2 => [x + u * k, y + v * k]);
  const mauer = (l: P2[], hell: number, bild = false) => flaeche(z, p(l), (X, Y) => {
    const u = (X - x) / k, v = (Y - y) / k, lage = Math.floor(v / 7), fuge = glatt(0.8, 1, v / 7 - lage), zeichen = bild && v > -128 && v < -20 && fbm(u / 5 + 40, v / 8, 2, 9) > 0.56 ? -0.13 : 0;
    return reihe(f, hell + (hash2(Math.floor(u / 14 + (lage % 2) * 0.5), lage, 3) - 0.5) * 0.1 - fuge * 0.08 + zeichen + (fbm(X / 24, Y / 20, 3, 5) - 0.5) * 0.26 - 0.12 * glatt(-30, 0, v));
  });
  const hell = (s: number) => (s * lx > 0 ? 0.6 : 0.42);
  mauer([[-34, -104], [34, -104], [34, 0], [-34, 0]], 0.36);
  mauer([[-14, -76], [14, -76], [14, 0], [-14, 0]], 0.02);
  flaeche(z, p([[-13, -60], [13, -60], [13, 0], [-13, 0]]), (_X, Y) => { const t = glatt(y - 74 * k, y, Y); return [feuer[0] * t, feuer[1] * t * 0.8, feuer[2] * t * 0.6]; }, 0.7);
  for (const s of [-1, 1]) {
    mauer([[s * 34, 0], [s * 40, -138], [s * 104, -138], [s * 114, 0]], hell(s), true);
    mauer([[s * 34, -138], [s * 32, -152], [s * 112, -152], [s * 110, -138]], hell(s) + 0.14);
    for (const u of [56, 88]) {
      zug(z, [[x + s * u * k, y, 1.6 * k], [x + s * u * k, y - 178 * k, k]], () => reihe(f, 0.16));
      zug(z, [[x + s * u * k, y - 176 * k, 1.4 * k], [x + (s * u + 14) * k, y - 170 * k, 3.4 * k], [x + (s * u + 30) * k, y - 172 * k, k]], (t) => reihe(tuch, 0.4 + 0.4 * t));
    }
    mauer([[s * 134 - 6, 4], [s * 134 - 4.4, -150], [s * 134, -162], [s * 134 + 4.4, -150], [s * 134 + 6, 4]], 0.46);
    strich(z, x + s * 134 * k, y - 157 * k, 1.57, 5 * k, 2.6 * k, [1.2, 0.95, 0.5], 1, 3, { form: 1, var: 0 });
    mauer([[s * 22 - 8, 0], [s * 22 - 9, -26], [s * 22 - 5, -40], [s * 22 - 5, -52], [s * 22 + 5, -52], [s * 22 + 5, -40], [s * 22 + 9, -26], [s * 22 + 8, 0]], 0.66);
  }
  return pinsle(z, [x - 160 * k, y - 190 * k, x + 160 * k, y + 10 * k], 0.45);
}

/** Feluke mit schrägem Dreieckssegel; `s` = Fahrtrichtung. */
export function feluke(z: Bild, x: number, y: number, k: number, s: number, f: { segel: RGB[]; holz: RGB[] }, lx: number): void {
  const p = (l: P2[]) => l.map(([u, v]): P2 => [x + u * s * k, y + v * k]);
  zug(z, [[x - 4 * s * k, y - 6 * k, 2 * k], [x - 2 * s * k, y - 92 * k, 1.2 * k]], () => reihe(f.holz, 0.3));
  const saum = Array.from({ length: 13 }, (_v, i): P2 => { const t = i / 12; return [44 - 6 * Math.sin(t * Math.PI) - t * 80, -14 + Math.sin(t * Math.PI) * 7 - t * 8]; });
  flaeche(z, p([[-30, -148], ...saum]), (X, Y) => {
    const u = ((X - x) / k) * s, v = (Y - y) / k, naht = Math.abs(((((u * 0.8 + v * 0.25) / 11) % 1) + 1) % 1 - 0.5) > 0.45 ? -0.07 : 0;
    return reihe(f.segel, 0.52 + (u / 60) * s * lx * 0.3 + Math.sin((u - v * 0.3) / 13) * 0.07 + naht + (fbm(X / 14, Y / 22, 3, 3) - 0.5) * 0.16 - 0.14 * glatt(-40, -10, v));
  });
  zug(z, [[x + 47 * s * k, y - 12 * k, 1.6 * k], [x - 31 * s * k, y - 152 * k, k]], () => reihe(f.holz, 0.46));
  flaeche(z, p([[-64, -16], [-50, -9], [0, -6], [44, -9], [66, -20], [56, 0], [40, 7], [-40, 7], [-56, 0]]), (X, Y) => {
    const planke = (((Y - y) / k + 40) % 5) < 1.1 ? -0.1 : 0;
    return reihe(f.holz, 0.34 + ((X - x) / 66 / k) * lx * 0.2 + ((y - Y) / 14 / k) * 0.16 + planke);
  });
  flaeche(z, p([[-40, -9], [-37, -22], [-31, -27], [-26, -21], [-22, -8]]), () => reihe(f.holz, 0.12));
}
