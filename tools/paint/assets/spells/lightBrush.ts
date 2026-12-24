// Lichtpinsel der Zauber von Heiler und Dieb: Borstenstriche aus Licht, Fäden, Funken, Dunst, Laub. Gemalt wird in Punkten des
// Entwurfs (45,3 je Unit, Fußpunkt bei 0/0, nach oben negativ) und am Ende auf die Dichte des Blatts verkleinert: So bleiben
// Strichstärken und Höfe wie im Vorbild, auch wenn das Blatt gröber ist. Zeit immer in Sekunden, kein Zustand.
import { Bild, fbm, glatt, hash2, hex, klemme, MASSSTAB, mix, mix3, skaliere, strich, weich, type Ebenen, type RGB, type Strichart } from '../../core';

export type P2 = [number, number];
export const TAU = Math.PI * 2, UNIT = MASSSTAB;

/** Farben des Heilers: warmes Weißgold mit Grün, nie Orange, sonst sieht es nach Feuer aus. */
export const F = { tief: hex('#a8561a'), gold: hex('#e89a2c'), hell: hex('#ffcb66'), kern: hex('#fff2c4'), gruen: hex('#5f9c40'), gruenH: hex('#b9dd72'), blatt: hex('#3f7a3a'), strahl: hex('#ffedc4') };
/** Farben des Diebs: Mondlicht auf Stahl. */
export const S = { tief: hex('#5d7590'), silber: hex('#b9cbe0'), kern: hex('#f4f8ff'), mond: hex('#8fb4dc') };

/** Fester Zufallswert 0..1 je Teilchen und Eigenschaft. */
export const wurf = (i: number, seed: number) => hash2(i, seed, 977);
/** 0 vor a, 1 zwischen b und c, 0 nach d. */
export const fenster = (s: number, a: number, b: number, c: number, d: number) => glatt(a, b, s) * (1 - glatt(c, d, s));
/** Schnell los, sanft aus. */
export const aus = (u: number, n = 3) => 1 - (1 - klemme(u)) ** n;
/** Goldton je Stärke: Rand tief, Mitte Gold, Kern blass. */
export const goldton = (q: number): RGB => (q < 0.4 ? mix3(F.tief, F.gold, q / 0.4) : q < 0.75 ? mix3(F.gold, F.hell, (q - 0.4) / 0.35) : mix3(F.hell, F.kern, klemme((q - 0.75) / 0.25)));

/** Ausschnitt um den Fußpunkt in Units. */
export interface Feld { links: number; rechts: number; oben: number; unten: number }

/** Verkleinerter Nebel: breite Züge, die nur weich ankommen. */
const NEBEL = 4;

/** Lichtschicht: Züge und Nebel sammeln sich, `fertig` legt den weichen Hof dazu. */
export class Lichtschicht {
  private readonly b: Bild;
  private readonly n: Bild;

  constructor(w: number, h: number, private readonly fx: number, private readonly fy: number) {
    this.b = new Bild(w, h);
    this.n = new Bild(Math.ceil(w / NEBEL), Math.ceil(h / NEBEL));
  }

  /** Borstenstrich aus Licht: Mitte, Winkel, halbe Länge und Breite, Farbe, Stärke; form 0 Pinsel, 1 spitz, 2 Tropfen. */
  zug([x, y]: P2, win: number, [l, br]: P2, f: RGB, k: number, seed: number, form: 0 | 1 | 2 = 0, kr = 0): void {
    if (k > 0.004) strich(this.b, x + this.fx, y + this.fy, win, l, br, f, k, seed, { plus: true, form, kr, trocken: 0.75 });
  }

  /** Funke: heller Punkt mit kurzem Schweif in Richtung w. */
  funke([x, y]: P2, w: number, l: number, g: number, k: number, seed: number, f: RGB = F.gold, kern: RGB = F.kern): void {
    this.zug([x, y], w, [g + l, g], f, k * 0.7, seed, 1);
    this.zug([x + Math.cos(w) * l * 0.4, y + Math.sin(w) * l * 0.4], w, [g * 0.7 + l * 0.35, g * 0.5], kern, k, seed, 2);
  }

  /** Lichtfaden aus kurzen, versetzten Zügen entlang p(s), s von a bis b; die Enden laufen spitz aus. */
  faden(p: (s: number) => P2, [a, b]: P2, n: number, br: number, k: number, seed: number, f: RGB = F.hell, wo: (s: number) => number = () => 1): void {
    if (b <= a) return;
    const kalt = f === S.silber, tief = kalt ? S.tief : f === F.hell ? F.tief : mix3(F.tief, f, 0.45), leib = f === F.hell ? F.gold : f, kern = kalt ? S.kern : F.kern;
    let v = p(a);
    for (let i = 1; i <= n; i++) {
      const s = mix(a, b, i / n), q = p(s), m: P2 = [(v[0] + q[0]) / 2, (v[1] + q[1]) / 2], l = Math.hypot(q[0] - v[0], q[1] - v[1]), w = Math.atan2(q[1] - v[1], q[0] - v[0]);
      v = q;
      const u = i / n, e = Math.min(1, u * 3.2) * Math.min(1, (1 - u) * 7), r = wurf(i, seed), kk = k * e * wo(s), h = 0.55 + 0.45 * wurf(i, seed + 3), nx = -Math.sin(w), ny = Math.cos(w), o = (r - 0.5) * br * 1.5;
      this.zug([m[0] + nx * o, m[1] + ny * o], w + (r - 0.5) * 0.2, [l * 1.25 + 1.6, br * (0.5 + 0.7 * e)], mix3(tief, leib, r), kk * 0.5 * h, i + seed);
      this.zug(m, w, [l * 1.05 + 1.1, br * 0.42 * (0.4 + e)], f, kk * 0.75 * h, i * 3 + seed);
      if (r > 0.3) this.zug([m[0] - nx * o * 0.3, m[1] - ny * o * 0.3], w, [l * 0.9 + 0.8, Math.max(0.6, br * 0.2)], kern, kk, i * 7 + seed);
    }
  }

  /** Fleckiger Schein aus breiten Zügen statt eines runden Verlaufs; `dreh` lässt ihn wabern. */
  schein([x, y]: P2, r: number, k: number, seed: number, f: RGB = F.gold, dreh = 0, tief: RGB = F.tief): void {
    if (k <= 0.004) return;
    for (let i = 0; i < 16; i++) {
      const w = wurf(i, seed) * TAU + dreh * (i % 2 ? 1 : -0.7), q = Math.sqrt(wurf(i, seed + 1)) * 0.62, X = (x + Math.cos(w) * q * r + this.fx) / NEBEL, Y = (y + Math.sin(w) * q * r + this.fy) / NEBEL;
      strich(this.n, X, Y, w + 1.57 + (wurf(i, seed + 2) - 0.5), Math.max(1.2, r * 0.105), Math.max(0.8, r * 0.05), mix3(f, tief, q * 0.7), k * 0.17 * (1 - q), i + seed, { plus: true, trocken: 0.75 });
    }
  }

  /** Lichtschlag: kurzer Strahlenkranz aus Pinselzügen, u 0..1 über seine Dauer. */
  schlag([x, y]: P2, u: number, r: number, seed: number, k0 = 1, farben: RGB[] = [F.hell, F.gold, F.gruenH], kern: RGB = F.kern): void {
    if (u < 0 || u > 1) return;
    const k = (1 - u) ** 1.6 * k0;
    this.schein([x, y], r * (0.6 + 0.8 * u), 3.2 * k, seed, farben[1], 0, mix3(farben[1], F.tief, farben[1] === F.gold ? 1 : 0));
    this.zug([x, y], 0.5, [r * 0.11, r * 0.09], kern, 1.2 * k, 3, 2);
    for (let i = 0; i < 44; i++) {
      const w = wurf(i, seed) * TAU, l = r * (0.35 + wurf(i, seed + 1) ** 1.8), q = l * (0.3 + aus(u)), f = i % 5 ? farben[i % 3 ? 0 : 1] : farben[2];
      this.zug([x + Math.cos(w) * q, y + Math.sin(w) * q * 0.85], w, [l * 0.34 * (1 - u * 0.4), 0.55 + 0.6 * wurf(i, seed + 2)], f, (0.3 + 0.45 * wurf(i, seed + 3)) * k, i + seed, 1, (wurf(i, seed + 4) - 0.5) * 2.6);
    }
  }

  /** Einzelner Punkt Licht, für Flächen, die Punkt für Punkt gerechnet werden (Strahl, Linie). */
  punkte(f: (x: number, y: number) => RGB | null): void {
    const { w, h, d } = this.b;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      const c = f(x + 0.5 - this.fx, y + 0.5 - this.fy);
      if (c) for (let q = 0; q < 3; q++) d[i + q] += c[q];
    }
  }

  /** Züge plus weicher Hof (Halbmesser in Punkten), sanft begrenzt: Hell auf hell bleibt gemalt statt ausgebrannt. */
  fertig(k: number, hof: number, rad: number): { licht: Bild; zuege: Bild } {
    const { b, n } = this, klein = skaliere(b, Math.ceil(b.w / NEBEL), Math.ceil(b.h / NEBEL)), gross = (q: Bild) => skaliere(q, b.w, b.h).d;
    const nah = gross(weich(klein, rad / NEBEL)), fern = gross(weich(klein, (rad * 3) / NEBEL)), nebel = gross(weich(n, 2.4)), licht = new Bild(b.w, b.h);
    for (let i = 0; i < licht.d.length; i += 4) {
      const c = [0, 1, 2].map((q) => k * (b.d[i + q] + (nah[i + q] * 0.62 + fern[i + q] * 0.5) * hof + nebel[i + q] * 1.5)), m = Math.max(...c);
      if (m <= 0) continue;
      // Halb je Kanal (wird im Kern blass), halb im Ton des Lichts (bleibt satt)
      const ganz = (1 - Math.exp(-1.1 * m)) / m;
      for (let q = 0; q < 3; q++) licht.d[i + q] = 0.5 * (1 - Math.exp(-1.1 * c[q]) + c[q] * ganz);
    }
    return { licht, zuege: b };
  }
}

/** Wie das Blatt abgeschlossen wird: Stärke, Hof und dessen Halbmesser, `ton` = Deckung der Züge in der Farbebene. */
export interface Abschluss { k?: number; hof?: number; rad?: number; ton?: number }

/** Ein Einzelbild in Punkten des Entwurfs: deckende Farbe und Licht, am Ende verkleinert. */
export class Tafel {
  readonly deck: Bild;
  readonly licht: Lichtschicht;
  private readonly ziel: { w: number; h: number; fx: number; fy: number };
  private readonly fx: number;
  private readonly fy: number;

  constructor(feld: Feld, dichte: number) {
    const fx = Math.round(feld.links * dichte), fy = Math.round(feld.oben * dichte), w = fx + Math.round(feld.rechts * dichte), h = fy + Math.round(feld.unten * dichte), k = UNIT / dichte;
    this.ziel = { w, h, fx, fy };
    this.deck = new Bild(Math.round(w * k), Math.round(h * k));
    this.fx = (fx * this.deck.w) / w;
    this.fy = (fy * this.deck.h) / h;
    this.licht = new Lichtschicht(this.deck.w, this.deck.h, this.fx, this.fy);
  }

  /** Deckender Strich. */
  strich([x, y]: P2, win: number, [l, br]: P2, f: RGB, a: number, seed: number, o: Strichart = {}): void {
    if (a > 0.004) strich(this.deck, x + this.fx, y + this.fy, win, l, br, f, a, seed, o);
  }

  /** Legt ein Bild gleicher Größe über die Farbe. */
  lege(q: Bild): void {
    for (let i = 0; i < q.d.length; i += 4) {
      const r = 1 - q.d[i + 3];
      for (let c = 0; c < 4; c++) this.deck.d[i + c] = q.d[i + c] + this.deck.d[i + c] * r;
    }
  }

  /** Lage des Fußpunkts im großen Bild. */
  get fuss(): P2 {
    return [this.fx, this.fy];
  }

  /** Farbton unter den Zügen: Reines Licht verschwände am hellen Tag, darum deckt der Zug dort ein wenig in seiner Farbe. */
  private unterlage(zuege: Bild, ton: number): void {
    const d = this.deck.d;
    for (let i = 0; i < d.length; i += 4) {
      const z = zuege.d, m = Math.max(z[i], z[i + 1], z[i + 2]), a = klemme(m * 0.9 - 0.06) * ton * (1 - d[i + 3]);
      if (a <= 0.004) continue;
      for (let c = 0; c < 3; c++) d[i + c] += (z[i + c] / m) * a;
      d[i + 3] += a;
    }
  }

  /** Weicher Auslauf zum Rand, damit nie etwas abgeschnitten wirkt. */
  private rand(q: Bild, schwelle: number): void {
    const { w, h } = q, r = 7, hier = (v: number, n: number) => glatt(0.3, r, Math.min(v, n - 1 - v));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, k = hier(x, w) * hier(y, h);
      for (let c = 0; c < 4; c++) q.d[i + c] = Math.max(0, q.d[i + c] - schwelle) * k;
    }
  }

  /** Nur Farbe, ohne Glut: spart im Spiel die halbe Grafik. */
  nurFarbe(): Ebenen {
    const { w, h, fx, fy } = this.ziel, farbe = skaliere(this.deck, w, h);
    this.rand(farbe, 0);
    return { farbe, fx, fy };
  }

  fertig({ k = 1, hof = 0.7, rad = 9, ton = 0.7 }: Abschluss = {}): Ebenen {
    const { licht, zuege } = this.licht.fertig(k, hof, rad), { w, h } = this.ziel;
    this.unterlage(zuege, ton);
    const glut = skaliere(licht, w, h);
    this.rand(glut, 0.012);
    return { ...this.nurFarbe(), glut };
  }
}

/** Lichtstrahl von oben: Fasern treiben langsam nach unten, oben verliert er sich im Dunst. */
export function strahl(l: Lichtschicht, o: { oben: number; bo: number; bu: number; k: number; s: number; bis?: number; seed?: number }): void {
  if (o.k <= 0.004) return;
  const seed = o.seed ?? 3, bis = o.bis ?? 1;
  l.punkte((x, y) => {
    const v = 1 + (y - 8) / o.oben, b = mix(o.bo, o.bu, v), u = x / b, r = 1 - u * u;
    if (v < 0 || v > 1 || r <= 0) return null;
    const front = bis < 1 ? 1 - glatt(bis - 0.2, bis, v) : 1, form = o.k * glatt(0, 0.42, v) * (1 - glatt(0.94, 1, v)) * front, faser = glatt(0.3, 0.74, fbm(u * 4.2 + seed, v * 1.1 - o.s * 0.22 + 9, 3, seed));
    const fein = hash2(Math.floor((u + 1) * b * 0.5), 3, seed) * 0.5 + 0.5 * fbm(u * 22 + seed + 40, v * 2.4 - o.s * 0.5 + 9, 2, seed + 9), a = r ** 1.7 * (0.22 + 0.95 * faser) * (0.72 + 0.56 * fein) * form, kern = r ** 7 * 0.5 * (0.6 + 0.6 * faser) * form;
    return [0, 1, 2].map((c) => F.strahl[c] * a + F.kern[c] * kern) as RGB;
  });
}

/** Zeitspanne und Seed eines Teilchenschwarms. */
export interface Schwarm { n: number; von: number; bis: number; hoch: number; seed: number }

/** Pollen, die über einem Bereich aufsteigen und dabei schwanken. */
export function pollen(l: Lichtschicht, ort: (i: number) => P2, s: number, { n, von, bis, hoch, seed }: Schwarm): void {
  for (let i = 0; i < n; i++) {
    const t0 = mix(von, bis, wurf(i, seed) * 0.72), u = (s - t0) / (0.9 + 0.9 * wurf(i, seed + 1));
    if (u <= 0 || u >= 1) continue;
    const [x, y] = ort(i), h = aus(u) * hoch * (0.45 + 0.75 * wurf(i, seed + 2)), k = Math.min(1, u * 6) * (1 - u) ** 0.8 * klemme((bis + 0.5 - s) * 3);
    l.funke([x + Math.sin(u * 7 + i) * (5 + 7 * wurf(i, seed + 3)), y - h], -1.57 + Math.cos(u * 7 + i) * 0.7, 2.5, 0.8 + 1.1 * wurf(i, seed + 4), 0.95 * k, i, i % 3 ? F.gold : F.gruenH);
  }
}

/** Gemalte Laubblätter, die im Licht steigen und trudeln; sie decken. */
export function laubflug(t: Tafel, ort: (i: number) => P2, s: number, { n, von, bis, hoch, seed }: Schwarm): void {
  for (let i = 0; i < n; i++) {
    const t0 = mix(von, bis, wurf(i, seed) * 0.6), u = (s - t0) / (1.3 + 0.9 * wurf(i, seed + 1));
    if (u <= 0 || u >= 1) continue;
    const [x, y] = ort(i), h = (aus(u) * 0.8 + u * 0.2) * hoch * (0.5 + 0.7 * wurf(i, seed + 2)), w = i * 2.1 + u * (5 + 4 * wurf(i, seed + 5)), kippt = u * 9 + i;
    const a = Math.min(1, u * 7) * Math.min(1, (1 - u) * 3.4) * klemme((bis + 0.45 - s) * 4), li = klemme(0.35 + 0.65 * Math.sin(kippt));
    t.strich([x + Math.sin(u * 6 + i * 1.7) * (10 + 9 * wurf(i, seed + 3)), y - h], w, [4.6 + 2 * wurf(i, seed + 6), 0.9 + 1.6 * Math.abs(Math.cos(kippt))], mix3(F.blatt, mix3(F.gruenH, F.hell, 0.35), li), 0.95 * a, i, { form: 1, var: 0.3 });
  }
}
