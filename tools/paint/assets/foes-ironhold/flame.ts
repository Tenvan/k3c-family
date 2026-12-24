// Flammen des Feuergeists: lodernder Leib, Fackel in der Hand und der Schweif des Wurfs. In Schleifen läuft jedes Muster genau um.
import { Bild, fbm, glatt, klemme, mix, rausch, skaliere, uebermale, weich, type Ebenen, type Gl } from '../../core';
import { TAU, type P2 } from '../foes/rig';
import { glut } from './ember';

type Kasten = [number, number, number, number];
/** Deckung und Hitze (Farbe auf der Glutreihe) an einer Stelle in Einheiten. */
type Feuer = (x: number, y: number) => [number, number];

const FEIN = 2;
/** Malt ein Feuer im Kasten auf ein Blatt so groß wie `e`, darüber feine Striche in Richtung `winkel`. */
function feuerbild(e: Ebenen, f: number, [l, o, r, u]: Kasten, feuer: Feuer, winkel: (x: number, y: number) => number): Bild {
  const m = new Bild(e.farbe.w * FEIN, e.farbe.h * FEIN), F = f * FEIN, lage = (v: number, n: number) => klemme(Math.floor(v), 0, n);
  const x0 = lage((l * f + e.fx) * FEIN, m.w), x1 = lage((r * f + e.fx) * FEIN, m.w), y0 = lage((o * f + e.fy) * FEIN, m.h), y1 = lage((u * f + e.fy) * FEIN, m.h);
  for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) {
    const [a, t] = feuer((i + 0.5) / F - e.fx / f, (j + 0.5) / F - e.fy / f), k = (j * m.w + i) * 4;
    if (a <= 0.01) continue;
    const c = glut(t);
    for (let q = 0; q < 3; q++) m.d[k + q] = c[q] * a;
    m.d[k + 3] = a;
  }
  const strich = (x: number, y: number) => winkel(x / F - e.fx / f, y / F - e.fy / f);
  return skaliere(uebermale(m, { abstand: 4, l: 9, b: 1.8, winkel: strich, dreh: 0.3, seed: 6, deck: 0.62, ton: 0.08, kr: 0.9, x0, y0, x1, y1 }), e.farbe.w, e.farbe.h);
}
const zuengeln = (x: number, y: number) => -1.57 + (fbm(x / 170 + 25, y / 220 + 25, 2, 8) - 0.5) * 1.7;

/** Ein Flammenzug: Mittellinie [x, y, halbe Breite] vom heißen Fuß zur Spitze. `hell` = Hitze, `rau` die Zungen. */
export interface Zug { p: Gl[]; hell?: number; rau?: number }

/** Zellen, die das Muster je Umlauf steigt: ganze Zahl, damit Schleifen ohne Sprung schließen. */
const ZELLEN = 4;
/** Zungenrauschen 0..1: hohe schmale Zellen, dazu feinere, die doppelt so schnell steigen. */
function zungen(x: number, y: number, ph: number): number {
  const a = rausch(y / 270 + ph * ZELLEN + 40, x / 84 + 40, 61, ZELLEN), b = rausch(y / 135 + ph * ZELLEN * 2 + 40, x / 42 + 80, 62, ZELLEN * 2), c = rausch(y / 68 + ph * ZELLEN * 4 + 80, x / 24 + 90, 63, ZELLEN * 4);
  return (a + 0.55 * b + 0.22 * c) / 1.77;
}

/** Tiefe im Zug: 1 in der Mitte, 0 am Rand, darunter außen. */
function tiefe(z: Zug, x: number, y: number): number {
  let q = -9;
  for (let k = 0; k + 1 < z.p.length; k++) {
    const [ax, ay, aw] = z.p[k], [bx, by, bw] = z.p[k + 1], dx = bx - ax, dy = by - ay, t = klemme(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1));
    q = Math.max(q, 1 - Math.hypot(x - ax - dx * t, y - ay - dy * t) / Math.max(4, mix(aw, bw, t)));
  }
  return q;
}

function umfang(p: Gl[], rand: number): Kasten {
  const k: Kasten = [1e9, 1e9, -1e9, -1e9];
  for (const [x, y, w] of p) {
    k[0] = Math.min(k[0], x - w * 1.5 - rand);
    k[1] = Math.min(k[1], y - w * 1.5 - rand * 2);
    k[2] = Math.max(k[2], x + w * 1.5 + rand);
    k[3] = Math.max(k[3], y + w * 1.5 + rand);
  }
  return k;
}

/** Lodernde Züge; f = Punkte je Einheit. */
export function flammen(e: Ebenen, f: number, zuege: Zug[], ph: number): Bild {
  return feuerbild(e, f, umfang(zuege.flatMap((z) => z.p), 30), (X, Y) => {
    const wx = X + (rausch(Y / 210 + ph * ZELLEN + 20, X / 150 + 20, 64, ZELLEN) - 0.5) * 130, wy = Y + (rausch(Y / 120 + ph * ZELLEN * 2 + 50, X / 90 + 50, 65, ZELLEN * 2) - 0.5) * 70, n = zungen(X, Y, ph) - 0.5;
    let form = 0, heiss = 0;
    for (const z of zuege) {
      const q = tiefe(z, wx, wy) + n * 1.75 * (z.rau ?? 1);
      form = Math.max(form, q);
      heiss = Math.max(heiss, q * (z.hell ?? 1));
    }
    return [glatt(0.02, 0.26, form), 0.3 + heiss * 0.74];
  }, zuengeln);
}

/** Fackel: ein fester runder Kern, von dem drei Zungen nacheinander aufsteigen und dabei schmaler werden. `zug` weht sie nach hinten, `lodert` 0 = nur die Kugel. */
export function fackel(e: Ebenen, f: number, [x, y]: P2, r: number, ph: number, zug: number, lodert = 1): Bild {
  const ball = (X: number, Y: number, [cx, cy]: P2, rx: number, ry: number) => Math.max(0, 1 - ((X - cx) / rx) ** 2 - ((Y - cy) / ry) ** 2);
  const zunge = [0, 1, 2].map((j) => {
    const t = (ph + j / 3) % 1, s = (j - 1) * 0.32;
    return { mitte: [x + r * (s * (1 - t * 0.7) + 0.16 * Math.sin(TAU * t + j * 2)) - zug * r * 1.5 * t, y - r * (0.35 + 1.5 * t)] as P2, rx: r * 0.66 * (1 - t) ** 0.7 + 2, ry: r * (1.05 - 0.4 * t), k: glatt(1, 0.72, t) * lodert };
  });
  return feuerbild(e, f, [x - r * (1.6 + 1.7 * Math.max(0, zug)), y - r * 3.6, x + r * (1.6 + Math.max(0, -zug)), y + r * 1.5], (X, Y) => {
    const n = rausch(Y / (r * 0.8) + ph * 6 + 40, X / (r * 0.45) + 40, 66, 6) - 0.5, wx = X + n * r * 0.22, kern = ball(X, Y, [x, y], r, r);
    // Ein ruhiger Kegel hält Kern und Zungen zusammen
    const hoch = klemme((y - Y) / (r * 1.9)), kegel = Y < y ? 0.75 * lodert * Math.max(0, 1 - Math.abs(wx - x + zug * r * hoch) / (r * 0.92 * (1 - hoch) ** 0.8 + 1)) * (1 - hoch) : 0;
    let q = kern ** 2 + kegel ** 2;
    for (const z of zunge) q += (ball(wx, Y, z.mitte, z.rx, z.ry) * z.k * 0.8) ** 2;
    q = Math.sqrt(q);
    return [glatt(0.03, 0.3, q + n * 0.12), 0.46 + 0.2 * q + 0.34 * kern ** 0.8];
  }, zuengeln);
}

/** Schweif der geworfenen Kugel: glatte Sichel entlang der Bahn, an der Kugel so breit wie sie, nach hinten spitz und von Gelb nach Dunkelrot abkühlend. */
export interface Schweif { bahn: P2[]; r: number; von?: number; bis?: number; kalt?: number }
export function schweife(e: Ebenen, f: number, alle: Schweif[]): Bild {
  const lang = alle.map(({ bahn }) => {
    const l = [0];
    for (let i = 1; i < bahn.length; i++) l.push(l[i - 1] + Math.hypot(bahn[i][0] - bahn[i - 1][0], bahn[i][1] - bahn[i - 1][1]));
    return l;
  });
  /** Nächste Stelle der Bahn: Anteil 0..1, Abstand mit Seite, Strecke. */
  const nah = (k: number, X: number, Y: number) => {
    const { bahn } = alle[k], l = lang[k];
    let best = 1e9, t = 0, seite = 1;
    for (let i = 0; i + 1 < bahn.length; i++) {
      const [ax, ay] = bahn[i], dx = bahn[i + 1][0] - ax, dy = bahn[i + 1][1] - ay, u = klemme(((X - ax) * dx + (Y - ay) * dy) / (dx * dx + dy * dy || 1)), d = Math.hypot(X - ax - dx * u, Y - ay - dy * u);
      if (d < best) [best, t, seite] = [d, mix(l[i], l[i + 1], u), Math.sign((X - ax) * dy - (Y - ay) * dx) || 1];
    }
    return { t: t / l[l.length - 1], d: best * seite, weg: t };
  };
  const punkte = alle.flatMap(({ bahn, r }) => bahn.map(([x, y]): Gl => [x, y, r]));
  const richtung = (X: number, Y: number) => {
    const { bahn } = alle[0], i = Math.min(bahn.length - 2, Math.floor(nah(0, X, Y).t * (bahn.length - 1)));
    return Math.atan2(bahn[i][1] - bahn[i + 1][1], bahn[i][0] - bahn[i + 1][0]);
  };
  return feuerbild(e, f, umfang(punkte, 20), (X, Y) => {
    let a = 0, t = 0;
    for (const [k, s] of alle.entries()) {
      const n = nah(k, X, Y), von = s.von ?? 0, bis = s.bis ?? 1, u = klemme((n.t - von) / (bis - von)), fetzen = von > 0 ? Math.sin(Math.PI * u) ** 0.6 : (1 - u) ** 0.75;
      // Zungen liegen längs der Flugrichtung und lösen sich erst nach hinten
      const z = rausch(n.weg / 260 + 30, n.d / 30 + 30, 67 + k) - 0.5, breit = s.r * fetzen * (1 + z * (0.25 + 0.9 * u)), q = 1 - Math.abs(n.d) / Math.max(3, breit), deck = glatt(0, 0.3, q) * (n.t >= von && n.t < bis ? 1 : 0);
      if (deck > a) [a, t] = [deck, (0.6 + 0.36 * q) * (1 - 0.62 * u) * (1 - (s.kalt ?? 0)) + z * 0.12];
    }
    return [a, t];
  }, richtung);
}

/** Anteil der Flamme, der in der Farbebene bleibt. */
const GRUND = 0.4;
/** Legt Flammen hinter (`vorn` = false) oder vor die Gestalt, `k` = Leuchtkraft, `hof` = Schein auf Rüstung und Luft. */
export function lodere(e: Ebenen, b: Bild, vorn: boolean, k = 1, hof = 9): void {
  const g = (e.glut ??= new Bild(e.farbe.w, e.farbe.h)), licht = new Bild(b.w, b.h), n = e.normal;
  for (let i = 0; i < b.d.length; i += 4) {
    const a = b.d[i + 3];
    if (a < 0.004) continue;
    const alt = e.farbe.d[i + 3], unter = vorn ? 1 : 1 - alt, rest = vorn ? 1 - a : 1;
    for (let c = 0; c < 3; c++) {
      e.farbe.d[i + c] = e.farbe.d[i + c] * rest + b.d[i + c] * GRUND * unter;
      if (n) n.d[i + c] = n.d[i + c] * rest + [0.5, 0.42, 0.24][c] * a * unter;
      licht.d[i + c] = b.d[i + c] * k * unter;
      g.d[i + c] = g.d[i + c] * rest + licht.d[i + c] * 0.84;
    }
    e.farbe.d[i + 3] = alt * rest + a * unter;
    if (n) n.d[i + 3] = e.farbe.d[i + 3];
  }
  const h = weich(licht, hof / 2);
  for (let i = 0; i < g.d.length; i++) if (i % 4 < 3) g.d[i] += h.d[i] * 0.4;
}
