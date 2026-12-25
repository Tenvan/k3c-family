// Beine mit Stiefeln, Arme mit Ärmeln, Hände. Ein Bein- und ein Armbau für alle; Dicke, Stoff und Schaft macht die Kleidung.
import { type Blatt, glied, kurve, mix3, type RGB } from '../../core';
import { type Farbe, HAUT, HAUT_D, type Paar, STIEFEL, stoff } from './cloth';
import { BALLEN, F, G, kreuz, neben, strecke, zwischen, type Armlage, type Beinlage, type P2 } from './pose';

export interface Beinkleid {
  hose: Paar | ((o: P2) => Farbe);
  stiefel?: RGB;
  /** Stulpe des Stiefels; `schaft` = Höhe am Schienbein (0 Knie, 1 Knöchel). */
  stulpe?: RGB; schaft?: number;
  dick?: number;
  glanz?: number;
}

const farbe = (q: Paar | ((o: P2) => Farbe), s: number, seed: number, o: P2): Farbe => (typeof q === 'function' ? q(o) : stoff(q, s, seed, o));

/** So weit hebt sich die Ferse, bevor die Zehen folgen: bis zum steilsten Abstoß im Lauf (`ab`), sonst stäche die Spitze in den Boden. */
const ZEHEN_FLACH = 66;
/** Fuß und Schaft: Beim Abstoßen bleiben die Zehen flach, die Sohle knickt am Ballen. */
function stiefel(b: Blatt, l: Beinlage, k: Beinkleid, lk: number): void {
  const A = kreuz(l.knoechel, l.sohle), ballen = A(BALLEN - 6, 40), Z = kreuz(ballen, l.sohle > 0 ? Math.max(0, l.sohle - ZEHEN_FLACH) : l.sohle), f = k.stiefel ?? STIEFEL;
  const s = k.schaft ?? 0.52, oben = zwischen(l.knie, l.knoechel, s), w = strecke(l.knie, l.knoechel), dick = k.dick ?? 1;
  b.form(kurve([...F([[-36, 45, 1], [-40, 16], [-34, -22], [0, -34], [30, -20], [44, 2]], A), ...F([[26, -26], [50, -14], [62, 2], [58, 7, 1], [-4, 7]], Z), ...F([[10, 46]], A)]), { f, rund: 20, lk, ao: 0.25, win: 0.3 });
  b.form(glied([[...oben, 40 * dick], [...zwischen(l.knie, l.knoechel, (s + 1) / 2), 37 * dick], [...A(-2, -4), 33]]), { f, rund: 24, lk, ao: 0.2, win: w });
  b.strich(G([[-37, 43, 4], [20, 46, 4]], A), mix3(f, [0, 0, 0], 0.5), { lk });
  if (k.stulpe) b.strich([[...neben(l.knie, l.knoechel, s + 0.02, 40 * dick), 9], [...neben(l.knie, l.knoechel, s + 0.05, 0), 10], [...neben(l.knie, l.knoechel, s + 0.02, -40 * dick), 9]], k.stulpe, { lk, ao: 0.35, aoR: 7 });
}

export function bein(b: Blatt, l: Beinlage, k: Beinkleid, lk: number, seed: number): void {
  const { huefte: h, knie, knoechel: a } = l, d = k.dick ?? 1, m = zwischen(h, knie, 0.5), w1 = strecke(h, knie), w2 = strecke(knie, a), wade = neben(knie, a, 0.34, -7);
  b.form(glied([[...h, 68 * d], [...m, 59 * d], [...knie, 46 * d], [...wade, 42 * d], [...a, 31 * d]]), { f: farbe(k.hose, 50, seed, knie), rund: 32, lk, ao: 0.4, glanz: k.glanz, win: (_x, y) => (y < knie[1] ? w1 : w2) });
  b.wulst(glied([[...neben(h, knie, 0.55, 18), 14], [...neben(h, knie, 0.96, 16), 14]]), 0.6, 13, 0.1);
  b.wulst(glied([[...neben(h, knie, 0.94, -44), 5], [...neben(knie, a, 0.06, 10), 6]]), -0.6, 8, -0.2).wulst(glied([[...neben(h, knie, 0.8, -46), 4], [...neben(h, knie, 0.9, 6), 5]]), -0.5, 7, -0.16);
  stiefel(b, l, k, lk);
}

export interface Aermel {
  oben: Paar | ((o: P2) => Farbe);
  /** Unterarm: eigener Stoff (Armschiene, Haut bei gekrempeltem Ärmel); fehlt er, läuft der Ärmel durch. */
  unten?: Paar | ((o: P2) => Farbe);
  bund?: RGB;
  hand?: RGB;
  dick?: number;
  glanz?: number;
  /** Ärmel endet schon hier am Unterarm (0 Ellbogen, 1 Hand). */
  bis?: number;
}
export type Griffart = 'faust' | 'offen' | 'keine';

/** Hand als Fäustling mit Daumen und Fingerfurchen; w = Richtung des Unterarms. */
export function hand(b: Blatt, p: P2, w: number, lk: number, art: Griffart, f: RGB = HAUT): void {
  if (art === 'keine') return;
  const A = kreuz(p, (w * 180) / Math.PI), dunkel = mix3(f, HAUT_D, 0.6);
  if (art === 'offen') {
    b.form(glied(G([[-14, 0, 20], [16, -2, 21], [44, -5, 13], [66, -4, 6]], A)), { f, rund: 13, lk, ao: 0.3, win: w }).strich(G([[6, -14, 9], [28, -28, 7], [40, -34, 4]], A), f, { lk });
    return;
  }
  b.form(kurve(F([[-20, -22], [8, -28], [28, -20], [34, 2], [24, 24], [2, 27], [-20, 20]], A)), { f, rund: 15, lk, ao: 0.4, win: w + 1.4 });
  for (const v of [-9, 5]) b.strich(G([[8, v, 2.6], [30, v + 2, 2.6]], A), dunkel, { lk });
}

/** Arm von der Schulter bis zur Hand; `teil` trennt Arm und Hand, wenn ein Griff dazwischen liegt. */
export function arm(b: Blatt, l: Armlage, k: Aermel, lk: number, seed: number, art: Griffart = 'faust', ao = 0.6): void {
  const { schulter: s, ellbogen: e, hand: h } = l, d = k.dick ?? 1, w1 = strecke(s, e), w2 = strecke(e, h), oben = farbe(k.oben, 48, seed, e), bis = k.bis ?? 1;
  const haut = k.unten ?? k.oben;
  if (k.unten) b.form(glied([[...e, 35 * d], [...zwischen(e, h, 0.4), 34 * d], [...h, 23]]), { f: farbe(haut, 30, seed + 3, e), rund: 20, lk, ao: ao * 0.8, win: w2 });
  b.form(glied([[...s, 55 * d], [...zwischen(s, e, 0.5), 47 * d], [...e, 40 * d]]), { f: oben, rund: 27, lk, ao, glanz: k.glanz, win: w1 });
  const ende = k.unten ? Math.min(bis, 0.3) : bis, bund = zwischen(e, h, ende);
  b.form(glied([[...e, 40 * d], [...zwischen(e, h, ende * 0.55), 37 * d], [...bund, (k.unten ? 38 : 29) * d]]), { f: oben, rund: 22, lk, ao: 0.3, glanz: k.glanz, win: w2 });
  b.wulst(glied([[...neben(s, e, 0.86, 34), 5], [...neben(e, h, 0.04, -26), 6]]), -0.7, 8, -0.22).wulst(glied([[...neben(s, e, 0.62, 30), 4], [...neben(s, e, 0.86, -28), 5]]), 0.6, 8, 0.12);
  if (k.bund) b.strich([[...neben(e, h, ende, 34 * d), 7], [...neben(e, h, ende + 0.03, 0), 8], [...neben(e, h, ende, -34 * d), 7]], k.bund, { lk, ao: 0.3, aoR: 6 });
  hand(b, zwischen(e, h, 1.08), w2, lk, art, k.hand);
}
