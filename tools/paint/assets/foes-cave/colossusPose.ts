// Höhlen-Koloss: ein Turm aus losen Blöcken. Die Haltung sagt, wo Leib, Kopf und Fäuste sind; hier wird daraus die Lage jedes Steins.
// Einheiten: Spitze der Tropfsteine bei rund 1660, Ursprung = Fußpunkt, Blick nach rechts.
import { klemme, mix, type Gl } from '../../core';
import { welle } from '../foes/keys';
import { knick, kreuz, lot, plus, richtung, zwischen, type Abb, type P2 } from '../foes/rig';
import type { Lage, Steinart } from './rock';

/** Alles in Zahlen, damit Stützbilder sich mischen lassen. `los` = Sekunden seit dem Zusammenbruch. */
export interface Haltung extends Record<string, number> {
  /** Becken, Neigung des Leibs, Atem 0..1. */
  hx: number; hy: number; bw: number; atem: number;
  /** Kopf im Leibkreuz, Drehung, Kiefer. */
  kx: number; ky: number; kw: number; maul: number;
  /** Mitte der vorderen und hinteren Faust, Drehung. */
  vx: number; vy: number; vd: number; nx: number; ny: number; nd: number;
  /** Glut der Risse, Wehen der Moosbärte, Zittern, Zusammenbruch. */
  glut: number; weh: number; beben: number; los: number;
  /** Steine, die beim Ruf aufsteigen: 0 = im Boden, 1 = oben, darüber fallen sie zurück. */
  hebt: number;
  /** Vorderer Ellbogen: 1 = Stand, -1 = nach vorn geklappt (Faust hinter dem Kopf); `hinter` 1 = Unterarm und Faust liegen hinter dem Kopf. */
  eb: number; hinter: number;
  /** Wogen im Stand 0..1: Die Blöcke heben sich nacheinander, `phase` = Lage im Umlauf. */
  wog: number; phase: number;
}

export type Teil =
  | 'becken' | 'bauch' | 'brust' | 'ruecken' | 'buckel' | 'schulterV' | 'schulterN' | 'oberarmV' | 'oberarmN' | 'unterarmV' | 'unterarmN'
  | 'faustV' | 'faustN' | 'schenkelV' | 'schenkelN' | 'fussV' | 'fussN' | 'schaedel' | 'kiefer' | 'braue';

export const STEINE: Record<Teil, Steinart> = {
  becken: { rx: 290, ry: 165, seed: 15, moos: 0.25 }, bauch: { rx: 236, ry: 208, seed: 16, moos: 0.35, warm: 0.4 }, brust: { rx: 262, ry: 226, seed: 31, moos: 0.4 },
  ruecken: { rx: 300, ry: 220, seed: 17, moos: 0.55 }, buckel: { rx: 372, ry: 204, seed: 29, moos: 1 },
  schulterV: { rx: 218, ry: 204, seed: 19, moos: 0.85 }, schulterN: { rx: 262, ry: 236, seed: 18, moos: 0.9 },
  oberarmV: { rx: 142, ry: 190, seed: 23, moos: 0.3 }, oberarmN: { rx: 150, ry: 196, seed: 20, moos: 0.3, warm: 0.3 },
  unterarmV: { rx: 196, ry: 208, seed: 24, moos: 0.7 }, unterarmN: { rx: 200, ry: 216, seed: 21, moos: 0.7 },
  faustV: { rx: 206, ry: 164, seed: 25, moos: 0.45 }, faustN: { rx: 206, ry: 158, seed: 22, moos: 0.45, warm: 0.3 },
  schenkelV: { rx: 172, ry: 224, seed: 13, moos: 0.3 }, schenkelN: { rx: 180, ry: 230, seed: 11, moos: 0.3 },
  fussV: { rx: 212, ry: 118, seed: 14, moos: 0.4 }, fussN: { rx: 220, ry: 118, seed: 12, moos: 0.4, warm: 0.3 },
  schaedel: { rx: 196, ry: 178, seed: 26, moos: 0.1, platt: 0.4 }, kiefer: { rx: 196, ry: 92, seed: 27, moos: 0.2 }, braue: { rx: 226, ry: 74, seed: 28, moos: 1 },
};

/** Malreihenfolge von hinten nach vorn. */
export const FOLGE: Teil[] = [
  'oberarmN', 'fussV', 'schenkelV', 'fussN', 'schenkelN', 'becken', 'ruecken', 'bauch', 'brust', 'buckel', 'unterarmN', 'faustN', 'schulterN', 'oberarmV', 'schulterV', 'schaedel', 'kiefer', 'braue', 'unterarmV', 'faustV',
];
/** Beim Ausholen liegt der Schlagarm hinter dem Kopf, damit das Gesicht frei bleibt. */
const FOLGE_HINTER: Teil[] = FOLGE.filter((t) => t !== 'unterarmV' && t !== 'faustV').flatMap((t): Teil[] => (t === 'schaedel' ? ['faustV', 'unterarmV', t] : [t]));
export const folge = (h: Haltung): Teil[] => (h.hinter > 0.5 ? FOLGE_HINTER : FOLGE);
const FERN: Partial<Record<Teil, number>> = { schenkelV: 0.72, fussV: 0.78, becken: 0.8, ruecken: 0.86, oberarmN: 0.85, kiefer: 0.9 };

export interface Koerper { h: Haltung; lagen: Record<Teil, Lage>; leib: Abb; kopf: Abb; /** Achsenkreuz eines Steins. */ an: (t: Teil) => Abb }

const ARM: P2 = [340, 330];
const HANDGELENK = 128;

/** Wie viele Bilder (von 12) ein Block dem Buckel im Atem nachhängt. */
const NACH = { buckel: 0, ruecken: 0.6, schulterN: 1, schulterV: 1.4, brust: 1.6, bauch: 2.2, kopf: 2.6 };
/** Stehende Lage aller Steine. */
function stehend(h: Haltung): Record<Teil, Lage> {
  const B = kreuz([h.hx, -505 + h.hy], h.bw), t = (n: number) => h.beben * Math.sin(n * 91.7 + h.beben * 7);
  // Jeder Block atmet für sich: erst der Buckel, dann die Schultern, zuletzt der Kopf
  const atem = (s: keyof typeof NACH) => mix(h.atem, 0.5 - 0.5 * welle(h.phase, 1, NACH[s] / 12), h.wog), hub = 1 + 1.7 * h.wog;
  const im = (s: 'bauch' | 'brust' | 'ruecken' | 'buckel', x: number, y: number, w: number, n: number): Lage => {
    const a = atem(s), weit = 1 + 0.035 * a * hub;
    return { ort: plus(B(x * weit, y * weit), [t(n) * 9, t(n + 0.4) * 7]), w: h.bw + w + t(n + 0.7) * 1.6 + h.wog * 2.4 * (a - 0.5) * (n % 2 ? 1 : -1) };
  };
  const schulter = (s: 'schulterN' | 'schulterV', x: number, y: number, hoch: number) => {
    const a = atem(s) * hub, weit = 1 + 0.035 * a;
    return B(x * weit, y * weit - hoch * a);
  };
  const K = kreuz(B(h.kx, h.ky - 16 * atem('kopf') * hub), h.kw), kopfteil = (x: number, y: number, w: number): Lage => ({ ort: K(x, y), w: h.kw + w });
  const armteile = (s: P2, f: P2, fd: number, seite: number): Lage[] => {
    const g = kreuz(f, fd)(0, -HANDGELENK), e = knick(s, g, ARM, seite), w1 = -lot(s, e), w2 = -lot(e, g);
    return [{ ort: s, w: h.bw + (w1 + 20 * seite) * 0.25 }, { ort: zwischen(s, e, 0.62), w: w1 }, { ort: zwischen(e, g, 0.42), w: w2 }, { ort: f, w: fd }];
  };
  const [sv, ov, uv, fv] = armteile(schulter('schulterV', 396, -360, 10), [h.vx, h.vy], h.vd, h.eb), [sn, on, un, fn] = armteile(schulter('schulterN', -396, -494, 16), [h.nx, h.ny], h.nd, -1);
  const bein = (x: number, fx: number, w: number): Lage => ({ ort: zwischen(B(x, 60), [fx, -110], 0.52), w: w + (lot(B(x, 60), [fx, -110]) * -1) * 0.8 });
  return {
    becken: { ort: B(0, 0), w: h.bw * 0.4 }, bauch: im('bauch', -216, -196, 0, 1), brust: im('brust', 124, -240, 0, 2), ruecken: im('ruecken', -90, -440, 0, 3), buckel: im('buckel', -150, -640, -4, 4),
    schulterV: sv, oberarmV: ov, unterarmV: uv, faustV: fv, schulterN: sn, oberarmN: on, unterarmN: un, faustN: fn,
    schenkelV: bein(180, 236, 0), schenkelN: bein(-190, -226, 0), fussV: { ort: [262, -92], w: 0 }, fussN: { ort: [-236, -92], w: 0 },
    schaedel: kopfteil(0, 0, 0), kiefer: { ort: K(52, 158 + 120 * h.maul), w: h.kw + 12 * h.maul }, braue: kopfteil(28, -112 - 10 * h.maul, 3 - 4 * h.maul),
  };
}

/** Wohin ein Stein stürzt: Sekunde des Lösens, Weg nach rechts, Höhe der Mitte im Haufen, Drehung. */
const STURZ: Record<Teil, [number, number, number, number]> = {
  schenkelV: [0, 60, -150, 34], schenkelN: [0.02, -50, -150, -30], fussV: [0, 20, -88, 0], fussN: [0, -20, -88, 0], becken: [0.03, 10, -190, 12], bauch: [0.06, -60, -250, -36], brust: [0.05, 70, -260, 30],
  ruecken: [0.1, -30, -400, -22], buckel: [0.14, -40, -470, 16], schulterN: [0.12, 40, -330, -14], schulterV: [0.1, 20, -300, 40], oberarmN: [0.06, -30, -150, -60], oberarmV: [0.06, 60, -150, 66],
  unterarmN: [0.03, 10, -170, -24], unterarmV: [0.03, 20, -160, 28], faustN: [0, 10, -130, -8], faustV: [0, 10, -130, 10], schaedel: [0.07, 200, -210, 52], kiefer: [0.03, 130, -120, 20], braue: [0.07, 0, 0, 0],
};
const FALL = 11000;

/** Freier Fall bis auf den Haufen, mit kurzem Nachwippen. */
function stuerze(t: Teil, l: Lage, los: number): Lage {
  const [ab, dx, y1, dw] = STURZ[t], s = Math.max(0, los - ab), tief = Math.max(0, y1 - l.ort[1]), dauer = Math.sqrt((2 * tief) / FALL) || 0.05, u = klemme(s / dauer), n = Math.max(0, s - dauer);
  const wippe = -44 * Math.abs(Math.sin(n * 15)) * Math.exp(-n * 9) * klemme(tief / 300);
  return { ...l, ort: [l.ort[0] + dx * u + 26 * (1 - Math.exp(-n * 6)) * Math.sign(dx), Math.max(l.ort[1], Math.min(y1, l.ort[1] + (FALL * s * s) / 2)) + wippe], w: l.w + dw * u * (0.85 + 0.15 * (1 - Math.exp(-n * 8))) };
}

/** Rechnet die Haltung in die Lage aller Steine um. */
export function koerper(h: Haltung): Koerper {
  const lagen = stehend(h);
  for (const t of FOLGE) lagen[t] = { ...(h.los > 0 ? stuerze(t, lagen[t], h.los) : lagen[t]), lk: FERN[t] ?? 1 };
  // Die Brauenplatte bleibt am Schädel, auch wenn er stürzt
  if (h.los > 0) {
    const s = lagen.schaedel;
    lagen.braue = { ...lagen.braue, ort: kreuz(s.ort, s.w)(28, -112), w: s.w + 3 };
  }
  const an = (t: Teil) => kreuz(lagen[t].ort, lagen[t].w);
  return { h, lagen, leib: kreuz([h.hx, -505 + h.hy], h.bw), kopf: an('schaedel'), an };
}

/** Ob ein Punkt auf Stein t hinter einem später gemalten Stein liegt. */
export const verdeckt = (k: Koerper, t: Teil, p: P2 | Gl): boolean => folge(k.h).slice(folge(k.h).indexOf(t) + 1).some((v) => {
  const { ort, w } = k.lagen[v], [x, y] = kreuz([0, 0], -w)(p[0] - ort[0], p[1] - ort[1]);
  return Math.hypot(x / STEINE[v].rx, y / STEINE[v].ry) < 0.9;
});

/** Zerlegt einen Zug auf Stein t in die Stücke, die kein Stein davor verdeckt: Glut liegt über allem und schiene sonst hindurch. */
export function sichtbar(k: Koerper, t: Teil, zug: Gl[]): Gl[][] {
  const o: Gl[][] = [];
  let lauf: Gl[] = [];
  for (const p of zug) {
    if (verdeckt(k, t, p)) lauf = [];
    else if (lauf.push(p) === 2) o.push(lauf);
  }
  return o;
}

/** Die beiden Ränder der Schlagfaust quer zu ihrer Bahn; `vor` = Körper kurz davor. */
export function faustrand(k: Koerper, vor: Koerper, halb: number): [P2, P2] {
  const a = k.lagen.faustV.ort, b = vor.lagen.faustV.ort, w = lot(b, a) + 90;
  return [plus(a, richtung(w, halb)), plus(a, richtung(w, -halb))];
}
