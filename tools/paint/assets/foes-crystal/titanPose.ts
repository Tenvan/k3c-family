// Splitter-Titan: ein Oberkörper aus schwebenden Platten auf einem Zapfen aus Splittern. Die Haltung sagt, wo Brust, Kopf und Hände sind; hier wird daraus die Lage jedes Steins.
// Einheiten: Spitze der Rückenkristalle bei rund 1400, Ursprung = Fußpunkt, Blick nach rechts.
import { klemme, mix } from '../../core';
import { welle } from '../foes/keys';
import { knick, kreuz, lot, plus, zwischen, type Abb, type P2 } from '../foes/rig';
import { liegehoehe, stuerze } from './bossFall';
import type { Lage } from './bossSheet';
import { STEINE } from './titanStones';

export interface Haltung extends Record<string, number> {
  /** Brustmitte und Neigung; der Zapfen darunter schwingt um `schw` nach hinten. */
  hx: number; hy: number; bw: number; schw: number;
  /** Kopf im Brustkreuz, Drehung, Kiefer; `dorn` = Grad, um die sich die Rückendornen nach vorn stellen. */
  kx: number; ky: number; kw: number; maul: number; dorn: number;
  /** Nahe und ferne Hand (Weltlage), Drehung, Krallen offen 0..1. */
  nx: number; ny: number; nd: number; vx: number; vy: number; vd: number; krn: number; krv: number;
  /** Abstand der Platten 0..1.4, Kernlicht, Lage im Umlauf, Kraft des Wogens. */
  weit: number; glut: number; phase: number; wog: number;
  /** Splitterring um den Zapfen: Halbmesser 0..1, Höhe über dem Stand, Drehung in Umläufen, Größe der Splitter 0..1, zur Hand gesammelt 0..1. */
  ring: number; rhoch: number; rdreh: number; rk: number; sam: number;
  /** Wurfsplitter: Größe 0..1, Flug ab der Hand in Einheiten, Winkel; Bodenkristalle des Rufs: Bilder seit dem Riss (0 = keine) und seit dem Zerspringen; Kristallspur beim Gleiten 0/1. */
  wurf: number; flug: number; ww: number; seit: number; bruch: number; spur: number;
  /** Zittern und Sekunden seit dem Zusammenbruch. */
  beben: number; los: number;
}

export type Teil =
  | 'zapfen1' | 'zapfen2' | 'zapfen3' | 'ruecken' | 'dorn1' | 'dorn2' | 'dorn3' | 'brustN' | 'brustF' | 'kern' | 'schulterN' | 'schulterF' | 'oberarmN' | 'oberarmF' | 'unterarmN' | 'unterarmF'
  | 'handN' | 'handF' | 'schaedel' | 'braue' | 'kiefer' | 'horn1' | 'horn2' | 'horn3' | 'nacken';

/** Wie viele Bilder (von 12) ein Stein der Brust im Wogen nachhängt und wie weit er schwingt. */
const NACH: Record<Teil, [number, number]> = {
  kern: [0, 6], brustN: [0.8, 9], brustF: [1.2, 9], ruecken: [0.4, 12], dorn1: [1.6, 15], dorn2: [2, 17], dorn3: [2.5, 14], nacken: [1.2, 7], schulterN: [1.5, 17], schulterF: [2.1, 17],
  oberarmN: [2.3, 12], oberarmF: [2.8, 12], unterarmN: [3, 10], unterarmF: [3.4, 10], handN: [3.4, 8], handF: [3.8, 8], schaedel: [2.2, 9], braue: [2.7, 10], kiefer: [3, 8], horn1: [2.8, 11], horn2: [3.2, 12], horn3: [3.7, 11],
  zapfen1: [1.4, 9], zapfen2: [2.6, 13], zapfen3: [3.8, 18],
};
export const TEILE = Object.keys(NACH) as Teil[];

/** Ort im Brustkreuz, Drehung, Richtung, in die der Stein bei `weit` ausweicht. */
const BRUST: Partial<Record<Teil, [P2, number, P2]>> = {
  kern: [[72, 6], 6, [0, 0]], brustN: [[-104, 8], 0, [-58, 6]], brustF: [[206, -14], 0, [62, 0]], ruecken: [[-190, -150], -14, [-50, -34]],
  dorn1: [[-330, -196], -66, [-74, -20]], dorn2: [[-262, -318], -38, [-62, -62]], dorn3: [[-120, -372], -14, [-24, -80]], nacken: [[120, -214], 40, [24, -30]],
  schulterN: [[-150, -150], -10, [-76, -40]], schulterF: [[292, -170], 14, [70, -36]],
};
/** Im Kopfkreuz. */
const KOPF: Partial<Record<Teil, [P2, number, P2]>> = {
  schaedel: [[0, 0], 0, [0, 0]], braue: [[52, -34], -6, [10, -16]], kiefer: [[58, 74], 6, [8, 22]], horn1: [[2, -104], 16, [4, -26]], horn2: [[-62, -92], -22, [-20, -26]], horn3: [[-112, -52], -52, [-30, -12]],
};

export interface Titan { h: Haltung; lagen: Record<Teil, Lage>; brust: Abb; kopf: Abb; /** Splitter des Rings: Lage, z < 0 = hinter dem Leib. */ splitter: (Lage & { z: number })[]; an: (t: Teil) => Abb }

const ARM: P2 = [268, 262];
/** Abstand der Handmitte vom Handgelenk. */
const GELENK = 62;
export const SPLITTER = 7;

/** Sturz im Tod: Streuung zur Seite, Höhe des Haufens. */
const HAUFEN = { weite: 150, hoch: 62, fall: 12500 };

export function titan(h: Haltung): Titan {
  const B = kreuz([h.hx, h.hy], h.bw), K = kreuz(B(h.kx, h.ky), h.kw), lagen = {} as Record<Teil, Lage>, an = (t: Teil) => kreuz(lagen[t].ort, lagen[t].w);
  // Jeder Stein schwebt für sich: gleiche Welle, eigener Verzug
  const wog = (t: Teil, l: Lage, n: number): Lage => {
    const [verzug, hub] = NACH[t], a = h.wog * welle(h.phase, 1, verzug / 12), b = h.wog * welle(h.phase, 1, verzug / 12 + 0.25), z = h.beben * Math.sin(n * 91.7 + h.phase * 60);
    return { ...l, ort: [l.ort[0] + 0.35 * hub * b + 7 * z, l.ort[1] + hub * a + 6 * h.beben * Math.cos(n * 57)], w: l.w + 2.2 * b + 2 * z, gier: (l.gier ?? 0) + 9 * a + 5 * z, nick: (l.nick ?? 0) + 6 * b };
  };
  const setze = (kr: Abb, w: number, tafel: Partial<Record<Teil, [P2, number, P2]>>) => {
    for (const [t, [o, d, aus]] of Object.entries(tafel) as [Teil, [P2, number, P2]][]) lagen[t] = { ort: kr(o[0] + aus[0] * h.weit, o[1] + aus[1] * h.weit), w: w + d };
  };
  setze(B, h.bw, BRUST);
  setze(K, h.kw, KOPF);
  // Stellt er die Dornen auf, rücken sie nach vorn zusammen und geben den Raum hinter der Schulter frei
  for (const [t, zug] of [['dorn1', 1.25], ['dorn2', 1], ['dorn3', 0.7]] as [Teil, number][]) lagen[t] = { ort: plus(lagen[t].ort, [4.4 * h.dorn * zug, -2.2 * h.dorn * (zug - 0.6)]), w: lagen[t].w + h.dorn * zug };
  lagen.kiefer = { ort: plus(kreuz(K(-10, 40), h.kw + 22 * h.maul)(68, 34 + 30 * h.maul + 14 * h.weit), [0, 0]), w: h.kw + 6 + 22 * h.maul };
  const arm = (s: 'N' | 'F', hand: P2, dreh: number) => {
    const S = lagen[`schulter${s}`].ort, g = kreuz(hand, dreh)(0, -GELENK), e = knick(plus(S, [0, 40]), g, ARM, -1), w1 = -lot(S, e), w2 = -lot(e, g);
    lagen[`oberarm${s}`] = { ort: zwischen(S, e, 0.62), w: w1 };
    lagen[`unterarm${s}`] = { ort: zwischen(e, g, 0.5), w: w2 };
    lagen[`hand${s}`] = { ort: hand, w: dreh };
  };
  arm('N', [h.nx, h.ny], h.nd);
  arm('F', [h.vx, h.vy], h.vd);
  // Der Zapfen hängt wie ein Pendel unter der Brust
  let p = B(14, 196), w = h.bw * 0.7 + h.schw * 0.4;
  for (const [t, l] of [['zapfen1', 176], ['zapfen2', 170], ['zapfen3', 236]] as [Teil, number][]) {
    const m = kreuz(p, w);
    lagen[t] = { ort: m(0, l / 2 + 16 * h.weit), w };
    p = m(0, l + 24 * h.weit);
    w += h.schw * 0.6 - h.bw * 0.2;
  }
  for (const [n, t] of TEILE.entries()) {
    lagen[t] = wog(t, lagen[t], n);
    if (h.los > 0) lagen[t] = stuerze(lagen[t], n, h.los, liegehoehe(STEINE[t]), HAUFEN);
  }
  return { h, lagen, brust: B, kopf: an('schaedel'), an, splitter: ring(h, lagen) };
}

/** Wurfsplitter: liegt quer über der Hand und fliegt in seiner Spitzenrichtung davon. */
export function wurfsplitter(g: Titan): Lage {
  const { h } = g, [x, y] = g.an('handN')(0, 70), a = (h.ww * Math.PI) / 180;
  return { ort: [x + Math.cos(a) * (60 + h.flug), y + Math.sin(a) * (60 + h.flug)], w: h.ww - 90, gier: h.phase * 360 + h.flug * 0.4, s: h.wurf };
}

/** Splitterring: Er kreist flach um den Zapfen; beim Wurf sammeln sich die Splitter über der Hand. */
function ring(h: Haltung, lagen: Titan['lagen']): Titan['splitter'] {
  const mitte = zwischen(lagen.zapfen1.ort, lagen.zapfen2.ort, 0.35), griff = kreuz(lagen.handN.ort, lagen.handN.w)(0, 40);
  return Array.from({ length: SPLITTER }, (_v, i) => {
    const a = (i / SPLITTER + h.rdreh) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), r = h.ring, u = klemme(h.sam * 1.5 - (i / SPLITTER) * 0.5);
    const kreis: P2 = [mitte[0] + c * 440 * r, mitte[1] + 96 + s * 92 * r - h.rhoch + 14 * Math.sin(a * 2)], l: Lage & { z: number } = { ort: zwischen(kreis, griff, u * u * (3 - 2 * u)), w: c * 24 + 180, gier: (a * 180) / Math.PI, nick: 0, s: mix(0.86 + 0.2 * s, 0.4, u) * h.rk, z: s };
    return h.los > 0 ? { ...stuerze(l, i + 31, h.los, 30, HAUFEN), z: s, s: l.s } : l;
  });
}
