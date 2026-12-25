// Eisen-Ader des Eisenstollens: grobe, blanke Würfel aus Erz stecken in rostrotem Fels, der neben dem grauen Mauerwerk auffällt. An der Kette hängt ein Brocken über der Lore.
import { fbm, hash2, klemme, mix3, type Ebenen, type RGB, type Stueck } from '../../core';
import { haufen, toene, type Klotz, type Toene } from '../depths/common';
import { balken, bund, kette, reif } from '../mine/timber';
import { Bau, type Zug } from '../shared/build/sheet';
import { stueck } from '../things/common';
import { entlang, hacke, kerben, kluft, lore, ruhig, schutt, type Ladung } from '../veins/kit';
import { markierung } from '../veins/mark';

const FELS = toene('#6e4032', '#2b1614', '#a66a50'), ERZ = toene('#627a93', '#1c2735', '#dcebf8'), ROST = toene('#a34a22', '#4c2012', '#d97a42'), LICHT: RGB = [0.52, 0.74, 1];

/** Erzwürfel, um `w` gekippt: helle Deckfläche, blanke Front, dunkle Seite; (x, y) = Mitte. */
function wuerfel(b: Bau, x: number, y: number, s: number, w: number, seed: number): void {
  const c = Math.cos(w), q = Math.sin(w), P = (u: number, v: number): [number, number] => [x + (u * c - v * q) * s, y + (u * q + v * c) * s], t: [number, number] = [0.46, -0.36];
  const flaeche = (p: Zug, k: number, nx: number, ny: number) => {
    const farbe = (X: number, Y: number): RGB => {
      // Blankes Metall: ein breiter Glanzstreifen läuft schräg über die Fläche, dazwischen bleibt es dunkel; Rost sitzt in Flecken
      const u = ((X - x) * c + (Y - y) * q) / s, v = ((Y - y) * c - (X - x) * q) / s, n = fbm(X / 10 + seed, Y / 2.4, 3, seed) - 0.5, glanz = Math.exp(-(((u + v * 0.6 - 0.24 + 0.5 * hash2(seed, 5)) / 0.17) ** 2)), r = fbm(X / 9 + seed, Y / 9, 3, seed + 6);
      const stahl = mix3(mix3(ERZ[1], ERZ[0], klemme(k + 0.12 - v * 0.85 + n * 0.85)), ERZ[2], klemme((k - 0.5) * 0.9 + glanz * 0.85 * k + n * 0.2));
      return mix3(stahl, r > 0.7 ? ROST[2] : ROST[0], klemme((r - 0.61) * 9) * 0.85);
    };
    b.form(p, { f: farbe, rund: 1.6, ao: 0.6, aoR: 6, glanz: 0.55, win: entlang(p, w) });
    b.neige(nx * c - ny * q, nx * q + ny * c);
  };
  const A = P(-0.5, 0.5), B = P(0.5, 0.5), C = P(0.5, -0.5), D = P(-0.5, -0.5), h = (p: [number, number]): [number, number] => [p[0] + (t[0] * c - t[1] * q) * s, p[1] + (t[0] * q + t[1] * c) * s];
  flaeche([B, h(B), h(C), C], 0.1, 0.8, 0.15);
  flaeche([D, C, h(C), h(D)], 0.95, 0, -0.7);
  flaeche([A, B, C, D], 0.5, -0.3, 0.2);
  for (const [p, z] of [[D, C], [C, B], [C, h(C)]]) b.strich([[...p, 0.4], [(p[0] + z[0]) / 2, (p[1] + z[1]) / 2, 0.4 + s * 0.016], [...z, 0.3]], ERZ[2], { nur: true, a: 0.85, glanz: 1 }).leuchte(LICHT, 0.24);
}
const last: Ladung = (b, x, y, s, seed) => wuerfel(b, x, y, s * 0.78, (hash2(seed, 2) - 0.5) * 1.3, seed);

/** Nester aus Würfeln: x, y, Kante, Kippung. */
const NESTER = [[-52, -164, 30, -0.28], [-84, -128, 34, 0.34], [-34, -128, 52, 0.1], [12, -138, 26, -0.42], [-98, -76, 26, -0.2], [-60, -74, 44, -0.32], [-4, -76, 38, 0.36], [-90, -30, 38, 0.16], [-34, -28, 48, -0.1], [10, -34, 24, 0.5]] as const;
/** Platten aus Fels vor den Würfeln: So stecken sie im Fels, statt darauf zu liegen. */
const PLATTEN: Klotz[] = [[-64, -96, 46, 20, 11, 681], [-12, -96, 40, 16, 11, 683], [-112, -96, 30, 26, 11, 687], [-76, -148, 34, 16, 11, 691], [-16, -158, 36, 16, 11, 693]];

/** Rost, der unter den Nestern den Fels hinunterläuft. */
function rost(b: Bau, [f, d, h]: Toene): void {
  for (const [x, y, l] of [[-100, -96, 40], [30, -120, 60], [60, -92, 50], [-40, -140, 44], [20, -66, 46], [92, -60, 40]]) for (let i = -2; i <= 2; i++) b.strich([[x + i * 4, y, 3], [x + i * 4.2, y + l * 0.5, 2.2], [x + i * 4.3, y + l * (1 - 0.18 * Math.abs(i)), 0.3]], [f, d, h][Math.abs(i) % 3], { nur: true, a: 0.3, rund: 2 });
}

/** Galgen aus Eisenbalken mit Kette, daran ein großer Erzwürfel. */
function galgen(b: Bau): void {
  balken(b, [108, 7], [106, -190], 5.2, { seed: 621, rund: 0.35 });
  balken(b, [118, -184], [34, -188], 5, { seed: 622, rund: 0.35 });
  balken(b, [105, -140], [70, -183], 3.6, { seed: 623 });
  reif(b, [107, -150], 5.2, 624, Math.PI / 2, 4);
  bund(b, [106, -182], 6, 2, 625);
  kette(b, 54, -184, -128, 8, 626);
  wuerfel(b, 50, -108, 32, 0.16, 627);
  b.strich([[34, -124, 1.6], [54, -130, 1.8], [72, -118, 1.6]], [0.2, 0.19, 0.2], { ao: 0.5, aoR: 3, glanz: 0.5 });
}

function eisenader(): { e: Ebenen; punkte: Record<string, [number, number]> } {
  const b = new Bau(250, 208, 14, 3);
  haufen(b, [[-34, 2, 166, 204, 22, 601], [50, 4, 128, 136, 18, 607], [-98, 5, 60, 118, 15, 611]] as Klotz[], FELS, { rauh: 0.55 });
  kerben(b, [0, -170, 100, -60], 14, 613, FELS[1]);
  kluft(b, [[-104, -4], [-112, -70], [-98, -140], [-60, -182], [-6, -176], [26, -140], [18, -70], [12, -4]], LICHT, [-46, -90], 110, 0.12);
  rost(b, ROST);
  NESTER.forEach(([x, y, s, w], i) => wuerfel(b, x, y, s, w, 631 + i * 3));
  haufen(b, PLATTEN, FELS, { rauh: 0.6 });
  haufen(b, [[-108, 7, 40, 30, 13, 651], [-4, 8, 40, 22, 13, 653]] as Klotz[], FELS);
  galgen(b);
  lore(b, 58, 7, 0.98, 660, last);
  hacke(b, -58, -58, 0.3, 1.12);
  schutt(b, -112, 14, 8, 670, FELS, last);
  b.licht(-46, -110, 130, 0.34, undefined, LICHT);
  return { e: b.fertig(), punkte: b.punkte };
}

const markiert = () => markierung({ mast: [-106, 6], hoch: 238, nach: -1, kreuz: [-34, -128], gross: 38, seil: [[-74, -34], [14, -34]] }, 320, 250);

export const stuecke: Stueck[] = [stueck('objekte/ader-eisen', { idle: ruhig(eisenader), 'idle+markiert': ruhig(markiert) })];
