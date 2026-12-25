// Bogenschütze wie im Vorbild: grüne Kapuze mit Schulterkragen und Umhang, braunes Wams, Köcher, Langbogen.
import { type Blatt, hex, kurve, type RGB, type Stueck } from '../../core';
import { bogen, bummelt, eilt, koecher, LANGBOGEN, pfeil, pfeilkreuz, pfeilspitze, rennt, ruht, schiesst, schuetzenarme, type Bogenart } from './archery';
import { umhang, type Umhang } from './cape';
import { falten, GOLD, type Paar, riemen, stoff } from './cloth';
import { bewegung, gangart, jeUnit, MENSCH, type Feld, type Zeichner } from './figure';
import type { Schrittmass } from './gait';
import { gesicht, kapuze, kragen } from './head';
import { arm, bein, hand, type Aermel, type Beinkleid } from './limbs';
import { F, G, strecke, type Armlage, type Gerippe, type Haltung } from './pose';

export interface Schuetzenkleid {
  wams: Paar; schnalle?: RGB; umhang: Umhang; bein: Beinkleid; nah: Aermel; fern: Aermel; bogen: Bogenart; federn: [RGB, RGB]; beschlag?: RGB;
  /** Harnisch über dem Wams. */
  brust?: (b: Blatt, g: Gerippe) => void;
  /** Kopf samt Kapuze oder Helm und Kragen. */
  kopf: (b: Blatt, g: Gerippe) => void;
  /** Auflage der nahen Schulter über dem Arm. */
  schulter?: (b: Blatt, l: Armlage) => void;
}

/** Wams mit kurzem Schoß, Gürtel mit Schnalle, Riemen des Köchers. */
export function wams(b: Blatt, g: Gerippe, p: Paar, schnalle = GOLD): void {
  const S = g.schoss, o = g.rumpf(430, 480);
  b.form(kurve(F([[372, 250], [470, 246], [520, 318], [518, 430], [516, 526], [530, 600], [550, 680], [470, 704], [380, 700], [312, 678], [326, 600], [340, 526], [338, 410], [344, 300]], S)), { f: stoff(p, 50, 5, o), rund: 62, win: 1.5 });
  falten(b, [[[400, 545, 8], [362, 690, 14]], [[430, 545, 8], [420, 700, 12]], [[460, 545, 8], [478, 698, 16]], [[490, 542, 8], [524, 670, 10]]], S, 0.8, 12);
  riemen(b, [[352, 262, 9], [430, 380, 10], [510, 498, 9]], g.rumpf, hex('#2a1c17'));
  riemen(b, [[336, 522, 14], [430, 538, 14], [518, 518, 14]], S, hex('#2a1c17'));
  b.strich(G([[446, 537, 13], [464, 535, 13]], S), schnalle, { glanz: 1 });
}

export const schuetzenzeichner = (o: Schuetzenkleid): Zeichner => (b, g) => {
  const { nah, fern } = schuetzenarme(g), h = g.h, vorn = h.no > 60 || h.pfeil > 0.5, greift = () => {
    if (h.pfeil > 0.5) pfeil(b, pfeilkreuz(g, nah.hand), o.federn[0]);
    arm(b, nah, o.nah, 1, 4);
  };
  koecher(b, g, o.federn, o.beschlag);
  bein(b, g.fernBein, o.bein, 0.55, 12);
  bein(b, g.nahBein, o.bein, 1, 16);
  wams(b, g, o.wams, o.schnalle);
  o.brust?.(b, g);
  umhang(b, g, o.umhang);
  arm(b, fern, o.fern, 0.75, 3, 'keine', 0.3);
  bogen(b, h, o.bogen);
  hand(b, fern.hand, strecke(fern.ellbogen, fern.hand), 0.9, 'faust');
  if (!vorn) greift();
  o.kopf(b, g);
  if (vorn) greift();
  o.schulter?.(b, nah);
};

const GRUEN: Paar = [hex('#4f6a46'), hex('#26332c')];
const WAMS: Paar = [hex('#6a4a36'), hex('#33231d')];
const zeichne = schuetzenzeichner({
  wams: WAMS, umhang: { stoff: GRUEN }, bogen: LANGBOGEN, federn: [hex('#a5483a'), hex('#d8cdb6')],
  bein: { hose: [hex('#5d4c3c'), hex('#352a25')], stiefel: hex('#3a261c'), stulpe: hex('#6b4a30'), schaft: 0.4 },
  nah: { oben: WAMS, unten: [hex('#5a3b28'), hex('#2f1f17')], bund: hex('#8a6038') },
  fern: { oben: [hex('#57402f'), hex('#2b1e19')], unten: [hex('#4a3122'), hex('#271a14')] },
  kopf: (b, g) => {
    gesicht(b, g.kopf, { bart: 0.5 });
    kapuze(b, g.kopf, GRUEN, -g.h.weh * 0.8);
    kragen(b, g.rumpf, GRUEN);
  },
});

/** Kämpfer sind mit 3,5 Units je Sekunde unterwegs; langsamer gehen sie nur, wenn der Trupp einem gemächlichen König folgt. */
const TEMPO = 3.5;
type Schritt = (t: number, m: Schrittmass) => Haltung;
/** Die drei Gangarten eines Kämpfers der Größe `faktor`. */
export function kampfgang(faktor: number, zeichne: Zeichner, feld: Feld, [gehen, eilen, rennen]: [Schritt, Schritt, Schritt]): Stueck['bewegungen'] {
  const e = jeUnit(faktor), je = (m: Schrittmass, tempo: number, s: Schritt) => gangart({ mass: m, tempo, haltung: (t) => s(t, m), zeichne, art: { faktor, feld } });
  return {
    gang: je({ weg: 1.55 * e, stand: 0.58, vorn: 176, hub: 24, ab: 48, auf: 18 }, TEMPO / 2, gehen),
    eilig: je({ weg: 2.2 * e, stand: 0.51, vorn: 206, hub: 40, ab: 58, auf: 20 }, TEMPO, eilen),
    lauf: je({ weg: 2.35 * e, stand: 0.34, vorn: 144, hub: 112, ab: 66, auf: 6, zug: 0.85 }, TEMPO, rennen),
  };
}
/** Die Bewegungen eines Schützen; `takt` = Bilder je Sekunde im Schuss. */
export function schuetzenstueck(id: string, faktor: number, malt: Zeichner, takt: number, weite: Feld, schussfeld: Feld): Stueck {
  return {
    id,
    bewegungen: {
      idle: bewegung({ frames: 20, fps: 7, haltung: ruht, zeichne: malt, art: { faktor, feld: weite } }),
      ...kampfgang(faktor, malt, weite, [bummelt, eilt, rennt]),
      angriff: bewegung({ frames: 18, fps: takt, haltung: schiesst, zeichne: malt, art: { faktor, feld: schussfeld }, merk: (g) => ({ spitze: pfeilspitze(g) }) }),
    },
  };
}

export const bogenschuetze = schuetzenstueck('truppen/bogenschuetze', MENSCH, zeichne, 20, [-78, -124, 82, 16], [-84, -146, 92, 16]);
