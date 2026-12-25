// Bauer: Strohhut, rotes Halstuch, Leinenkittel mit Gürteltasche; Axt über der Schulter, Holz auf dem Rücken wie im Vorbild.
import { type Blatt, glied, hex, kurve, type Stueck } from '../../core';
import { falten, LEDER, type Paar, riemen, stoff } from './cloth';
import { bewegung, gangart, jeUnit, MENSCH, type Feld, type Lagenblatt, type Zeichner } from './figure';
import { eilig, gang, lauf, type Schrittmass, welle } from './gait';
import { gesicht, strohhut } from './head';
import { arm, bein, hand } from './limbs';
import { rueckenkreuz } from './loads';
import { F, G, griff, mitHand, STAND, strecke, type Gerippe, type Haltung } from './pose';
import { hacken, haemmern, PFLOCK } from './work';
import { axt, buendel, hammer, pflock, stielkreuz, tragegurt } from './workTools';

const LEINEN: Paar = [hex('#bfa77d'), hex('#75624a')];
const HOSE: Paar = [hex('#6a4f38'), hex('#3b2e2a')];
const TUCH: Paar = [hex('#8a4234'), hex('#45241f')];
const KLEID = { hose: HOSE, stulpe: hex('#5a3c2a') };

/** Leinenkittel mit Falten, Gürtel und Tasche. */
export function kittel(b: Blatt, g: Gerippe, p: Paar): void {
  const S = g.schoss, o = g.rumpf(430, 480);
  b.form(kurve(F([[372, 254], [470, 248], [520, 316], [522, 430], [520, 524], [540, 600], [566, 668], [546, 700], [470, 716], [380, 712], [306, 694], [292, 652], [322, 590], [334, 524], [334, 410], [340, 304]], S)), { f: stoff(p, 60, 5, o), rund: 68, win: 1.45 });
  falten(b, [[[402, 548, 8], [366, 700, 17]], [[430, 552, 8], [420, 710, 13]], [[462, 552, 8], [476, 708, 17]], [[494, 548, 6], [528, 680, 12]], [[372, 330, 13], [392, 480, 13]], [[470, 330, 9], [440, 470, 10]]], S, 0.8, 13);
  riemen(b, [[330, 530, 15], [430, 546, 15], [522, 526, 15]], S, LEDER);
  b.form(kurve(F([[352, 542], [402, 548], [408, 612], [356, 614]], S)), { f: LEDER, rund: 14 }).strich(G([[354, 566, 4], [404, 570, 4]], S), hex('#7a4f34'));
}

function halstuch(b: Blatt, g: Gerippe): void {
  const K = g.kopf, R = g.rumpf, w = -g.h.weh;
  b.form(kurve([...F([[372, 206], [338, 236 - w * 0.6], [292 - w * 0.7, 292 - w * 1.8, 1], [344, 288 - w * 0.6]], K), ...F([[396, 288]], R)]), { f: stoff(TUCH, 24, 9, K(340, 250)), rund: 14, ao: 0.4, lk: 0.85, win: 2.3 });
  b.form(kurve([...F([[404, 98], [448, 112], [456, 172], [474, 222]], K), ...F([[504, 262], [476, 296], [410, 296], [352, 276]], R), ...F([[356, 196]], K)]), { f: stoff(TUCH, 30, 5, K(420, 200)), rund: 26, ao: 0.4, win: 1.8 });
  b.wulst(glied(G([[440, 130, 8], [430, 200, 10], [450, 256, 8]], K)), 0.6, 9, 0.12);
}

function kopf(b: Blatt, g: Gerippe): void {
  gesicht(b, g.kopf, { bart: 0 });
  halstuch(b, g);
  strohhut(b, g.kopf);
}

const AERMEL = { oben: LEINEN, bund: hex('#8a7452') };
const DUNKEL_AERMEL = { oben: [hex('#8d7a5b'), hex('#5d4d3a')] as Paar };

/** Axt geschultert; mit `last` liegt das Reisigbündel auf dem Rücken. */
const traegt = (last: boolean): Zeichner => (b: Lagenblatt, g) => {
  bein(b, g.fernBein, KLEID, 0.5, 12);
  arm(b, g.fernArm, DUNKEL_AERMEL, 0.62, 3);
  if (last) {
    b.zusatz = true;
    buendel(b, rueckenkreuz(g));
    b.zusatz = false;
  }
  bein(b, g.nahBein, KLEID, 1, 16);
  kittel(b, g, LEINEN);
  if (last) {
    b.zusatz = true;
    tragegurt(b, g.rumpf);
    b.zusatz = false;
  }
  kopf(b, g);
  axt(b, g.nahArm.hand, g.h.wz, { seite: -1, lang: 330, unten: 70 });
  arm(b, g.nahArm, AERMEL, 1, 4);
};

/** Beidhändig: die ferne Hand greift das Stielende. */
const hackt: Zeichner = (b, g) => {
  const { nahArm: n, fernArm: f, h } = g, A = stielkreuz(n.hand, h.wz), fern = griff(f.schulter, A(0, h.ende));
  bein(b, g.fernBein, KLEID, 0.5, 12);
  arm(b, fern, DUNKEL_AERMEL, 0.62, 3, 'keine');
  bein(b, g.nahBein, KLEID, 1, 16);
  if (h.wz > 200) axt(b, n.hand, h.wz, { lang: h.lang, unten: h.ende + 26 });
  kittel(b, g, LEINEN);
  kopf(b, g);
  if (h.wz <= 200) axt(b, n.hand, h.wz, { lang: h.lang, unten: h.ende + 26 });
  hand(b, fern.hand, strecke(fern.ellbogen, fern.hand), 0.75, 'faust');
  arm(b, n, AERMEL, 1, 4);
};

/** Einhändig mit dem Schlegel; die ferne Hand hält den Pflock. */
const haemmert: Zeichner = (b, g) => {
  const fern = griff(g.fernArm.schulter, [PFLOCK[0] - 16, -PFLOCK[1] * 0.55]);
  bein(b, g.fernBein, KLEID, 0.5, 12);
  pflock(b, PFLOCK, g.h.tief);
  arm(b, fern, DUNKEL_AERMEL, 0.66, 3);
  bein(b, g.nahBein, KLEID, 1, 16);
  kittel(b, g, LEINEN);
  kopf(b, g);
  hammer(b, g.nahArm.hand, g.h.wz);
  arm(b, g.nahArm, AERMEL, 1, 4);
};

/** Arbeiter gehen mit 3 Units je Sekunde, ohne Aufgabe halb so schnell; gerannt wird im selben Tempo (`data/troops.json`). */
export const TEMPO = 3;
const JE_UNIT = jeUnit(MENSCH);
export const GANG: Schrittmass = { weg: 1.38 * JE_UNIT, stand: 0.6, vorn: 164, hub: 24, ab: 46, auf: 18 };
export const EILIG: Schrittmass = { weg: 2 * JE_UNIT, stand: 0.52, vorn: 196, hub: 38, ab: 56, auf: 20 };
export const LAUF: Schrittmass = { weg: 2.1 * JE_UNIT, stand: 0.35, vorn: 138, hub: 104, ab: 64, auf: 6, zug: 0.85 };
const SCHULTER = 224;
/** Die nahe Hand hält den Stiel vor der Brust; `s` = Federn der Axt, `k` = Schwung der Schulter. */
const schultert = (h: Haltung, s: number, k: number): Haltung => mitHand(h, (g) => g.rumpf(506 + 4 * k, 396 + s));

/** Bummelt: aufrecht, der freie Arm baumelt. */
const bummelt = (t: number): Haltung => schultert({ ...gang(t, GANG), dreh: -6 * welle(t, 1, 0.04), wz: SCHULTER + 1.2 * welle(t, 2, 0.36) }, 2.5 * welle(t, 2, 0.32), welle(t, 1, 0.04));
/** Hat etwas vor: weiter Schritt, der freie Arm zieht mit. */
const eilt = (t: number): Haltung => schultert({ ...eilig(t, EILIG), dreh: -8 * welle(t, 1, 0.03), wz: SCHULTER + 1.6 * welle(t, 2, 0.36) }, 4 * welle(t, 2, 0.32), welle(t, 1, 0.03));
/** Rennt um sein Leben. */
const rennt = (t: number): Haltung => schultert({ ...lauf(t, LAUF), dreh: -9 * welle(t, 1, 0.02), wz: SCHULTER + 2.4 * welle(t, 2, 0.36) }, 6 * welle(t, 2, 0.32), welle(t, 1, 0.02));

/** Ruhe: atmet, verlagert das Gewicht, schaut sich um. */
function ruht(t: number): Haltung {
  const a = welle(t, 1, 0.3), h = { ...STAND, hy: 3 - 2 * a, dehn: 1 + 0.008 * a, neig: 1 + 0.6 * a, rund: 4 - a, kopf: 2 + 3 * welle(t, 1, 0.62), heb: 2 * a, hx: 4 * welle(t, 1, 0.8), fo: 12 + 2 * a, fu: 24, weh: 3 * welle(t, 1, 0.5), schw: welle(t, 1, 0.45), wz: SCHULTER + a };
  return mitHand(h, (g) => g.rumpf(506, 396 - 3 * a));
}

const art = (feld: Feld, nurZusatz = false) => ({ faktor: MENSCH, feld, nurZusatz });
const WEITE: Feld = [-80, -126, 74, 16];

const gangarten = (plus: string, last: boolean) => {
  const je = (mass: Schrittmass, tempo: number, haltung: (t: number) => Haltung) => gangart({ mass, tempo, haltung, zeichne: traegt(last), art: art(WEITE, last) });
  return { [`gang${plus}`]: je(GANG, TEMPO / 2, bummelt), [`eilig${plus}`]: je(EILIG, TEMPO, eilt), [`lauf${plus}`]: je(LAUF, TEMPO, rennt) };
};

export const bauer: Stueck = {
  id: 'truppen/bauer',
  bewegungen: {
    idle: bewegung({ frames: 20, fps: 7, haltung: ruht, zeichne: traegt(false), art: art(WEITE) }),
    ...gangarten('', false),
    'idle+last': bewegung({ frames: 20, fps: 7, haltung: ruht, zeichne: traegt(true), art: art(WEITE, true) }),
    ...gangarten('+last', true),
    angriff: bewegung({ frames: 18, fps: 18, haltung: hacken, zeichne: hackt, art: art([-86, -156, 104, 16]), merk: (g) => ({ spitze: stielkreuz(g.nahArm.hand, g.h.wz)(110, -g.h.lang) }) }),
    bauen: bewegung({ frames: 14, fps: 18, haltung: haemmern, zeichne: haemmert, art: art([-86, -140, 94, 16]), merk: () => ({ spitze: [PFLOCK[0], -PFLOCK[1]] }) }),
  },
};
