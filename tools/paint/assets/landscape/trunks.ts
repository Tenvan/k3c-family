// Stämme des alten Waldes in drei Tiefen: Rinde mit Rissen, Wurzelanlauf, Äste und Moos an der Wetterseite.
import { fbm, glatt, klemme, lege, rausch, zufall, type Ebenen } from '../../core';
import { holz, rohr, type Knoten } from './bark';
import { GEH } from './common';
import { pm, Tonbild } from './toneImage';

/** Ein Ast setzt in Bildhöhe `y` an, geht nach `s` (1 rechts, -1 links), `l` Punkte lang, `dick` als Anteil der Stammbreite. */
interface Ast { y: number; s: 1 | -1; l: number; dick: number }
/** Stamm: Breite, Neigung (Versatz der Spitze), Wurzeln, Äste, Moos 0..1 und seine Seite. */
export interface Stamm { b: number; neigung: number; seed: number; wurzeln?: number; aeste?: Ast[]; moos?: number; wetter?: 1 | -1 }

/** Oberkante der Stämme im Bild: Sie reichen über den Bildrand hinaus. */
const OBEN = -60;
/** Der Fuß steht etwas unter der Gehlinie, dort deckt ihn das Gras. */
const FUSS = GEH + 5;

interface Form { mitte: (y: number) => number; halb: (y: number) => number; hoehe: number }

/** Mittellinie und halbe Breite in Bildhöhe y; unten läuft der Stamm in die Wurzeln aus. */
function form(q: Stamm, x: number): Form {
  const hoehe = FUSS - OBEN, lage = (y: number) => (FUSS - y) / hoehe;
  return {
    hoehe,
    mitte: (y) => x + q.neigung * lage(y) ** 2 + (fbm(lage(y) * 2.6, q.seed, 3, q.seed) - 0.5) * Math.min(q.b, 60) * 0.8 * Math.min(1, lage(y) * 3),
    halb: (y) => (q.b / 2) * (1 - 0.34 * lage(y)) * (1 + (fbm(lage(y) * 9, 3, 2, q.seed + 1) - 0.5) * 0.3) + q.b * 0.55 * Math.exp(-(FUSS - Math.min(y, FUSS)) / (q.b * 0.36)),
  };
}

/** Ast mit Zweigen, der sich nach oben biegt. */
function ast(b: Tonbild, a: Ast, q: Stamm, f: Form, r: () => number): void {
  const p: Knoten[] = [], w = q.b * a.dick, n = 14;
  let wi = a.s > 0 ? -0.9 : -Math.PI + 0.9, x = f.mitte(a.y), y = a.y - OBEN;
  for (let i = 0; i <= n; i++) {
    p.push([x, y, w * (1 - i / n) ** 0.8 + 0.6]);
    wi += (r() - 0.5) * 0.45 + a.s * 0.05;
    x += (Math.cos(wi) * a.l) / n;
    y += (Math.sin(wi) * a.l) / n;
  }
  for (let k = 0; k < 4; k++) {
    const von = p[5 + Math.floor(r() * 7)], e: Knoten[] = [];
    let v = (a.s > 0 ? -0.5 : -2.6) + (r() - 0.5) * 1.6, ex = von[0], ey = von[1];
    for (let i = 0; i < 8; i++) {
      e.push([ex, ey, von[2] * 0.6 * (1 - i / 8) + 0.4]);
      v += (r() - 0.5) * 0.5;
      ex += (Math.cos(v) * a.l) / 26;
      ey += (Math.sin(v) * a.l) / 26;
    }
    rohr(b, e, 0.17, q.seed + k * 7, holz());
  }
  rohr(b, p, 0.2, q.seed + Math.floor(a.y), holz(q.moos));
}

/** Flache Wurzeln, die vom Fuß in den Boden laufen. */
function wurzeln(b: Tonbild, q: Stamm, x: number, r: () => number): void {
  for (let i = 0; i < (q.wurzeln ?? 0); i++) {
    const s = i % 2 ? 1 : -1, l = q.b * (0.6 + r() * 0.9), p: Knoten[] = [];
    for (let k = 0; k <= 9; k++) {
      const t = k / 9;
      p.push([x + s * (q.b * 0.32 + l * t), FUSS - OBEN - q.b * 0.3 * (1 - t) ** 2 + 3 + Math.sin(t * 5 + i) * 2.4 + t * 6 * r(), q.b * 0.13 * (1 - t) ** 0.7 + 0.7]);
    }
    rohr(b, p, 0.2, q.seed + i * 5, holz(q.moos));
  }
}

/** Rinde: Grundton mit Rissen und feiner Faser, dazu die Wölbung quer zum Stamm. */
function rinde(b: Tonbild, q: Stamm, f: Form): void {
  for (let j = 0; j < FUSS - OBEN + 3; j++) {
    const y = j + OBEN, c = f.mitte(y), h = f.halb(y);
    for (let x = Math.floor(c - h - 1); x <= c + h + 1; x++) {
      const v = (x + 0.5 - c) / h, a = klemme((1 - Math.abs(v)) * h + 0.5), w = Math.asin(klemme(v, -1, 1));
      if (a <= 0) continue;
      const riss = Math.abs(fbm(w * 5 + (fbm(y / 46, w * 2, 3, q.seed) - 0.5) * 3.2, y / 74, 3, q.seed + 3) - 0.5) * 2, fein = fbm(w * 15, y / 17, 2, q.seed + 5);
      const ton = 0.25 + (fein - 0.5) * 0.24 - (1 - glatt(0.02, 0.24, riss)) * 0.26 + glatt(0.25, 0.6, riss) * 0.1 + glatt(0.74, 1, Math.abs(v)) * 0.05;
      b.punkt(x, j, [klemme(ton), pm(klemme(v + (fein - 0.5) * 0.3 + (riss - 0.3) * 0.3, -1, 1)), 0], a);
    }
  }
}

/** Moos in Flecken: dicht am Fuß und an der Wetterseite, nach oben dünner. */
function moos(b: Tonbild, q: Stamm, f: Form, r: () => number): void {
  const seite = q.wetter ?? -1, menge = q.moos ?? 0;
  for (let i = 0; i < q.b * 60 * menge; i++) {
    const y = FUSS + 2 - r() ** 1.5 * f.hoehe * 0.8, v = (1 - r() ** 1.25 * 1.75) * seite, x = f.mitte(y) + v * f.halb(y) * 0.98;
    const fleck = fbm(x / 22, y / 46, 4, q.seed + 8) - (1 - v * seite) * 0.07 - ((FUSS - y) / f.hoehe) * 0.16;
    if (fleck < 0.4) continue;
    const k = klemme((fleck - 0.4) * 5);
    b.strich(x, y - OBEN, 1.1 + r() * 0.95, 2 + r() * 2.6, 0.8 + r() * 0.7, [0.05 + k * 0.2 + r() * 0.16, pm(v), 1], 0.35 + 0.4 * k, i, { form: 2, sperre: true });
  }
}

export function stamm(q: Stamm): Ebenen {
  const weit = Math.max(q.b * 2.4, ...(q.aeste ?? []).map((a) => a.l)) + Math.abs(q.neigung) + q.b, x = Math.ceil(weit), r = zufall(q.seed), f = form(q, x);
  const b = new Tonbild(x * 2, FUSS - OBEN + 24), koerper = new Tonbild(b.w, b.h), dick = klemme(q.b / 26, 0.7, 3);
  for (const a of q.aeste ?? []) ast(b, a, q, f, r);
  wurzeln(b, q, x, r);
  rinde(koerper, q, f);
  const winkel = (px: number, j: number) => Math.PI / 2 + (f.mitte(j + OBEN - 8) - f.mitte(j + OBEN + 8)) / -16 + (rausch(px / 7, j / 30, q.seed) - 0.5) * 0.5;
  koerper.uebermale({ abstand: 3 + dick * 1.6, l: 7 + dick * 5, b: dick, winkel, dreh: 0.22, seed: q.seed, deck: 0.6, ton: 0.16, var: 0.2, sperre: true });
  moos(koerper, q, f, r);
  lege(b.ton, koerper.ton, 0, 0);
  lege(b.rest, koerper.rest, 0, 0);
  return { farbe: b.ebene(), fx: x, fy: GEH - OBEN };
}
