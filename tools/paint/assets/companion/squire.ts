// Begleiter der Spieler 3 und 4 (B-1333): Knappe zu Fuß, ohne Krone. Barett mit weißer Feder, helles Wams, langer Umhang; Umhang, Barett und Schärpe sind im
// Blau des Königs gemalt und bekommen ihre Farbe im Spiel über die Maske (king/mask.ts). Skelett und Glieder teilt er mit dem Volk.
import { type Blatt, type Ebenen, glied, hex, kurve, M, type Gl } from '../../core';
import { bogen, pfeil, pfeilkreuz, schuetzenarme, type Bogenart } from '../folk/archery';
import { umhang } from '../folk/cape';
import { falten, GOLD, HOLZ_D, LEDER, type Paar, riemen, stoff } from '../folk/cloth';
import { schwert } from '../folk/armor';
import { bild, type Feld, type Lagenblatt } from '../folk/figure';
import { gesicht, haar } from '../folk/head';
import { arm, bein, hand } from '../folk/limbs';
import { F, G, griff, strecke, type Gerippe, type Haltung } from '../folk/pose';
import { hammer, pflock } from '../folk/workTools';
import { PFLOCK } from '../folk/work';
import { MASKE, mitMaske } from '../king/mask';
import { STOFFE } from '../king/measures';

/** Etwas größer als das Volk (0,60 M), kleiner als der König im Sattel. */
export const GROSS = (0.66 * M) / 960;

const HELL: Paar = [hex('#e2d5b8'), hex('#8f7f66')];
const HELL_D: Paar = [hex('#a89a80'), hex('#62563f')];
const HOSE: Paar = [hex('#5a463a'), hex('#2f2623')];
const LOCKEN = hex('#a8662c');
const FEDER: Paar = [hex('#fbf6ea'), hex('#b9b1a2')];
const BEIN = { hose: HOSE, stiefel: hex('#5b3621'), stulpe: hex('#a8743f'), schaft: 0.3 };
const NAH = { oben: HELL, unten: [hex('#74482c'), hex('#3a2318')] as Paar, bund: GOLD };
const FERN = { oben: HELL_D, unten: [hex('#543420'), hex('#2a1912')] as Paar, bund: hex('#9a7434') };
const BOGEN: Bogenart = { holz: [hex('#b9793a'), HOLZ_D], griff: LEDER, schwung: 26 };

export type Geraet = 'keins' | 'schwert' | 'bogen' | 'hammer' | 'segen';

/** Malt den Teil als Stoff in Spielerfarbe. */
function tuch(b: Lagenblatt, male: () => void): void {
  b.zusatz = true;
  male();
  b.zusatz = false;
}

/** Wams bis zur Hüfte mit Knopfleiste; darüber die Schärpe von der Schulter zum Gürtel. */
function wams(b: Lagenblatt, g: Gerippe): void {
  const S = g.schoss, o = g.rumpf(430, 480);
  b.form(kurve(F([[372, 250], [470, 246], [522, 318], [520, 430], [516, 526], [532, 600], [548, 664], [470, 688], [380, 684], [312, 662], [326, 600], [340, 526], [336, 410], [342, 300]], S)), { f: stoff(HELL, 56, 5, o), rund: 64, win: 1.5 });
  falten(b, [[[400, 548, 8], [364, 676, 13]], [[432, 548, 8], [424, 684, 11]], [[464, 548, 8], [482, 680, 14]], [[494, 330, 9], [476, 470, 11]]], S, 0.7, 12);
  tuch(b, () => b.form(glied(G([[372, 262, 26], [440, 366, 31], [512, 500, 27]], g.rumpf)), { f: stoff(STOFFE.umhang, 24, 8, o), rund: 18, ao: 0.4, win: 1 }));
  riemen(b, [[336, 524, 15], [430, 540, 15], [518, 520, 15]], S, LEDER);
  b.strich(G([[444, 539, 14], [466, 537, 14]], S), GOLD, { glanz: 1 });
}

/** Schwertscheide an der Hüfte, solange die Klinge steckt. */
function scheide(b: Blatt, g: Gerippe, voll: boolean): void {
  const S = g.schoss;
  b.form(glied(G([[372, 540, 17], [318, 660, 15], [262, 776, 9]], S)), { f: hex('#4a2a1c'), rund: 10, ao: 0.4, win: 2 });
  b.strich(G([[272, 754, 10], [262, 778, 8]], S), GOLD, { glanz: 0.9 });
  if (!voll) return;
  b.strich(G([[346, 520, 7], [410, 548, 7]], S), GOLD, { glanz: 0.9 }).strich(G([[384, 530, 9], [404, 486, 9]], S), LEDER).strich(G([[405, 478, 11], [408, 474, 11]], S), GOLD, { glanz: 1 });
}

/** Barett mit Goldreif, die Feder fällt nach hinten und weht. */
function kopf(b: Lagenblatt, g: Gerippe): void {
  const K = g.kopf, m = K(440, 80), w = -g.h.weh;
  gesicht(b, K, { bart: 0, haar: LOCKEN });
  haar(b, K, LOCKEN, 14);
  tuch(b, () => {
    b.form(kurve(F([[378, 110], [330, 116 - w * 0.4], [306, 82 - w * 0.6], [338, 34 - w * 0.4], [420, 12], [494, 30], [530, 74], [522, 104], [446, 108]], K)), { f: stoff(STOFFE.umhang, 34, 6, m), rund: 34, ao: 0.5, win: 0.3 });
    b.wulst(glied(G([[342, 96, 8], [380, 66, 11], [440, 50, 9]], K)), 0.6, 12, 0.12).wulst(glied(G([[380, 98, 7], [440, 82, 9], [506, 80, 7]], K)), -0.6, 10, -0.2);
  });
  b.strich(G([[374, 114, 10], [446, 112, 11], [526, 100, 10]], K), GOLD, { rund: 9, ao: 0.4, aoR: 6, glanz: 0.8 });
  const kiel: Gl[] = [[484, 66, 7], [420, 0 - w * 0.3, 25], [328, -30 - w * 1.1, 31], [236 - w * 0.3, 14 - w * 2, 22], [196 - w * 0.4, 66 - w * 2.4, 5]];
  b.form(glied(G(kiel, K)), { f: stoff(FEDER, 30, 11, K(330, 0)), rund: 16, ao: 0.5, win: 2.9 });
  b.strich(G(kiel.map(([x, y]): Gl => [x, y, 3]), K), hex('#c9b893'));
}

/** Umhang über dem Rücken bis unter die Knie; die Schließe hält ihn an der nahen Schulter. */
function mantel(b: Lagenblatt, g: Gerippe): void {
  tuch(b, () => umhang(b, g, { stoff: STOFFE.umhang, bis: 838, breit: 172, seed: 3 }));
  b.strich(G([[392, 262, 9], [396, 262, 9]], g.rumpf), GOLD, { glanz: 1 });
}

/** Der ferne Arm: hält den Pflock, segnet mit, spannt den Bogen oder schwingt frei. */
function fernerArm(o: Geraet, g: Gerippe, bogenarm: Gerippe['fernArm']): Gerippe['fernArm'] {
  if (o === 'hammer') return griff(g.fernArm.schulter, [PFLOCK[0] - 16, -PFLOCK[1] * 0.55]);
  return o === 'segen' ? griff(g.fernArm.schulter, [g.h.fsx, g.h.fsy]) : bogenarm;
}

export const zeichner = (o: Geraet) => (b: Lagenblatt, g: Gerippe): void => {
  const h = g.h, mitBogen = o === 'bogen', lage = mitBogen ? schuetzenarme(g) : { nah: g.nahArm, fern: g.fernArm };
  const fern = fernerArm(o, g, lage.fern);
  const blank = o === 'schwert', klinge = () => schwert(b, g.nahArm.hand, h.wz, GOLD), hinten = h.wz > 200;
  bein(b, g.fernBein, BEIN, 0.55, 12);
  if (o === 'hammer') pflock(b, PFLOCK, h.tief);
  if (!mitBogen) arm(b, fern, FERN, 0.65, 3, o === 'segen' ? 'offen' : 'faust');
  if (blank && hinten) klinge();
  bein(b, g.nahBein, BEIN, 1, 16);
  wams(b, g);
  scheide(b, g, !blank);
  mantel(b, g);
  if (mitBogen) {
    arm(b, fern, FERN, 0.75, 3, 'keine', 0.3);
    bogen(b, h, BOGEN);
    hand(b, fern.hand, strecke(fern.ellbogen, fern.hand), 0.9, 'faust');
  }
  kopf(b, g);
  if (blank && !hinten) klinge();
  if (o === 'hammer') hammer(b, g.nahArm.hand, h.wz, { eisen: true });
  if (mitBogen && h.pfeil > 0.5) pfeil(b, pfeilkreuz(g, lage.nah.hand), FEDER[0]);
  arm(b, lage.nah, NAH, 1, 4, o === 'segen' ? 'offen' : 'faust');
};

/** Bild einer Haltung; die Normalen tragen die Maske für Umhang, Barett und Schärpe. */
export function gemalt(h: Haltung, o: Geraet, feld: Feld): Ebenen {
  const art = { faktor: GROSS, feld }, e = bild(h, zeichner(o), art), nur = bild(h, zeichner(o), { ...art, nurZusatz: true });
  if (!e.normal || !nur.normal) throw new Error('Begleiter ohne Normalen');
  const maske = nur.normal;
  for (let i = 0; i < maske.d.length; i += 4) maske.d[i] = maske.d[i + 3] * MASKE.umhang;
  return { ...e, normal: mitMaske(e.normal, maske) };
}

