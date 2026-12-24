// Kleine Balken an Figuren (Schild, Ausdauer): schmaler Goldrahmen mit dunkler Rinne, Füllungen mit weichem Verlauf. Das Spiel
// legt die Füllung in die Rinne und schneidet sie rechts nach dem Anteil ab. Mitte = Fußpunkt.
import { backe, Blatt, fbm, hex, klemme, mix3, type Ebenen, type RGB, type Stueck } from '../../core';
import { bild, type P2 } from './common';

/** Bildpunkte je Einheit: Im Zoom des Startfilms steht ein Balken doppelt so groß da. */
const DICHTE = 3;
/** Halbe Breite und Höhe der Rinne; `BAR` in `rust/crates/k3c-game/src/fx/painted_bars.rs` kennt die Breite. */
const B = 25, H = 2.1;
const GOLD_H = hex('#fff0b4'), GOLD = hex('#e2ab45'), GOLD_D = hex('#6d4015'), DUNKEL = hex('#17111c');

const lauf = (oben: RGB, mitte: RGB, unten: RGB, h: number) => (x: number, y: number): RGB => {
  const t = klemme((y + h) / (2 * h) + (fbm(x / 6, y / 1.4 + 9, 2, 5) - 0.5) * 0.3);
  return t < 0.45 ? mix3(oben, mitte, t / 0.45) : mix3(mitte, unten, (t - 0.45) / 0.55);
};
const spitz = (b: number, h: number, zug: number): P2[] => [[-b, 0], [-b + zug, -h], [b - zug, -h], [b, 0], [b - zug, h], [-b + zug, h]];

function rahmen(): Ebenen {
  const b = new Blatt(2 * B + 18, 16, 6, -B - 9, -8);
  b.form(spitz(B + 6.4, H + 2.5, 4.2), { f: DUNKEL, rund: 1 });
  b.form(spitz(B + 5.4, H + 1.7, 3.8), { f: lauf(GOLD_H, GOLD, GOLD_D, H + 1.7), rund: 1.4, glanz: 0.8, ao: 0 });
  b.form(spitz(B + 1.2, H + 0.3, 1.4), { f: lauf(DUNKEL, hex('#2b2030'), hex('#3a2c38'), H), rund: 0.8, flach: -1, ao: 0.3, aoR: 0.7 });
  return backe(b, DICHTE, [0, 0]);
}

function fuellung(oben: string, mitte: string, unten: string): Ebenen {
  const b = new Blatt(2 * B, 2 * H, 6, -B, -H);
  b.form([[-B - 2, -H], [B + 2, -H], [B + 2, H], [-B - 2, H]], { f: lauf(hex(oben), hex(mitte), hex(unten), H), rund: 1.8, glanz: 0.6 });
  return backe(b, DICHTE, [0, 0]);
}

const still = (male: () => Ebenen) => ({ frames: 1, fps: 1, male });

export const balken: Stueck = bild('balken', {
  rahmen: still(rahmen),
  schild: still(() => fuellung('#e4f1ff', '#7fa6dc', '#2c4f92')),
  ausdauer: still(() => fuellung('#eaf7a8', '#8cc152', '#356a2c')),
  erschoepft: still(() => fuellung('#ffc2a0', '#d2412e', '#6d0f22')),
}, DICHTE);
