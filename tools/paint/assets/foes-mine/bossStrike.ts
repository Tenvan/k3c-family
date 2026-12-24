// Wucht der Minenbosse: Spur hinter Hackenblatt und Krallen, flache Staubschwaden und Brocken beim Aufprall. Maße in Einheiten ab Fußpunkt.
import { fbm, glatt, hex, klemme, mix, mix3, zufall, type Bild, type Ebenen, type RGB } from '../../core';
import { tupfer } from '../foes/dust';
import type { Glut } from '../foes/glow';
import type { P2 } from '../foes/rig';

const ERDE = hex('#2a2422');
const STAUB = hex('#c2ab8f');
const BROCKEN = hex('#8f8579');
const NORMALE = [0.5, 0.34, 0.5, 1];

/** Legt Farbe mit Deckung a hinter (`vor` falsch) oder vor die Figur. */
function lege(b: Bild, i: number, ton: ArrayLike<number>, a: number, vor: boolean): void {
  const alt = b.d[i + 3], neu = vor ? a : a * (1 - alt), rest = vor ? 1 - a : 1;
  for (let c = 0; c < 4; c++) b.d[i + c] = (c < 3 ? ton[c] : 1) * neu + b.d[i + c] * rest;
}

/** Spur einer Klinge: `bahn(q)` = innerer und äußerer Rand vor q Bildern, `lang` = Bilder zurück, `k` = Deckung am Blatt, `rand` = Glut entlang der Außenkante. */
export interface Schwung { bahn: (q: number) => [P2, P2]; lang: number; k: number; farbe: RGB; rand: RGB }

/** Malt die Spur hinter die Figur: am Blatt deckender Staub, nach hinten zerfällt sie von innen her in Schlieren. */
export function schwung(e: Ebenen, l: Glut, f: number, o: Schwung): void {
  const { w, h } = e.farbe, treffer = new Map<number, [number, number]>(), N = 620, [i0, a0] = o.bahn(0), breit = Math.ceil(Math.hypot(a0[0] - i0[0], a0[1] - i0[1]) * f * 2.4);
  for (let i = 0; i < N; i++) {
    const alter = i / N, [a, b] = o.bahn(alter * o.lang);
    for (let j = 0; j <= breit; j++) {
      const t = j / breit, x = Math.floor(e.fx + mix(a[0], b[0], t) * f), y = Math.floor(e.fy + mix(a[1], b[1], t) * f);
      const schliere = fbm(t * 7 + 5, alter * 2.2 + 5, 3, 23), d = (1 - alter) ** 0.7 * glatt(0.75 * alter, 0.75 * alter + 0.28, t) * glatt(1, 0.93, t) * mix(1, 0.45 + 0.9 * schliere, klemme(0.2 + alter * 1.5));
      if (x >= 0 && y >= 0 && x < w && y < h && d > (treffer.get(y * w + x)?.[0] ?? 0)) treffer.set(y * w + x, [d, t]);
    }
  }
  const glut = l.e.glut;
  for (const [i, [d, t]] of treffer) {
    const frei = 1 - e.farbe.d[i * 4 + 3], a = klemme(d * o.k), kante = glatt(0.78, 0.96, t);
    lege(e.farbe, i * 4, mix3(o.farbe, o.rand, 0.55 * kante), a, false);
    if (e.normal) lege(e.normal, i * 4, NORMALE, a, false);
    // Im Dunkel des Schachts verschwände die Spur, darum leuchtet ein Teil selbst
    if (glut) for (let c = 0; c < 3; c++) glut.d[i * 4 + c] += frei * a * (0.16 * o.farbe[c] + 0.6 * kante * o.rand[c]);
  }
}

/** Trägt eine runde Scheibe [x, y, Halbmesser] ein; je Punkt zählt nur die stärkste Deckung. */
function scheibe(deckung: Map<number, number>, w: number, h: number, [cx, cy, r]: [number, number, number], a: number): void {
  for (let v = Math.max(0, Math.floor(cy - r - 1)); v < Math.min(h, cy + r + 1); v++) for (let u = Math.max(0, Math.floor(cx - r - 1)); u < Math.min(w, cx + r + 1); u++) {
    const d = a * klemme(r - Math.hypot(u + 0.5 - cx, v + 0.5 - cy) + 0.5);
    if (d > (deckung.get(v * w + u) ?? 0)) deckung.set(v * w + u, d);
  }
}

/** Krallenspuren: keilförmige Streifen hinter der Figur, kurz hinter der Krallenspitze am breitesten und deckend, nach hinten spitz auslaufend. `zug(q)` = Mitte der Spur, q = 0 an der Kralle bis 1 am Ende. */
export function krallen(e: Ebenen, l: Glut, f: number, zuege: ((q: number) => P2)[], halb: number, k: number, farbe: RGB): void {
  const { w, h } = e.farbe, deckung = new Map<number, number>(), N = 260;
  for (const zug of zuege) for (let i = 0; i < N; i++) {
    const q = i / N, [x, y] = zug(q), cx = e.fx + x * f, cy = e.fy + y * f, r = Math.max(0.5, halb * f * (1 - q) ** 1.05 * glatt(-0.03, 0.09, q)), a = klemme(1.5 * (1 - q)) ** 1.2 * Math.min(1, r * 1.3);
    scheibe(deckung, w, h, [cx, cy, r], a);
  }
  const glut = l.e.glut;
  for (const [i, d] of deckung) {
    const frei = 1 - e.farbe.d[i * 4 + 3];
    lege(e.farbe, i * 4, farbe, d * k, false);
    if (e.normal) lege(e.normal, i * 4, NORMALE, d * k, false);
    if (glut) for (let c = 0; c < 3; c++) glut.d[i * 4 + c] += farbe[c] * d * k * frei * 0.4;
  }
}

/** Schwaden am Boden: Ort der Mitte, halbe Breite, Höhe, Alter 0..1, Deckung. */
interface Schwaden { x0: number; breit: number; hoch: number; t: number; deck: number; seed: number; vor: boolean }
/** Fünf flache Wolken mit ausgefranstem Rand, außen niedriger; mit dem Alter breiter und dünner. Sie zählen je Punkt nur einmal, sonst würde daraus ein Klotz. */
export function schwaden(e: Ebenen, f: number, o: Schwaden): void {
  const { w, h } = e.farbe, r = zufall(o.seed), wolken = Array.from({ length: 5 }, (_v, i) => {
    const q = (i / 4 - 0.5) * 2, z = r(), z2 = r();
    return { x: o.x0 + q * o.breit * (0.3 + 0.62 * o.t ** 0.5) + (z - 0.5) * o.breit * 0.2, b: o.breit * (0.24 + 0.1 * z2 + 0.16 * o.t), h: o.hoch * (1 - 0.62 * Math.abs(q)) * (0.7 + 0.5 * z) * (0.5 + 0.5 * o.t ** 0.5), z: 17 * i };
  });
  for (let y = Math.max(0, Math.floor(e.fy - o.hoch * 1.5 * f)); y < Math.min(h, e.fy); y++) for (let x = Math.max(0, Math.floor(e.fx + (o.x0 - o.breit * 1.6) * f)); x < Math.min(w, e.fx + (o.x0 + o.breit * 1.6) * f); x++) {
    const X = (x + 0.5 - e.fx) / f, Y = (e.fy - y - 0.5) / f;
    let d = 0, oben = 0;
    for (const c of wolken) {
      const u = 1 - ((X - c.x) / c.b) ** 2;
      if (u <= 0) continue;
      const n = fbm((X - c.x) / 95 + c.z + 9, Y / 62 + 3 - o.t * 0.8, 3, o.seed + 3), rand = c.h * Math.sqrt(u) * (0.3 + 1.35 * n), a = glatt(0, 0.6, (rand - Y) / c.h) * glatt(0, 0.35, u);
      if (a > d) [d, oben] = [a, Y / Math.max(1, rand)];
    }
    if (d < 0.01) continue;
    const i = (y * w + x) * 4, ton = mix3(ERDE, STAUB, klemme(0.5 + 0.6 * oben));
    lege(e.farbe, i, ton, d * o.deck, o.vor);
    if (e.normal) lege(e.normal, i, NORMALE, d * o.deck, o.vor);
  }
}

/** Aufprall: Staub kriecht hinter und vor der Figur am Boden auseinander, Steine springen `hoch` Einheiten auf. `s` = Sekunden seit dem Aufprall. */
export function aufprall(e: Ebenen, f: number, x0: number, s: number, o: { gross: number; hoch: number; seed: number }): void {
  const G = o.gross, r = zufall(o.seed), t = s / 0.62;
  if (s < 0 || s > 0.75) return;
  if (t < 1) {
    const duenn = (1 - t) ** 1.15;
    schwaden(e, f, { x0, breit: G * 1.05, hoch: G * 0.72, t, deck: 0.95 * duenn, seed: o.seed, vor: false });
    schwaden(e, f, { x0: x0 - G * 0.06, breit: G * 1.15, hoch: G * 0.3, t, deck: 0.72 * duenn, seed: o.seed + 1, vor: true });
  }
  // Zufallswerte je Stein immer vollständig ziehen, bevor einer ausfällt: Sonst springen die übrigen
  for (let i = 0; i < 26; i++) {
    const seite = (r() - 0.45) * 2, steig = o.hoch * (0.25 + 0.75 * r()), dauer = 0.26 + 0.3 * Math.sqrt(steig / o.hoch), gr = G * (0.03 + 0.07 * r() ** 2), k = r(), dreh = r() * 6 + s * (seite > 0 ? 11 : -11), q = s / dauer, y = -4 * steig * q * (1 - q) - gr * 0.5;
    if (q < 1) tupfer(e, f, [x0 + seite * G * (0.5 + 0.55 * q), y], dreh, [gr, gr * 0.74], mix3(ERDE, BROCKEN, 0.3 + 0.6 * k), klemme((1 - q) * 5), i);
  }
}
