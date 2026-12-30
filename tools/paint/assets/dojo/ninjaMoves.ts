// Bewegungen des Ninjas: Stand, drei Gangarten, Hieb aus dem Rücken, Treffer, Tod und zweimal Lauern (Hocke im Busch, Blick am Stamm vorbei).
import type { Bewegung, Stueck } from '../../core';
import { klingenspitze } from '../folk/armor';
import { kampfgang } from '../folk/archer';
import { bewegung, MENSCH, type Feld } from '../folk/figure';
import { eilig, gang, lauf, welle, type Schrittmass } from '../folk/gait';
import { stuetzen, type Stuetze } from '../folk/keys';
import { gerippe, mitHand, STAND, type Gerippe, type Haltung, type P2 } from '../folk/pose';
import { glimmen, zeichner, type Art } from './ninja';
import { rueckenkreuz } from './ninjaGear';

const WEITE: Feld = [-92, -126, 88, 16];
const RUHIG: Art = { fern: 'offen' };

/** Legt Augen und Knauf ins Glutbild einer Bewegung; `art` = Ausrüstung zur Phase. */
const glimmend = (b: Bewegung, haltung: (t: number) => Haltung, art: (t: number) => Art): Bewegung => ({ ...b, male: (i, n) => glimmen(b.male(i, n), MENSCH, gerippe(haltung(i / n)), art(i / n)) });

/** Bewegung mit fester Ausrüstung. */
const mit = (frames: number, fps: number, haltung: (t: number) => Haltung, art: Art, feld: Feld): Bewegung => glimmend(bewegung({ frames, fps, haltung, zeichne: zeichner(art), art: { faktor: MENSCH, feld } }), haltung, () => art);

const SCHAERPE = (g: Gerippe): P2 => g.rumpf(384, 560);
/** Wachsamer Stand: Knie weich, Hand an der Schärpe, der Blick wandert. */
function steht(t: number): Haltung {
  const a = welle(t, 1, 0.3), s = welle(t, 1, 0.62);
  return mitHand({ ...STAND, nx: -74, fx: 70, hx: 2 * s, hy: 17 - 2.5 * a, dehn: 1 + 0.007 * a, neig: 5 + 0.6 * a, rund: 5, kopf: 1 + 3 * s, heb: 2 * a, no: -6, nu: 24, fo: 12 + 2 * s, fu: 30, weh: -4 + 4 * welle(t, 1, 0.5), schw: welle(t, 1, 0.45), wz: 0 }, SCHAERPE);
}

/** Leiser Schritt auf weichen Knien, Hand am Riemen. */
const schleicht = (t: number, m: Schrittmass): Haltung => gang(t, m, { tief: 22, wippe: 4, neig: 9, rund: 7, kopf: -3, arme: 15, beuge: 34, weh: -8 + 4 * welle(t, 2, 0.4) });
const eilt = (t: number, m: Schrittmass): Haltung => eilig(t, m, { tief: 36, wippe: 7, neig: 18, rund: 9, kopf: -7, vor: 6, arme: 28, weh: -18 + 5 * welle(t, 2, 0.4) });
/** Huscht: tief gebückt, die nahe Hand hält die Scheide, der Oberkörper bleibt ruhig. */
const huscht = (t: number, m: Schrittmass): Haltung => mitHand(lauf(t, m, { tief: 52, wippe: 8, neig: 34, rund: 11, kopf: -13, vor: 14, arme: 40, beuge: 60, weh: -28 + 6 * welle(t, 2, 0.5), schw: -10 }), (g) => rueckenkreuz(g)(4, 200));

const GRIFF = (g: Gerippe): P2 => rueckenkreuz(g)(4, -80);
const LAUERT = mitHand({ ...STAND, nx: -120, ny: -52, nd: 8, fx: 108, hx: -8, hy: 66, neig: 14, rund: 9, kopf: -4, dreh: 8, weh: -8, wz: 128 }, [152, -520]);
const RUHE = steht(0), ZIEHT = mitHand({ ...STAND, nx: -96, fx: 84, hx: -12, hy: 34, neig: 6, rund: 4, kopf: -2, dreh: -14, heb: 8, fo: 34, fu: 48, weh: -4, wz: 200 }, GRIFF);
/** Zeitpunkt des Treffers wie beim Krieger; davor zieht er, danach steckt er das Katana weg. */
const TREFFER = 7 / 16, BLANK: P2 = [0.15, 0.9];
const HIEB: Stuetze[] = [
  [0, RUHE],
  [0.13, ZIEHT, 'aus'],
  [0.26, mitHand({ ...STAND, nx: -124, ny: -54, nd: 8, fx: 92, fy: -56, hx: -30, hy: 40, neig: -7, rund: -4, kopf: 2, dreh: -30, heb: 12, weh: 8, wz: 236 }, [-70, -850]), 'aus'],
  [0.36, mitHand({ ...STAND, nx: -150, ny: -62, nd: 16, fx: 168, fy: -58, hx: 16, hy: 66, neig: 12, rund: 5, kopf: 2, dreh: 6, heb: 8, weh: -16, wz: 168 }, [130, -800]), 'wucht'],
  [TREFFER, mitHand({ ...STAND, nx: -196, ny: -70, nd: 26, fx: 196, hx: 44, hy: 112, hd: 10, becken: 12, neig: 30, rund: 12, kopf: -6, dreh: 34, weh: -26, schw: -10, wz: 82 }, [322, -466]), 'gerade'],
  [0.53, mitHand({ ...STAND, nx: -200, ny: -74, nd: 30, fx: 196, hx: 48, hy: 118, hd: 12, becken: 12, neig: 34, rund: 13, kopf: -8, dreh: 38, weh: -10, schw: 6, wz: 38 }, [250, -330]), 'aus'],
  [0.66, mitHand({ ...STAND, nx: -196, ny: -72, nd: 28, fx: 190, hx: 42, hy: 110, hd: 10, becken: 10, neig: 30, rund: 12, kopf: -8, dreh: 32, weh: 2, wz: 34 }, [236, -330])],
  [0.82, LAUERT],
  [0.92, { ...ZIEHT, weh: 3 }],
  [1, RUHE],
];
const schlaegt = (t: number): Haltung => stuetzen(HIEB, t);

/** Hieb: Nur zwischen Ziehen und Wegstecken ist das Katana in der Hand. */
function hieb(): Bewegung {
  const art = (t: number): Art => (t >= BLANK[0] && t < BLANK[1] ? { blank: true, beide: true } : RUHIG), feld: Feld = [-108, -160, 130, 16];
  const teile = [true, false].map((blank) => bewegung({ frames: 16, fps: 20, haltung: schlaegt, zeichne: zeichner(blank ? { blank, beide: true } : RUHIG), art: { faktor: MENSCH, feld }, merk: (g) => ({ spitze: klingenspitze(g.nahArm.hand, g.h.wz) }) }));
  // Ohne Glut: Für den schnellen Hieb lohnt das Blatt den Speicher nicht
  return { ...teile[0], male: (i, n) => teile[art(i / n).blank ? 0 : 1].male(i, n) };
}

const ZUCKT: Stuetze[] = [
  [0, RUHE],
  [0.3, { ...STAND, nx: -104, fx: 60, fy: -60, fd: -12, hx: -34, hy: 26, becken: -4, neig: -13, rund: -7, kopf: 12, dreh: -22, heb: 10, no: -34, nu: 52, fo: 44, fu: 60, weh: 20, schw: 9 }, 'aus'],
  [0.55, { ...STAND, nx: -106, fx: 64, hx: -28, hy: 40, neig: -5, rund: 5, kopf: 6, dreh: -14, heb: 6, no: -24, nu: 44, fo: 32, fu: 54, weh: 6, schw: -4 }],
  [1, RUHE],
];

/** Tod: Er knickt ein, fällt auf die Knie und sinkt vornüber ins Gras. */
const STIRBT: Stuetze[] = [
  [0, RUHE],
  [0.16, { ...STAND, nx: -100, fx: 62, hx: -30, hy: 30, becken: -4, neig: -14, rund: -6, kopf: 14, dreh: -22, no: -30, nu: 40, fo: 40, fu: 50, weh: 18, schw: 8 }, 'aus'],
  [0.42, { ...STAND, nx: -206, ny: -30, nd: 74, fx: 20, fy: -46, fd: 6, hx: -34, hy: 176, becken: 6, neig: 18, rund: 22, kopf: 26, dreh: 6, no: 8, nu: 30, fo: 14, fu: 40, weh: -12, schw: 6 }, 'wucht'],
  [0.58, { ...STAND, nx: -226, ny: -22, nd: 86, fx: -150, fy: -26, fd: 80, hx: -40, hy: 214, becken: 12, neig: 30, rund: 26, kopf: 30, dreh: 8, no: 20, nu: 20, fo: 26, fu: 26, weh: 6 }],
  [0.82, { ...STAND, nx: -236, ny: -20, nd: 92, fx: -206, fy: -22, fd: 90, hx: 84, hy: 314, becken: 70, neig: 84, rund: 6, kopf: 66, dreh: 6, no: 92, nu: 6, fo: 84, fu: 10, weh: 22, schw: 8 }, 'wucht'],
  [0.9, { ...STAND, nx: -240, ny: -20, nd: 92, fx: -210, fy: -20, fd: 92, hx: 90, hy: 322, becken: 76, neig: 87, rund: 3, kopf: 76, dreh: 6, no: 80, nu: 4, fo: 76, fu: 8, weh: 6 }, 'aus'],
  [1, { ...STAND, nx: -240, ny: -20, nd: 92, fx: -210, fy: -20, fd: 92, hx: 90, hy: 324, becken: 76, neig: 87, rund: 3, kopf: 78, dreh: 6, no: 78, nu: 4, fo: 74, fu: 8, weh: 3 }],
];

/** Tiefe Hocke im Busch: Kopf vorn, die nahe Hand auf dem Knie; er atmet flach und dreht den Kopf. */
function hockt(t: number): Haltung {
  const a = welle(t, 1, 0.3), s = welle(t, 1, 0.7);
  return mitHand({ ...STAND, nx: -112, ny: -72, nd: 44, fx: 92, hx: -52, hy: 196 - 3 * a, becken: 14, neig: 28 + 0.8 * a, rund: 18, kopf: -6 + 4 * s, vor: 14 + 4 * s, heb: 2 * a, fo: 42 + 3 * s, fu: 40, weh: 2 + 2 * s, schw: 4 }, [66, -196]);
}

/** Die drei Gangarten, ohne Glut: Sie glimmt nur, wenn er steht oder lauert, das spart ein Zehntel seines Speichers. */
const gangarten = (): Stueck['bewegungen'] => kampfgang(MENSCH, zeichner({ fern: 'faust' }), WEITE, [schleicht, eilt, huscht]);

export const ninja: Stueck = {
  id: 'truppen/ninja',
  bewegungen: {
    idle: mit(14, 4.9, steht, RUHIG, WEITE),
    ...gangarten(),
    angriff: hieb(),
    treffer: mit(7, 20, (t) => stuetzen(ZUCKT, t), { ...RUHIG, auge: 0 }, WEITE),
    death: mit(10, 11.25, (t) => stuetzen(STIRBT, t * (10 / 9)), { fern: 'offen', auge: 0 }, [-100, -124, 124, 18]),
    lauern: mit(8, 2.5, hockt, RUHIG, WEITE),
  },
};
