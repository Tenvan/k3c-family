// Kalkstein malen: aus dem Höhenfeld werden Tonwert, Normale, Moos und Strichrichtung, danach zwei Lagen Pinselstriche.
// Fugen und Unterseiten sind schon im Ton dunkel; das Licht aus dem Loch rechnet das Spiel über die Normale.
import { fbm, glatt, kasten, klemme, mix, rausch, zufall, type Bild } from '../../core';
import { pm, Tonbild, type Werte } from '../landscape/toneImage';
import { rauschen } from './common';
import { FREI, partie, type Relief } from './relief';

/** Eine Stelle des Felsens, wie sie die Arten brauchen: Ton 0..1, Normale (x rechts, y unten), Moos 0..1, Verschattung. */
export interface Stelle { x: number; y: number; ton: number; nx: number; ny: number; moos: number; ao: number }

export interface Malart {
  seed: number;
  /** Menge des Mooses 0..1, einzelne Blättchen je 1000 Punkte Moos, Größe der Striche. */
  moos: number; blaettchen?: number; strich?: number;
  /** Wie sehr der Pinsel der Form statt der Oberfläche folgt; zusätzliche Tiefe der Fugen; Ton je Stelle verändern. */
  form?: number; fuge?: number; dunkel?: (x: number, y: number) => number;
  /** Kanalwerte einer Stelle; `zuwachs` = Grün ist eine Helligkeit (Arten „gras“, „ufer“). */
  werte: (q: Stelle) => Werte; zuwachs?: boolean;
}

/** Art „stamm“: Rot Ton, Grün Normale x, Blau Moos. */
export const alsStamm = (q: Stelle): Werte => [q.ton, pm(q.nx), q.moos];
/** Art „fern“: Rot Ton, Grün Seite zum Licht, Blau Dunst aus der Bildstelle. */
export const alsFerne = (dunst: (x: number, y: number) => number, ruhe = 0.8) => (q: Stelle): Werte => [0.4 + (q.ton - 0.34) * ruhe, pm(q.nx * ruhe), dunst(q.x, q.y)];

/** Weichzeichner, der den Umlauf kennt. */
function weich(q: Float32Array, R: Relief, r: number): Float32Array {
  const rand = R.ring ? r * 3 : 0, w = R.w + rand * 2;
  let a: Float32Array = new Float32Array(w * R.hoch), b: Float32Array = new Float32Array(a.length);
  for (let y = 0; y < R.hoch; y++) for (let x = 0; x < w; x++) a[y * w + x] = q[y * R.w + ((x - rand + R.w) % R.w)];
  for (let lauf = 0; lauf < 2; lauf++) {
    for (let y = 0; y < R.hoch; y++) kasten(a, b, r, [w, 1], y * w, 'halt');
    [a, b] = [b, a];
    for (let x = 0; x < w; x++) kasten(a, b, r, [R.hoch, w], x, 'halt');
    [a, b] = [b, a];
  }
  return rand ? new Float32Array(q.length).map((_v, i) => a[Math.floor(i / R.w) * w + (i % R.w) + rand]) : a;
}

/** Mittlere Höhe des Felsens im Umkreis, nur aus Punkten mit Fels. */
interface Umkreis { hoehe: Float32Array; anteil: Float32Array }
const umkreis = (R: Relief, r: number): Umkreis => ({ hoehe: weich(R.h.map((h, i) => (R.a[i] > 0 ? h * R.a[i] : 0)), R, r), anteil: weich(R.a, R, r) });

class Fels {
  private readonly nah: Umkreis;
  private readonly weit: Umkreis;
  private readonly glatt: Umkreis;

  constructor(readonly R: Relief, readonly m: Malart) {
    [this.glatt, this.nah, this.weit] = [umkreis(R, 4), umkreis(R, 9), umkreis(R, 26)];
  }

  /** Feld um (dx, dy) daneben; am Rand der Punkt selbst. */
  private neben(i: number, dx: number, dy: number): number {
    const { R } = this, x = i % R.w, y = Math.floor(i / R.w) + R.oben, j = R.stelle(x + dx, y + dy);
    return j < 0 ? i : j;
  }

  /** Gefälle in x und y; über den Rand hinaus fällt der Fels ab. */
  private gefaelle(i: number): [number, number] {
    const { R } = this, h = (dx: number, dy: number) => {
      const j = this.neben(i, dx, dy);
      return R.a[j] > 0.02 ? R.h[j] : R.h[i] - 9;
    };
    const x = i % R.w, y = Math.floor(i / R.w), korn = (n: number) => (rausch(x / 3.1, y / 3.1, n) - 0.5) * 0.35;
    return [klemme((h(-1, 0) - h(1, 0)) / 2 + korn(91), -4, 4), klemme((h(0, -1) - h(0, 1)) / 2 + korn(92), -4, 4)];
  }

  /** Verschattung in Fugen und Mulden, 1 = offen. */
  private offen(i: number): number {
    const tief = (u: Umkreis, spanne: number) => klemme(((u.anteil[i] > 0.02 ? u.hoehe[i] / u.anteil[i] : this.R.h[i]) - this.R.h[i]) / spanne, -0.6, 1);
    const fein = tief(this.nah, 11), grob = tief(this.weit, 34), innen = glatt(0.45, 0.92, this.nah.anteil[i]);
    return klemme(1 - (0.55 + (this.m.fuge ?? 0)) * fein * (fein > 0 ? innen : 1) - 0.6 * grob * (grob > 0 ? 0.25 + 0.75 * innen : 1), 0.1, 1.3);
  }

  /** Strichrichtung: entlang der Oberfläche, der Form nach oder an freien Unterkanten entlang. */
  winkel(i: number, zufallsrichtung: number): number {
    const { R } = this, steil = (f: (j: number) => number, d: number) => [f(this.neben(i, d, 0)) - f(this.neben(i, -d, 0)), f(this.neben(i, 0, d)) - f(this.neben(i, 0, -d))];
    const [hx, hy] = steil((j) => (this.glatt.anteil[j] > 0.02 ? this.glatt.hoehe[j] / this.glatt.anteil[j] : R.h[i]), 4), haut = Math.abs(hx) + Math.abs(hy) < 1 ? 1.57 : Math.atan2(hx, -hy);
    if (R.win[i] !== FREI) return mische(haut, R.win[i], this.m.form ?? 0.6);
    const [ax, ay] = steil((j) => this.weit.anteil[j], 5), rand = glatt(0.03, 0.12, Math.hypot(ax, ay));
    return mische(haut, mische(1.45 + (zufallsrichtung - 0.5) * 2.1, Math.atan2(ax, -ay), rand), this.m.form ?? 0.6);
  }

  stelle(i: number): Stelle {
    const { R, m } = this, x = i % R.w, y = Math.floor(i / R.w) + R.oben, [gx, gy] = this.gefaelle(i), n = 1 / Math.hypot(gx, gy, 1), nx = gx * n, ny = gy * n, ao = this.offen(i);
    const fleck = rauschen(x, y, R.um, 70, 120, 4, m.seed), spur = rauschen(x, y, R.um, 7, 150, 3, m.seed + 4), [hell] = partie(x, y, R.um, m.seed + 51);
    const eigen = 0.3 + (fleck - 0.5) * 0.4 + (R.ton[i] - 0.5) * 0.3 + (spur - 0.5) * 0.34 + (hell - 0.5) * 0.26;
    const oben = 0.62 + 0.38 * (0.5 - 0.5 * ny), ton = klemme(eigen * klemme(ao, 0.1, 1.15) * oben * 1.25 * (m.dunkel?.(x, y) ?? 1), 0.01);
    const feucht = rauschen(x, y, R.um, 26, 20, 4, m.seed + 11) * 0.72 + klemme(-ny) * 0.34 - (R.ton[i] - 0.5) * 0.12 + (m.moos - 0.5) * 0.5;
    return { x, y, ton, nx, ny, ao, moos: glatt(0.5, 0.68, feucht) * klemme(m.moos * 1.8) };
  }
}

/** Mischt zwei Strichrichtungen (ohne Vorzeichen), t = Anteil der zweiten. */
function mische(a: number, b: number, t: number): number {
  return Math.atan2(mix(Math.sin(2 * a), Math.sin(2 * b), t), mix(Math.cos(2 * a), Math.cos(2 * b), t)) / 2;
}

/** Einzelne Moosblättchen auf bemoosten Stellen. */
function blaettchen(b: Tonbild, R: Relief, m: Malart, alle: (Stelle | null)[]): void {
  const r = zufall(m.seed + 77), n = Math.round((R.w * R.hoch * (m.blaettchen ?? 0)) / 1000);
  for (let i = 0; i < n; i++) {
    const x = r() * R.w, y = r() * R.hoch, q = alle[Math.floor(y) * R.w + Math.floor(x)], [r1, r2, r3] = [r(), r(), r()];
    if (!q || R.a[Math.floor(y) * R.w + Math.floor(x)] < 0.9 || q.moos < 0.25 + 0.4 * r1) continue;
    b.strich(x, y, 1.1 + r3 * 0.95, 1.8 + r1 * 2.8, 0.75 + r2 * 0.8, m.werte({ ...q, ton: klemme(q.ton * (0.8 + 0.8 * r2) + 0.04), moos: 1 }), 0.85, i, { form: 2, sperre: true, var: 0.12 });
  }
}

/** Malt das Höhenfeld; das Ergebnis trägt die Kanäle der Art aus `m.werte`. */
export function maleFels(R: Relief, m: Malart): Tonbild {
  const f = new Fels(R, m), n = R.w * R.hoch, winkel = new Float32Array(n), alle: (Stelle | null)[] = Array.from({ length: n }, () => null);
  const b = new Tonbild(R.w, R.hoch, R.ring, m.zuwachs).fuelle((x, y) => {
    const i = y * R.w + x;
    if (R.a[i] <= 0) return null;
    winkel[i] = f.winkel(i, partie(x, y + R.oben, R.um, m.seed + 51)[1]);
    const q = (alle[i] = f.stelle(i)), [r, g, bl] = m.werte(q);
    return [r, g, bl, R.a[i]];
  });
  const vor = [b.ton.kopie(), b.rest.kopie()], s = m.strich ?? 1, w = (x: number, y: number) => winkel[klemme(Math.floor(y), 0, R.hoch - 1) * R.w + Math.floor(x)];
  const gleich = { winkel: w, sperre: true, var: 0.12 };
  b.uebermale({ ...gleich, abstand: 6 * s, l: 17 * s, b: 3.3 * s, dreh: 0.45, seed: m.seed, deck: 0.68, ton: 0.09, kr: 0.4 });
  b.uebermale({ ...gleich, abstand: 5 * s, l: 8.5 * s, b: 1.4 * s, dreh: 0.55, seed: m.seed + 1, deck: 0.52, ton: 0.14, kr: 0.45 });
  [b.ton, b.rest].forEach((ziel, e) => zurueck(ziel, vor[e], 0.74));
  if (m.blaettchen) blaettchen(b, R, m, alle);
  return b;
}

/** Nimmt einen Teil der Vorlage zurück, damit die Form unter den Strichen klar bleibt. */
function zurueck(ziel: Bild, vor: Bild, anteil: number): void {
  for (let i = 0; i < ziel.d.length; i++) ziel.d[i] = mix(vor.d[i], ziel.d[i], anteil);
}

/** Weicher Fleck 0..1 für Rauschen am Rand von Massen. */
export const fransen = (x: number, y: number, seed: number) => fbm(x / 17, y / 15, 3, seed) - 0.5;
