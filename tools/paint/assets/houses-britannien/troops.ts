// Truppen in Britannien: Methalle der Kämpfer (Kaserne), Waffenmeisterei (Rüstkammer) und das Lager fahrender Ritter, bei denen neue Untertanen warten.
import { fbm, kurve, mix, type Pt, type RGB } from '../../core';
import { wimpel } from '../shared/build/cloth';
import { BLAU, HOLZ_FRISCH, SEIL, stimme, type Ton } from '../shared/build/materials';
import { wand } from '../shared/build/masonry';
import { zinnenkranz } from '../shared/build/battlements';
import { scharte, tuer } from '../shared/build/openings';
import { sack } from '../houses/goods';
import { Haus } from '../houses/sheet';
import { balken, stange } from '../houses/timber';
import { STAHL } from '../houses/tones';
import { helm, ruestung, schwert, speer, uebungspuppe, wappenschild } from '../houses/weapons';
import { feuerstelle } from '../houses-nil/troops';
import { abschluss, fahne, halle, haus, lampe } from './home';
import { fachwerk, fiale, giebel, kreuzfenster, rundschild, strebe, traufdach } from './parts';
import { anteil, ART, EICHE, EICHE_ALT, FELDSTEIN, ton, type Nr } from './stuffs';

export const WEIN = ton('#7c2c34', '#40161d', '#ae5254'), KOENIG = ton('#33508a', '#1b2c56', '#5f83c0'), OCKER = ton('#a87c34', '#5e421c', '#d6ae5c');

/** Gekreuzte Giebelbretter mit geschnitzten Köpfen, wie an alten Methallen. */
function kreuzgiebel(h: Haus, x: number, y: number, k: number, nr: Nr): void {
  for (const q of [-1, 1]) {
    stange(h, [[x - q * 10 * k, y + 12 * k, 2.4 * k], [x, y, 2.4 * k], [x + q * 13 * k, y - 15 * k, 1.8 * k], [x + q * 20 * k, y - 16 * k, 1.5 * k], [x + q * 23 * k, y - 11 * k, 0.6 * k]], 7 + q, nr > 2 ? ART[nr].stoff.zier : EICHE_ALT);
  }
}

export function kaserne(nr: Nr): Haus {
  const t = anteil(nr), traufe = -74 - 7 * t, hoch = 66 + 14 * t, h = new Haus(292, 222), { stoff, holz } = ART[nr];
  // Lange Halle mit tief gezogenem Dach
  wand(h, { x0: -54, x1: 116, oben: -26, unten: 4, stoff, seed: 10, dicht: 0.85 });
  fachwerk(h, nr, { x0: -54, x1: 116, oben: traufe, unten: -25, n: 9, seed: 11, muster: '.v.' });
  traufdach(h, nr, { x0: -54, x1: 116, traufe: traufe + 1, first: traufe - hoch, seed: 14, ein: 6, ueber: 12 });
  kreuzgiebel(h, 112, traufe - hoch, 0.8, nr);
  if (nr >= 3) for (const x of [-10, 78]) giebel(h, nr, { x, y: traufe - 4, halb: 19, hoch: 30, seed: 15 + x, fenster: true });
  // Eingang unter eigenem Giebel
  haus(h, nr, { x: 32, w: 28, traufe: traufe - 6, h: 46 + 8 * t, seed: 17, n: 2, sockel: 0, giebel: true, muster: '', fenster: false });
  tuer(h, { x: 32, y: 2, w: 18, h: 52, art: 'rund', stoff, seed: 18 });
  for (const q of [-1, 1]) balken(h, [32 + q * 26, 3, 32 + q * 26, traufe - 4], 3.6, 19 + q, holz);
  rundschild(h, 32, traufe - 12 - 2 * t, 9, KOENIG);
  for (const [i, x] of [-28, -8, 74, 94].entries()) if (i < nr) rundschild(h, x, -50, 10, [WEIN, KOENIG, OCKER, WEIN][i]);
  // Wachhaus links mit hohem Giebel
  haus(h, nr, { x: -98, w: 32, traufe: -104 - 12 * t, h: 46 + 6 * t, seed: 20, n: 3, sockel: 56, muster: 'v.v', giebel: true, vor: 4 });
  scharte(h, -110, -20, 20, stoff);
  kreuzfenster(h, nr, -98, -70 - 6 * t, 11, 18);
  tuer(h, { x: -90, y: 2, w: 9, h: 34, art: 'rund', stoff, seed: 23 });
  lampe(h, nr, -66, -57, 'licht', 1.05, 76);
  if (nr >= 2) lampe(h, nr, 60, -67 - 2 * (nr - 2), 'licht2', 0.9, 66, 0.45);
  for (let i = 0; i < Math.min(4, 1 + nr); i++) speer(h, -56 + i * 8, 2, 92 + (i % 2) * 7, 0.025 * (i - 1.5), 24 + i, i % 2 === 0);
  balken(h, [-62, -30, -26, -30], 2, 29, holz);
  uebungspuppe(h, 128, 2, 66 + nr * 2, 30, WEIN);
  if (nr >= 2) fahne(h, -122, -96 - 10 * t, 13, 46, 31);
  abschluss(h, nr, { first: [-98, -165 - 20 * t], kristall: [78, 3, 18], gras: [-138, 140], seed: 54 });
  return h;
}

/** Waffen links, Rüstungen rechts; mit jeder Stufe wird es mehr. */
function schaustuecke(h: Haus, nr: Nr): void {
  const z = ART[nr].stoff.zier;
  for (const y of [-26, -56]) balken(h, [-146, y, -92, y], 1.8, 10 - y, EICHE_ALT);
  for (let i = 0; i < Math.min(6, 2 + nr); i++) schwert(h, [-142 + i * 9, -8, 0.02 * (i - 2), 0.74], 12 + i, z);
  for (let i = 0; i < Math.min(4, nr); i++) speer(h, -84 + i * 9, 1, 78 + (i % 2) * 5, 0.02 * (i - 1.5), 22 + i, i % 2 === 1);
  for (const [i, x] of [-134, -112].entries()) if (nr > i + 1) wappenschild(h, x, -78 - nr * 0.6, 15, 26 + i, [WEIN, OCKER][i], z);
  const farben: Ton[] = [{ g: [0.44, 0.42, 0.42], d: [0.22, 0.2, 0.21], h: [0.64, 0.62, 0.6] }, STAHL, STAHL];
  for (const [i, x] of [70, 126, 98].entries()) if (i < 1 + nr / 2) ruestung(h, x, 2, i === 2 ? 72 : 76, 30 + i, farben[i], z, nr > 2 ? [WEIN, KOENIG, BLAU][i] : undefined);
  if (nr < 4) helm(h, 98, -4, 15, 36, STAHL, z);
}

/** Mittelbau: auf Stufe 1 mit Strohdach, danach mit Zinnen, Strebepfeilern und Fialen. */
function mittelbau(h: Haus, nr: Nr, turm: number): void {
  const { stoff } = ART[nr];
  wand(h, { x0: -42, x1: 42, oben: turm, unten: 4, stoff, seed: 42, dicht: 0.92, anlauf: 2 });
  if (nr > 1) zinnenkranz(h, { x0: -44, x1: 44, y: turm + 4, stoff, seed: 43, hoch: 11, zinne: 12, n: 5, krag: 8 });
  else traufdach(h, nr, { x0: -42, x1: 42, traufe: turm + 2, first: turm - 42, seed: 43, ein: 12 });
  for (const q of [-1, 1]) {
    if (nr > 2) strebe(h, stoff, q * 42, turm + 24, 4, 6.4, 44 + q);
    if (nr > 3) fiale(h, stoff, q * 45, turm - 8, 26, 4);
  }
}

export function ruestkammer(nr: Nr): Haus {
  const t = anteil(nr), traufe = -92 - 8 * t, turm = -132 - 18 * t, h = new Haus(336, 226), { stoff } = ART[nr];
  for (const q of [-1, 1]) halle(h, nr, { x0: q > 0 ? 42 : -152, x1: q > 0 ? 152 : -42, oben: traufe, pfosten: [q * 149], licht: 0.85, seed: 10 + q });
  schaustuecke(h, nr);
  for (const q of [-1, 1]) traufdach(h, nr, { x0: q > 0 ? 38 : -154, x1: q > 0 ? 154 : -38, traufe: traufe + 2, first: traufe - 34 - 6 * t, seed: 40 + q, ein: 6, ueber: 7 });
  mittelbau(h, nr, turm);
  tuer(h, { x: 0, y: 2, w: 19, h: 58, art: nr > 3 ? 'spitz' : 'rund', stoff, seed: 46 });
  for (const q of [-1, 1]) scharte(h, q * 28, -42, 22, stoff);
  wappenschild(h, 0, -92 - 8 * t, 26 + 3 * t, 47, KOENIG, stoff.zier);
  for (const q of [-1, 1]) { stange(h, [[q * 17, -78 - 8 * t, 1], [-q * 17, -112 - 10 * t, 0.9]], 48 + q, STAHL); }
  if (nr >= 2) for (const q of [-1, 1]) fahne(h, q * 28, turm + 26, 12, 44, 60 + q);
  for (const [i, x] of [-90, 95].entries()) lampe(h, nr, x, traufe + 18, i ? 'licht2' : 'licht', 1, 88, 0.6);
  abschluss(h, nr, { first: [0, turm - 18], kristall: [-158, 2, 18], gras: [-156, 156], seed: 66 });
  return h;
}

/** Streifen des Rundzelts je Biom: Leinen und Weinrot, graues Tuch der Höhlen, dunkles Leder. */
const BAHN: Record<1 | 2 | 3, [Ton, Ton]> = {
  1: [ton('#d6c8a6', '#8c7c62', '#f0e6cc'), ton('#8a3a36', '#4a1c20', '#ba6454')],
  2: [ton('#8c8a90', '#4a4852', '#b4b2b6'), ton('#4c5a78', '#272e44', '#7488a6')],
  3: [ton('#5c3a30', '#2c1a18', '#86604c'), ton('#7c4a24', '#3c2214', '#b07a3e')],
};

/** Rundzelt eines Ritters: spitzes Dach, Borte mit Zacken, Eingang mit zurückgeschlagener Bahn. */
function rundzelt(h: Haus, x: number, w: number, hoch: number, n: 1 | 2 | 3, seed: number): void {
  const [a, b] = BAHN[n], y0 = -hoch * 0.52, streif = (X: number, Y: number): Ton => { const v = Math.min(1, Math.max(0.05, (Y + hoch) / (hoch + y0))), u = (X - x) / (w * (Y < y0 ? v : 1)); return Math.floor(Math.asin(Math.max(-1, Math.min(1, u * 0.94))) * 3.2 + 40.5) % 2 ? b : a; };
  const tuch = (k: number) => (X: number, Y: number): RGB => stimme(streif(X, Y), k + (fbm(X / 5, Y / 26, 3, seed) - 0.5) * 1.5 + Math.sin(X * 0.42) * 0.22);
  stange(h, [[x, -hoch + 6, 2.4], [x, -hoch - 16, 1.8]], seed, EICHE);
  h.form(kurve([[x - w * 1.08, 4, 1], [x - w * 0.98, y0], [x + w * 0.98, y0], [x + w * 1.08, 4, 1]], true, 4), { f: tuch(-0.15), rund: w * 0.4, ao: 0.6, aoR: 7 });
  h.form(kurve([[x + 2, y0 + 5, 1], [x + 17, -20], [x + 21, 3, 1], [x - 17, 3, 1], [x - 13, -20]], true, 5), { f: [0.14, 0.09, 0.07], rund: 4, lk: 0.5, ao: 0.5, aoR: 5 }).leuchte((X, Y) => { const v = 0.36 * Math.exp(-(((X - x) / 15) ** 2) - ((Y + 14) / 22) ** 2); return [v, v * 0.58, v * 0.25]; });
  h.form(kurve([[x + 1, y0 + 3, 1], [x + 14, y0 + 16], [x + 26, -16], [x + 27, 4, 1], [x + 18, 4, 1], [x + 15, -18]], true, 5), { f: tuch(0.35), rund: 4, ao: 0.6, aoR: 4 });
  h.dunkle([[x - w, y0], [x + w, y0], [x + w, y0 + 14], [x - w, y0 + 14]], 0.4, 6);
  const rand: Pt[] = [], z = 13;
  for (let i = 0; i <= z; i++) { const X = mix(x - w * 1.12, x + w * 1.12, i / z), Y = y0 + 4 * Math.cos(((i / z) * 2 - 1) * 1.5); rand.push([X, Y + 2, 1]); if (i < z) rand.push([X + (w * 1.12) / z, Y + 12, 1]); }
  h.form(kurve([[x, -hoch, 1], [x + w * 0.5, -hoch * 0.78], ...rand.reverse(), [x - w * 0.5, -hoch * 0.78]], true, 3), { f: tuch(0.2), rund: w * 0.3, ao: 0.6, aoR: 6 });
  h.strich([[x - 3.4, -hoch + 3, 2], [x + 3.4, -hoch + 3, 2]], SEIL);
  for (const q of [-1, 1]) { h.strich([[x + q * w * 1.08, y0 + 3, 0.7], [x + q * (w * 1.08 + 24), 3, 0.7]], SEIL); stange(h, [[x + q * (w * 1.08 + 26), 5, 1.6], [x + q * (w * 1.08 + 22), -7, 1.4]], seed + 3 + q, EICHE_ALT); }
}

export function rekrutierungslager(nr: Nr): Haus {
  const n = Math.min(3, nr) as 1 | 2 | 3, h = new Haus(336, 216);
  rundzelt(h, 112, 30, 92, n, 20);
  rundzelt(h, -84, 46, 150, n, 10);
  wimpel(h, { x: -84, y: -164, h: 20, l: 28, seed: 4, ton: n === 1 ? WEIN : BAHN[n][1] });
  // Stehender Stein der alten Zeit und Ständer mit Lanze, Schild und Helm
  h.form(kurve([[-154, 4, 1], [-150, -36], [-143, -56], [-134, -52], [-130, -20], [-127, 4, 1]], true, 6), { f: (X, Y) => stimme(FELDSTEIN, (fbm(X / 7, Y / 8, 3, 5) - 0.5) * 2 - 0.1), rund: 9, ao: 0.6, aoR: 6 });
  stange(h, [[14, 3, 2.4], [15, -96, 2.2], [15, -148, 1.6]], 60, EICHE);
  balken(h, [11, -138, 41, -138], 1.8, 61, EICHE);
  if (n > 1) lampe(h, 2, 37, -113, 'licht', 1.3, 108, 0.6);
  wappenschild(h, 15, -78, 24, 62, n === 1 ? WEIN : BAHN[n][1], STAHL);
  helm(h, -12, -7, 16, 63, STAHL, ART[1].stoff.zier);
  sack(h, -24, 4, 21, 16, 43, 0.3);
  for (const [i, x] of [76, 84].entries()) speer(h, x, 3, 104 - i * 8, 0.1 - i * 0.16, 44 + i, i === 0);
  // Kessel am Dreibein
  for (const [a, e] of [[-25, -2], [25, 2], [9, 1]]) balken(h, [38 + a, 5, 38 + e, -60], 1.6, 48 + a, HOLZ_FRISCH);
  h.strich([[38, -58, 0.8], [38, -40, 0.8]], SEIL);
  h.form(kurve([[28, -40, 1], [26, -30], [38, -22], [50, -30], [48, -40, 1]], true, 6), { f: stimme(ART[4].stoff.zier, -0.6), rund: 6, glanz: 0.4, ao: 0.6, aoR: 4 });
  feuerstelle(h, 38);
  abschluss(h, 1, { gras: [-154, 154], seed: 45 });
  return h;
}
