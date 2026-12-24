// Wucht der Kristallbosse: Schwungband hinter Hand und Faust, Aufschlag mit Eissplittern, Staub, Lichtstern und Bodenrissen. Maße in Einheiten ab Fußpunkt.
import { fbm, glatt, hex, klemme, mix, mix3, reihe, zufall, type Ebenen, type Gl, type RGB } from '../../core';
import { wolke } from '../foes/dust';
import type { Glut } from '../foes/glow';
import type { P2 } from '../foes/rig';
import { MAGENTA, VIOLETT, WEISSGLUT } from '../foes/tones';

const EIS = hex('#bfe8f8');
const WEISS: RGB = [0.96, 1, 1];
const TIEF = hex('#3f6fb0');
const STAUB = hex('#a9c6da');
const STAUB_D = hex('#33506e');

/** `bahn(q)` = innerer und äußerer Rand vor q Bildern, `lang` = Bilder zurück, `k` = Deckung vorn, `magenta` = Anteil der Glut auf der Innenseite. Das Band liegt hinter der Figur. */
export interface Schweif { bahn: (q: number) => [P2, P2]; lang: number; k: number; magenta: number }

/** Bahn für das Schwungband: glatte Kurve durch vier Lagen der Hand oder Faust in den letzten `lang` Bildern, bei q = 0 genau auf ihr; quer dazu `halb` nach jeder Seite, außen ist die linke Seite der Bewegung. */
export function handbahn(ort: (q: number) => P2, halb: number, lang: number): Schweif['bahn'] {
  const p = [0, 1, 2, 3].map((n) => ort((n / 3) * lang));
  // Kubik durch vier Punkte (Lagrange), dazu ihre Ableitung für die Richtung
  const wert = (t: number, c: number) => p.reduce((z, q, n) => z + q[c] * [0, 1, 2, 3].reduce((m, k) => (k === n ? m : (m * (t - k)) / (n - k)), 1), 0);
  return (q) => {
    const t = (q / lang) * 3, x = wert(t, 0), y = wert(t, 1), dx = wert(t - 0.05, 0) - wert(t + 0.05, 0), dy = wert(t - 0.05, 1) - wert(t + 0.05, 1), l = Math.hypot(dx, dy) || 1, d: P2 = [(dy / l) * halb, (-dx / l) * halb];
    return [[x - d[0], y - d[1]], [x + d[0], y + d[1]]];
  };
}

/** Deckung je Bildpunkt, dazu Lage quer (0 innen, 1 außen) und Alter; Überlappungen zählen einmal. */
function spur(e: Ebenen, f: number, o: Schweif): Map<number, [number, number, number]> {
  const { w, h } = e.farbe, aus = new Map<number, [number, number, number]>(), N = 1100, breit = Math.ceil(Math.max(...[0, 0.3, 0.7].map((q) => o.bahn(q * o.lang)).map(([a, b]) => Math.hypot(a[0] - b[0], a[1] - b[1]))) * f * 1.8);
  for (let i = 0; i < N; i++) {
    const alt = i / N, [a, b] = o.bahn(alt * o.lang), innen = 0.62 * alt ** 1.3, aussen = 1 - 0.12 * alt;
    for (let j = 0; j <= breit; j++) {
      const s = j / breit, t = mix(innen, aussen, s), x = Math.floor(e.fx + mix(a[0], b[0], t) * f), y = Math.floor(e.fy + mix(a[1], b[1], t) * f), borste = fbm(t * 7 + 5, alt * 1.6 + 5, 2, 23);
      const d = (1 - alt) ** 0.8 * glatt(0, 0.3, s) * glatt(1, 0.86, s) * mix(1, klemme((borste - 0.3) * 3.4), klemme(alt * 1.25 - 0.12));
      if (x >= 0 && y >= 0 && x < w && y < h && d > (aus.get(y * w + x)?.[0] ?? 0)) aus.set(y * w + x, [d, s, alt]);
    }
  }
  return aus;
}

/** Schwungband: geschlossen und eisblau, vorn deckend mit weißem Kern, nach hinten schmaler und durchsichtig. */
export function schweif(l: Glut, o: Schweif): void {
  const { e, f } = l, glut = e.glut;
  if (o.k <= 0 || !glut) return;
  for (const [p, [d, s, alt]] of spur(e, f, o)) {
    const i = p * 4, frei = 1 - klemme(e.farbe.d[i + 3]), a = klemme(d * o.k) * 0.94 * frei, kern = Math.exp(-(((s - 0.62) / 0.2) ** 2)) * (1 - alt) ** 0.7, ton = mix3(mix3(TIEF, EIS, klemme(s * 1.5 - 0.15 + d * 0.25)), WEISS, kern), licht = mix3(EIS, MAGENTA, klemme(o.magenta * (1.25 - s * 1.5)));
    for (let c = 0; c < 4; c++) {
      e.farbe.d[i + c] = (c < 3 ? ton[c] : 1) * a + e.farbe.d[i + c] * (1 - a);
      if (e.normal) e.normal.d[i + c] = [0.5, 0.34, 0.6, 1][c] * a + e.normal.d[i + c] * (1 - a);
      if (c < 3) glut.d[i + c] += licht[c] * d * frei * (0.22 + 0.42 * kern);
    }
  }
}

/** Splitter: Mitte, Richtung, halbe Länge und Breite, Farbreihe des Bosses, Grundton. */
export interface Scherbe { ort: P2; dreh: number; l: number; b: number; reihe: RGB[]; ton: number; deck: number; schief: number }

/** Kantiger Kristallsplitter mit zwei Schliffflächen und einer hellen Kante an der Oberseite. */
export function scherbe(e: Ebenen, f: number, o: Scherbe): void {
  const { farbe, normal } = e, cx = e.fx + o.ort[0] * f, cy = e.fy + o.ort[1] * f, L = Math.max(1.5, o.l * f), B = Math.max(0.8, o.b * f), c = Math.cos(o.dreh), s = Math.sin(o.dreh), oben = c < 0 ? -1 : 1, R = Math.ceil(L + 1);
  const toene = [0.42, 0.06, -0.16].map((d) => reihe(o.reihe, klemme(o.ton + d, 0.03, 0.99))), U = 4;
  for (let y = Math.max(0, Math.floor(cy - R)); y < Math.min(farbe.h, cy + R); y++) for (let x = Math.max(0, Math.floor(cx - R)); x < Math.min(farbe.w, cx + R); x++) {
    const zahl = [0, 0, 0];
    for (let q = 0; q < U * U; q++) {
      const dx = x + ((q % U) + 0.5) / U - cx, dy = y + (Math.floor(q / U) + 0.5) / U - cy, u = (dx * c + dy * s) / L, v = ((-dx * s + dy * c) / B) * oben, h = u < o.schief ? (u + 1) / (o.schief + 1) : (1 - u) / (1 - o.schief);
      if (h > 0 && Math.abs(v) < h) zahl[v < -0.55 * h ? 0 : v < 0.05 * h ? 1 : 2]++;
    }
    const n = zahl[0] + zahl[1] + zahl[2], a = (n / (U * U)) * o.deck, i = (y * farbe.w + x) * 4;
    if (a <= 0) continue;
    for (let k = 0; k < 4; k++) {
      farbe.d[i + k] = (k < 3 ? zahl.reduce((z, m, j) => z + m * toene[j][k], 0) / n : 1) * a + farbe.d[i + k] * (1 - a);
      if (normal) normal.d[i + k] = [0.5, zahl[2] > n / 2 ? 0.62 : 0.22, 0.6, 1][k] * a + normal.d[i + k] * (1 - a);
    }
  }
}

/** gross = Reichweite, hoch = Flughöhe, reihe = Farben des Bosses, glut = Licht im Boden, splitter = Zahl der Scherben (sonst 16). */
export interface Einschlag { gross: number; hoch: number; seed: number; reihe: RGB[]; glut?: number; splitter?: number }

/** Aufschlag: flacher Eisstaub kriecht auseinander, Splitter spritzen nach außen. `s` = Sekunden seit dem Schlag. */
export function einschlag(e: Ebenen, l: Glut, x0: number, s: number, o: Einschlag): void {
  const G = o.gross, r = zufall(o.seed), f = l.f;
  if (s < 0 || s > 0.8) return;
  // Zufallswerte je Teilchen immer vollständig ziehen, bevor eines ausfällt: Sonst springen die übrigen
  for (let i = 0; i < 18; i++) {
    const w = (i / 17 - 0.5) * 2, z = r(), z2 = r(), t = klemme(s / (0.3 + 0.24 * z)), rad = G * (0.12 + 0.1 * z2 + 0.2 * t ** 0.6) * (1.15 - 0.5 * Math.abs(w));
    if (t < 1) wolke(e, f, { ort: [x0 + w * G * (0.34 + 0.85 * t ** 0.45) + (z - 0.5) * G * 0.16, -rad * 0.5 - G * (0.04 + 0.34 * z2) * t ** 0.6 * (1 - 0.7 * Math.abs(w))], r: rad, tief: STAUB_D, hell: STAUB, deck: 0.5 * (1 - t) ** 1.2, seed: i * 3 + o.seed, dreh: i * 1.7 + t });
  }
  for (let i = 0; i < (o.splitter ?? 16); i++) {
    const seite = (i % 2 ? 1 : -1) * (0.25 + 0.75 * r()), steig = o.hoch * (0.2 + 0.8 * r()), dauer = 0.17 + 0.2 * Math.sqrt(steig / o.hoch), l0 = G * (0.06 + 0.12 * r() ** 1.6), k = r(), dreh = r() * 2 - 1, schief = r() - 0.5, t = (s + 0.03) / dauer, y = -4 * steig * t * (1 - t) - l0 * 0.4;
    if (t >= 1) continue;
    const flug = Math.atan2(-4 * steig * (1 - 2 * t), seite * G * 0.75), rosa = i % 6 === 5, ort: P2 = [x0 + seite * G * (0.5 + 0.75 * t), y];
    scherbe(e, f, { ort, dreh: flug + dreh * (1.1 + 4 * s), l: l0, b: l0 * (0.42 + 0.22 * k), reihe: o.reihe, ton: 0.42 + 0.22 * k, deck: klemme((1 - t) * 4), schief });
    if (rosa) l.tupf(ort, flug, l0 * 0.7, l0 * 0.2, MAGENTA, 0.6 * (1 - t), i);
  }
  if (o.glut) bodenlicht(l, x0, s, G, o.glut);
}

/** Licht im Boden unter dem Schlag und Risse, die je gut 200 Einheiten nach beiden Seiten laufen und abkühlen. */
function bodenlicht(l: Glut, x0: number, s: number, G: number, k: number): void {
  const r = zufall(77), heiss = klemme(1 - s / 0.42);
  l.schein([x0, -20], G * 1.1, MAGENTA, 0.42 * k * klemme(1 - s / 0.3) ** 2);
  for (const seite of [-1, 1, -0.6, 0.7]) {
    const lang = G * 0.9 * seite * klemme(s / 0.08 + 0.55), zug: Gl[] = Array.from({ length: 6 }, (_v, i): Gl => [x0 + (i / 5) * lang, (Math.abs(seite) < 1 ? 26 : 8) + (r() - 0.5) * 16, 11 * (1 - i / 5) + 3]);
    if (heiss > 0) l.zug(zug, (t, rand) => [mix3(WEISSGLUT, MAGENTA, klemme(s * 4 + t * 0.6 + rand * 0.4)), 1.1 * k * heiss * (1 - 0.6 * t)]);
  }
}

/** Lichtstern am Treffpunkt: weißer Kern und ungleich lange Strahlen; `k` = Kraft. */
export function lichtstern(l: Glut, ort: P2, r: number, k: number, seed: number): void {
  const z = zufall(seed);
  l.schein(ort, r * 0.8, EIS, 0.5 * k).schein(ort, r * 0.3, WEISS, 0.9 * k, 1.6);
  for (let i = 0; i < 9; i++) {
    const w = -Math.PI * (i / 8) + (z() - 0.5) * 0.22, lang = r * (i % 2 ? 0.55 : 1) * (0.75 + 0.4 * z()), c = Math.cos(w), s = Math.sin(w);
    l.zug([[ort[0] + c * r * 0.1, ort[1] + s * r * 0.1, r * 0.05], [ort[0] + c * lang * 0.5, ort[1] + s * lang * 0.5, r * 0.03], [ort[0] + c * lang, ort[1] + s * lang, 1]], (t) => [mix3(WEISS, EIS, t), k * (1 - 0.7 * t)]);
  }
}

/** Funken, die der Hand in Wurfrichtung `w` (Bogenmaß) nachfliegen; `t` = Bilder seit dem Loslassen. */
export function handfunken(l: Glut, ort: P2, w: number, t: number, seed: number): void {
  const r = zufall(seed), k = klemme(1 - t / 2.4);
  if (k <= 0) return;
  l.schein(ort, 150, MAGENTA, 0.4 * k);
  for (let i = 0; i < 11; i++) {
    const a = w + (r() - 0.5) * 1.1, d = 50 + (80 + 170 * r()) * t ** 0.6, gr = 7 + 6 * r();
    l.funke([ort[0] + Math.cos(a) * d, ort[1] + Math.sin(a) * d + 14 * t * t], a, gr, klemme(0.15 + t * 0.35), k * (0.6 + 0.4 * r()), i);
  }
}

/** Lichtstoß des Rufs: ein Ring aus Splittern und Licht läuft nach außen; `t` 0..1. */
export function lichtstoss(l: Glut, ort: P2, r: number, t: number, seed: number, n = 26): void {
  if (t <= 0 || t >= 1) return;
  const z = zufall(seed), k = (1 - t) ** 1.2;
  l.schein(ort, r * (0.35 + 0.35 * t), MAGENTA, 0.42 * k).schein(ort, r * 0.16, WEISSGLUT, 0.6 * (1 - t) ** 3);
  for (let i = 0; i < n; i++) {
    const w = (i / n) * Math.PI * 2 + (z() - 0.5) * 0.3, d = r * (0.18 + (0.5 + 0.5 * z()) * t ** 0.6), f: RGB = mix3(WEISSGLUT, i % 3 ? MAGENTA : VIOLETT, klemme(t * 1.3)), lang = r * (0.03 + 0.05 * z()) * (1 - t * 0.5);
    l.tupf([ort[0] + Math.cos(w) * d, ort[1] + Math.sin(w) * d * 0.86], w, lang, lang * 0.16, f, k, i);
  }
}
