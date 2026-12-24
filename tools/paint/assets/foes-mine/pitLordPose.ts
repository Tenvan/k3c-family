// Gruben-Fürst: ein Riese aus Schiefer und Kohle. Die Haltung sagt, wo Leib, Kopf und Hände sind; hier wird daraus die Lage jedes Steins.
// Einheiten: Kronenspitze bei rund 1640, Ursprung = Fußpunkt, Blick nach rechts. S = ferne Hand am Stiel der Hacke, N = nahe Hand.
import { klemme, mix, type Gl } from '../../core';
import { welle } from '../foes/keys';
import { knick, kreuz, lot, plus, zwischen, type Abb, type P2 } from '../foes/rig';
import type { Lage, Steinart } from './bossRock';

/** Alles in Zahlen, damit Stützbilder sich mischen lassen. `los` = Sekunden seit dem Zusammenbruch. */
export interface Haltung extends Record<string, number> {
  /** Becken, Neigung des Leibs, Atem 0..1. */
  hx: number; hy: number; bw: number; atem: number;
  /** Kopf im Leibkreuz, Drehung, Kiefer. */
  kx: number; ky: number; kw: number; maul: number;
  /** Ferne Hand am Stiel, Neigung der Hacke (0 = Kopf oben), Abstand der Hand vom Hackenkopf. */
  sx: number; sy: number; pw: number; griff: number;
  /** 1 = Hacke und ferne Hand liegen beim Ausholen hinter dem Kopf, damit das Gesicht frei bleibt. */
  hinter: number;
  /** Nahe Hand, Drehung; `zwei` 1 = greift ebenfalls den Stiel, `nab` Einheiten unter der fernen Hand (negativ = näher am Hackenkopf). */
  nx: number; ny: number; nd: number; zwei: number; nab: number;
  /** Drehung des Lorenrads auf der Schulter in Grad. */
  rad: number;
  /** Türstock auf dem Rücken: Neigung und Ausschlag der toten Lampe. */
  tw: number; lw: number;
  /** Glut im Brustkorb, Wehen des Barts, Zittern, Zusammenbruch. */
  glut: number; weh: number; beben: number; los: number;
  /** Steine, die beim Ruf aufsteigen: 0 = im Boden, 1 = oben. */
  hebt: number;
  /** Wogen im Stand 0..1: Die Blöcke heben sich nacheinander, `phase` = Lage im Umlauf. */
  wog: number; phase: number;
}

export type Teil =
  | 'becken' | 'bauch' | 'brust' | 'ruecken' | 'buckel' | 'schulterS' | 'oberarmS' | 'unterarmS' | 'faustS' | 'schulterN' | 'oberarmN' | 'unterarmN' | 'faustN'
  | 'schenkelS' | 'wadeS' | 'fussS' | 'schenkelN' | 'wadeN' | 'fussN' | 'schaedel' | 'kiefer' | 'braue';

export const STEINE: Record<Teil, Steinart> = {
  becken: { rx: 236, ry: 140, seed: 15, warm: 0.3 }, bauch: { rx: 240, ry: 184, seed: 36, lage: 24 }, brust: { rx: 296, ry: 250, seed: 31, lage: -18 },
  ruecken: { rx: 290, ry: 240, seed: 17, staub: 0.35, lage: 40 }, buckel: { rx: 340, ry: 176, seed: 29, staub: 0.8, lage: 8 },
  schulterS: { rx: 160, ry: 152, seed: 19 }, oberarmS: { rx: 112, ry: 180, seed: 23, lage: 70 }, unterarmS: { rx: 118, ry: 184, seed: 24, lage: 80 }, faustS: { rx: 92, ry: 100, seed: 25, bloecke: 1 },
  schulterN: { rx: 214, ry: 196, seed: 18, staub: 0.6 }, oberarmN: { rx: 132, ry: 190, seed: 20, lage: 70, warm: 0.3 }, unterarmN: { rx: 144, ry: 196, seed: 21, lage: 82 }, faustN: { rx: 128, ry: 112, seed: 22, staub: 0.2, bloecke: 1 },
  schenkelS: { rx: 138, ry: 176, seed: 13, lage: 74 }, wadeS: { rx: 134, ry: 164, seed: 10, lage: 80 }, fussS: { rx: 186, ry: 88, seed: 14, bloecke: 2 },
  schenkelN: { rx: 156, ry: 186, seed: 11, lage: 74 }, wadeN: { rx: 150, ry: 172, seed: 9, lage: 80, warm: 0.3 }, fussN: { rx: 202, ry: 92, seed: 12, staub: 0.5, bloecke: 2 },
  schaedel: { rx: 176, ry: 172, seed: 26, platt: 0.6, staub: 0.05, lage: 4, bloecke: 1 }, kiefer: { rx: 152, ry: 78, seed: 27, platt: 0.5, staub: 0 }, braue: { rx: 188, ry: 56, seed: 28, staub: 0.5, platt: 0.4 },
};

/** Malreihenfolge von hinten nach vorn. */
export const FOLGE: Teil[] = [
  'schulterS', 'oberarmS', 'fussS', 'wadeS', 'schenkelS', 'fussN', 'wadeN', 'schenkelN', 'becken', 'ruecken', 'bauch', 'brust', 'unterarmS', 'buckel', 'kiefer', 'schaedel', 'braue', 'faustS', 'oberarmN', 'schulterN', 'unterarmN', 'faustN',
];
const FOLGE_HINTER: Teil[] = FOLGE.filter((t) => t !== 'faustS').flatMap((t): Teil[] => (t === 'ruecken' ? ['faustS', t] : [t]));
export const folge = (h: Haltung): Teil[] => (h.hinter > 0.5 ? FOLGE_HINTER : FOLGE);
const FERN: Partial<Record<Teil, number>> = { schenkelS: 0.6, wadeS: 0.62, fussS: 0.66, schulterS: 0.62, oberarmS: 0.62, unterarmS: 0.8, faustS: 0.86, becken: 0.85, ruecken: 0.86 };

export interface Koerper {
  h: Haltung; lagen: Record<Teil, Lage>; leib: Abb; kopf: Abb;
  /** Achsenkreuze: eines Steins, der Hacke (Ursprung Hand am Stiel), des Türstocks, der Krone. */
  an: (t: Teil) => Abb; hacke: Abb; stock: Abb; krone: Abb;
  /** Wo Hacke und Krone liegen, in Grad. */
  hw: number; cw: number;
}

const ARM_S: P2 = [330, 350], ARM_N: P2 = [340, 350], BEIN: P2 = [212, 212];
/** Länge des Stiels vom Hackenkopf bis zum Ende. */
export const STIEL = 1655;
const HUEFTE = -500;

/** Wie viele Bilder (von 12) ein Block dem Buckel im Atem nachhängt. */
const NACH = { buckel: 0, ruecken: 0.8, schulterN: 1.2, schulterS: 1.6, brust: 2, bauch: 2.8, kopf: 3.2 };

/** Kreuz der Hacke aus Hand und Neigung; im Tod rutscht ihr Stielende weg und sie kippt über den Haufen. */
function hackenlage(h: Haltung): { ort: P2; w: number } {
  if (h.los <= 0) return { ort: [h.sx, h.sy], w: h.pw };
  const unten = STIEL - h.griff, u = klemme(h.los / 0.62), w = mix(h.pw, -80, u * u) + 5 * Math.abs(Math.sin(Math.max(0, h.los - 0.62) * 16)) * Math.exp(-Math.max(0, h.los - 0.62) * 8), ende = kreuz([h.sx, h.sy], h.pw)(0, unten);
  return { ort: kreuz([ende[0] + 170 * u, Math.min(-34, ende[1])], w)(0, -unten), w };
}

/** Stehende Lage aller Steine. */
function stehend(h: Haltung, hacke: Abb): Record<Teil, Lage> {
  const B = kreuz([h.hx, HUEFTE + h.hy], h.bw), t = (n: number) => h.beben * Math.sin(n * 91.7 + h.beben * 7);
  const atem = (s: keyof typeof NACH) => mix(h.atem, 0.5 - 0.5 * welle(h.phase, 1, NACH[s] / 12), h.wog), hub = 1 + 1.6 * h.wog;
  const im = (s: 'bauch' | 'brust' | 'ruecken' | 'buckel', x: number, y: number, w: number, n: number): Lage => {
    const a = atem(s), weit = 1 + 0.032 * a * hub;
    return { ort: plus(B(x * weit, y * weit), [t(n) * 8, t(n + 0.4) * 6]), w: h.bw + w + t(n + 0.7) * 1.5 + h.wog * 2.2 * (a - 0.5) * (n % 2 ? 1 : -1) };
  };
  const schulter = (s: 'schulterN' | 'schulterS', x: number, y: number) => B(x, y - 15 * atem(s) * hub);
  const K = kreuz(B(h.kx, h.ky - 14 * atem('kopf') * hub), h.kw), kopfteil = (x: number, y: number, w: number): Lage => ({ ort: K(x, y), w: h.kw + w });
  const arm = (s: P2, f: P2, lang: P2): Lage[] => {
    const e = knick(s, f, lang, -1), w1 = -lot(s, e), w2 = -lot(e, f);
    return [{ ort: s, w: h.bw + w1 * 0.2 }, { ort: zwischen(s, e, 0.6), w: w1 }, { ort: zwischen(e, f, 0.5), w: w2 }, { ort: f, w: w2 }];
  };
  const [ss, os, us, fs] = arm(schulter('schulterS', 236, -500), hacke(-34, 0), ARM_S), nah = zwischen([h.nx, h.ny], hacke(-6, h.nab), h.zwei), [sn, on, un, fn] = arm(schulter('schulterN', -236, -576), nah, ARM_N);
  const bein = (x: number, fx: number): Lage[] => {
    const o = B(x, 20), f: P2 = [fx - 46, -96], k = knick(o, f, BEIN, 1);
    return [{ ort: zwischen(o, k, 0.5), w: -lot(o, k) }, { ort: zwischen(k, f, 0.52), w: -lot(k, f) }, { ort: [fx, -72], w: 0 }];
  };
  const [bs, ws, gs] = bein(130, 206), [bn, wn, gn] = bein(-130, -170);
  return {
    becken: { ort: B(0, -16), w: h.bw * 0.5 }, bauch: im('bauch', -6, -196, 0, 1), brust: im('brust', 60, -440, 0, 2), ruecken: im('ruecken', -160, -420, 0, 3), buckel: im('buckel', -80, -660, -2, 4),
    schulterS: ss, oberarmS: os, unterarmS: us, faustS: fs, schulterN: sn, oberarmN: on, unterarmN: un, faustN: { ort: fn.ort, w: mix(fn.w + h.nd, h.pw, h.zwei) },
    schenkelS: bs, wadeS: ws, fussS: gs, schenkelN: bn, wadeN: wn, fussN: gn,
    schaedel: kopfteil(0, 0, 0), kiefer: { ort: K(34, 128 + 96 * h.maul), w: h.kw + 10 * h.maul }, braue: kopfteil(36, -62 - 8 * h.maul, 5 - 4 * h.maul),
  };
}

/** Wohin ein Stein stürzt: Sekunde des Lösens, Weg nach rechts, Höhe der Mitte im Haufen, Drehung. */
type Sturz = [number, number, number, number];
const STURZ: Record<Teil, Sturz> = {
  schenkelS: [0, 70, -130, 70], schenkelN: [0.02, 40, -140, 60], wadeS: [0, 30, -110, 40], wadeN: [0.02, -40, -120, -50], fussS: [0, 0, -72, 0], fussN: [0, 0, -72, 0], becken: [0.03, 0, -170, 14], bauch: [0.05, 60, -230, 34], brust: [0.08, 110, -260, 38],
  ruecken: [0.1, -60, -330, -30], buckel: [0.14, -20, -420, 20], schulterN: [0.14, -90, -300, -40], schulterS: [0.12, 60, -260, 30], oberarmN: [0.08, -90, -140, -70], oberarmS: [0.08, 40, -130, 60],
  unterarmN: [0.04, -60, -130, -60], unterarmS: [0.04, -60, -120, 70], faustN: [0, -30, -96, -30], faustS: [0, -40, -90, 40], schaedel: [0.16, 170, -190, 46], kiefer: [0.12, 200, -80, 30], braue: [0, 0, 0, 0],
};
const FALL = 12000;

/** Freier Fall bis auf den Haufen, mit kurzem Nachwippen. */
function stuerze([ab, dx, y1, dw]: Sturz, l: Lage, los: number): Lage {
  const s = Math.max(0, los - ab), tief = Math.max(0, y1 - l.ort[1]), dauer = Math.sqrt((2 * tief) / FALL) || 0.05, u = klemme(s / dauer), n = Math.max(0, s - dauer);
  const wippe = -44 * Math.abs(Math.sin(n * 15)) * Math.exp(-n * 9) * klemme(tief / 300);
  return { ...l, ort: [l.ort[0] + dx * u + 26 * (1 - Math.exp(-n * 6)) * Math.sign(dx), Math.max(l.ort[1], Math.min(y1, l.ort[1] + (FALL * s * s) / 2)) + wippe], w: l.w + dw * u * (0.85 + 0.15 * (1 - Math.exp(-n * 8))) };
}

/** Sekunde, in der die Krone vom Schädel gleitet; bis dahin reitet sie auf ihm mit. */
export const KRONE_AB = 0.27;
/** Die Krone fällt mit dem Schwung des Schädels schneller werdend zu Boden, schlägt auf der Kante auf und kippt auf ihre Spitzen. */
function kronenfall(h: Haltung, fest: Lage): Lage {
  const kopf = (los: number): Lage => {
    const s = los > 0 ? stuerze(STURZ.schaedel, fest, los) : fest;
    return { ort: kreuz(s.ort, s.w)(8, -128), w: s.w };
  };
  if (h.los <= KRONE_AB) return kopf(h.los);
  const l = kopf(KRONE_AB), s = h.los - KRONE_AB, v = FALL * Math.max(0, KRONE_AB - STURZ.schaedel[0]), g = FALL * 1.25, dauer = (Math.sqrt(v * v + 2 * g * (-176 - l.ort[1])) - v) / g, u = klemme(s / dauer), n = Math.max(0, s - dauer);
  const kippt = 1 - Math.exp(-n * 11), y = s < dauer ? l.ort[1] + v * s + (g * s * s) / 2 : -176 + 26 * kippt - 46 * Math.abs(Math.sin(n * 17)) * Math.exp(-n * 9);
  return { ort: [l.ort[0] + 250 * u + 60 * kippt, y], w: l.w + (74 - l.w) * u ** 1.4 + 48 * kippt };
}

/** Rechnet die Haltung in die Lage aller Steine um. */
export function koerper(h: Haltung): Koerper {
  const { ort, w: hw } = hackenlage(h), hacke = kreuz(ort, hw), griff = h.los > 0 ? kreuz([h.sx, h.sy], h.pw) : hacke, lagen = stehend(h, griff), leib = kreuz([h.hx, HUEFTE + h.hy], h.bw);
  const fest = lagen.schaedel, fall = (s: Sturz, l: Lage) => (h.los > 0 ? stuerze(s, l, h.los) : l);
  const krone = kronenfall(h, fest), stock = fall([0.1, -120, -330, -34], { ort: leib(-190, -640 - 12 * h.atem), w: h.bw + h.tw });
  for (const t of FOLGE) lagen[t] = { ...fall(STURZ[t], lagen[t]), lk: FERN[t] ?? 1 };
  // Die Braue bleibt am Schädel, auch wenn er stürzt
  if (h.los > 0) lagen.braue = { ...lagen.braue, ort: kreuz(lagen.schaedel.ort, lagen.schaedel.w)(36, -62), w: lagen.schaedel.w + 5 };
  const an = (t: Teil) => kreuz(lagen[t].ort, lagen[t].w);
  return { h, lagen, leib, kopf: an('schaedel'), an, hacke, stock: kreuz(stock.ort, stock.w), krone: kreuz(krone.ort, krone.w), hw, cw: krone.w };
}

/** Ob ein Punkt auf Stein t hinter einem später gemalten Stein liegt. */
export const verdeckt = (k: Koerper, t: Teil, p: P2 | Gl): boolean => folge(k.h).slice(folge(k.h).indexOf(t) + 1).some((v) => {
  const { ort, w } = k.lagen[v], [x, y] = kreuz([0, 0], -w)(p[0] - ort[0], p[1] - ort[1]);
  return Math.hypot(x / STEINE[v].rx, y / STEINE[v].ry) < 0.92;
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

/** Hackenkopf in der Welt. */
export const hackenkopf = (k: Koerper): P2 => k.hacke(150, -k.h.griff + 60);
