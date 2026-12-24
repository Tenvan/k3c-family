// Feuer als Strömung: Hitze, Ruß und Geschwindigkeit fließen auf einem Gitter. Sie ist nur Malgrund, die Pinselstriche
// (fireBrush.ts) schwimmen darin mit. Einheiten: Bildpunkte des Entwurfs (45,3 je Unit), Sekunden; y nach unten.
import { glatt, klemme, mix, rausch } from '../../core';
import { KACHEL, MASKE, wirbelkachel } from './fireNoise';

/** Brennende Scheibe mit weichem Rand. `druck` = Ausdehnung je Sekunde (Explosion), `dreh` = Umlaufgeschwindigkeit am Rand. */
export interface Quelle { x: number; y: number; r: number; ry?: number; hitze?: number; russ?: number; vx?: number; vy?: number; druck?: number; dreh?: number; zackig?: number }

export interface Stromart {
  auftrieb: number; last: number; wirbel: number;
  /** Abkühlen je Sekunde: fester Anteil und Anteil mit dem Quadrat der Hitze. */
  kuehl: number; kuehl2: number;
  russ: number; russWeg: number;
  stoer: number; stoerGr: number;
  bremse?: number;
  /** Ab dieser Sekunde brennt das Feuer aus: Es kühlt immer schneller ab. */
  ausbrand?: number;
  /** Fleckigkeit des Abkühlens 0..1. */
  fleck?: number;
  /** Unten liegt der Boden (Vorgabe); sonst ist der Rand offen. */
  boden?: boolean;
  /** Schleife: Nach so vielen Sekunden wiederholt sich die Störung. */
  umlauf?: number;
}

export interface Ausschnitt { x: number; y: number; breit: number; hoch: number }

/** Hitze, Ruß und Geschwindigkeit an einem Ort. */
export type Messwert = [number, number, number, number];

const feld = (n: number) => new Float32Array(n);

export class Strom {
  readonly w: number;
  readonly h: number;
  hitze: Float32Array;
  russ: Float32Array;
  zeit = 0;
  private u: Float32Array;
  private v: Float32Array;
  private readonly druck: Float32Array;
  private readonly quell: Float32Array;
  private readonly a: Float32Array;
  private readonly b: Float32Array;
  private readonly tief: Float32Array;
  private readonly hoch: Float32Array;
  private u2: Float32Array;
  private v2: Float32Array;
  /** Grobes Gitter (je 4 × 4 Zellen) für die Reichweite des Drucks. */
  private readonly gw: number;
  private readonly gh: number;
  private readonly grobDruck: Float32Array;
  private readonly grobQuell: Float32Array;

  /** `c` = Bildpunkte je Zelle. */
  constructor(readonly c: number, readonly lage: Ausschnitt, readonly o: Stromart) {
    this.w = Math.ceil(lage.breit / c);
    this.h = Math.ceil(lage.hoch / c);
    const n = this.w * this.h;
    [this.hitze, this.russ, this.u, this.v, this.u2, this.v2] = [feld(n), feld(n), feld(n), feld(n), feld(n), feld(n)];
    [this.druck, this.quell, this.a, this.b, this.tief, this.hoch] = [feld(n), feld(n), feld(n), feld(n), feld(n), feld(n)];
    this.gw = Math.ceil(this.w / 4) + 2;
    this.gh = Math.ceil(this.h / 4) + 2;
    this.grobDruck = feld(this.gw * this.gh);
    this.grobQuell = feld(this.gw * this.gh);
  }

  /** Fahrtwind: ändert die Geschwindigkeit der ganzen Luft. */
  wind(du: number): void {
    for (let i = 0; i < this.u.length; i++) this.u[i] += du;
  }

  schritt(dt: number, quellen: Quelle[]): void {
    this.quell.fill(0);
    for (const q of quellen) this.entzuende(q);
    this.treibe(dt);
    this.gleicheAus();
    this.trage(dt);
    this.kuehle(dt);
    if (this.o.boden !== false) this.haltAmBoden();
    this.zeit += dt;
  }

  private entzuende(s: Quelle): void {
    const { w, h, c, u, v, hitze, russ, quell } = this, X = (s.x - this.lage.x) / c, Y = (s.y - this.lage.y) / c, rx = s.r / c, ry = (s.ry ?? s.r) / c;
    for (let y = Math.max(1, Math.floor(Y - ry)); y < Math.min(h - 1, Y + ry); y++) for (let x = Math.max(1, Math.floor(X - rx)); x < Math.min(w - 1, X + rx); x++) {
      const ex = (x - X) / rx, ey = (y - Y) / ry;
      let d = ex * ex + ey * ey;
      if (s.zackig) d *= 1 + s.zackig * (rausch((x * c) / 8 + this.zeit * 9, (y * c) / 8, 5) - 0.3) * 2;
      if (d >= 1) continue;
      const k = Math.min(1, (1 - d) * 1.8), i = y * w + x;
      if (s.hitze) hitze[i] = Math.max(hitze[i], s.hitze * (0.35 * k + 0.65 * Math.sqrt(1 - d)));
      if (s.russ) russ[i] = Math.max(russ[i], s.russ * k);
      if (s.vx !== undefined) {
        u[i] = mix(u[i], s.vx, k);
        v[i] = mix(v[i], s.vy ?? 0, k);
      }
      if (s.druck) quell[i] += s.druck * k;
      if (s.dreh) {
        u[i] = mix(u[i], -ey * s.dreh, k * 0.4);
        v[i] = mix(v[i], ex * s.dreh, k * 0.4);
      }
    }
  }

  /** Versatz des Störrauschens; in einer Schleife läuft die Kachel genau einmal um. */
  private versatz(): [number, number] {
    const { umlauf } = this.o;
    return umlauf ? [0, ((this.zeit % umlauf) / umlauf) * KACHEL] : [this.zeit * 23, this.zeit * 61];
  }

  /** Auftrieb, Wirbelverstärkung und Störung, nur wo Feuer oder Rauch ist. */
  private treibe(dt: number): void {
    const { w, h, c, o, u, v, hitze, russ, a: drall } = this, kachel = wirbelkachel(), bremse = Math.exp(-(o.bremse ?? 0) * dt), g = (c / o.stoerGr) * 32, [zx, zy] = this.versatz();
    for (let y = 1; y < h - 1; y++) for (let x = 1, i = y * w + 1; x < w - 1; x++, i++) drall[i] = (v[i + 1] - v[i - 1] - u[i + w] + u[i - w]) / (2 * c);
    for (let y = 2; y < h - 2; y++) for (let x = 2, i = y * w + 2; x < w - 2; x++, i++) {
      const T = hitze[i], R = russ[i];
      if (T < 0.01 && R < 0.01) continue;
      const gx = Math.abs(drall[i + 1]) - Math.abs(drall[i - 1]), gy = Math.abs(drall[i + w]) - Math.abs(drall[i - w]);
      const k = (o.wirbel * c * drall[i] * dt) / (Math.sqrt(gx * gx + gy * gy) + 1e-3);
      const j = (((y * g + zy) & MASKE) << 8) | ((x * g + zx) & MASKE), st = o.stoer * dt * Math.min(1, T * 1.5 + R * 0.3);
      u[i] = (u[i] + gy * k + kachel.u[j] * st) * bremse;
      v[i] = (v[i] - gx * k + kachel.v[j] * st - (o.auftrieb * Math.min(1.3, T) - o.last * R) * dt) * bremse;
    }
  }

  /** Druckausgleich, erst grob, dann fein: quellenfrei bis auf die Ausdehnung der Explosion. */
  private gleicheAus(): void {
    const { w, h, c, u, v, druck: p, quell, a: d } = this;
    d.fill(0);
    for (let y = 1; y < h - 1; y++) for (let x = 1, i = y * w + 1; x < w - 1; x++, i++) d[i] = ((u[i + 1] - u[i - 1] + v[i + w] - v[i - w]) / (2 * c) - quell[i]) * c * c;
    this.grobAusgleich(d);
    entspanne(p, d, w, h, 14, 1.4, this.o.boden !== false);
    const g = 1 / (2 * c);
    for (let y = 1; y < h - 1; y++) for (let x = 1, i = y * w + 1; x < w - 1; x++, i++) {
      u[i] -= (p[i + 1] - p[i - 1]) * g;
      v[i] -= (p[i + w] - p[i - w]) * g;
    }
  }

  private grobAusgleich(d: Float32Array): void {
    const { w, h, gw, gh, grobDruck: gp, grobQuell: gd, druck: p } = this;
    gd.fill(0);
    for (let y = 0; y < h; y++) for (let x = 0, i = y * w; x < w; x++, i++) gd[((y >> 2) + 1) * gw + (x >> 2) + 1] += d[i];
    entspanne(gp, gd, gw, gh, 60, 1.75, this.o.boden !== false);
    for (let y = 0; y < h; y++) {
      const Y = (y + 0.5) / 4 + 0.5, yi = Y | 0, fy = Y - yi;
      for (let x = 0, i = y * w; x < w; x++, i++) {
        const X = (x + 0.5) / 4 + 0.5, xi = X | 0;
        p[i] = bilinear(gp, yi * gw + xi, gw, X - xi, fy);
      }
    }
  }

  /** Alles wandert mit der Strömung: rückwärts nachsehen, woher es kommt. Was von außen käme, ist leer. */
  private trage(dt: number): void {
    const { w, h, u, v, u2, v2, hitze, russ, a, b, tief, hoch } = this, k = dt / this.c;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      const X0 = x - u[i] * k, Y0 = y - v[i] * k, X = klemme(X0, 0, w - 1.001), Y = klemme(Y0, 0, h - 1.001), xi = X | 0, yi = Y | 0, fx = X - xi, fy = Y - yi, j = yi * w + xi;
      u2[i] = bilinear(u, j, w, fx, fy);
      v2[i] = bilinear(v, j, w, fx, fy);
      if (X0 < 0 || Y0 < 0 || X0 > w - 1) {
        a[i] = b[i] = tief[i] = hoch[i] = 0;
        continue;
      }
      a[i] = bilinear(hitze, j, w, fx, fy);
      b[i] = bilinear(russ, j, w, fx, fy);
      const [h0, h1, h2, h3] = [hitze[j], hitze[j + 1], hitze[j + w], hitze[j + w + 1]];
      tief[i] = Math.min(h0, h1, h2, h3);
      hoch[i] = Math.max(h0, h1, h2, h3);
    }
  }

  /** Trägt die Hitze zur Probe zurück und zieht die Unschärfe ab (Kanten bleiben scharf); dann kühlt sie fleckig ab und wird zu Ruß. */
  private kuehle(dt: number): void {
    const { w, h, c, o, u, v, hitze, russ, a, b, tief, hoch } = this, k = dt / c, fleck = o.fleck ?? 0, g = (c / o.stoerGr) * 32 * 0.62, zug = o.umlauf ? this.versatz()[1] : ((this.zeit * 46) / c) * g, bleibt = Math.exp(-o.russWeg * dt), muster = wirbelkachel().fleck;
    const schnell = 1 + 7 * Math.max(0, this.zeit - (o.ausbrand ?? Infinity));
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      let T = a[i];
      if (hoch[i] > 0.004) {
        const X = klemme(x + u[i] * k, 0, w - 1.001), Y = klemme(y + v[i] * k, 0, h - 1.001), xi = X | 0, yi = Y | 0;
        T = klemme(T + 0.5 * (hitze[i] - bilinear(a, yi * w + xi, w, X - xi, Y - yi)), tief[i], hoch[i]);
      }
      const n = fleck && T > 0.02 ? Math.max(0.3, 1 + fleck * (muster[(((y * g + zug) & MASKE) << 8) | ((x * g) & MASKE)] - 0.47) * 5.5) : 1;
      const kalt = Math.max(0, T - (o.kuehl + o.kuehl2 * T * T) * n * schnell * dt);
      b[i] = b[i] * bleibt + (T - kalt) * o.russ * glatt(0.8, 0.3, T);
      tief[i] = kalt;
    }
    hitze.set(tief);
    russ.set(b);
    [this.u, this.u2] = [this.u2, this.u];
    [this.v, this.v2] = [this.v2, this.v];
  }

  private haltAmBoden(): void {
    const { w, h, u, v } = this;
    for (let x = 0, i = (h - 1) * w; x < w; x++, i++) {
      v[i] = Math.min(0, v[i]);
      v[i - w] = Math.min(0, v[i - w]);
      u[i] *= 0.94;
    }
  }

  /** Messwert an einem Bildpunkt; `aus` wird wiederverwendet. */
  lies(x: number, y: number, aus: Messwert): Messwert {
    const { w, h, c, lage } = this, X = klemme((x - lage.x) / c, 0, w - 1.001), Y = klemme((y - lage.y) / c, 0, h - 1.001), xi = X | 0, yi = Y | 0, fx = X - xi, fy = Y - yi, j = yi * w + xi;
    aus[0] = bilinear(this.hitze, j, w, fx, fy);
    aus[1] = bilinear(this.russ, j, w, fx, fy);
    aus[2] = bilinear(this.u, j, w, fx, fy);
    aus[3] = bilinear(this.v, j, w, fx, fy);
    return aus;
  }
}

/** Mischt die vier Zellen ab `j` (Zeilenbreite `w`). */
function bilinear(f: Float32Array, j: number, w: number, fx: number, fy: number): number {
  return (f[j] * (1 - fx) + f[j + 1] * fx) * (1 - fy) + (f[j + w] * (1 - fx) + f[j + w + 1] * fx) * fy;
}

/** Löst den Druck in Schachbrettläufen; am Boden gibt es kein Gefälle. */
function entspanne(p: Float32Array, d: Float32Array, w: number, h: number, laeufe: number, k: number, boden: boolean): void {
  for (let lauf = 0; lauf < laeufe * 2; lauf++) for (let y = 1; y < h - 1; y++) {
    if (boden && y === h - 2) for (let x = 0, j = (h - 1) * w; x < w; x++, j++) p[j] = p[j - w];
    for (let x = 1 + ((y + lauf) & 1), i = y * w + x; x < w - 1; x += 2, i += 2) p[i] += k * ((p[i - 1] + p[i + 1] + p[i - w] + p[i + w] - d[i]) * 0.25 - p[i]);
  }
}
