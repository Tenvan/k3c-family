// Wucht der Höhlenbosse: breiter Wischer hinter Keule und Faust, flacher Staub und Brocken beim Aufprall. Maße in Einheiten ab Fußpunkt.
import { fbm, glatt, hex, klemme, mix, mix3, zufall, type Ebenen, type RGB } from '../../core';
import { tupfer, wolke } from '../foes/dust';
import type { Glut } from '../foes/glow';
import type { P2 } from '../foes/rig';

const ERDE = hex('#2e2a28');
const STAUB = hex('#b3aa98');
const BROCKEN = hex('#8b9188');
const NORMALE = [0.5, 0.34, 0.5, 1];

/** Wischer: `bahn(q)` = innerer und äußerer Rand der Waffe vor q Bildern, `lang` = Bilder zurück, `k` = Deckung an der Waffe, `kern` = Glut in seiner Mitte. */
export interface Schwung { bahn: (q: number) => [P2, P2]; lang: number; k: number; farbe: RGB; kern?: RGB }

/** Bestrichene Punkte: Deckung, Lage quer zur Bahn (0 innen, 1 außen) und Borstenrauschen. */
function spur(e: Ebenen, f: number, o: Schwung): Map<number, [number, number, number]> {
  const { w, h } = e.farbe, treffer = new Map<number, [number, number, number]>(), N = 520, [i0, a0] = o.bahn(0), breit = Math.ceil(Math.hypot(a0[0] - i0[0], a0[1] - i0[1]) * f * 1.7);
  for (let i = 0; i < N; i++) {
    const alter = i / N, [a, b] = o.bahn(alter * o.lang);
    for (let j = 0; j <= breit; j++) {
      const t = j / breit, x = Math.floor(e.fx + mix(a[0], b[0], t) * f), y = Math.floor(e.fy + mix(a[1], b[1], t) * f);
      // Nach hinten zerfällt die Spur vom Rand her in Borstenzüge
      const borste = fbm(t * 13 + 5, alter * 3.4 + 5, 3, 23), d = (1 - alter) ** 0.8 * glatt(0, 0.2, t) * glatt(1, 0.84, t) * mix(1, klemme((borste - 0.3) * 3), klemme(0.4 + alter * 1.4));
      if (x >= 0 && y >= 0 && x < w && y < h && d > (treffer.get(y * w + x)?.[0] ?? 0)) treffer.set(y * w + x, [d, t, borste]);
    }
  }
  return treffer;
}

/** Malt den Wischer hinter die Figur: Die Waffe selbst bleibt frei, die Spur hängt in ihrer ganzen Breite an ihr. */
export function schwung(e: Ebenen, l: Glut, f: number, o: Schwung): void {
  const glut = l.e.glut;
  for (const [i, [d, t, borste]] of spur(e, f, o)) {
    const frei = 1 - e.farbe.d[i * 4 + 3], a = klemme(d * o.k) * frei;
    for (let c = 0; c < 4; c++) {
      e.farbe.d[i * 4 + c] += (c < 3 ? o.farbe[c] : 1) * a;
      if (e.normal) e.normal.d[i * 4 + c] += NORMALE[c] * a;
      if (c < 3 && o.kern && glut) glut.d[i * 4 + c] += o.kern[c] * d * o.k * frei * Math.exp(-(((t - 0.5) / 0.09) ** 2)) * klemme((borste - 0.25) * 2);
    }
  }
}

/** Aufprall: flache, ausgefranste Staubfahnen kriechen am Boden auseinander, Steine springen `hoch` Einheiten auf. `s` = Sekunden seit dem Aufprall. */
export function aufprall(e: Ebenen, f: number, x0: number, s: number, o: { gross: number; hoch: number; seed: number }): void {
  const G = o.gross, r = zufall(o.seed);
  if (s < 0 || s > 0.75) return;
  // Zufallswerte je Teilchen immer vollständig ziehen, bevor eines ausfällt: Sonst springen die übrigen
  for (let i = 0; i < 26; i++) {
    const w = (i / 25 - 0.5) * 2, z = r(), z2 = r(), t = klemme(s / (0.34 + 0.24 * z)), rad = G * (0.12 + 0.12 * z2 + 0.2 * t ** 0.6) * (1.15 - 0.5 * Math.abs(w));
    if (t < 1) wolke(e, f, { ort: [x0 + w * G * (0.34 + 0.8 * t ** 0.45) + (z - 0.5) * G * 0.16, -rad * 0.5 - G * (0.05 + 0.4 * z2) * t ** 0.6 * (1 - 0.7 * Math.abs(w))], r: rad, tief: mix3(ERDE, STAUB, 0.45), hell: STAUB, deck: 0.85 * (1 - t) ** 1.1, seed: i * 3 + o.seed, dreh: i * 1.7 + t });
  }
  for (let i = 0; i < 34; i++) {
    const seite = (r() - 0.45) * 2, steig = o.hoch * (0.25 + 0.75 * r()), dauer = 0.26 + 0.3 * Math.sqrt(steig / o.hoch), gr = G * (0.045 + 0.085 * r() ** 2), k = r(), dreh = r() * 6 + s * (seite > 0 ? 11 : -11), t = s / dauer, y = -4 * steig * t * (1 - t) - gr * 0.5;
    if (t < 1) tupfer(e, f, [x0 + seite * G * (0.5 + 0.55 * t), y], dreh, [gr, gr * 0.74], mix3(ERDE, BROCKEN, 0.4 + 0.6 * k), klemme((1 - t) * 5), i);
  }
}
