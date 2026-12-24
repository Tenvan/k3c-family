// Einschlag im Minenboden: Staubwalze, Erdkrumen, graue Steinsplitter und kurze Funken. Muster ist `aufschlag` aus foes/dust.ts, nur ohne das Gras des Waldes.
import { hex, klemme, mix, mix3, zufall, type Ebenen } from '../../core';
import { tupfer, wolke } from '../foes/dust';
import type { Glut } from '../foes/glow';
import type { P2 } from '../foes/rig';

const ERDE = hex('#45342a');
const ERDE_H = hex('#8f6b48');
const STEIN = hex('#5d5b5c');
const STEIN_H = hex('#c4c0b8');
const STAUB = hex('#b79c78');
const FUNKE = hex('#ffc27a');
const FUNKE_H = hex('#fff0cc');

/** Ort auf dem Boden, Sekunden seit dem Schlag, Reichweite in Einheiten. */
export interface Einschlag { x: number; s: number; gross: number }

/** Staub kriecht flach nach beiden Seiten und steigt in der Mitte. */
function walze(e: Ebenen, f: number, { x, s, gross: G }: Einschlag): void {
  const r = zufall(91);
  for (let i = 0; i < 16; i++) {
    const w = (i / 15 - 0.5) * 2, t = klemme(s / (0.34 + r() * 0.26)), hoch = 0.45 + r() * 0.9;
    if (t < 1) wolke(e, f, { ort: [x + w * G * (0.24 + 0.72 * Math.abs(w)) * t ** 0.42, -G * (0.08 + 0.52 * t ** 0.55 * (1 - Math.abs(w) * 0.65) * hoch)], r: G * (0.2 + 0.34 * t ** 0.65), tief: mix3(ERDE, STAUB, 0.5), hell: STAUB, deck: 0.8 * (1 - t) ** 1.1, seed: i * 3 + 2, dreh: i + t * 1.4 });
  }
}

/** Krumen und Splitter auf Wurfbahnen; Splitter sind kantig, schmal und fliegen weiter. */
function brocken(e: Ebenen, f: number, { x, s, gross: G }: Einschlag): void {
  const r = zufall(93);
  for (let i = 0; i < 32; i++) {
    // Zufallswerte immer vollständig ziehen, bevor ein Teilchen ausfällt: Sonst springen die übrigen
    const w = (r() - 0.42) * 1.7, v = G * (2 + r() * 2.8), gr = G * (0.03 + 0.065 * r() ** 2), dreh = r() * 6 + s * 9, stein = r() < 0.4, k = r(), los = (r() - 0.5) * G * 0.4;
    const ort: P2 = [x + los + Math.sin(w) * v * (stein ? 0.56 : 0.42) * s, -Math.cos(w) * v * s + G * 5.4 * s * s];
    if (ort[1] > -4) continue;
    if (stein) tupfer(e, f, ort, dreh, [gr * 1.1 + G * 0.012, gr * 0.5], mix3(STEIN, STEIN_H, k), klemme(1.4 - s * 1.6), i, { form: 1 });
    else tupfer(e, f, ort, dreh, [gr, gr * 0.75], mix3(ERDE, ERDE_H, k), klemme(1.4 - s * 1.6), i);
  }
}

/** Drei Funken, die das Eisen aus dem Stein schlägt; nach zwei Bildern verloschen. */
function funken(l: Glut, { x, s, gross: G }: Einschlag): void {
  const t = s / 0.11;
  if (t >= 1) return;
  for (const [i, [w, lang]] of ([[-0.62, 0.62], [-1.25, 0.8], [-2.3, 0.5]] as P2[]).entries()) {
    const p = (d: number): P2 => [x + Math.cos(w) * d * G, -G * 0.05 + Math.sin(w) * d * G + 0.25 * d * d * G], von = lang * mix(0.1, 0.85, t), bis = lang * mix(0.75, 1.05, t);
    l.zug([[...p(von), 2], [...p(mix(von, bis, 0.7)), 7], [...p(bis), 9]], (u, rand) => [mix3(FUNKE, FUNKE_H, u), (1 - t) * (0.25 + 0.95 * u) * (1 - 0.5 * rand)]);
    l.schein(p(bis), 34 + i * 6, FUNKE, 0.35 * (1 - t));
  }
  l.schein([x, -G * 0.1], G * 0.5, FUNKE, 0.4 * (1 - t) ** 2);
}

export function einschlagen(e: Ebenen, l: Glut, o: Einschlag, f = l.f): void {
  if (o.s < 0 || o.s > 0.62) return;
  walze(e, f, o);
  brocken(e, f, o);
  funken(l, o);
}
