// Vom Strom zum Bild: Untermalung, Glutschein im Rauch, Strichlagen; danach Trennung in Deckendes (Farbe) und Leuchtendes (Glut).
import { Bild, glatt, hex, klemme, mix3, reihe, type RGB } from '../../core';
import { glut, lagen, RAUCH, type Malart, type Schwarm } from './fireBrush';
import { Strom, type Ausschnitt, type Messwert, type Quelle, type Stromart } from './fireFlow';

/** Malmaß: `fein` = Strichgröße, `russDeck` = Dichte des Rauchs, `zug` richtet die Striche aus. */
export interface Malmass { fein: number; russDeck?: number; zug?: (x: number, y: number) => [number, number] }

export interface Feuerfolge {
  lage: Ausschnitt; zelle: number; art: Stromart; mass: Malmass; dt: number;
  /** Sekunden Vorlauf, damit der Schweif schon steht. */
  vor?: number;
  /** Anfangswind. */
  wind?: number;
  dicht?: boolean;
  quellen: (s: number) => Quelle[];
}

const WARM = hex('#c4532a');

/** Schein der Glut in ihrer Umgebung: Hitze grob gesammelt und verwischt, damit der Rauch über dem Feuer warm wird. */
function glutschein(st: Strom, fein: number): (x: number, y: number) => number {
  const G = 24 * Math.max(1, fein * 0.8), gw = Math.ceil((st.w * st.c) / G) + 1, gh = Math.ceil((st.h * st.c) / G) + 1, sw = Math.max(1, Math.round(6 / st.c)), anteil = (sw * st.c) ** 2 / (G * G);
  let g: Float32Array = new Float32Array(gw * gh);
  for (let y = 0; y < st.h; y += sw) for (let x = 0; x < st.w; x += sw) {
    const v = st.hitze[y * st.w + x];
    if (v > 0.15) g[(((y * st.c) / G) | 0) * gw + (((x * st.c) / G) | 0)] += v * v * anteil;
  }
  for (let k = 0; k < 5; k++) g = verwische(g, gw, gh);
  return (x, y) => {
    const X = klemme((x - st.lage.x) / G - 0.5, 0, gw - 1.01), Y = klemme((y - st.lage.y) / G - 0.5, 0, gh - 1.01), xi = X | 0, yi = Y | 0, fx = X - xi, fy = Y - yi, j = yi * gw + xi;
    return (g[j] * (1 - fx) + g[j + 1] * fx) * (1 - fy) + (g[j + gw] * (1 - fx) + g[j + gw + 1] * fx) * fy;
  };
}

function verwische(g: Float32Array, gw: number, gh: number): Float32Array {
  const b = new Float32Array(g.length);
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
    let s = 0;
    for (let j = Math.max(0, y - 1); j <= Math.min(gh - 1, y + 1); j++) for (let i = Math.max(0, x - 1); i <= Math.min(gw - 1, x + 1); i++) s += g[j * gw + i];
    b[y * gw + x] = s / 9;
  }
  return b;
}

function malart(st: Strom, o: Malmass): Malart {
  const schein = glutschein(st, o.fein), e = 5 * st.c, m: Messwert = [0, 0, 0, 0], dichte = o.russDeck ?? 1.5;
  return {
    hell: 1, mass: o.fein, zug: o.zug ?? (() => [0, 0]),
    farbe: (v, russ, x, y, z): RGB => {
      const heiss = glatt(0.07, 0.38, v);
      if (heiss >= 1) return glut(v);
      // Rauch: Licht von links oben über die Ballen, von unten der warme Schein
      const licht = st.lies(x - e, y + e, m)[1] - st.lies(x + e, y - e, m)[1], k = reihe(RAUCH, klemme(0.2 + licht * 0.9 + (z - 0.5) * 0.24 + russ * 0.1)), s = klemme(schein(x, y) * 2.4);
      return mix3([k[0] + WARM[0] * s * 0.75, k[1] + WARM[1] * s * 0.62, k[2] + WARM[2] * s * 0.5], glut(v), heiss);
    },
    deck: (hitze, russ) => Math.max(glatt(0.07, 0.26, hitze), (1 - Math.exp(-russ * dichte)) * 0.92),
  };
}

/** Untermalung aus dem Gitter, darüber die Strichlagen. */
export function malebild(st: Strom, striche: Schwarm[], o: Malmass): Bild {
  const z = new Bild(Math.round(st.w * st.c), Math.round(st.h * st.c)), art = malart(st, o), m: Messwert = [0, 0, 0, 0];
  z.fuelle((x, y) => {
    st.lies(x + st.lage.x + 0.5, y + st.lage.y + 0.5, m);
    const [hitze, russ] = m, a = art.deck(hitze - 0.06, russ - 0.04) * 0.96;
    return a < 0.02 ? null : [...art.farbe(hitze, russ, x + st.lage.x, y + st.lage.y, 0.5), a];
  });
  for (const l of striche) l.male(z, st, art);
  return z;
}

/** Bilder einer Feuerfolge zu `zeiten(i)` Sekunden (aufsteigend). Gerechnet wird nur bis zum gefragten Bild, Gemaltes bleibt gemerkt. */
export function folge(f: Feuerfolge, zeiten: (i: number) => number): (i: number) => Bild {
  const fertig: Bild[] = [], umlauf = f.art.umlauf ? Math.round(f.art.umlauf / f.dt) : 0, vor = Math.round((f.vor ?? 0) / f.dt);
  let lauf: { st: Strom; striche: Schwarm[]; schritte: number } | undefined;
  const beginne = () => {
    const st = new Strom(f.zelle, f.lage, f.art);
    if (f.wind) st.wind(f.wind);
    return { st, striche: lagen(f.mass.fein, f.dicht, umlauf), schritte: 0 };
  };
  return (i) => {
    const l = (lauf ??= beginne());
    while (fertig.length <= i) {
      for (const soll = vor + Math.round(zeiten(fertig.length) / f.dt); l.schritte < soll; l.schritte++) {
        l.st.schritt(f.dt, f.quellen(l.schritte * f.dt));
        for (const s of l.striche) s.schritt(l.st, f.dt);
      }
      fertig.push(malebild(l.st, l.striche, f.mass));
    }
    return fertig[i].kopie();
  };
}

/** Wie viel des Feuers schon in der Farbebene steckt: genug, dass die Flamme auch bei Tag deckt. */
const GRUND = 0.34;
/** Rauch ist im Blatt heller als im Entwurf: Nachts dunkelt ihn das Licht der Szene noch ab. */
const RAUCHLICHT = 1.75;

/** Trennt ein gemaltes Feuerbild: Rauch deckt, Flammen leuchten und decken dunkel darunter. Nachts ergibt beides zusammen das Bild. */
export function trenne(b: Bild): { farbe: Bild; glut: Bild } {
  const farbe = new Bild(b.w, b.h), leuchten = new Bild(b.w, b.h);
  for (let i = 0; i < b.d.length; i += 4) {
    const a = b.d[i + 3];
    if (a < 0.004) continue;
    const warm = glatt(0.05, 0.3, (b.d[i] - b.d[i + 2]) / a);
    for (let k = 0; k < 3; k++) {
      farbe.d[i + k] = Math.min(a, b.d[i + k] * (RAUCHLICHT + warm * (GRUND - RAUCHLICHT)));
      leuchten.d[i + k] = b.d[i + k] * warm * (1 - GRUND * 0.4);
    }
    farbe.d[i + 3] = a;
  }
  return { farbe, glut: leuchten };
}
