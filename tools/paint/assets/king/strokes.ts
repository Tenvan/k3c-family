// Pinselstriche, die am Körper haften: Jeder Körperteil hat ein festes Strichfeld in der Ruhelage, die Haltung trägt es mit. So schwimmt in Trab und
// Galopp keine Struktur über die Figur. Maße der zwei Strichlagen wie `backe` im Kern (Vorbild).
import { Bild, mix, skaliere, strich, zufall, type RGB } from '../../core';
import type { Abb } from './chain';
import { FAKTOR, FEIN } from './measures';
import { TEILE, umfaerben, type Figurenblatt, type Teil } from './sheet';

/** Strichlage in Bildpunkten: Abstand, halbe Länge und Breite, Drehung, Deckkraft, Verstimmung. */
interface Lage { abstand: number; l: number; b: number; dreh: number; deck: number; ton: number; seed: number }
const LAGEN: Lage[] = [
  { abstand: 1.5, l: 2.9, b: 0.85, dreh: 0.4, deck: 0.68, ton: 0.12, seed: 3 },
  { abstand: 1.4, l: 1.7, b: 0.42, dreh: 0.5, deck: 0.55, ton: 0.16, seed: 4 },
];
/** Anteil der Striche gegen die glatte Vorlage, damit die Form nicht verschmiert. */
const ANTEIL = 0.82;

/** Kasten jedes Körperteils in der Ruhelage; `geraet` (Schwert, Schild) in eigenen Maßen um die Hand. */
const KASTEN: Record<Teil, [number, number, number, number]> = {
  schweif: [40, 430, 290, 900], rumpf: [215, 195, 965, 725], pferdekopf: [880, 130, 1085, 445], hinterbeinFern: [190, 420, 520, 1012], vorderbeinFern: [650, 520, 940, 1012],
  hinterbein: [190, 420, 465, 1012], vorderbein: [670, 520, 940, 1012], maehne: [600, 110, 985, 500], schabracke: [450, 380, 735, 665], sattel: [450, 340, 725, 460],
  umhang: [70, 165, 605, 700], bein: [510, 340, 800, 740], rock: [490, 320, 725, 515], brust: [485, 140, 685, 370], arm: [535, 170, 820, 400], kopf: [500, 25, 695, 220],
  krone: [515, -20, 680, 100], geraet: [-125, -150, 285, 170],
};
/** Je Strich: Körperteil, Lage in der Ruhelage, vier Zufallszahlen. */
interface Strichfeld { teil: Uint8Array; lage: Float32Array; zahl: Float32Array; n: number }

function strichfeld(o: Lage): Strichfeld {
  const r = zufall(o.seed), schritt = o.abstand / FAKTOR, alle: number[][] = [];
  TEILE.forEach((t, nr) => {
    const [x0, y0, x1, y1] = KASTEN[t];
    for (let y = y0; y < y1; y += schritt) for (let x = x0; x < x1; x += schritt) alle.push([nr + 1, x + r() * schritt, y + r() * schritt, r(), r(), r(), r()]);
  });
  for (let i = alle.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [alle[i], alle[j]] = [alle[j], alle[i]];
  }
  return { n: alle.length, teil: Uint8Array.from(alle, (s) => s[0]), lage: Float32Array.from(alle.flatMap((s) => [s[1], s[2]])), zahl: Float32Array.from(alle.flatMap((s) => s.slice(3))) };
}
let felder: Strichfeld[] | null = null;

/** Trägt eine Strichlage auf; Farbe je Bild aus dessen Vorlage an der Strichmitte. `farbig` = Zahl der Farbbilder am Anfang der Liste, der Rest sind Normalen. */
function trage(b: Figurenblatt, bilder: Bild[], farbig: number, abb: Partial<Record<Teil, Abb>>, o: Lage, feld: Strichfeld): Bild[] {
  const ziel = bilder.map((q) => q.kopie()), lagen = TEILE.map((t) => abb[t]);
  for (let i = 0; i < feld.n; i++) {
    const m = lagen[feld.teil[i] - 1];
    if (!m) continue;
    const [u, v] = m(feld.lage[i * 2], feld.lage[i * 2 + 1]), x = (u - b.ox) * b.S, y = (v - b.oy) * b.S;
    if (!(x >= 0 && y >= 0 && x < b.w && y < b.h)) continue;
    const k = (y | 0) * b.w + (x | 0), al = b.a[k];
    if (b.teile[k] !== feld.teil[i] || al < 0.45) continue;
    const [r1, r2, r3, r4] = feld.zahl.subarray(i * 4, i * 4 + 4), win = b.dir[k] + (r3 - 0.5) * o.dreh, l = o.l * FEIN * (0.6 + r4 * 0.8), br = o.b * FEIN * (0.65 + r1 * 0.7);
    bilder.forEach((q, n) => {
      const ton = n < farbig ? o.ton : 0, g = 1 + (r1 - 0.5) * 2 * ton, w = (r2 - 0.5) * ton, f: RGB = [(q.d[k * 4] / al) * (g + w), (q.d[k * 4 + 1] / al) * g, (q.d[k * 4 + 2] / al) * (g - w)];
      strich(ziel[n], x, y, win, l, br, f, o.deck, i, { sperre: true, trocken: 0.6, var: ton ? 0.12 : 0, kr: (r2 - 0.5) * 0.4 });
    });
  }
  return ziel;
}

/** Farbe des Königs, Farbe von Spieler 2 und Normalen aus dem Blatt, noch ohne Striche. */
function vorlagen(b: Figurenblatt, zweifarbig: boolean): Bild[] {
  const neu = () => new Bild(b.w, b.h), eins = neu(), zwei = zweifarbig ? neu() : null, normal = neu(), faerbe = umfaerben();
  for (let i = 0; i < b.w * b.h; i++) {
    const a = b.a[i], k = i * 4, s = b.stoff[i];
    if (a <= 0) continue;
    const f: RGB = [b.alb[i * 3], b.alb[i * 3 + 1], b.alb[i * 3 + 2]], g = zwei && s > 0.01 ? faerbe(b.stoffart[i], f) : f;
    normal.d[k] = (0.5 + b.nx[i] / 2) * a;
    normal.d[k + 1] = (0.5 + b.ny[i] / 2) * a;
    normal.d[k + 2] = Math.min(1, (b.lk[i] * (1 + b.gl[i])) / 2) * a;
    eins.d[k + 3] = normal.d[k + 3] = a;
    for (let c = 0; c < 3; c++) eins.d[k + c] = f[c];
    if (!zwei) continue;
    for (let c = 0; c < 3; c++) zwei.d[k + c] = mix(f[c], g[c], s);
    zwei.d[k + 3] = a;
  }
  return zwei ? [eins, zwei, normal] : [eins, normal];
}

/** Fertig gemalt in Bildpunkten: eine Farbe je Spieler, gemeinsame Normalen. */
export interface Gemalt { farben: Bild[]; normal: Bild }

/** Bemalt das Blatt mit haftenden Strichen und verkleinert es. `abb` = Abbildung je Körperteil aus der Ruhelage. */
export function bemale(b: Figurenblatt, abb: Partial<Record<Teil, Abb>>, zweifarbig: boolean): Gemalt {
  felder ??= LAGEN.map(strichfeld);
  const roh = vorlagen(b, zweifarbig);
  let m = roh;
  for (const [i, o] of LAGEN.entries()) m = trage(b, m, roh.length - 1, abb, o, felder[i]);
  const fertig = m.map((q, n) => {
    for (let i = 0; i < q.d.length; i++) q.d[i] = mix(roh[n].d[i], q.d[i], ANTEIL);
    return skaliere(q, b.w / FEIN, b.h / FEIN);
  });
  return { farben: fertig.slice(0, -1), normal: fertig[fertig.length - 1] };
}
