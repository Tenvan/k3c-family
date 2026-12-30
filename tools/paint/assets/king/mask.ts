// Stoff in Spielerfarbe als Maske: Das Blatt zeigt den König in Blau, die Farbe anderer Spieler legt das Spiel beim Zeichnen auf (paint.wgsl, `faerbe`).
// Die Deckkraft steht schon in der Farbe, darum trägt die der Normalen die Maske. Ihre Farbwerte bleiben gerade: Das Spiel lädt sie unverändert.
import { Bild } from '../../core';
import type { Stoff } from './measures';

/**
 * Maskenwert je Stoff bei voller Deckung. Bis 0,7 wächst der Anteil der Spielerfarbe, darüber wird sie dunkler (Shader paint.wgsl, `faerbe`): So kommen
 * Umhang, Rock und Schild mit einer Farbe je Spieler aus. Der Rock behält einen Rest Blau und wirkt darum stumpfer, das hellere Blau des Schilds wird nicht greller.
 */
export const MASKE: Record<Stoff, number> = { umhang: 0.7, rock: 0.5, schild: 1 };

/** Kleinster Wert, damit die Normalen auch ohne Stoff erhalten bleiben. */
const BODEN = 2 / 255;
/** So weit laufen sie über die Kante hinaus: Verkleinern und Filtern greifen dort zu. Höchstens der Rand des Packers (core/pack.ts). */
const UEBERSTAND = 4;
/** Normalen, die statt der Deckkraft die Maske tragen; `maske` hat ihren Wert mal Deckkraft im Kanal Rot. */
export function mitMaske(normal: Bild, maske: Bild): Bild {
  const { w, h } = normal, o = new Bild(w, h), voll = new Uint8Array(w * h);
  let rand: number[] = [];
  for (let i = 0; i < w * h; i++) {
    const a = normal.d[i * 4 + 3];
    if (a < 0.02) continue;
    const m = Math.max(BODEN, Math.min(1, maske.d[i * 4] / a));
    for (let c = 0; c < 3; c++) o.d[i * 4 + c] = (normal.d[i * 4 + c] / a) * m;
    o.d[i * 4 + 3] = m;
    voll[i] = 1;
    rand.push(i);
  }
  for (let n = 0; n < UEBERSTAND; n++) {
    const neu: number[] = [];
    for (const i of rand) {
      const x = i % w;
      for (const [k, drin] of [[i - 1, x > 0], [i + 1, x < w - 1], [i - w, i >= w], [i + w, i < w * (h - 1)]] as const) {
        if (!drin || voll[k]) continue;
        o.d.copyWithin(k * 4, i * 4, i * 4 + 4);
        voll[k] = 1;
        neu.push(k);
      }
    }
    rand = neu;
  }
  return o;
}
