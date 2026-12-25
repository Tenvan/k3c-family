// Truppen in Sengoku: Übungshalle (Kaserne), Rüstkammer und das Feldlager der herrenlosen Krieger, bei denen neue Untertanen warten.
import { fbm, glied, kurve, type Pt } from '../../core';
import { BLAU, LEINEN, SEIL, stimme, STROH, type Ton } from '../shared/build/materials';
import { sack } from '../houses/goods';
import { Haus } from '../houses/sheet';
import { balken, stange } from '../houses/timber';
import { schwert, speer } from '../houses/weapons';
import { feuerstelle } from '../houses-nil/troops';
import { beschlag, lampion, rohr, standarte } from './goods';
import { abschluss, halle, haus, schild } from './home';
import { dach, fachwand, giebel, papier, schiebetuer, vorhang } from './parts';
import { anteil, ART, INDIGO, LACK, MATTE, ZEDER, ZINNOBER, type Nr } from './stuffs';

/** Rüstung auf dem Ständer: geschnürte Platten, breite Schulterstücke, Helm mit Sichel. */
export function kriegerruestung(h: Haus, x: number, y: number, hoch: number, t: Ton, zier: Ton, seed: number): void {
  const s = hoch / 80, platte = (p: Pt[], k = 0) => h.form(kurve(p.map(([a, c, e]): Pt => [x + a * s, y + c * s, e ?? 0]), true, 5), { f: (X, Y) => stimme(t, k + (Math.abs((((Y - y) / (4.4 * s)) % 1) + 0.5) < 0.16 ? -0.8 : 0.25) + (fbm(X / 4, Y / 4, 2, seed) - 0.5) * 0.6), rund: 5 * s, ao: 0.6, aoR: 4, glanz: 0.35 });
  balken(h, [x, y, x, y - 40 * s], 2 * s, seed, ZEDER);
  h.form([[x - 17 * s, y], [x - 15 * s, y - 9 * s], [x + 15 * s, y - 9 * s], [x + 17 * s, y]], { f: stimme(LACK, 0.3), rund: 3, glanz: 0.4, ao: 0.6, aoR: 4 });
  for (const q of [-1, 0, 1]) platte([[q * 9 - 5.4, -10, 1], [q * 8 - 4.6, -27, 1], [q * 8 + 4.6, -27, 1], [q * 9 + 5.4, -10, 1]], -0.2);
  platte([[-12, -26, 1], [-13, -48], [-10, -57, 1], [10, -57, 1], [13, -48], [12, -26, 1]]);
  for (const q of [-1, 1]) platte([[q * 10, -58, 1], [q * 20, -54, 1], [q * 22, -35, 1], [q * 13, -36, 1]], 0.1);
  h.strich([[x - 12 * s, y - 30 * s, 1.6 * s], [x + 12 * s, y - 30 * s, 1.6 * s]], stimme(zier, 0.2), { glanz: 0.6 });
  // Maske, Helmglocke mit Nackenschutz und Sichel
  h.form(kurve([[x - 6 * s, y - 60 * s], [x, y - 57 * s], [x + 6 * s, y - 60 * s], [x + 6 * s, y - 68 * s], [x - 6 * s, y - 68 * s]], true, 5), { f: stimme(LACK, 0.6), rund: 3, ao: 0.4, aoR: 3 });
  platte([[-15, -61, 1], [-10, -72], [10, -72], [15, -61, 1], [8, -66], [-8, -66]], -0.1);
  h.form(kurve([[x - 10 * s, y - 68 * s, 1], [x - 8 * s, y - 77 * s], [x, y - 81 * s], [x + 8 * s, y - 77 * s], [x + 10 * s, y - 68 * s, 1]], true, 6), { f: stimme(t, 0), rund: 5, glanz: 0.6, ao: 0.4, aoR: 3 });
  for (const q of [-1, 1]) h.form(glied([[x, y - 71 * s, 1.7 * s], [x + q * 9 * s, y - 78 * s, 1.6 * s], [x + q * 13 * s, y - 91 * s, 0.4]], 5), { f: stimme(zier, 0.4), rund: 1.6, glanz: 0.8, ao: 0.4, aoR: 2 });
}

/** Übungspfahl aus gebundenem Stroh. */
function strohpfahl(h: Haus, x: number, hoch: number, nr: Nr): void {
  balken(h, [x, 4, x, -hoch], 2.6, 50, ZEDER);
  balken(h, [x - 20, -hoch * 0.66, x + 20, -hoch * 0.68], 2.4, 51, ZEDER);
  h.form(kurve([[x - 8, -12, 1], [x - 11, -hoch * 0.5], [x - 7, -hoch * 0.86, 1], [x + 7, -hoch * 0.86, 1], [x + 11, -hoch * 0.5], [x + 8, -12, 1]], true, 5), { f: (X, Y) => stimme(STROH, Math.sin(X * 2.1) * 0.5 + (fbm(X / 2, Y / 12, 2, 5) - 0.5)), rund: 7, ao: 0.6, aoR: 4 });
  for (const v of [0.24, 0.5, 0.74]) h.form(glied([[x - 10, -hoch * v, 1.6], [x, -hoch * v + 1.6, 1.8], [x + 10, -hoch * v, 1.6]]), { f: SEIL, rund: 1.4, ao: 0.5, aoR: 2 });
  h.form(kurve([[x - 17, -hoch * 0.86, 1], [x, -hoch - 7, 1], [x + 17, -hoch * 0.86, 1], [x, -hoch * 0.83]], true, 5), { f: (X, Y) => stimme(nr > 3 ? LACK : MATTE, Math.sin(Math.hypot(X - x, Y + hoch) * 1.4) * 0.4 + 0.1), rund: 6, ao: 0.6, aoR: 4 });
}

export function kaserne(nr: Nr): Haus {
  const t = anteil(nr), traufe = -86 - 8 * t, hoch = 54 + 10 * t, turm = -132 - 26 * t, h = new Haus(292, 222);
  // Trommelturm links
  fachwand(h, nr, { x0: -128, x1: -80, oben: turm, unten: 2, n: 2, seed: 12, bretter: 56 });
  papier(h, nr, -104, turm + 40, 12, 20);
  dach(h, nr, { x: -104, y: turm + 3, h: 34 + 4 * t, first: 14, traufe: 40, wand: 24, seed: 13, ecke: 8 });
  // Übungshalle mit großem Giebel
  haus(h, nr, { x: 30, w: 84, traufe, h: hoch, seed: 10, n: 5, fuss: 10, first: 58, ueber: 20 });
  giebel(h, 30, traufe - 3, 50, hoch * 0.86, nr, 15, nr > 3);
  schiebetuer(h, nr, -20, 66, -11, 54, 4, 1);
  for (const x of [-38, 92]) papier(h, nr, x, -34, 9, 28);
  vorhang(h, 2, 44, traufe + 8, 16, 16, nr > 2 ? BLAU : INDIGO);
  // Speere im Gestell
  for (const [i, x] of [-62, -54, -46, -38].entries()) if (i < 1 + nr) speer(h, x, 2, 96 + (i % 2) * 7, 0.02 * (i - 1.5), 20 + i, i % 2 === 0);
  for (const y of [-26, -58]) balken(h, [-68, y, -32, y], 2, 24 - y, ART[nr].holz);
  lampion(h, -66, -62 - 2 * t, 'licht', 1.1, 76);
  if (nr >= 2) lampion(h, 50, traufe + 20, 'licht2', 1, 66, 0.42);
  strohpfahl(h, 118, 74 + nr * 2, nr);
  if (nr >= 2) for (const x of [-138, 134]) standarte(h, x, 3, 118 + nr * 6, 62, 6, 40 + Math.abs(x), x < 0 ? ZINNOBER : BLAU);
  abschluss(h, nr, { first: [30, traufe - hoch + 5, 58], kristall: [84, 3, 20], gras: [-138, 138], seed: 54 });
  return h;
}

/** Waffen links, Rüstungen rechts; mit jeder Stufe wird es mehr. */
function schaustuecke(h: Haus, nr: Nr): void {
  const z = beschlag(nr);
  for (const [i, y] of [-24, -42, -60].entries()) { if (i > nr) continue; balken(h, [-138, y + 3, -92, y + 3], 1.7, 10 + i, ZEDER); schwert(h, [-137, y, Math.PI / 2 - 0.02, 0.76], 12 + i, z); }
  for (const x of [-140, -90]) balken(h, [x, 2, x, -68], 2, 15 + x, ZEDER);
  for (let i = 0; i < Math.min(4, nr); i++) speer(h, -78 + i * 8, 1, 74 + (i % 2) * 5, 0.02 * (i - 1.5), 17 + i, i % 2 === 1);
  const farben: Ton[] = [LACK, ZINNOBER, INDIGO];
  for (const [i, x] of [70, 122, 96].entries()) if (i < 1 + nr / 2) kriegerruestung(h, x, 2, i === 2 ? 72 : 78, farben[i], z, 30 + i);
}

export function ruestkammer(nr: Nr): Haus {
  const t = anteil(nr), traufe = -92 - 8 * t, tor = -124 - 20 * t, h = new Haus(336, 226);
  halle(h, nr, { x0: -148, x1: -36, oben: traufe, pfosten: [-146, -40], licht: 0.8, seed: 10 });
  halle(h, nr, { x0: 36, x1: 148, oben: traufe, pfosten: [40, 146], licht: 0.8, seed: 11 });
  schaustuecke(h, nr);
  dach(h, nr, { x: 0, y: traufe + 3, h: 40 + 6 * t, first: 122, traufe: 164, wand: 148, seed: 40 });
  // Torbau in der Mitte mit Prunkgiebel
  fachwand(h, nr, { x0: -36, x1: 36, oben: tor, unten: 2, n: 2, seed: 42, bretter: 0 });
  schiebetuer(h, nr, -24, 24, 1, 62, 2, 1);
  papier(h, nr, -17, -82 - 6 * t, 9, 18);
  papier(h, nr, 17, -82 - 6 * t, 9, 18);
  dach(h, nr, { x: 0, y: tor + 3, h: 38 + 8 * t, first: 26, traufe: 60, wand: 36, seed: 43 });
  giebel(h, 0, tor - 1, 38, 30 + 6 * t, nr, 44, true);
  vorhang(h, -24, 24, -72, 16, 45, nr > 2 ? BLAU : INDIGO);
  for (const [i, x] of [-90, 95].entries()) lampion(h, x, traufe + 18, i ? 'licht2' : 'licht', 1.1, 88);
  if (nr >= 4) for (const q of [-1, 1]) standarte(h, q * 50 - 6, 3, 112, 66, 6, 60 + q);
  abschluss(h, nr, { first: [0, tor - 33 - 8 * t, 26], kristall: [-156, 2, 18], gras: [-154, 154], seed: 66 });
  return h;
}

/** Stoffbahnen des Feldlagers je Biom: helles Leinen, graues Tuch der Höhlen, dunkles Rot. */
const BAHN: Record<1 | 2 | 3, Ton> = { 1: LEINEN, 2: { g: [0.5, 0.49, 0.53], d: [0.26, 0.26, 0.32], h: [0.7, 0.69, 0.72] }, 3: { g: [0.44, 0.2, 0.17], d: [0.2, 0.09, 0.09], h: [0.64, 0.36, 0.28] } };

/** Vorhang des Feldherrn: Stoffwand zwischen Stangen, oben offen, mit Streifen und Wappenkreisen. */
function feldvorhang(h: Haus, x0: number, x1: number, oben: number, t: Ton, seed: number): void {
  const n = Math.round((x1 - x0) / 34), w = (x1 - x0) / n, rand: Pt[] = [];
  for (let i = 0; i <= n; i++) rand.push([x0 + i * w, oben, 1], ...(i < n ? [[x0 + (i + 0.5) * w, oben + 5] as Pt] : []));
  h.form(kurve([...rand, [x1 + 2, -4, 1], [(x0 + x1) / 2, -1], [x0 - 2, -4, 1]], true, 5), { f: (X, Y) => { const v = (Y - oben) / -oben; return stimme(v > 0.2 && v < 0.34 ? INDIGO : t, Math.sin(X * 0.24 + Math.sin(Y * 0.05) * 2) * 0.5 + (fbm(X / 12, Y / 26, 2, seed) - 0.5)); }, rund: 8, ao: 0.6, aoR: 6, win: 1.57 });
  for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * w, y = oben * 0.44; h.form(Array.from({ length: 16 }, (_v, k): [number, number] => [x + Math.cos(k * 0.393) * 8.4, y + Math.sin(k * 0.393) * 8.4]), { f: stimme(ZINNOBER, 0), rund: 1.4, ao: 0.1, aoR: 1 }); h.form(kurve([[x - 4.6, y + 3, 1], [x - 5, y - 4, 1], [x - 2, y - 1], [x, y - 5.4, 1], [x + 2, y - 1], [x + 5, y - 4, 1], [x + 4.6, y + 3, 1]], true, 2), { f: LEINEN.h, rund: 1, ao: 0 }); }
  for (let i = 0; i <= n; i++) rohr(h, x0 + i * w, 4, x0 + i * w, oben - 9, 1.9, seed + i);
}

/** Unterstand aus Strohmatten, vorn offen. */
function mattenhuette(h: Haus, x: number, w: number, hoch: number, seed: number): void {
  h.form([[x - w * 0.8, 3], [x - w * 0.1, -hoch * 0.9], [x + w * 0.8, 3]], { f: [0.18, 0.12, 0.08], rund: 4, lk: 0.5, ao: 0.4, aoR: 5 }).leuchte((X, Y) => { const v = Math.max(0, 1 - Math.hypot((X - x) / (w * 0.6), (Y + hoch * 0.25) / (hoch * 0.6))) * 0.34; return [v, v * 0.56, v * 0.24]; });
  h.form(kurve([[x - w * 0.42, 3, 1], [x - w * 0.36, -8], [x + w * 0.4, -8], [x + w * 0.46, 3, 1]], true, 4), { f: (X) => stimme(MATTE, Math.sin(X * 1.2) * 0.4), rund: 3, ao: 0.4, aoR: 3 });
  for (const q of [-1, 1]) h.form([[x, -hoch], [x + q * 8, -hoch + 3], [x + q * (w + 5), 0], [x + q * (w - 15), 3]], { f: (X, Y) => stimme(STROH, Math.sin((X * q + Y * 1.4) * 0.55) * 0.4 + (fbm(X / 2, Y / 9, 2, seed) - 0.5) * 1.4), rund: 5, ao: 0.6, aoR: 6, win: q * 0.95 }).neige(q * 0.35, -0.2);
  rohr(h, x - 7, -hoch - 9, x + 8, -hoch + 6, 1.9, seed + 1);
  rohr(h, x + 7, -hoch - 9, x - 8, -hoch + 6, 1.9, seed + 2);
}

/** Reisehut aus Stroh, an einem Stab abgelegt. */
const reisehut = (h: Haus, x: number, y: number, w: number): void => void h.form(kurve([[x - w, y, 1], [x - w * 0.5, y - w * 0.4], [x, y - w * 0.62], [x + w * 0.5, y - w * 0.4], [x + w, y, 1], [x, y + w * 0.12]], true, 6), { f: (X, Y) => stimme(MATTE, Math.sin(Math.hypot(X - x, (Y - y + w * 0.6) * 1.5) * 1.3) * 0.45), rund: 5, ao: 0.6, aoR: 4 });

export function rekrutierungslager(nr: Nr): Haus {
  const n = Math.min(3, nr) as 1 | 2 | 3, h = new Haus(336, 216);
  standarte(h, -146, 3, 168, 88, 10, 9, ZINNOBER);
  feldvorhang(h, -138, 6, -78, BAHN[n], 10);
  feldvorhang(h, 74, 146, -64, BAHN[n], 11);
  mattenhuette(h, -82, 46, 70, 20);
  stange(h, [[14, 3, 2.4], [16, -84, 2.2], [15, -146, 1.8]], 60, ZEDER);
  balken(h, [11, -138, 42, -140], 1.8, 61, ZEDER);
  if (n > 1) lampion(h, 37, -113, 'licht', 1.4, 108, 0.6);
  else schild(h, 1, 34, -132, 8, 30, [[-0.8, -0.8, 0.8, -0.8], [0, -0.8, 0, 0.8], [-0.7, 0.8, 0.7, 0.2]]);
  reisehut(h, -20, -16, 14);
  sack(h, -20, 2, 20, 15, 43, 0.3);
  reisehut(h, 112, -2, 15);
  for (const [i, x] of [88, 96].entries()) schwert(h, [x, -2, 0.1 - i * 0.24, 0.8], 44 + i, beschlag(1));
  balken(h, [80, -30, 104, -30], 1.6, 47, ZEDER);
  // Kessel über dem Feuer
  for (const q of [-1, 1]) balken(h, [38 + q * 25, 5, 38 + q * 2, -58], 1.7, 48 + q, ZEDER);
  h.strich([[38, -56, 0.8], [38, -40, 0.8]], SEIL);
  h.form(kurve([[28, -40, 1], [27, -30], [38, -23], [49, -30], [48, -40, 1]], true, 6), { f: stimme(LACK, 0.2), rund: 6, glanz: 0.4, ao: 0.6, aoR: 4 });
  feuerstelle(h, 38);
  abschluss(h, 1, { gras: [-152, 150], seed: 45 });
  return h;
}
