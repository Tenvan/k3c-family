// Wolf: Haltung und Gerippe. Einheit 0,1 Bildpunkt beim einfachen Wolf, Boden y = 0; Schulter rund 620 hoch.
import { klemme } from '../../core';
import { TAU, type P2 } from './rig';

export type Bein = 'vn' | 'vf' | 'hn' | 'hf';
/** Winkel im Bogenmaß. Je Pfote x, y (Ballen), a = Neigung des Mittelfußes, w = Pfotenwinkel (+ = Zehen nach unten). */
export interface Pose extends Record<string, number> {
  /** Rumpf: Lage, Neigung, Krümmung des Rückens, abgesenkte Brust, hochgeschobenes Schulterblatt. */
  x: number; y: number; neig: number; beuge: number; tief: number; blatt: number;
  /** Hals, Kopf, Kiefer (0 zu .. 1 auf), Lefzen (1 gefletscht), Ohren (1 angelegt), Nackenkamm. */
  hals: number; kopf: number; kiefer: number; zaehne: number; ohr: number; kamm: number;
  rute: number; kruemm: number; welle: number; wph: number; platt: number;
  vnx: number; vny: number; vna: number; vnw: number; vfx: number; vfy: number; vfa: number; vfw: number;
  hnx: number; hny: number; hna: number; hnw: number; hfx: number; hfy: number; hfa: number; hfw: number;
}
/** Werte einer Pfote für Stützbilder. */
export const pfote = (b: Bein, x: number, y = 0, a = -0.1, w = 0): Partial<Pose> => ({ [`${b}x`]: x, [`${b}y`]: y, [`${b}a`]: a, [`${b}w`]: w });

export const STAND = {
  x: 0, y: 0, neig: 0, beuge: 0, tief: 0, blatt: 0, hals: -0.55, kopf: 0.14, kiefer: 0.03, zaehne: 1, ohr: 0, kamm: 0.6, rute: 2.12, kruemm: 0.1, welle: 0.07, wph: 0, platt: 0,
  ...pfote('vn', 172, 0, -0.06), ...pfote('vf', 244, 0, -0.08), ...pfote('hn', -400, 0, 0.2), ...pfote('hf', -352, 0, 0.12),
} as Pose;

/** Glied mit Mittellinie und Breiten: x, y, oben, unten. */
export type Rumpfglied = [number, number, number, number];
export interface Gerippe {
  o: Pose; rumpf: Rumpfglied[]; rute: [number, number, number][];
  hals: P2; kopf: (x: number, y: number) => P2; kopfW: number;
  /** Vorderlauf: Blattkante, Bug, Ellbogen, Handgelenk, Ballen; Hinterlauf: Hüfte, Knie, Sprunggelenk, Ballen. */
  bein: Record<Bein, P2[]>;
}

const dreh = (x: number, y: number, w: number): P2 => [x * Math.cos(w) - y * Math.sin(w), x * Math.sin(w) + y * Math.cos(w)];

/** Gelenk zwischen a und b; die Knochen geben etwas nach, damit nichts springt. */
function knick(a: P2, b: P2, [l1, l2]: P2, seite: number): P2 {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1e-6, s = Math.max(1, d / ((l1 + l2) * 0.995)) * Math.min(1, 0.32 + d / ((l1 + l2) * 0.86)), m = l1 * s, n = l2 * s;
  const q = klemme((m * m - n * n + d * d) / (2 * d), -m, m), h = Math.sqrt(Math.max(0, m * m - q * q)), ux = dx / d, uy = dy / d;
  return [a[0] + ux * q - uy * h * seite, a[1] + uy * q + ux * h * seite];
}

type Abb = (x: number, y: number) => P2;
function vorderlauf(o: Pose, b: 'vn' | 'vf', vS: Abb, dx: number): P2[] {
  const x = o[`${b}x`], y = o[`${b}y`], a = o[`${b}a`], oben = vS(150 + dx, -585), rel = klemme((x - oben[0] - 60) / 260, -1.4, 1.4), vor = o.blatt * klemme(rel);
  const bug = vS(246 + dx + (34 + 22 * vor) * rel, -438 - 18 * Math.abs(rel) - 62 * o.blatt * klemme(rel * 1.3)), hand: P2 = [x + Math.sin(a) * 102, y - 26 - Math.cos(a) * 102];
  oben[1] -= o.blatt * 34 * klemme(0.4 - rel * 0.6 + (y > -20 ? 0.2 : -0.3));
  return [oben, bug, knick(bug, hand, [146, 212], 1), hand, [x, y - 24]];
}

function hinterlauf(o: Pose, b: 'hn' | 'hf', vB: Abb, dx: number): P2[] {
  const x = o[`${b}x`], y = o[`${b}y`], a = o[`${b}a`] - 0.25, h = vB(-302 + dx, -478), sprung: P2 = [x + Math.sin(a) * 172, y - 26 - Math.cos(a) * 172], knie = knick(h, sprung, [192, 208], -1), tief = h[1] + 62;
  // Der Oberschenkel schwingt höchstens bis knapp unter die Waagerechte
  if (knie[1] < tief) {
    const r = Math.hypot(knie[0] - h[0], knie[1] - h[1]), t = tief - 10 * klemme((tief - knie[1]) / 60);
    knie[0] = h[0] + Math.sign(knie[0] - h[0]) * Math.sqrt(Math.max(0, r * r - (t - h[1]) ** 2));
    knie[1] = t;
  }
  return [h, knie, sprung, [x, y - 24]];
}

/** Rute: fünf Glieder, die Welle läuft zur Spitze. */
function rute(o: Pose, ansatz: P2, w: number): Gerippe['rute'] {
  const breit = [25, 46, 59, 59, 43, 6], glieder: Gerippe['rute'] = [];
  let [x, y] = ansatz, l = 92;
  for (let i = 0; i < 6; i++) {
    const v = w + o.kruemm * i + o.welle * (0.4 + i * 0.4) * Math.sin(TAU * (o.wph - i * 0.16));
    glieder.push([x, y, breit[i]]);
    x += Math.cos(v) * l;
    y = Math.min(y + Math.sin(v) * l, -34);
    l *= 0.96;
  }
  return glieder;
}

/** Vergrößerung des Kopfs gegenüber seinen Einheiten. */
export const KOPF = 1.13;
export function gerippe(o: Pose): Gerippe {
  const M: P2 = [-80 + o.x, -515 + o.y], b = o.beuge, wB = o.neig - 0.42 * b, wS = o.neig + 0.24 * b, spann = 215 - (b > 0 ? 24 : 14) * b;
  const ab = (weit: number, hoch: number, w: number, [ox, oy]: P2, tief: number): Abb => {
    const p = dreh(weit, hoch, o.neig);
    return (x, y) => {
      const d = dreh(x + ox, y + oy, w);
      return [M[0] + p[0] + d[0], M[1] + p[1] + d[1] + tief];
    };
  };
  const vB = ab(-spann, 26 * b, wB, [295, 515], 0), vS = ab(spann, 16 * b, wS, [-135, 515], o.tief), hw = o.hals + o.neig * 0.5;
  const r0 = vB(-432, -500), r1 = vB(-345, -522), r2 = vB(-262, -528), s0 = vS(20, -505), s1 = vS(125, -492), s2 = vS(222, -505), mitte: P2 = [(r2[0] + s0[0]) / 2, (r2[1] + s0[1]) / 2 - 8 - 34 * b];
  const h1: P2 = [s2[0] + Math.cos(hw * 0.75) * 100, s2[1] + Math.sin(hw * 0.75) * 100 - 6], h2: P2 = [h1[0] + Math.cos(hw) * 105, h1[1] + Math.sin(hw) * 105], flach = 1 - 0.44 * o.platt, kopfW = o.kopf + o.neig * 0.3;
  const last = (x: number, y: number) => (y > -40 ? Math.exp(-(((x - s1[0] - 20) / 190) ** 2)) : 0), hoch = o.blatt * (last(o.vnx, o.vny) + 0.45 * last(o.vfx, o.vfy));
  const glied = (p: P2, oben: number, unten: number): Rumpfglied => [p[0], p[1], oben, unten * flach];
  return {
    o, hals: h2, kopfW, rute: rute(o, vB(-425, -532), o.rute + wB * 0.6),
    rumpf: [glied(r0, 34, 46), glied(r1, 64, 92), glied(r2, 60, 78), glied(mitte, 60, 84), glied(s0, 82 + 10 * hoch, 158), glied(s1, 112 + 34 * hoch, 202), glied(s2, 118, 160), glied(h1, 104, 112), glied(h2, 70, 74)],
    kopf: (x, y) => {
      const d = dreh(x * KOPF, y * KOPF, kopfW);
      return [h2[0] + d[0], h2[1] + d[1]];
    },
    bein: { vn: vorderlauf(o, 'vn', vS, 0), vf: vorderlauf(o, 'vf', vS, 26), hn: hinterlauf(o, 'hn', vB, 0), hf: hinterlauf(o, 'hf', vB, 26) },
  };
}
