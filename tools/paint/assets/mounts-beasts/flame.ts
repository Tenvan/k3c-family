// Feuer der Reittiere: viele Zungen, die zusammen einen Brandkörper bilden (erst alle Säume, dann Mitten, dann Kerne), dazu Funken. Alles schließt nach einem Umlauf.
import { Bild, hex, klemme, mix, mix3, strich, zug, type Gl, type RGB } from '../../core';
import { schein } from '../king/cast';
import type { P2 } from '../king/chain';
import { TAU } from '../king/measures';
import type { Leuchten } from '../mounts-worlds/glow';

/** `hell` = wie stark der Kern durchbrennt und strahlt. */
interface Flammton { kern: RGB; mitte: RGB; saum: RGB; spitze: RGB; hell: number }
/** Höllenglut. */
export const GLUTTON: Flammton = { kern: hex('#ffd98a'), mitte: hex('#ff8a26'), saum: hex('#d83a0c'), spitze: hex('#6e120a'), hell: 1 };
/** Geisterfeuer: fast weiß, zum Saum eisiges Türkis. Bleibt damit fern vom Blau des Umhangs, von der Glut des Höllenhunds und vom Magenta der Gegner. */
export const GEISTTON: Flammton = { kern: hex('#f6fffc'), mitte: hex('#b6f5ec'), saum: hex('#56c3c8'), spitze: hex('#2f8a99'), hell: 0.8 };

/** Eine Zunge in Einheiten: Fuß, Richtung im Bild, Länge, Breite; `u` = Lage ihrer Welle im Umlauf, `steig` biegt sie zum Ende hin nach oben. */
export interface Zunge { fuss: P2; w: number; lang: number; breit: number; u: number; k?: number; steig?: number }
const STUFEN = 8;

/** Mittellinie samt Breite in Bildpunkten; der Fuß ist schmal, damit kein Kranz runder Enden stehen bleibt. */
function bahn({ imBild, mass }: Leuchten, z: Zunge): Gl[] {
  let [x, y] = z.fuss;
  // Biegt auf dem kürzeren Weg nach oben
  const p: Gl[] = [], s = z.lang / STUFEN, oben = z.w > Math.PI / 2 ? 1.5 * Math.PI : -Math.PI / 2;
  for (let i = 0; i <= STUFEN; i++) {
    const t = i / STUFEN, w = mix(z.w, oben, (z.steig ?? 0.4) * t * t) + 0.95 * t ** 0.7 * Math.sin(TAU * (z.u - t * 0.85)), dick = t < 0.3 ? mix(0.2, 1, (t / 0.3) ** 0.7) : (1 - (t - 0.3) / 0.7) ** 0.85;
    p.push([...imBild(x, y), Math.max(0.25, z.breit * dick * mass)]);
    x += Math.cos(w) * s;
    y += Math.sin(w) * s;
  }
  return p;
}
/** Malt eine Lage deckend auf ein eigenes Blatt und legt sie durchscheinend auf: So bleiben die Nähte der Züge unsichtbar. */
function lage({ farbe }: Leuchten, deck: number, male: (b: Bild) => void): void {
  const b = new Bild(farbe.w, farbe.h), [q, z] = [b.d, farbe.d];
  male(b);
  for (let i = 0; i < q.length; i += 4) {
    const a = q[i + 3] * deck;
    if (a > 0) for (let c = 0; c < 4; c++) z[i + c] = q[i + c] * deck + z[i + c] * (1 - a);
  }
}
export function feuer(l: Leuchten, zungen: Zunge[], ton: Flammton): void {
  const alle = zungen.map((z) => ({ z, p: bahn(l, z), k: z.k ?? 1 })), schmal = (p: Gl[], f: number, bis: number): Gl[] => p.slice(0, bis).map(([x, y, w], i) => [x, y, Math.max(0.2, w * f * (1 - (i / bis) ** 2 * 0.8))]);
  lage(l, 0.8, (b) => alle.forEach(({ p, k }) => zug(b, p, (t) => mix3(mix3(ton.spitze, ton.saum, k), ton.spitze, t ** 0.8))));
  lage(l, 0.75, (b) => alle.forEach(({ p, k }) => zug(b, schmal(p, 0.62 * (0.5 + 0.5 * k), 7), (t) => mix3(mix3(ton.saum, ton.mitte, k), ton.saum, t ** 1.2))));
  lage(l, 0.35 + 0.5 * ton.hell, (b) => alle.forEach(({ p, k }) => k > 0.55 && zug(b, schmal(p, 0.36 * k, 5), (t) => mix3(ton.kern, ton.mitte, t))));
  for (const { z, p, k } of alle) for (const i of [0, 2, 4]) schein(l.glut, p[i][0], p[i][1], (z.breit * 3 + 10) * l.mass, ton.mitte, 0.055 * k * ton.hell);
}

/** Funken: steigen von `an` auf, wehen nach hinten und verlöschen. */
export function funken({ farbe, glut, imBild, mass }: Leuchten, r: () => number, p: number, ton: Flammton, art: { zahl: number; weht: number; steigt: number; an: (r: () => number) => P2 }): void {
  for (let i = 0; i < art.zahl; i++) {
    const t = (r() + p) % 1, an = art.an(r), s = r(), a = klemme(t * 8) * (1 - t) ** 0.8, l = (2.6 + 4.4 * s) * (1 - 0.5 * t) * mass;
    const [x, y] = imBild(an[0] - art.weht * t * (0.5 + s) + 16 * Math.sin(TAU * (t + s)), an[1] - art.steigt * (0.6 + s) * t);
    strich(farbe, x, y, -1.9 - 0.6 * s, l, l * 0.45, mix3(ton.kern, ton.mitte, t), a, i, { form: 1, var: 0 });
    schein(glut, x, y, 11 * mass, ton.mitte, 0.2 * a);
  }
}
