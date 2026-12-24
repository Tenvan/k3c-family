// Kristallblatt der Bosse: malt geschliffene Körper Fläche für Fläche, mit Schlieren im Innern, gebrochenen Rückflächen, lebendigen Kanten und dem Licht des Kerns dahinter.
import { fbm, glied, hash2, hex, klemme, mix, mix3, reihe, skaliere, weich, Bild, zufall, type Ebenen, type Gl, type Maske, type RGB } from '../../core';
import { Fellblatt } from '../foes/fur';
import type { P2 } from '../foes/rig';
import { MAGENTA, WEISSGLUT } from '../foes/tones';
import { drehe, drehung, type Drehung, type Facette, type P3, type Stein } from './bossCut';

/** Lage eines Steins: Mitte, Drehung in der Bildebene, um die eigene Achse und zum Betrachter hin (Grad), Vergrößerung. */
export interface Lage { ort: P2; w: number; gier?: number; nick?: number; s?: number }
/** reihe = Farben dunkel nach hell, ton = Grundhelligkeit, durch = wie viel Licht des Kerns durchscheint, kante = Stärke der Lichtkanten, ao = Schatten auf Darunterliegendes, gipfel = Aufhellung zur Spitze hin (Ende bei -y), streu = wie verschieden hell die Flächen sind, saum = dunkle Kante an der abgewandten (linken) Seite. */
export interface Steinart { reihe: RGB[]; ton: number; lk: number; durch?: number; kante?: number; ao?: number; aoR?: number; glanz?: number; gipfel?: number; streu?: number; saum?: number }
/** Licht im Innern des Wesens. */
export interface Kern { ort: P2; r: number; k: number; f?: RGB }

/** Übergröße beim Malen, für alle Kristallbosse gleich. */
export const UEBER = 5;

/** Kristall voller Glut: dunkles Purpur im Schatten, fast weiß an den Kanten. */
const GLUTKRISTALL: RGB[] = ['#3a0c40', '#7a1f78', '#c23aa6', '#ec7ed2', '#ffd0f0', '#ffffff'].map(hex);

/** hoch = Höhe der Spitze über dem Ursprung des Steins. */
interface Wurf { m: Drehung; hin: (p: P3) => P2; art: Steinart; seed: number; hoch: number }

/** Konvexe Hülle der Bildpunkte: der Umriss des Steins. */
function huelle(p: P2[]): P2[] {
  const q = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]), halb = (l: P2[]) => {
    const o: P2[] = [];
    for (const c of l) {
      while (o.length > 1 && (o[o.length - 1][0] - o[o.length - 2][0]) * (c[1] - o[o.length - 2][1]) - (o[o.length - 1][1] - o[o.length - 2][1]) * (c[0] - o[o.length - 2][0]) <= 0) o.pop();
      o.push(c);
    }
    return o.slice(0, -1);
  };
  return [...halb(q), ...halb([...q].reverse())];
}

export class Kristallblatt extends Fellblatt {
  /** Eigenlicht je Punkt; was darüberliegt, deckt es zu. */
  readonly licht = new Float32Array(this.w * this.h * 3);
  kerne: Kern[] = [];
  /** Einheiten je Bildpunkt im fertigen Bild: Kanten und Schlieren richten sich danach, sonst gehen sie beim Verkleinern unter. */
  readonly px = UEBER / this.S;

  /** Malt einen Stein; liefert die Abbildung seiner Achsen ins Bild. */
  stein(k: Stein, l: Lage, art: Steinart): (p: P3) => P2 {
    const m = drehung(l.w, l.gier, l.nick), s = l.s ?? 1, hin = (p: P3): P2 => {
      const q = drehe(m, p);
      return [l.ort[0] + q[0] * s, l.ort[1] + q[1] * s];
    };
    const wurf: Wurf = { m, hin, art, seed: k.seed, hoch: Math.max(1, -Math.min(...k.punkte.map((p) => p[1]))) }, normalen = k.flaechen.map((f) => drehe(m, f.n)), vorn = normalen.map((n) => n[2] > 0.02);
    this.form(huelle(k.punkte.map(hin)), { f: reihe(art.reihe, art.ton), rund: 7, lk: art.lk, ao: art.ao ?? 0.6, aoR: art.aoR ?? 26, glanz: art.glanz ?? 0.3 });
    const ganz = this.letzte as Maske;
    this.decke(ganz);
    for (const [i, f] of k.flaechen.entries()) if (vorn[i]) this.facette(f, i, normalen[i], wurf);
    this.innen(k, vorn, wurf);
    for (const [n, e] of k.kanten.entries()) if (vorn[e.i] || vorn[e.j]) this.kante([hin(e.a), hin(e.e)], [normalen[e.i], normalen[e.j]], vorn[e.i] && vorn[e.j], n, wurf);
    this.letzte = ganz;
    return hin;
  }

  /** Neuer Stein: Was darunter leuchtete, ist verdeckt; dicht daneben wird es schwächer. */
  private decke(m: Maske): void {
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const a = m.d[y * m.w + x], i = ((y + m.y0) * this.w + x + m.x0) * 3;
      if (a > 0) for (let c = 0; c < 3; c++) this.licht[i + c] *= 1 - a;
    }
  }

  /** Ruft `tun` für jeden Punkt einer Fläche mit Deckung und Lage in Einheiten auf. */
  private punkte(p: P2[], tun: (i: number, a: number, X: number, Y: number) => void): void {
    const m = this.maske(p, 2);
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const a = m.d[y * m.w + x];
      if (a > 0) tun((y + m.y0) * this.w + x + m.x0, a, (x + m.x0 + 0.5) / this.S + this.ox, (y + m.y0 + 0.5) / this.S + this.oy);
    }
  }

  /** Licht der Kerne an einer Stelle. */
  private kernlicht(X: number, Y: number): RGB {
    const o: RGB = [0, 0, 0];
    for (const q of this.kerne) {
      const d = Math.hypot(X - q.ort[0], Y - q.ort[1]) / q.r, k = d < 1 ? q.k * (1 - d) ** 1.7 : 0, f = q.f ?? MAGENTA;
      for (let c = 0; c < 3 && k > 0; c++) o[c] += f[c] * k;
    }
    return o;
  }

  /** Eine Schlifffläche: Grundton nach Neigung, Glasverlauf zur Lichtseite, Schlieren längs der Wuchsrichtung, Wolken und das Licht aus der Tiefe. */
  private facette(flaeche: Facette, nr: number, n: P3, { m, hin, art, seed, hoch }: Wurf): void {
    const p = flaeche.p.map(hin), lage = flaeche.p.reduce((a, q) => a + q[1], 0) / p.length, z = drehe(m, flaeche.zug), win = Math.atan2(z[1], z[0]), kurz = Math.max(0.16, Math.hypot(z[0], z[1])), c = Math.cos(win), s = Math.sin(win), mx = p.reduce((a, q) => a + q[0], 0) / p.length, my = p.reduce((a, q) => a + q[1], 0) / p.length;
    const gross = Math.max(...p.map((q) => Math.hypot(q[0] - mx, q[1] - my))) + 1, h = hash2(nr, seed, 3), sd = nr * 7.3 + seed * 3.1, flach = (1 - n[2]) ** 2, korn = this.px * 3;
    const grund = art.ton - 0.24 * n[1] + 0.06 * n[0] + (h - 0.5) * (art.streu ?? 0.34) + 0.08 * flach, tief = (art.durch ?? 0) * (0.55 + 0.9 * hash2(nr, seed, 5));
    this.punkte(p, (i, a, X, Y) => {
      const dx = X - mx, dy = Y - my, u = (dx * c + dy * s) / kurz, v = dy * c - dx * s, saum = klemme((-dy * 0.8 + dx * 0.25) / gross, -1, 1);
      const schliere = fbm(u / (korn * 11) + sd, v / korn + sd, 2, seed) - 0.5, wolke = fbm(u / (korn * 4) + sd, v / (korn * 3) + 9, 2, seed + 4) - 0.5, t = grund + 0.15 * saum + 0.14 * klemme(saum) ** 3 + schliere * 0.3 + wolke * 0.22 + (art.gipfel ?? 0) * klemme(-(lage + u) / hoch) ** 1.6, f = reihe(art.reihe, klemme(t, 0.02, 0.99));
      for (let k = 0; k < 3; k++) this.alb[i * 3 + k] = mix(this.alb[i * 3 + k], f[k], a);
      this.nx[i] = mix(this.nx[i], n[0] + schliere * 0.1, a);
      this.ny[i] = mix(this.ny[i], n[1], a);
      this.lk[i] = mix(this.lk[i], art.lk * (0.94 + 0.12 * h), a);
      this.gl[i] = mix(this.gl[i], art.glanz ?? 0.3, a);
      this.fein[i] = mix(this.fein[i], 0.55, a);
      if (a > 0.5) this.dir[i] = win;
      if (tief <= 0) return;
      const g = this.kernlicht(X, Y), stark = tief * klemme(0.55 + schliere * 2.2 + wolke * 1.6);
      for (let k = 0; k < 3; k++) this.licht[i * 3 + k] = mix(this.licht[i * 3 + k], g[k] * stark, a);
    });
    this.faeden(p, { mx, my, gross, win, n, t: grund }, nr, art, seed);
  }

  /** Helle Fäden im Glas der großen Flächen. */
  private faeden(p: P2[], o: { mx: number; my: number; gross: number; win: number; n: P3; t: number }, nr: number, art: Steinart, seed: number): void {
    const r = zufall(seed * 91 + nr), c = Math.cos(o.win), s = Math.sin(o.win), l = this.letzte;
    if (o.gross < this.px * 5) return;
    const drin = (x: number, y: number) => p.every((a, i) => {
      const b = p[(i + 1) % p.length], q = p[(i + 2) % p.length], seite = (e: P2) => (b[0] - a[0]) * (e[1] - a[1]) - (b[1] - a[1]) * (e[0] - a[0]);
      return seite([x, y]) * seite(q) >= 0;
    });
    for (let i = 0; i < 2 + o.gross / 34; i++) {
      const u = (r() - 0.5) * 1.4 * o.gross, v = (r() - 0.5) * 1.4 * o.gross, x = o.mx + c * u - s * v, y = o.my + s * u + c * v, L = o.gross * (0.14 + 0.3 * r()), f = reihe(art.reihe, klemme(o.t + 0.16 + 0.22 * r())), b = this.px * (0.16 + 0.34 * r() ** 2), deck = 0.3 + 0.45 * r(), e: Gl[] = [[x - c * L, y - s * L, 0.6], [x, y, b], [x + c * L, y + s * L, 0.6]];
      if (e.every((q) => drin(q[0], q[1]))) this.haar(e, f, f, { deck, nk: 0, lk: art.lk });
    }
    this.letzte = l;
  }

  /** Durch das Glas schimmern die Rückflächen: hellere und dunklere Felder, die sich beim Drehen gegen die vorderen verschieben. */
  private innen(k: Stein, vorn: boolean[], { hin, art, seed }: Wurf): void {
    for (const [i, f] of k.flaechen.entries()) {
      if (vorn[i]) continue;
      const h = hash2(i, seed, 11), c = reihe(art.reihe, klemme(art.ton + (h - 0.45) * 0.75)), d = 0.1 + 0.16 * Math.abs(h - 0.5) * 2;
      this.punkte(f.p.map(hin), (o, a) => {
        for (let n = 0; n < 3; n++) this.alb[o * 3 + n] = mix(this.alb[o * 3 + n], c[n], a * d);
      });
    }
  }

  /** Kante: nach oben hell, nach unten nur ein matter Bruch; in Stücken, die an- und abschwellen. `mitte` = beide Flächen sind zu sehen. */
  private kante([a, e]: [P2, P2], [n1, n2]: [P3, P3], mitte: boolean, nr: number, { art, seed }: Wurf): void {
    const l = Math.hypot(e[0] - a[0], e[1] - a[1]), nx = (n1[0] + n2[0]) / 2, ny = (n1[1] + n2[1]) / 2, r = zufall(seed * 57 + nr), stark = (art.kante ?? 1) * klemme(0.34 - 0.62 * ny + 0.1 * nx + (mitte ? 0.05 : 0.12)), b = this.px * (mitte ? 0.5 : 0.62);
    if (art.saum && !mitte && nx < -0.25 && l > this.px * 1.4) {
      const f = reihe(art.reihe, 0.12), m = this.letzte;
      this.haar([[...a, b * 1.1], [...e, b * 1.1]], f, f, { deck: art.saum, n: [nx * 0.9, 0.3], lk: art.lk * 0.6, glanz: 0, fein: 0.9 });
      this.letzte = m;
      return;
    }
    if (l < this.px * 1.4 || stark < 0.06) return;
    const teile = Math.max(1, Math.round(l / (this.px * 11))), ganz = this.letzte;
    for (let i = 0; i < teile; i++) {
      const t0 = i / teile, t1 = Math.min(1, (i + 1.1) / teile), k = 0.3 + 0.7 * r(), pt = (t: number, w: number): Gl => [mix(a[0], e[0], t), mix(a[1], e[1], t), w], f = reihe(art.reihe, klemme(art.ton + 0.2 + 0.42 * stark * k + 0.1));
      this.haar([pt(t0, b * 0.35), pt((t0 + t1) / 2, b * (0.55 + 0.75 * k)), pt(t1, b * 0.3)], f, f, { deck: klemme(stark * (0.5 + 0.7 * k)), n: [nx * 0.9, ny * 0.9], lk: art.lk, glanz: 0.5, fein: 0.7 });
    }
    // Ecken fangen das Licht
    if (stark > 0.42 && r() < 0.6) {
      const w = reihe(art.reihe, 0.99), q = a[1] < e[1] ? a : e, z = a[1] < e[1] ? e : a, L = Math.min(1, (this.px * 3.4) / l);
      this.haar([[q[0], q[1], b * 0.9], [mix(q[0], z[0], L), mix(q[1], z[1], L), 0.6]], w, w, { deck: 0.75 * klemme(stark * 1.4), n: [nx, ny], lk: art.lk, glanz: 0.6, fein: 0.9 });
    }
    this.letzte = ganz;
  }

  /** Glühender Stein: weißer Grat, magentafarbene Flächen; leuchtet selbst und deckt vor hellem Grund. `k` = Kraft 0..1. */
  glutstein(st: Stein, l: Lage, k: number): void {
    const m = drehung(l.w, l.gier, l.nick), s = l.s ?? 1, hin = (p: P3): P2 => {
      const q = drehe(m, p);
      return [l.ort[0] + q[0] * s, l.ort[1] + q[1] * s];
    };
    const tief: RGB = [0.26, 0.07, 0.24];
    this.form(huelle(st.punkte.map(hin)), { f: tief, rund: 6, ao: 0.5, aoR: 16, lk: 0.9 });
    this.decke(this.letzte as Maske);
    for (const [i, f] of st.flaechen.entries()) {
      const n = drehe(m, f.n), h = klemme(0.34 - 0.55 * n[1] + 0.25 * n[2] + (hash2(i, st.seed, 2) - 0.5) * 0.5), c = mix3(MAGENTA, WEISSGLUT, h ** 1.5);
      if (n[2] <= 0.02) continue;
      const p = f.p.map(hin), my = p.reduce((a, q) => a + q[1], 0) / p.length;
      this.punkte(p, (o, a, _X, Y) => {
        const v = klemme(0.62 + 0.5 * h - (Y - my) / 300) * k * klemme(0.62 + 1.1 * hash2(i, st.seed, 6));
        for (let e = 0; e < 3; e++) {
          this.alb[o * 3 + e] = mix(this.alb[o * 3 + e], mix(tief[e], c[e] * 0.72, k), a);
          this.licht[o * 3 + e] = mix(this.licht[o * 3 + e], c[e] * v * 0.66, a);
        }
        this.nx[o] = mix(this.nx[o], n[0], a);
        this.ny[o] = mix(this.ny[o], n[1], a);
        this.fein[o] = mix(this.fein[o], 0.85, a);
      });
    }
  }

  /** Splitter aus glühendem Kristall: geschliffen wie die übrigen Steine, innen weiß, zum Rand magentafarben. `k` = Glut 0..1. */
  glutsplitter(st: Stein, l: Lage, k: number): void {
    const vorher = this.kerne, s = l.s ?? 1;
    this.kerne = [{ ort: l.ort, r: 190 * s, k: 0.5 * k }, { ort: l.ort, r: 105 * s, k: 0.6 * k, f: WEISSGLUT }];
    this.stein(st, l, { reihe: GLUTKRISTALL, ton: 0.5, lk: 1, durch: 1.15, kante: 1.3, streu: 0.6, ao: 0.4, aoR: 16, glanz: 0.6 });
    this.kerne = vorher;
  }

  /** Glühender Riss: klafft unterschiedlich weit; Glut liegt in der Kerbe und wird von später Gemaltem verdeckt. */
  riss(p: Gl[], k: number): void {
    const l = this.letzte;
    this.haar(p.map(([x, y, w]) => [x, y, w * 1.5 + 4]), [0.07, 0.05, 0.12], [0.07, 0.05, 0.12], { deck: 0.85, lk: 0.6, fein: 0.8 });
    if (k > 0.02) for (const [breit, f, v] of [[1.1, MAGENTA, 0.62], [0.55, WEISSGLUT, 0.95]] as [number, RGB, number][]) for (let i = 1; i < p.length; i++) this.punkte(glied([p[i - 1], p[i]].map(([x, y, w]) => [x, y, w * breit + 0.4] as Gl), 2) as P2[], (o, a) => {
      for (let c = 0; c < 3; c++) {
        this.licht[o * 3 + c] = mix(this.licht[o * 3 + c], f[c] * k * v, a);
        this.alb[o * 3 + c] = mix(this.alb[o * 3 + c], f[c], a * 0.5 * k);
      }
    });
    this.letzte = l;
  }
}

/** Legt das Eigenlicht als Glut auf das fertige Bild, mit weichem Hof `hof`. */
export function backeLicht(b: Kristallblatt, e: Ebenen, hof: number): void {
  const roh = new Bild(b.w, b.h), z = (e.glut ??= new Bild(e.farbe.w, e.farbe.h));
  for (let i = 0; i < b.w * b.h; i++) for (let c = 0; c < 3; c++) roh.d[i * 4 + c] = b.licht[i * 3 + c];
  const klein = skaliere(roh, e.farbe.w, e.farbe.h), nah = weich(klein, 1), weit = weich(klein, 3);
  for (let i = 0; i < z.d.length; i += 4) for (let c = 0; c < 3; c++) z.d[i + c] += klein.d[i + c] + hof * Math.max(0, 0.22 * nah.d[i + c] + 0.5 * weit.d[i + c] - 0.02);
}
