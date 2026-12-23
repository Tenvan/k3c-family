// Kachel, die in x und y umläuft. Jeder Punkt merkt sich, wo die Mitte seines Pinselstrichs liegt: Der Shader holt die Farbe dort
// und malt damit jeden Himmel und jedes Spiegelbild in Strichen, egal wo Sonne und Welt gerade stehen.
import { Bild, hash2, klemme, mix, zufall } from '../../core';
import { pm } from './toneImage';

/** Weitester Weg zur Strichmitte, den die Kachel tragen kann. */
export const WEITE = 64;

const um = (v: number, n: number) => ((v % n) + n) % n;
const weg = (f: number) => f * f * (3 - 2 * f);

/** Wertrauschen 0..1 auf einem Ring in x und y; `px`, `py` = Zellen je Umlauf. */
function kachelrausch(x: number, y: number, px: number, py: number, seed: number): number {
  const xi = Math.floor(x), yi = Math.floor(y), u = weg(x - xi), v = weg(y - yi), a = um(xi, px), b = um(xi + 1, px), c = um(yi, py), d = um(yi + 1, py);
  return mix(mix(hash2(a, c, seed), hash2(b, c, seed), u), mix(hash2(a, d, seed), hash2(b, d, seed), u), v);
}

/** Fraktales Rauschen 0..1, das in x und y umläuft; `px`, `py` = Zellen der gröbsten Lage. */
export function kachelfbm(x: number, y: number, px: number, py: number, oktaven: number, seed: number): number {
  let s = 0, a = 0.5, n = 0;
  for (let i = 0, k = 1; i < oktaven; i++, k *= 2, a *= 0.5) {
    s += a * kachelrausch(x * k, y * k, px * k, py * k, seed + i * 17);
    n += a;
  }
  return s / n;
}

/** Ein Strich der Kachel: Mitte, Winkel, halbe Länge und Breite, Biegung, Tonabweichung, Zufallszahl, Deckkraft; spitz = Blattform. */
export interface Kachelstrich { x: number; y: number; win: number; l: number; b: number; kr: number; ton: number; zahl: number; deck: number; spitz: boolean; seed: number }

const BORSTEN = (() => {
  const z = zufall(77);
  return Float32Array.from({ length: 4096 }, z);
})();

/** Borstenwert 0..1 quer zum Strich. */
function borste(v: number, b: number, seed: number): number {
  const q = (v * 0.5 + 0.5) * klemme(b * 1.4, 2, 28), i = Math.floor(q), f = q - i, von = seed * 131;
  return mix(BORSTEN[(von + i) & 4095], BORSTEN[(von + i + 1) & 4095], f);
}

/** Deckung eines Strichs am Punkt (u längs, v quer, je -1..1): harte Kante mit gut einem Punkt Verlauf, Enden ausgefranst. */
function deckung(s: Kachelstrich, u: number, v: number, t: number): number {
  if (s.spitz) return klemme((1 - u * u - Math.abs(v)) * s.b + 0.5);
  return Math.min(klemme((1 - Math.abs(v)) * s.b + 0.2), klemme((1 - Math.abs(u) - t * 0.34) * s.l * 0.5));
}

export class Kachel {
  readonly bild: Bild;

  /** `trage`: Borsten tönen den Strich um diesen Anteil. */
  constructor(readonly w: number, readonly h: number, private readonly trage: number) {
    this.bild = new Bild(w, h).fuelle(() => [0.5, 0.5, 0.5, 1]);
  }

  strich(s: Kachelstrich): void {
    const c = Math.cos(s.win), q = Math.sin(s.win), bb = s.b * (1 + Math.abs(s.kr)), ex = Math.abs(c) * s.l + Math.abs(q) * bb + 1, ey = Math.abs(q) * s.l + Math.abs(c) * bb + 1;
    for (let py = Math.floor(s.y - ey); py <= s.y + ey; py++) for (let px = Math.floor(s.x - ex); px <= s.x + ex; px++) {
      const dx = px + 0.5 - s.x, dy = py + 0.5 - s.y, u = (dx * c + dy * q) / s.l, v = (dy * c - dx * q) / s.b - s.kr * (u * u - 0.33) * 2;
      if (Math.abs(u) >= 1 || Math.abs(v) >= 1) continue;
      const t = borste(v, s.b, s.seed), al = deckung(s, u, v, t) * s.deck;
      if (al > 0) this.setze(px, py, [pm(-dx / WEITE), pm(-dy / WEITE), 0.5 + s.ton + (t - 0.5) * this.trage, s.zahl], al);
    }
  }

  private setze(px: number, py: number, wert: [number, number, number, number], al: number): void {
    const i = (um(py, this.h) * this.w + um(px, this.w)) * 4, d = this.bild.d;
    for (let k = 0; k < 4; k++) d[i + k] = mix(d[i + k], wert[k], al);
  }

  /** Bild mit vormultiplizierten Kanälen, wie es die Bibliothek speichert (Deckkraft trägt hier die Zufallszahl). */
  fertig(): Bild {
    const z = this.bild.kopie();
    for (let i = 0; i < z.d.length; i += 4) for (let k = 0; k < 3; k++) z.d[i + k] *= z.d[i + 3];
    return z;
  }
}
