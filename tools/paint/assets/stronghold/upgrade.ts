// Ausbauschritte der Burg als Überlage mit gleichem Fußpunkt: erst Wappenbanner und Torfackeln, dann dazu zwei Wehrtürmchen auf der Mauer.
// Alles hängt an den festen Maßen `FRONT` und passt darum auf jede Stufe; die Flammen setzt das Spiel mit `feuer/klein` an die Merkpunkte.
import { Bild, glied, hex, kurve, MASSSTAB, type Ebenen, type Stueck } from '../../core';
import { zinnenkranz } from '../shared/build/battlements';
import { banner } from '../shared/build/cloth';
import { BLAU, EISEN, HOLZ, maserung, stimme, STUFEN, type Stoff } from '../shared/build/materials';
import { scharte } from '../shared/build/openings';
import { dachspitze, decke, kegel } from '../shared/build/roofs';
import { Bau } from '../shared/build/sheet';
import { wand } from '../shared/build/masonry';
import { FRONT } from './castle';

/** Stein, der zu jeder Stufe passt, mit Schieferdach im Blau des Königs. */
const ERKER: Stoff = { ...STUFEN[3], zier: EISEN, zierGlanz: 0.4, moosig: 0.1, deckung: 'schiefer', dach: { g: hex('#38507e'), d: BLAU.d, h: hex('#6d8fc4') } };
const FACKEL: [number, number] = [75, -92];
/** Abstand des Aufsatzes auf der Mauer zur Mitte. */
export const AUFSATZ = 178;
/** Was der dritte Schritt auf die Mauer setzt, einmal je Seite `q`; die eigenen Welten setzen dort ihre Bauform hin. */
export type Aufsatz = (b: Bau, q: 1 | -1) => void;

/** Fackel im Eisenhalter an der Torwand; `q` = Seite. */
function wandfackel(b: Bau, q: number): void {
  const x = q * FACKEL[0], y = FACKEL[1];
  b.form(kurve([[x - 3.5, y + 34, 1], [x + 3.5, y + 34, 1], [x + 3.5, y + 18, 1], [x - 3.5, y + 18, 1]]), { f: stimme(EISEN, 0), rund: 2, glanz: 0.4, ao: 0.5, aoR: 3 });
  b.strich([[x, y + 30, 1.6], [x + q * 1.5, y + 22, 1.6], [x, y + 12, 1.8]], stimme(EISEN, 0.2), { glanz: 0.5, ao: 0.4, aoR: 2 });
  b.form(glied([[x, y + 26, 2.2], [x, y + 4, 2.8]]), { f: maserung(2, HOLZ), rund: 2, ao: 0.4, aoR: 2 });
  b.form(kurve([[x - 3.6, y + 8, 1], [x + 3.6, y + 8, 1], [x + 5, y - 1, 1], [x - 5, y - 1, 1]]), { f: hex('#33201a'), rund: 2 });
  for (const u of [-5, 0, 5]) b.strich([[x + u * 0.5, y + 9, 1.1], [x + u, y + 2, 1.1], [x + u * 1.1, y - 3, 0.7]], stimme(EISEN, -0.1), { glanz: 0.4 });
  b.form(glied([[x - 3.4, y - 0.6, 1.4], [x + 3.4, y - 0.6, 1.4]]), { f: hex('#5a2412'), rund: 1, ao: 0 }).leuchte([1, 0.45, 0.12], 0.8);
  b.licht(x, y - 12, 70, 0.7);
}

/** Weicher Schatten auf der Burg dahinter: dünne dunkle Schleier ineinander, ohne harte Kante. */
export function schattenwurf(b: Bau, x: number, y: number, w: number, h: number): void {
  for (let i = 6; i > 0; i--) {
    const k = i / 6;
    b.form(kurve([[x - w * k, y], [x, y - h * 0.8 * k], [x + w * k, y], [x, y + h * k]], true, 8), { f: [0.05, 0.05, 0.07], a: 0.11, rund: 12, flach: 0, ao: 0, lk: 0.2 });
  }
}

/** Wehrtürmchen: ausgekragt vor der Mauer, mit Scharte, kleinem Kranz und spitzem Dach. */
function tuermchen(b: Bau, x: number): void {
  const y = FRONT.mauerkranz, h = 19;
  schattenwurf(b, x - 3, y + 22, h + 9, 44);
  for (const [i, w] of [5, 10, 15, 20].entries()) b.form(kurve([[x - w - 1, y + 38 - i * 9, 1], [x + w + 1, y + 38 - i * 9, 1], [x + w - 2.5, y + 46 - i * 9], [x - w + 2.5, y + 46 - i * 9]], true, 4), { f: stimme(ERKER.mauer, -0.7 + i * 0.28), rund: 4, ao: 0.6, aoR: 4 });
  wand(b, { x0: x - h, x1: x + h, oben: y - 68, unten: y + 8, stoff: ERKER, seed: 300 + Math.round(x), rund: true, dicht: 0.6 });
  scharte(b, x, y - 22, 20, ERKER, 0.95);
  b.licht(x, y - 32, 28, 0.4);
  decke(b, kegel({ x, y: y - 78, r: h + 7, h: 58, schwung: 0.3 }), ERKER, 310);
  zinnenkranz(b, { x0: x - h - 6, x1: x + h + 6, y: y - 66, stoff: { ...ERKER, nr: 2 }, seed: 320 + Math.round(x), rund: true, n: 4, schaft: h, krag: 8, hoch: 11, zinne: 11, rueck: false });
  dachspitze(b, x, y - 135, ERKER, 0.8);
}

function ausbau(stufe: 2 | 3, aufsatz: Aufsatz): Ebenen {
  const b = new Bau(440, 350, 10);
  if (stufe === 3) for (const q of [-1, 1] as const) aufsatz(b, q);
  for (const q of [-1, 1]) {
    schattenwurf(b, q * 71 - 3, FRONT.torkranz + 62, 18, 52);
    banner(b, { x: q * 71, y: FRONT.torkranz + 17, w: 14, h: 72, seed: 8 + q });
    wandfackel(b, q);
  }
  return b.fertig();
}

/** Ein kleines durchsichtiges Bild: Ohne sichtbaren Punkt lehnt der Packer die Bewegung ab, darum ein Hauch Deckkraft in einer Ecke. */
function leer(): Ebenen {
  const farbe = new Bild(4, 4), normal = new Bild(4, 4);
  farbe.d[3] = normal.d[3] = 0.0101;
  [normal.d[0], normal.d[1], normal.d[2]] = [0.005, 0.005, 0];
  return { farbe, normal, fx: 2, fy: 2 };
}

const flammen = () => ({ flamme: [-FACKEL[0] / MASSSTAB, FACKEL[1] / MASSSTAB] as [number, number], flamme2: [FACKEL[0] / MASSSTAB, FACKEL[1] / MASSSTAB] as [number, number] });

/** Ausbau der Burg unter `<ordner>/burg-ausbau`; Banner, Fackeln und Merkpunkte sind überall gleich. */
export const ausbauVon = (ordner: string, aufsatz: Aufsatz): Stueck => ({
  id: `${ordner}/burg-ausbau`,
  bewegungen: { stand: { frames: 1, fps: 1, male: leer }, 'stand.s2': { frames: 1, fps: 1, punkte: flammen, male: () => ausbau(2, aufsatz) }, 'stand.s3': { frames: 1, fps: 1, punkte: flammen, male: () => ausbau(3, aufsatz) } },
});

export const burgausbau = ausbauVon('gebaeude-paper', (b, q) => tuermchen(b, q * AUFSATZ));
