// Malblatt der Bauten: wie `Blatt`, dazu eine Glutebene, die später Gemaltes wieder zudeckt, Steine mit erhaltener Wandrundung, geneigte Flächen und Merkpunkte.
// Einheiten sind Bildpunkte im Spiel, Boden y = 0, nach oben negativ, Mitte des Baus x = 0; `fertig()` backt Farbe, Normalen und Glut.
import { backe, Bild, Blatt, glatt, klemme, MASSSTAB, skaliere, weich, weichmaske, type Ebenen, type Form, type Maske, type RGB } from '../../../core';

export type Zug = [number, number][];
export type Farbe = RGB | ((x: number, y: number) => RGB);

/** Lichtquelle am Bau: Reichweite r in Punkten, Stärke k; sie wärmt die Flächen ringsum im Glutbild. */
interface Quelle { x: number; y: number; r: number; k: number; f: RGB }

/** Platte auf der Wand: `deck` Deckkraft, `hoch` Höhe des Reliefs, `r` weicher Rand, `fuge` Dunkel ringsum, `glanz` Metall oder Kristall. */
export interface Platte { f: Farbe; deck?: number; hoch?: number; r?: number; fuge?: number; glanz?: number }

const RAND = 14;
const WARM: RGB = [1, 0.6, 0.27];

const lies = (m: Maske, X: number, Y: number) => {
  const x = X - m.x0, y = Y - m.y0;
  return x >= 0 && y >= 0 && x < m.w && y < m.h ? m.d[y * m.w + x] : 0;
};

export class Bau extends Blatt {
  /** Selbstleuchtendes je Punkt; was später davor gemalt wird, deckt es zu. */
  readonly em: Float32Array;
  /** Fläche, auf der `platte` liegt: die letzte mit `grund` gemalte Form. */
  private wand: Maske | null = null;
  private readonly quellen: Quelle[] = [];
  /** Merkpunkte in Units ab Fußpunkt. */
  readonly punkte: Record<string, [number, number]> = {};

  /** Platz für `breit` × `hoch` Punkte über und `tief` Punkte unter der Gehlinie; `fein` = Malpunkte je Bildpunkt. */
  constructor(breit: number, hoch: number, tief = 10, fein = 3) {
    super(breit + RAND * 2, hoch + RAND + tief, fein, -breit / 2 - RAND, -hoch - RAND);
    this.em = new Float32Array(this.w * this.h * 3);
  }

  override form(p: Zug, o: Form): this {
    super.form(p, o);
    this.jeder((i, a) => {
      for (let c = 0; c < 3; c++) this.em[i * 3 + c] *= 1 - a;
    }, o.a ?? 1);
    return this;
  }

  /** Form, die danach Platten und Steine trägt. */
  grund(p: Zug, o: Form): this {
    this.form(p, o);
    this.wand = this.letzte;
    return this;
  }

  /** Geht die Punkte einer Maske (Standard: letzte Form) durch: Stelle im Blatt, Deckung und Lage in Einheiten. */
  jeder(f: (i: number, a: number, x: number, y: number) => void, deck = 1, m: Maske | null = this.letzte): void {
    if (!m) return;
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const a = m.d[y * m.w + x] * deck;
      if (a > 0) f((y + m.y0) * this.w + x + m.x0, a, (x + m.x0) / this.S + this.ox, (y + m.y0) / this.S + this.oy);
    }
  }

  /** Stein, Ziegel oder Blech auf dem Grund: eigene Farbe und Kante, die Rundung darunter bleibt erhalten. */
  platte(p: Zug, o: Platte): this {
    const r = Math.max(1, (o.r ?? 1.3) * this.S), m = this.maske(p, r * 2.6 + 2), W = weichmaske(m, r), k = r * 1.5 * (o.hoch ?? 1), fuge = o.fuge ?? 0.5;
    const farbe = typeof o.f === 'function' ? o.f : () => o.f as RGB;
    for (let y = 1; y < m.h - 1; y++) for (let x = 1; x < m.w - 1; x++) {
      const j = y * m.w + x, i = (y + m.y0) * this.w + x + m.x0, da = this.wand ? lies(this.wand, x + m.x0, y + m.y0) : this.a[i];
      if (W[j] < 0.004 || da <= 0) continue;
      const a = m.d[j] * (o.deck ?? 1) * da, dunkel = 1 - fuge * Math.min(1, W[j] * 2) * (1 - m.d[j]) * da, q = a > 0 ? farbe((x + m.x0) / this.S + this.ox, (y + m.y0) / this.S + this.oy) : null;
      for (let c = 0; c < 3; c++) this.alb[i * 3 + c] = (q ? q[c] * a + this.alb[i * 3 + c] * (1 - a) : this.alb[i * 3 + c]) * dunkel;
      this.lk[i] *= dunkel;
      this.nx[i] = klemme(this.nx[i] - (W[j + 1] - W[j - 1]) * k * da, -1, 1);
      this.ny[i] = klemme(this.ny[i] - (W[j + m.w] - W[j - m.w]) * k * da, -1, 1);
      if (o.glanz) this.gl[i] += (o.glanz - this.gl[i]) * a;
    }
    return this;
  }

  /** Runde Wand: setzt die Normalen des Grunds auf einen Zylinder um `mitte(y)` mit halber Breite `halb(y)`. */
  zylinder(mitte: (y: number) => number, halb: (y: number) => number, k = 0.74): this {
    this.jeder((i, a, x, y) => {
      const u = klemme((x - mitte(y)) / halb(y), -1, 1);
      this.nx[i] += (u * k - this.nx[i]) * a * 0.85;
    }, 1, this.wand);
    return this;
  }

  /** Neigt die letzte Form als Fläche: nx nach rechts, ny nach unten positiv (Dach: ny < 0). */
  neige(nx: number, ny: number): this {
    this.jeder((i, a) => {
      this.nx[i] = klemme(this.nx[i] + nx * a, -1, 1);
      this.ny[i] = klemme(this.ny[i] + ny * a, -1, 1);
    });
    return this;
  }

  /** Lässt die letzte Form leuchten. */
  leuchte(f: Farbe, k = 1): this {
    const farbe = typeof f === 'function' ? f : () => f;
    this.jeder((i, a, x, y) => {
      const q = farbe(x, y);
      for (let c = 0; c < 3; c++) this.em[i * 3 + c] = q[c] * a * k + this.em[i * 3 + c] * (1 - a);
    });
    return this;
  }

  /** Weicher Schattenfleck auf allem, was schon da ist: unter Traufen, in Ecken, am Fuß. k < 0 hellt auf. */
  dunkle(p: Zug, k: number, r: number): this {
    const m = this.maske(p, r * this.S * 2.4 + 2);
    this.jeder((i, a) => {
      const f = 1 - k * a;
      for (let c = 0; c < 3; c++) {
        this.alb[i * 3 + c] *= f;
        this.em[i * 3 + c] *= Math.min(1, f);
      }
      this.lk[i] = Math.min(1, this.lk[i] * f);
    }, 1, { ...m, d: weichmaske(m, r * this.S) });
    return this;
  }

  /** Setzt eine Lichtquelle; mit Namen merkt sich das Spiel die Stelle. */
  licht(x: number, y: number, r: number, k: number, name?: string, f: RGB = WARM): this {
    this.quellen.push({ x, y, r, k, f });
    return name ? this.merke(name, x, y) : this;
  }

  merke(name: string, x: number, y: number): this {
    this.punkte[name] = [x / MASSSTAB, y / MASSSTAB];
    return this;
  }

  /** Backt Farbe, Normalen und Glut in Spielgröße; Fußpunkt (0, 0) wenn nicht anders angegeben. */
  fertig(fuss: [number, number] = [0, 0]): Ebenen {
    const e = backe(this, 1, fuss), glut = new Bild(this.w, this.h);
    let hell = 0;
    for (let i = 0; i < this.w * this.h; i++) for (let c = 0; c < 3; c++) {
      glut.d[i * 4 + c] = this.em[i * 3 + c];
      hell = Math.max(hell, this.em[i * 3 + c]);
    }
    if (!hell && !this.quellen.length) return e;
    const g = skaliere(glut, e.farbe.w, e.farbe.h), nah = weich(g, 2), hof = weich(g, 7);
    for (let i = 0; i < g.d.length; i++) g.d[i] = g.d[i] * 0.92 + nah.d[i] * 0.22 + hof.d[i] * 0.3;
    for (const q of this.quellen) schein(g, e, { ...q, x: q.x - fuss[0], y: q.y - fuss[1] });
    e.glut = g;
    return e;
  }
}

/** Licht einer Quelle auf den Flächen ringsum, nach Eigenfarbe und Normale. */
function schein(g: Bild, e: Ebenen, q: Quelle): void {
  const X = e.fx + q.x, Y = e.fy + q.y, F = e.farbe.d, N = e.normal?.d;
  for (let y = Math.max(0, Math.floor(Y - q.r)); y < Math.min(g.h, Y + q.r); y++) for (let x = Math.max(0, Math.floor(X - q.r)); x < Math.min(g.w, X + q.r); x++) {
    const dx = X - x, dy = Y - y, d = Math.hypot(dx, dy) + 1e-3, i = (y * g.w + x) * 4, a = F[i + 3];
    if (d >= q.r || a <= 0 || !N) continue;
    const seite = ((N[i] / a - 0.5) * dx + (N[i + 1] / a - 0.5) * dy) * (2 / d), lk = Math.min(1, (N[i + 2] / a) * 2);
    const s = (1 - d / q.r) ** 2 * q.k * (0.42 + 0.75 * glatt(-0.2, 0.8, seite)) * (0.3 + 0.7 * lk);
    for (let c = 0; c < 3; c++) g.d[i + c] += q.f[c] * s * (F[i + c] + 0.03 * a);
  }
}
