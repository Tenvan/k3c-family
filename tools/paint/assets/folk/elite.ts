// Elite: eine halbe Kopflänge größer, polierter Stahl mit Goldrand, Federbusch und Umhang mit Goldsaum. Bewegungen wie Krieger und Bogenschütze.
import { hex, type RGB } from '../../core';
import { schuetzenstueck, schuetzenzeichner } from './archer';
import { brustplatte, haube, helm, schulterplatte, ZIER } from './armor';
import { LEDER, type Paar } from './cloth';
import { ELITE } from './figure';
import { type Ausruestung, kettenstoff, kriegerstueck, kriegszeichner } from './warrior';

const BLANK: Paar = [hex('#c6d0d8'), hex('#66727f')];
const WEINROT: Paar = [hex('#a83a42'), hex('#4c1820')];
const TANNE: Paar = [hex('#2f7a4c'), hex('#153626')];
const SCHIENEN = { hose: kettenstoff, stiefel: hex('#8b96a1'), stulpe: ZIER, schaft: 0.5, glanz: 0.55 };
const platten = { stahl: BLANK, rand: ZIER };

export const ELITERUESTUNG: Ausruestung = {
  rock: WEINROT, saum: ZIER, zier: ZIER, bein: SCHIENEN, platten,
  schild: { feld: [WEINROT[0], hex('#e2d3a8')], rand: [hex('#e0b558'), hex('#8a6428')], buckel: hex('#f0cf7c'), krone: ZIER },
  helm: { stahl: BLANK, band: ZIER, busch: WEINROT },
  umhang: { stoff: WEINROT, saum: ZIER, bis: 850, breit: 128, seed: 9 },
};
export const eliteKrieger = kriegerstueck('truppen/elite-krieger', ELITE, kriegszeichner(ELITERUESTUNG), [-104, -152, 90, 18], [-118, -186, 126, 18]);

const FEDERN: [RGB, RGB] = [hex('#e6dcc2'), hex('#2f7a4c')];
const schuetzenZeichner = schuetzenzeichner({
  wams: [hex('#2c5f42'), hex('#152c22')], bein: SCHIENEN, federn: FEDERN, beschlag: ZIER,
  umhang: { stoff: TANNE, saum: ZIER, bis: 840, breit: 122, seed: 7 },
  nah: { oben: kettenstoff, unten: [hex('#aab5bf'), hex('#59636f')], bund: ZIER, hand: LEDER, glanz: 0.4 },
  fern: { oben: kettenstoff, unten: [hex('#87929d'), hex('#454d58')], glanz: 0.3 },
  bogen: { holz: [hex('#7a3f2c'), hex('#3a1d18')], griff: ZIER, spitzen: ZIER, schwung: 26 },
  brust: (b, g) => brustplatte(b, g, BLANK, ZIER),
  kopf: (b, g) => {
    haube(b, g);
    helm(b, g.kopf, { stahl: BLANK, band: ZIER, busch: TANNE, weh: g.h.weh });
  },
  schulter: (b, l) => schulterplatte(b, l, BLANK, ZIER),
});
export const eliteSchuetze = schuetzenstueck('truppen/elite-bogenschuetze', ELITE, schuetzenZeichner, 22, [-96, -152, 92, 18], [-94, -164, 104, 18]);
