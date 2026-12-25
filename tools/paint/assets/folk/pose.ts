// Haltung und Gerippe aller Menschen: ein Skelett, ein Beinlöser. Kleidung wird in Vorbildmaßen gezeichnet (Boden y = 1000, Hüfte bei
// (430, 610), Mensch 960 hoch) und vom Gerippe in die Welt gebracht (Ursprung = Fußpunkt, y nach unten, Blick nach rechts).
import { glatt, klemme, mix, type Gl, type Pt } from '../../core';

export type P2 = [number, number];
export type Abb = (x: number, y: number) => P2;

const GRAD = Math.PI / 180;
export const HUEFTE: P2 = [430, 610];
/** Glieder in Einheiten: Ober- und Unterschenkel, Ober- und Unterarm, Knöchel über der Sohle, Ballen und Ferse ab Knöchel. */
export const BEIN: P2 = [181, 173];
export const ARM: P2 = [122, 118];
export const KNOECHEL = 46;
export const BALLEN = 50;
export const FERSE = 36;

/** Haltung in Zahlen, damit Stützbilder sich mischen lassen. Winkel in Grad, Strecken in Einheiten. */
export interface Haltung extends Record<string, number> {
  /** Becken gegenüber dem Stand: nach vorn, nach unten. */
  hx: number; hy: number;
  /** Drehung des Beckens: nahe Hüfte nach vorn, ferne nach hinten. */
  hd: number;
  /** Neigung nach vorn: Becken, Rumpf, dazu der obere Rücken; der Kopf zählt ab der Senkrechten. */
  becken: number; neig: number; rund: number; kopf: number;
  /** Streckung des Rumpfs, Schulterdrehung (+ = nahe Schulter vor), Schultern hochgezogen, Kopf vorgeschoben. */
  dehn: number; dreh: number; heb: number; vor: number;
  /** Arme: Oberarm (0 hängt, + nach vorn) und Beuge des Ellbogens, nah und fern. */
  no: number; nu: number; fo: number; fu: number;
  /** Knöchel nah und fern mit Drehung der Sohle (+ = Ferse hoch). */
  nx: number; ny: number; nd: number; fx: number; fy: number; fd: number;
  /** Stoff: Schwung des Schoßes (Grad, + nach vorn) und Wehen von Umhang und Zipfeln. */
  schw: number; weh: number;
  /** Werkzeug: Winkel ab der nahen Hand (0 hängt, 90 vorn, 180 hoch, 270 hinten). */
  wz: number;
}

export const STAND: Haltung = {
  hx: 0, hy: 0, hd: 0, becken: 0, neig: 1, rund: 3, kopf: 0, dehn: 1, dreh: 0, heb: 0, vor: 0, no: -6, nu: 16, fo: 10, fu: 18,
  nx: -46, ny: -KNOECHEL, nd: 0, fx: 48, fy: -KNOECHEL, fd: 0, schw: 0, weh: 0, wz: 0,
};

/** Achsenkreuz: Ursprung und Drehung im Uhrzeigersinn (Grad). */
export function kreuz([ox, oy]: P2, w: number): Abb {
  const c = Math.cos(w * GRAD), s = Math.sin(w * GRAD);
  return (x, y) => [ox + x * c - y * s, oy + x * s + y * c];
}
/** Strecke der Länge l in Richtung w (0 = nach unten, 90 = nach vorn). */
export const richtung = (w: number, l: number): P2 => [Math.sin(w * GRAD) * l, Math.cos(w * GRAD) * l];
export const plus = (a: P2, b: P2): P2 => [a[0] + b[0], a[1] + b[1]];
export const zwischen = (a: P2, b: P2, t: number): P2 => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
/** Winkel der Strecke a → b im Bogenmaß, für Strichrichtungen. */
export const strecke = (a: P2, b: P2) => Math.atan2(b[1] - a[1], b[0] - a[0]);
/** Punkte einer Kurve bzw. eines Glieds durch eine Abbildung führen. */
export const F = (p: Pt[], m: Abb): Pt[] => p.map(([x, y, e]) => [...m(x, y), e] as Pt);
export const G = (p: Gl[], m: Abb): Gl[] => p.map(([x, y, w]) => [...m(x, y), w] as Gl);
/** Punkt neben der Strecke a → b: Anteil t entlang, v quer dazu (+ = in Blickrichtung bei hängendem Glied). */
export function neben(a: P2, b: P2, t: number, v: number): P2 {
  const p = zwischen(a, b, t), w = strecke(a, b) - Math.PI / 2;
  return [p[0] + Math.cos(w) * v, p[1] + Math.sin(w) * v];
}

/** Mittelgelenk zwischen a und b; seite +1 knickt nach vorn (Knie), -1 nach hinten (Ellbogen). Zu weit: beide Glieder strecken sich. */
export function knick(a: P2, b: P2, [l1, l2]: P2, seite: number): P2 {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.max(1, Math.hypot(dx, dy)), D = Math.min(d, (l1 + l2) * 0.998);
  const u = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - u * u)) * seite, k = u / D;
  return [a[0] + dx * k + (dy / d) * h, a[1] + dy * k - (dx / d) * h];
}

/** Biegsames Rückgrat: Tafel der Mittellinie über der Hüfte, daraus jede Stelle des Rumpfs. */
function rueckgrat(h: Haltung): Abb {
  const STUFE = 10, N = 46, lage: P2[] = [[h.hx, h.hy - (1000 - HUEFTE[1])]], w = (s: number) => {
    const unten = mix(h.becken, h.neig, glatt(-20, 130, s));
    return (unten + h.rund * glatt(150, 330, s)) * GRAD;
  };
  for (let i = 1; i <= N; i++) {
    const a = w((i - 0.5) * STUFE), l = STUFE * h.dehn, v = lage[i - 1];
    lage.push([v[0] + Math.sin(a) * l, v[1] - Math.cos(a) * l]);
  }
  return (x, y) => {
    const s = HUEFTE[1] - y, q = klemme(s / STUFE, 0, N - 0.001), i = Math.floor(q), p = zwischen(lage[i], lage[i + 1], q - i);
    const a = w(s), c = Math.cos(a), n = Math.sin(a), rest = s < 0 ? s : Math.max(0, s - N * STUFE), quer = x - HUEFTE[0];
    return [p[0] + quer * c + rest * n, p[1] + quer * n - rest * c];
  };
}

export interface Beinlage { huefte: P2; knie: P2; knoechel: P2; sohle: number }
export interface Armlage { schulter: P2; ellbogen: P2; hand: P2 }

/** Alles, was die Kleidung wissen muss. */
export interface Gerippe {
  h: Haltung;
  rumpf: Abb;
  /** Schoß von Kittel oder Rock: unter dem Gürtel folgt der Stoff den Schenkeln. */
  schoss: Abb;
  kopf: Abb;
  nahBein: Beinlage; fernBein: Beinlage;
  nahArm: Armlage; fernArm: Armlage;
}

function bein(huefte: P2, knoechel: P2, sohle: number): Beinlage {
  return { huefte, knie: knick(huefte, knoechel, BEIN, 1), knoechel, sohle };
}

export function armlage(schulter: P2, ober: number, beuge: number): Armlage {
  const ellbogen = plus(schulter, richtung(ober, ARM[0]));
  return { schulter, ellbogen, hand: plus(ellbogen, richtung(ober + beuge, ARM[1])) };
}
/** Arm, der einen Punkt greift. */
export const griff = (schulter: P2, hand: P2): Armlage => ({ schulter, ellbogen: knick(schulter, hand, ARM, -1), hand });

/** Unterkante des Gürtels: darunter hängt der Stoff frei. */
const SAUM_AB = 560;
function schossabbildung(h: Haltung, rumpf: Abb, beine: Beinlage[]): Abb {
  const w = beine.map((b) => Math.atan2(b.knie[0] - b.huefte[0], b.knie[1] - b.huefte[1])), vorn = Math.max(...w), hinten = Math.min(...w);
  return (x, y) => {
    if (y <= SAUM_AB) return rumpf(x, y);
    const u = glatt(-1.1, 1.1, (x - HUEFTE[0]) / 110), v = klemme((y - SAUM_AB) / 150), o = rumpf(x, SAUM_AB), l = y - SAUM_AB;
    const a = klemme(mix(Math.min(0, hinten) * 0.62, Math.max(0, vorn) * 0.8, u), -0.7, 1.15) + (h.schw + h.weh * (1 - u) * 0.5) * GRAD * v;
    return [o[0] + Math.sin(a) * l, o[1] + Math.cos(a) * l];
  };
}

export function gerippe(h: Haltung): Gerippe {
  const rumpf = rueckgrat(h), hoch = h.heb;
  const nahBein = bein(rumpf(416 + h.hd, 612), [h.nx, h.ny], h.nd), fernBein = bein(rumpf(448 - h.hd, 608), [h.fx, h.fy], h.fd);
  return {
    h, rumpf, nahBein, fernBein, schoss: schossabbildung(h, rumpf, [nahBein, fernBein]), kopf: kopfkreuz(h, rumpf),
    nahArm: armlage(rumpf(398 + h.dreh, 318 - hoch), h.no, h.nu), fernArm: armlage(rumpf(484 - h.dreh * 0.8, 316 - hoch), h.fo, h.fu),
  };
}

function kopfkreuz(h: Haltung, rumpf: Abb): Abb {
  const k = kreuz(rumpf(440 + h.vor, 250 + h.heb * 0.3), h.kopf);
  return (x, y) => k(x - 440, y - 250);
}

/** Dieselbe Haltung, aber die nahe Hand liegt auf `ziel` (Weltlage). */
export function mitHand(h: Haltung, ziel: P2 | ((g: Gerippe) => P2)): Haltung {
  const g = gerippe(h), z = typeof ziel === 'function' ? ziel(g) : ziel, s = g.nahArm.schulter, e = knick(s, z, ARM, -1);
  const no = Math.atan2(e[0] - s[0], e[1] - s[1]) / GRAD, u = Math.atan2(z[0] - e[0], z[1] - e[1]) / GRAD;
  return { ...h, no, nu: ((u - no + 540) % 360) - 180 };
}
