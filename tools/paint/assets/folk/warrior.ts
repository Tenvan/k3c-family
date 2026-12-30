// Krieger: Nasalhelm, Kettenhemd, blauer Waffenrock, Rundschild vor sich und Schwert. Ruhe, Lauf und Hieb teilt er mit dem Elite-Krieger.
import { hex, type RGB, type Stueck } from '../../core';
import { brustplatte, haube, helm, KETTE, kettenschoss, klingenspitze, schild, schulterplatte, schwert, STAHL, waffenrock, type Helm, type Schildart } from './armor';
import { kampfgang } from './archer';
import { umhang, type Umhang } from './cape';
import { geflecht, type Paar } from './cloth';
import { bewegung, MENSCH, type Feld, type Zeichner } from './figure';
import { eilig, gang, lauf, type Schrittmass, welle } from './gait';
import { stuetzen, type Stuetze } from './keys';
import { arm, bein, type Beinkleid } from './limbs';
import { griff, mitHand, STAND, type Gerippe, type Haltung, type P2 } from './pose';

export const kettenstoff = (o: P2) => geflecht(KETTE, o);
const KETTENARM = { oben: kettenstoff, hand: hex('#5c4030'), glanz: 0.2 };

/** Was einen Krieger ausmacht; Haltung und Reihenfolge der Lagen sind für alle gleich. */
export interface Ausruestung {
  rock: Paar; streif?: RGB; saum?: RGB; schild: Schildart; helm: Omit<Helm, 'weh'>; zier: RGB; bein: Beinkleid;
  umhang?: Umhang;
  /** Malt den Schild an seine Mitte; ohne Angabe der Rundschild. */
  schildform?: typeof schild;
  /** Brust- und Schulterplatten mit Zierrand. */
  platten?: { stahl: Paar; rand: RGB };
}

/** Mitte des Schilds in Weltlage: folgt der fernen Hand. */
export const schildlage = (g: Gerippe): P2 => [g.h.sx, g.h.sy];

export const kriegszeichner = (o: Ausruestung): Zeichner => (b, g) => {
  const h = g.h, m = schildlage(g), fern = griff(g.fernArm.schulter, [m[0] - 20, m[1] + 6]), klinge = () => schwert(b, g.nahArm.hand, h.wz, o.zier);
  bein(b, g.fernBein, o.bein, 0.55, 12);
  arm(b, fern, KETTENARM, 0.6, 3, 'keine');
  if (h.wz > 200) klinge();
  bein(b, g.nahBein, o.bein, 1, 16);
  kettenschoss(b, g);
  (o.schildform ?? schild)(b, m, h.sd, o.schild);
  waffenrock(b, g, o.rock, { streif: o.streif, saum: o.saum });
  if (o.platten) brustplatte(b, g, o.platten.stahl, o.platten.rand);
  if (o.umhang) umhang(b, g, o.umhang);
  haube(b, g);
  helm(b, g.kopf, { ...o.helm, weh: h.weh });
  if (h.wz <= 200) klinge();
  arm(b, g.nahArm, KETTENARM, 1, 4);
  if (o.platten) schulterplatte(b, g.nahArm, o.platten.stahl, o.platten.rand);
};

export const KRIEGERBEIN: Beinkleid = { hose: kettenstoff, stiefel: hex('#3f342e'), stulpe: hex('#7d8792'), schaft: 0.5, glanz: 0.2 };
const zeichne = kriegszeichner({
  rock: [hex('#34569c'), hex('#1b2d5c')], streif: hex('#d6c69f'), zier: hex('#b98f45'),
  schild: { feld: [hex('#34569c'), hex('#d6c69f')], rand: [hex('#9aa4ae'), hex('#4c545f')], buckel: hex('#c89a45') },
  helm: { stahl: STAHL, band: hex('#6d5a3c') },
  bein: KRIEGERBEIN,
});

const RUHE = { sx: 172, sy: -540, sd: 0.04, wz: 204 };
export const steht = (o: Partial<Haltung>): Haltung => ({ ...STAND, nx: -82, fx: 78, hy: 10, ...RUHE, ...o } as Haltung);
const HAND = (g: Gerippe): P2 => g.rumpf(376, 528);

/** Wachsamer Stand: Schild vor der Brust, Klinge aufrecht hinter der Schulter. */
export function wacht(t: number): Haltung {
  const a = welle(t, 1, 0.3), s = welle(t, 1, 0.62);
  return mitHand(steht({ hx: 3 * welle(t, 1, 0.8), hy: 11 - 2 * a, dehn: 1 + 0.007 * a, neig: 2 + 0.5 * a, kopf: 1 + 2.5 * s, heb: 2 * a, sy: -540 - 4 * a, sx: 172 + 2 * s, wz: 204 + 1.6 * s, schw: welle(t, 1, 0.45), weh: 1 + 3 * welle(t, 1, 0.5) }), HAND);
}

/** Schild vor sich, Klinge an der Schulter: `k` = Schwung der Schulter, `s` = Wucht von Schild und Klinge. */
function ruestig(h: Haltung, k: number, [s, wz, y]: [number, number, number]): Haltung {
  return mitHand({ ...h, ...RUHE, dreh: -s * k, sx: 172 + s * k, sy: -540 - 0.5 * h.hy + h.neig, sd: 0.04 + 0.003 * h.neig + 0.003 * s * k, wz: wz + 0.35 * s * k } as Haltung, (g) => g.rumpf(382 - 1.8 * s * k, y - 0.6 * s * k));
}
/** Schwerer, breiter Schritt in Rüstung. */
export const schreitet = (t: number, m: Schrittmass): Haltung => ruestig(gang(t, m, { tief: 12, wippe: 6, neig: 3 }), welle(t, 1, 0.04), [7, 208, 522]);
/** Marsch zum Posten. */
export const marschiert = (t: number, m: Schrittmass): Haltung => ruestig(eilig(t, m, { tief: 22, neig: 9, weh: -12 + 5 * welle(t, 2, 0.4) }), welle(t, 1, 0.03), [10, 215, 516]);
/** Sturmlauf hinter dem Schild. */
export const stuermt = (t: number, m: Schrittmass): Haltung => ruestig(lauf(t, m, { tief: 14, neig: 17, weh: -20 + 6 * welle(t, 2, 0.5) }), welle(t, 1, 0.02), [13, 224, 506]);

/** Zeitpunkt des Treffers im Hieb. */
export const TREFFER = 7 / 16;
const RUHEBILD = mitHand(steht({ weh: 1 }), HAND);
const HIEB: Stuetze[] = [
  [0, RUHEBILD],
  [0.2, mitHand(steht({ nx: -100, fx: 84, hx: -26, hy: 20, neig: -8, rund: -4, kopf: 2, dreh: -30, heb: 12, sx: 186, sy: -590, wz: 246, weh: 6 }), [-92, -806])],
  [0.31, mitHand(steht({ nx: -104, fx: 92, fy: -58, fd: -8, hx: -28, hy: 18, neig: -10, rund: -5, kopf: 2, dreh: -34, heb: 14, sx: 190, sy: -596, wz: 256, weh: 3 }), [-98, -810]), 'aus'],
  [0.375, mitHand(steht({ nx: -112, fx: 150, fy: -56, hx: 26, hy: 30, neig: 8, rund: 4, kopf: 6, dreh: 4, heb: 10, sx: 150, sy: -560, wz: 172, nd: 12, ny: -58, weh: -14 }), [84, -790]), 'wucht'],
  [TREFFER, mitHand(steht({ nx: -116, fx: 172, hx: 58, hy: 58, neig: 22, rund: 10, kopf: 12, dreh: 30, sx: 120, sy: -500, sd: -0.1, wz: 88, nd: 26, ny: -74, weh: -22, schw: -10 }), [260, -590]), 'gerade'],
  [0.52, mitHand(steht({ nx: -114, fx: 172, hx: 64, hy: 66, neig: 27, rund: 12, kopf: 14, dreh: 34, sx: 112, sy: -490, sd: -0.14, wz: 34, nd: 30, ny: -78, weh: -8, schw: 6 }), [196, -430]), 'aus'],
  [0.63, mitHand(steht({ nx: -112, fx: 170, hx: 58, hy: 60, neig: 24, rund: 10, kopf: 12, dreh: 28, sx: 118, sy: -500, sd: -0.1, wz: 28, nd: 26, ny: -72, weh: 4 }), [180, -424])],
  [0.8, mitHand(steht({ nx: -96, fx: 110, fy: -60, fd: -6, hx: 14, hy: 22, neig: 8, kopf: 5, dreh: 0, sx: 156, sy: -532, wz: 128, weh: 3 }), [70, -520])],
  [1, RUHEBILD],
];
export const schlaegt = (t: number): Haltung => stuetzen(HIEB, t);

/** Die Bewegungen eines Kriegers; ein Hieb dauert 0,8 s und passt damit auch in den schnelleren Takt der Elite. */
export function kriegerstueck(id: string, faktor: number, malt: Zeichner, weite: Feld, hiebfeld: Feld): Stueck {
  return {
    id,
    bewegungen: {
      idle: bewegung({ frames: 20, fps: 7, haltung: wacht, zeichne: malt, art: { faktor, feld: weite } }),
      ...kampfgang(faktor, malt, weite, [schreitet, marschiert, stuermt]),
      angriff: bewegung({ frames: 16, fps: 20, haltung: schlaegt, zeichne: malt, art: { faktor, feld: hiebfeld }, merk: (g) => ({ spitze: klingenspitze(g.nahArm.hand, g.h.wz) }) }),
    },
  };
}

export const krieger = kriegerstueck('truppen/krieger', MENSCH, zeichne, [-86, -126, 80, 16], [-104, -168, 112, 16]);
