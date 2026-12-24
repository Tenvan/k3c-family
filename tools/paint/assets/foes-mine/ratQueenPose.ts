// Ratten-Königin: Haltung und Gerippe. Sie hockt und watschelt halb aufrecht, der Wanst hängt am Leib und schwingt nach.
// Einheiten: Kronenspitzen im Stand bei rund 1500, Ursprung = Fußpunkt, Blick nach rechts, Winkel des Rückgrats in Grad über der Waagerechten.
import { klemme } from '../../core';
import type { Schritt } from '../foes/keys';
import { knick, kreuz, TAU, type Abb, type P2 } from '../foes/rig';
import type { Arm, Bein } from '../foes/skeleton';
import { huelle, type Huelle } from '../foes/wolfBody';

/** Alles in Zahlen, damit Stützbilder sich mischen lassen. */
export interface Haltung extends Record<string, number> {
  /** Hüfte, Richtung und Krümmung des Rückgrats, Streckung. */
  hx: number; hy: number; rw: number; rb: number; dehn: number;
  /** Wanst: Schwung nach vorn und nach unten in Einheiten, Fülle 1 = Stand. */
  wx: number; wy: number; voll: number;
  /** Kopf: Drehung, Maul, Ohren (1 angelegt), Schnurrhaare, Fall der Krone 0..1. */
  kw: number; maul: number; ohr: number; schnur: number; krone: number;
  /** Nahe und ferne Hand, Drehung, Klauen (0 geschlossen, 1 gespreizt). */
  nx: number; ny: number; nd: number; vx: number; vy: number; vd: number; klaue: number;
  /** Knöchel nah und fern mit Drehung der Sohle. */
  anx: number; any: number; and: number; afx: number; afy: number; afd: number;
  /** Schwanz: Richtung an der Wurzel, Rollung je Glied, Ausschlag und Lage der Welle. */
  sw: number; sk: number; sa: number; sph: number;
  /** Schwung der Kette in Grad, des Umhangsaums in Einheiten (+ = nach vorn), Glut der Lampe. */
  schw: number; weh: number; glut: number;
  /** Länge des Bauchfells (1 = Stand), Beben von Kehle und Bauch -1..1. */
  zottig: number; bebt: number;
  /** Bild des Rufs, 0 = keine gerufenen Ratten. */
  volk: number;
}

/** Fuß ab Knöchel: Höhe, Ballen, Ferse. */
export const FUSS = { knoechel: 58, ballen: 176, ferse: 52 };
export const schritt = (s: Pick<Schritt, 'weg' | 'stand' | 'hub' | 'vorn'>): Schritt => ({ ...s, ...FUSS });

/** Rückgrat vom Schwanzansatz zum Nacken: Länge bis zum nächsten Glied, halbe Breite zum Rücken und zum Bauch. */
const GLIEDER: [number, number, number][] = [[150, 90, 110], [170, 210, 270], [185, 306, 430], [185, 330, 610], [165, 306, 520], [130, 244, 320], [100, 176, 214], [0, 130, 146]];
/** Glied, das auf der Hüfte sitzt. */
const HUEFTE = 2;
const SCHENKEL: P2 = [235, 225];
const ARM: P2 = [225, 235];

export interface Koerper {
  h: Haltung; haut: Huelle['haut']; win: Huelle['win']; rand: () => P2[]; kopf: Abb;
  beinN: Bein; beinF: Bein; armN: Arm; armF: Arm; schwanz: [number, number, number][];
}

/** Mittellinie des Rückgrats samt Breiten. */
function rueckgrat(h: Haltung): [number, number, number, number][] {
  const n = GLIEDER.length, p: P2[] = [[0, 0]];
  for (let i = 0; i < n - 1; i++) {
    const w = ((h.rw + h.rb * ((i + 0.5) / (n - 1) - 0.4)) * Math.PI) / 180, l = GLIEDER[i][0] * h.dehn;
    p.push([p[i][0] + Math.cos(w) * l, p[i][1] - Math.sin(w) * l]);
  }
  const [ox, oy] = p[HUEFTE];
  return p.map(([x, y], i) => {
    const mitte = klemme(1 - Math.abs(i - 3) / 3);
    return [x - ox + h.hx, y - oy + h.hy, GLIEDER[i][1] * (1 + 0.4 * (h.voll - 1) * mitte), GLIEDER[i][2] * (1 + (h.voll - 1) * mitte)];
  });
}

/** Glieder des Schwanzes: Die Welle läuft zur Spitze, am Boden liegt er auf. */
function schwanz(h: Haltung, [x0, y0]: P2): Koerper['schwanz'] {
  const N = 11, o: Koerper['schwanz'] = [];
  let x = x0, y = y0;
  for (let i = 0; i <= N; i++) {
    const t = i / N, r = 66 * (1 - t) ** 0.8 + 9, w = ((h.sw + h.sk * i) * Math.PI) / 180 + h.sa * (0.25 + t) * Math.sin(TAU * (h.sph - t * 0.9));
    o.push([x, Math.min(y, -r), r]);
    x += Math.cos(w) * 84;
    y = Math.min(y, -r) + Math.sin(w) * 84;
  }
  return o;
}

export function koerper(h: Haltung): Koerper {
  const ruecken = rueckgrat(h), H = huelle(ruecken);
  // Der Wanst hängt: Bauchpunkte schwingen für sich und liegen am Boden auf
  const haut = (u: number, v: number): P2 => {
    const [x, y] = H.haut(u, v), k = Math.max(0, v) * Math.exp(-(((u - 0.36) / 0.26) ** 2)), Y = y + h.wy * k;
    // Zum Boden hin weicht der Leib zur Seite aus, die Unterkante bleibt rund
    const tief = Math.max(0, Y + 90), flach = -90 + 78 * (1 - Math.exp(-tief / 78));
    return [x + h.wx * k, tief > 0 ? flach - 26 * Math.abs(u - 0.4) * (1 - Math.exp(-tief / 78)) : Y];
  };
  const kante = (v: number) => Array.from({ length: 61 }, (_q, i) => haut(i / 60, v)), kopfort = haut(0.985, -0.1), huefte = (v: number, dx: number): P2 => {
    const [x, y] = H.haut(0.3, v);
    // Liegt sie am Boden, bleibt die Keule darüber
    return [x + dx, Math.min(y, -212)];
  };
  const bein = (o: P2, k: P2, dreh: number): Bein => ({ huefte: o, knie: knick(o, k, SCHENKEL, 1), knoechel: k, dreh }), arm = (s: P2, hand: P2): Arm => ({ schulter: s, ellbogen: knick(s, hand, ARM, -1), hand });
  return {
    h, haut, win: H.win, rand: () => [...kante(-1), ...kante(1).reverse()], kopf: kreuz(kopfort, h.kw),
    beinN: bein(huefte(0.34, -30), [h.anx, h.any], h.and), beinF: bein(huefte(0.3, 130), [h.afx, h.afy], h.afd),
    armN: arm(haut(0.76, 0.34), [h.nx, h.ny]), armF: arm(haut(0.8, 0.62), [h.vx, h.vy]), schwanz: schwanz(h, haut(0.03, -0.1)),
  };
}
