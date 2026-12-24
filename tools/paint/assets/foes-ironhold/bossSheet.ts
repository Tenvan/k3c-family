// Glutblatt der Eisenstollen-Bosse: Formenblatt mit einer Hitzekarte. Was später darüberliegt, deckt die Glut zu, darum sitzt sie immer in den Fugen.
import { klemme, mix, reihe, skaliere, uebermale, weich, weichmaske, Bild, hex, type Ebenen, type Form, type Maske, type RGB } from '../../core';
import { Fellblatt } from '../foes/fur';
import { kreuz, type Abb, type P2 } from '../foes/rig';

/** Glut von dunkler Kruste bis Weißglut. */
const GLUT = ['#000000', '#3a0c08', '#8e2009', '#dc4a10', '#ff8a26', '#ffc75c', '#fff0be'].map(hex);
export const glutfarbe = (t: number): RGB => reihe(GLUT, t);

/** heiss = Hitze 0..1 je Stelle, saum = glimmender Rand der Form (heiße Kante einer Scholle), daempf = wie stark sie Glut in ihrer Nähe verschattet, laesst = Hitze darunter bleibt. */
export interface Heissform extends Form { heiss?: (x: number, y: number) => number; saum?: number | ((x: number, y: number) => number); daempf?: number; laesst?: boolean }

/** Starres Körperteil: Muster hängen in seinen eigenen Achsen und wandern deshalb nicht über die Fläche. */
export interface Teil { hin: Abb; her: Abb; o: P2; w: number }
/** s = Vergrößerung des Teils. */
export function teil(o: P2, w: number, s = 1): Teil {
  const vor = kreuz(o, w), zurueck = kreuz([0, 0], -w);
  return { hin: (x, y) => vor(x * s, y * s), her: (x, y) => zurueck((x - o[0]) / s, (y - o[1]) / s), o, w };
}

export class Glutblatt extends Fellblatt {
  /** Hitze je Punkt, 0 = kalt. */
  readonly heiss = new Float32Array(this.w * this.h);

  override form(p: P2[], o: Heissform): this {
    super.form(p, o);
    if (!this.letzte || o.laesst) return this;
    if (o.heiss || o.saum) this.erhitze(this.letzte, o);
    else this.kuehle(this.letzte, o);
    return this;
  }

  /** Kalte Form: deckt nur zu, was darunter glüht. */
  private kuehle(m: Maske, o: Heissform): void {
    if (o.daempf) this.verschatte(m, o.daempf, (o.aoR ?? 14) * this.S);
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) this.heiss[(y + m.y0) * this.w + x + m.x0] *= 1 - Math.max(0, m.d[y * m.w + x]) * (o.a ?? 1);
  }

  /** Trägt Hitze der Fläche und ihres Saums in die Karte ein und deckt dabei ab, was darunter glüht. */
  private erhitze(m: Maske, o: Heissform): void {
    const deck = o.a ?? 1;
    if (o.daempf) this.verschatte(m, o.daempf, (o.aoR ?? 14) * this.S);
    const weichheit = o.saum ? weichmaske(m, Math.max(2, (o.rund ?? 30) * 0.7 * this.S)) : null;
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const j = y * m.w + x, a = m.d[j] * deck, i = (y + m.y0) * this.w + x + m.x0;
      if (a <= 0) continue;
      const X = (x + m.x0) / this.S + this.ox, Y = (y + m.y0) / this.S + this.oy, kern = o.heiss ? o.heiss(X, Y) : 0, nah = weichheit ? klemme((0.92 - weichheit[j]) * 2.2) ** 1.6 : 0;
      const rand = nah > 0.02 ? nah * (typeof o.saum === 'function' ? o.saum(X, Y) : (o.saum ?? 0)) : 0;
      this.heiss[i] = mix(this.heiss[i], klemme(Math.max(kern, rand)), a);
    }
  }

  /** Glut im Schatten der neuen Form wird schwächer, so löst sich ein Arm vom Leib dahinter. */
  private verschatte(m: Maske, k: number, r: number): void {
    const b = weichmaske(m, r);
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) this.heiss[(y + m.y0) * this.w + x + m.x0] *= 1 - k * Math.min(1, b[y * m.w + x] * 1.8);
  }

  /** Licht von oben auf der letzten Form: helle Oberkante der Dicke d, zum unteren Rand hin dunkler. So trennen sich große Platten auch im Dunkeln. */
  kantig(d: number, hell: RGB, k: number): this {
    const m = this.letzte, r = Math.max(1, Math.round(d * this.S));
    if (!m) return this;
    const oben = Array.from({ length: m.w }, () => -1), unten = Array.from({ length: m.w }, () => -1);
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (m.d[y * m.w + x] > 0.5) {
      if (oben[x] < 0) oben[x] = y;
      unten[x] = y;
    }
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const a = m.d[y * m.w + x], i = (y + m.y0) * this.w + x + m.x0;
      if (a <= 0 || oben[x] < 0) continue;
      const t = klemme((y - oben[x]) / Math.max(1, unten[x] - oben[x])), kante = klemme(1.4 - (y - oben[x]) / r) * k * a, stufe = 1 + a * k * (0.22 - 0.6 * t ** 1.5);
      for (let c = 0; c < 3; c++) this.alb[i * 3 + c] = mix(this.alb[i * 3 + c] * stufe, hell[c], kante * 0.8);
      this.lk[i] *= 1 - 0.3 * k * a * t * t;
      this.ny[i] = mix(this.ny[i], -0.75, kante * 0.6);
    }
    return this;
  }

  /** Kippt die letzte Form als Ganzes in eine Richtung: eine ebene Bruchfläche oder Plattenseite. */
  neige(nx: number, ny: number, k: number): this {
    const m = this.letzte;
    if (m) for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const a = m.d[y * m.w + x] * k, i = (y + m.y0) * this.w + x + m.x0;
      if (a <= 0) continue;
      this.nx[i] = mix(this.nx[i], nx, a);
      this.ny[i] = mix(this.ny[i], ny, a);
    }
    return this;
  }
}

/** Legt die Hitzekarte als gemalte Glut auf das fertige Bild; `hof` = Stärke des weichen Scheins darum. */
export function backeGlut(b: Glutblatt, e: Ebenen, fein: number, hof: number): void {
  const { w, h } = b, roh = new Bild(w, h), z = (e.glut ??= new Bild(e.farbe.w, e.farbe.h));
  let etwas = false;
  for (let i = 0; i < w * h; i++) {
    const t = b.heiss[i], a = klemme(t * 3) * b.a[i];
    if (a <= 0.01) continue;
    etwas = true;
    const f = glutfarbe(t);
    for (let c = 0; c < 3; c++) roh.d[i * 4 + c] = f[c] * a;
    roh.d[i * 4 + 3] = a;
  }
  if (!etwas) return;
  const winkel = (x: number, y: number) => b.dir[(y | 0) * w + (x | 0)];
  const klein = skaliere(uebermale(roh, { abstand: fein * 1.3, l: fein * 1.9, b: fein * 0.5, winkel, dreh: 0.6, seed: 5, deck: 0.6, ton: 0.12, sperre: true }), e.farbe.w, e.farbe.h);
  const nah = weich(klein, 1), weit = weich(klein, 3);
  // Ein Teil der Glut bleibt in der Farbe: So deckt sie auch vor hellem Grund
  for (let i = 0; i < z.d.length; i += 4) for (let c = 0; c < 3; c++) e.farbe.d[i + c] = e.farbe.d[i + c] * (1 - klein.d[i + 3]) + klein.d[i + c] * 0.4;
  for (let i = 0; i < z.d.length; i += 4) for (let c = 0; c < 3; c++) z.d[i + c] += klein.d[i + c] + hof * Math.max(0, 0.3 * nah.d[i + c] + 0.55 * weit.d[i + c] - 0.02);
}

/** Feuerschein auf der Gestalt: Glut mitten im Leib beleuchtet die Flächen, die ihr zugewandt sind. z = Höhe über der Bildebene. */
export interface Feuerschein { ort: P2; z: number; r: number; k: number; f?: RGB }
const WARM: RGB = [1, 0.5, 0.17];
export function bescheine(e: Ebenen, faktor: number, quellen: Feuerschein[]): void {
  const { farbe, normal, glut } = e;
  if (!normal || !glut) return;
  for (let y = 0; y < farbe.h; y++) for (let x = 0; x < farbe.w; x++) {
    const i = (y * farbe.w + x) * 4, a = farbe.d[i + 3];
    if (a < 0.02) continue;
    const X = (x + 0.5 - e.fx) / faktor, Y = (y + 0.5 - e.fy) / faktor, nx = (normal.d[i] / a) * 2 - 1, ny = (normal.d[i + 1] / a) * 2 - 1, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)), lk = klemme((normal.d[i + 2] / a) * 2);
    const legeAuf = (f: RGB, k: number): void => {
      for (let c = 0; c < 3; c++) glut.d[i + c] += (farbe.d[i + c] * 1.35 + 0.05 * a) * f[c] * k;
    };
    for (const q of quellen) {
      const dx = q.ort[0] - X, dy = q.ort[1] - Y, d2 = dx * dx + dy * dy, d = Math.sqrt(d2 + q.z * q.z), v = klemme((nx * dx + ny * dy + nz * q.z) / d) ** 1.3;
      const k = (q.k * v * lk) / (1 + d2 / (q.r * q.r)) ** 2;
      if (k > 0.008) legeAuf(q.f ?? WARM, k);
    }
  }
}
