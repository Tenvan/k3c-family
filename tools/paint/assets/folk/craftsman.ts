// Handwerker: blaugraues Hemd mit gekrempelten Ärmeln, helle Lederschürze, Filzkappe, Vollbart. Das Werkzeug folgt der Arbeit (B-1463): Hammer beim Bauen und
// ohne Auftrag, Axt beim Fällen; unterwegs zum Baum ersetzt die Spielart `@axt` das Bild mit dem Hammer. Baut und hackt mit derselben Bewegung wie der Bauer.
import { type Blatt, glied, hex, kurve, mix3, type Stueck } from '../../core';
import { EISEN, falten, HAAR, HAUT, HAUT_D, HOLZ, LEDER, type Paar, riemen, stoff } from './cloth';
import { bewegung, gangart, MENSCH, type Feld, type Lagenblatt, type Zeichner } from './figure';
import { eilig, gang, lauf, type Schrittmass, welle } from './gait';
import { gesicht, haar } from './head';
import { arm, bein, hand } from './limbs';
import { kraxe, kraxengurt } from './loads';
import { F, G, griff, mitHand, plus, STAND, strecke, type Gerippe, type Haltung, type P2 } from './pose';
import { EILIG, GANG, LAUF, TEMPO } from './peasant';
import { hacken, haemmern, PFLOCK } from './work';
import { axt, hammer, pflock, stielkreuz } from './workTools';

const HEMD: Paar = [hex('#6f8796'), hex('#37454f')];
const SCHUERZE: Paar = [hex('#a8713f'), hex('#5a3823')];
const HOSE: Paar = [hex('#4d4a4c'), hex('#2b2a2e')];
const KAPPE: Paar = [hex('#565c66'), hex('#292c33')];
const BART = mix3(HAAR, hex('#7a4526'), 0.6);
const KLEID = { hose: HOSE, stiefel: hex('#3c2a20'), dick: 1.06 };
const NACKT: Paar = [HAUT, HAUT_D];
const AERMEL = { oben: HEMD, unten: NACKT, bund: hex('#9db0ba'), dick: 1.12 };
const FERN = { oben: [hex('#51636f'), hex('#2d3942')] as Paar, unten: [HAUT_D, mix3(HAUT_D, [0, 0, 0], 0.35)] as Paar, bund: hex('#74858f'), dick: 1.08 };

/** Hemd mit kräftigem Bauch, darüber die Schürze vom Latz bis unter die Knie. */
function hemd(b: Blatt, g: Gerippe): void {
  const S = g.schoss, o = g.rumpf(430, 480);
  b.form(kurve(F([[366, 254], [472, 248], [530, 318], [540, 430], [536, 530], [536, 610], [530, 662], [430, 676], [326, 664], [318, 600], [326, 524], [326, 410], [334, 304]], S)), { f: stoff(HEMD, 60, 5, o), rund: 72, win: 1.5 });
  falten(b, [[[366, 330, 13], [380, 490, 13]], [[356, 548, 8], [340, 656, 13]], [[390, 556, 8], [384, 664, 12]]], S, 0.8, 13);
}

function schuerze(b: Blatt, g: Gerippe): void {
  const S = g.schoss, o = g.rumpf(480, 500);
  b.strich(G([[404, 250, 9], [440, 320, 10], [462, 356, 9]], g.rumpf), LEDER, { ao: 0.35, aoR: 6 });
  b.form(kurve(F([[446, 346, 1], [532, 338, 1], [544, 430], [542, 530], [560, 640], [576, 806, 1], [500, 826], [424, 806, 1], [410, 640], [424, 530], [440, 430]], S)), { f: stoff(SCHUERZE, 70, 14, o), rund: 40, ao: 0.5, win: 1.5, glanz: 0.25 });
  falten(b, [[[446, 550, 7], [440, 800, 13]], [[490, 556, 7], [496, 812, 13]], [[526, 550, 6], [552, 800, 10]]], S, 0.7, 12);
  riemen(b, [[326, 528, 12], [430, 544, 13], [540, 524, 12]], S, hex('#3a241a'));
  // Tasche mit Meißel und Zollstock
  b.strich(G([[466, 560, 6], [462, 610, 6]], S), EISEN, { glanz: 0.8 }).strich(G([[490, 556, 7], [488, 610, 7]], S), HOLZ);
  b.form(kurve(F([[440, 594, 1], [524, 590, 1], [530, 664], [442, 670]], S)), { f: stoff([hex('#8d5c33'), hex('#4b2e1d')], 30, 4, o), rund: 14, ao: 0.4 });
}

function kopf(b: Blatt, g: Gerippe): void {
  const K = g.kopf, m = K(440, 80);
  gesicht(b, K, { bart: 1, haar: BART });
  haar(b, K, BART);
  b.form(kurve(F([[508, 236], [500, 300], [468, 330, 1], [446, 286], [440, 226], [470, 236]], K)), { f: stoff([mix3(BART, [1, 0.8, 0.6], 0.14), mix3(BART, [0, 0, 0], 0.4)], 14, 5, m), rund: 18, ao: 0.35, win: 1.5 });
  // Filzmütze, deren Spitze nach hinten fällt
  const z = -g.h.weh * 0.7;
  b.form(kurve(F([[384, 116], [368, 150 - z * 0.5], [340, 186 - z, 1], [326, 138 - z * 0.7], [346, 78 - z * 0.3], [394, 32], [450, 20], [498, 46], [516, 100], [446, 112]], K)), { f: stoff(KAPPE, 34, 6, m), rund: 30, ao: 0.5, win: 0.4 });
  b.wulst(glied(G([[350, 150 - z * 0.6, 7], [366, 108, 9], [388, 92, 7]], K)), -0.6, 10, -0.18);
  b.strich(G([[378, 112, 13], [446, 111, 14], [518, 98, 13]], K), mix3(KAPPE[0], hex('#d8b48a'), 0.18), { rund: 10, ao: 0.4, aoR: 6 });
}

/** Malt den Teil nur für die Last; im Grundbild fehlt er ganz. */
function zusatz(b: Lagenblatt, last: boolean, male: () => void): void {
  if (!last) return;
  b.zusatz = true;
  male();
  b.zusatz = false;
}

/** Nahes Bein bis Kopf; die Kraxe hängt hinter dem Hemd, ihr Gurt liegt darüber. */
function koerper(b: Lagenblatt, g: Gerippe, last = false): void {
  zusatz(b, last, () => kraxe(b, g));
  bein(b, g.nahBein, KLEID, 1, 16);
  hemd(b, g);
  schuerze(b, g);
  zusatz(b, last, () => kraxengurt(b, g.rumpf));
  kopf(b, g);
}

type Geraet = 'hammer' | 'axt';
/** Werkzeug in der nahen Faust; die Axt ist kurz gefasst, damit sie wie der Hammer vor den Bauch passt. */
function geraet(b: Blatt, g: Gerippe, art: Geraet): void {
  if (art === 'axt') axt(b, g.nahArm.hand, g.h.wz, { lang: 214, unten: 128 });
  else hammer(b, g.nahArm.hand, g.h.wz, { eisen: true });
}

/** Unterwegs mit dem Werkzeug in der Faust. */
const traegt = (last: boolean, art: Geraet = 'hammer'): Zeichner => (b, g) => {
  bein(b, g.fernBein, KLEID, 0.5, 12);
  arm(b, g.fernArm, FERN, 0.62, 3);
  koerper(b, g, last);
  geraet(b, g, art);
  arm(b, g.nahArm, AERMEL, 1, 4);
};

/** Steht und klopft den Hammerkopf in die offene ferne Hand. */
const wartet = (last: boolean): Zeichner => (b, g) => {
  const fern = griff(g.fernArm.schulter, [g.h.lx, g.h.ly]);
  bein(b, g.fernBein, KLEID, 0.5, 12);
  arm(b, fern, FERN, 0.66, 3, 'keine');
  koerper(b, g, last);
  hand(b, fern.hand, strecke(fern.ellbogen, fern.hand) + 0.3, 0.8, 'offen');
  geraet(b, g, 'hammer');
  arm(b, g.nahArm, AERMEL, 1, 4);
};

const haemmert: Zeichner = (b, g) => {
  const fern = griff(g.fernArm.schulter, [PFLOCK[0] - 16, -PFLOCK[1] * 0.55]);
  bein(b, g.fernBein, KLEID, 0.5, 12);
  pflock(b, PFLOCK, g.h.tief);
  arm(b, fern, FERN, 0.66, 3);
  koerper(b, g);
  hammer(b, g.nahArm.hand, g.h.wz, { eisen: true });
  arm(b, g.nahArm, AERMEL, 1, 4);
};

/** Fällt beidhändig: Die ferne Hand greift das Stielende. */
const hackt: Zeichner = (b, g) => {
  const { nahArm: n, h } = g, A = stielkreuz(n.hand, h.wz), fern = griff(g.fernArm.schulter, A(0, h.ende)), schlag = () => axt(b, n.hand, h.wz, { lang: h.lang, unten: h.ende + 26 });
  bein(b, g.fernBein, KLEID, 0.5, 12);
  arm(b, fern, FERN, 0.62, 3, 'keine');
  if (h.wz > 200) schlag();
  koerper(b, g);
  if (h.wz <= 200) schlag();
  hand(b, fern.hand, strecke(fern.ellbogen, fern.hand), 0.75, 'faust');
  arm(b, n, AERMEL, 1, 4);
};

const BREIT = { nx: -66, fx: 62 };
const HANDFLAECHE: P2 = [196, -500];
/** Zwei Klopfer je Umlauf: hebt den Hammer langsam, lässt ihn in die Hand fallen. */
export function ruht(t: number): Haltung {
  const a = welle(t, 1, 0.3), u = (t * 2) % 1, hoch = u < 0.62 ? Math.sin((u / 0.62) * Math.PI) ** 1.5 : 0, stoss = u > 0.62 && u < 0.8 ? Math.sin(((u - 0.62) / 0.18) * Math.PI) : 0;
  const h = { ...STAND, ...BREIT, hy: 5 - 2 * a, dehn: 1 + 0.008 * a, neig: 1 + 0.5 * a, kopf: 5 + 3 * welle(t, 1, 0.62), heb: 2 * a, hx: 4 * welle(t, 1, 0.8), wz: 100 + 44 * hoch, lx: HANDFLAECHE[0], ly: HANDFLAECHE[1] + 34 + 9 * stoss, schw: welle(t, 1, 0.45) } as Haltung;
  return mitHand(h, plus(HANDFLAECHE, [-206, 44 - 14 * hoch + 4 * stoss]));
}

/** Breiter, etwas schwerer Schritt; der Hammer liegt quer vor dem Bauch wie im Stand und wippt mit der Schulter. */
export function bummelt(t: number): Haltung {
  const k = welle(t, 1, 0.08);
  return mitHand({ ...gang(t, GANG, { tief: 11, wippe: 6, arme: 15, beuge: 24 }), wz: 88 - 9 * k }, (g) => g.rumpf(436 - 30 * k, 548 - 5 * Math.abs(k)));
}
/** Zieht los: Die Hand mit dem Hammer schwingt knapp vor dem Gürtel. */
function eilt(t: number): Haltung {
  const k = welle(t, 1, 0.03);
  return mitHand({ ...eilig(t, EILIG, { neig: 9 }), wz: 98 - 18 * k, dreh: -12 * k }, (g) => g.rumpf(446 - 62 * k, 530 - 14 * Math.abs(k)));
}
function rennt(t: number): Haltung {
  const k = welle(t, 1, 0.02);
  return mitHand({ ...lauf(t, LAUF, { neig: 16 }), wz: 110 - 28 * k, dreh: -14 * k }, (g) => g.rumpf(454 - 84 * k, 508 - 30 * Math.abs(k)));
}

const WEITE: Feld = [-76, -124, 80, 16];
const art = (feld: Feld, nurZusatz = false) => ({ faktor: MENSCH, feld, nurZusatz });
const steht = (last: boolean) => bewegung({ frames: 24, fps: 9, haltung: ruht, zeichne: wartet(last), art: art(WEITE, last) });
const gangarten = (plus: string, last: boolean, geraet?: Geraet) => {
  const je = (mass: Schrittmass, tempo: number, haltung: (t: number) => Haltung) => gangart({ mass, tempo, haltung, zeichne: traegt(last, geraet), art: art(WEITE, last) });
  return { [`gang${plus}`]: je(GANG, TEMPO / 2, bummelt), [`eilig${plus}`]: je(EILIG, TEMPO, eilt), [`lauf${plus}`]: je(LAUF, TEMPO, rennt) };
};
/** Mit der Axt geht er nur zum Baum; läuft er davon, gilt wieder das Bild mit dem Hammer. */
const { 'lauf@axt': _flucht, ...zumBaum } = gangarten('@axt', false, 'axt');

export const handwerker: Stueck = {
  id: 'truppen/handwerker',
  bewegungen: {
    idle: steht(false),
    'idle+last': steht(true),
    ...gangarten('', false),
    ...gangarten('+last', true),
    ...zumBaum,
    bauen: bewegung({ frames: 14, fps: 18, haltung: haemmern, zeichne: haemmert, art: art([-86, -140, 94, 16]), merk: () => ({ spitze: [PFLOCK[0], -PFLOCK[1]] }) }),
    angriff: bewegung({ frames: 18, fps: 18, haltung: hacken, zeichne: hackt, art: art([-86, -156, 104, 16]), merk: (g) => ({ spitze: stielkreuz(g.nahArm.hand, g.h.wz)(110, -g.h.lang) }) }),
  },
};
