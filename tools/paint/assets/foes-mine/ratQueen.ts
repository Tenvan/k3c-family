// Ratten-Königin (Miniboss der Mine): 1,5 M bis zu den Nagelspitzen der Krone, dazu der Ruf, mit dem sie ihre Ratten holt.
import { hex, M, MASSSTAB, type Ebenen, type Stueck } from '../../core';
import type { Fellblatt } from '../foes/fur';
import type { Glut } from '../foes/glow';
import { zwischen, type P2 } from '../foes/rig';
import { bewegung, tod, type Wesen } from '../foes/stage';
import { MAGENTA, WEISSGLUT } from '../foes/tones';
import { widerschein } from './bossGlow';
import { aufprall, krallen } from './bossStrike';
import { bein, rumpf, schwanz } from './ratQueenBody';
import { BRICHT, RATTEN, volk, volksaugen } from './ratQueenFolk';
import { umhang } from './ratQueenCloak';
import { arm, hand, kragen, lampe, lampenkreuz } from './ratQueenGear';
import { AUGE, kopf, krone } from './ratQueenHead';
import { AUFSCHLAG, lauf, ruft, RUFBILDER, SCHLAG, SCHLAGBILDER, schlaegt, STAND, steht, stirbt } from './ratQueenMoves';
import { koerper, type Haltung, type Koerper } from './ratQueenPose';

/** Höhe der Krone im Stand in Einheiten. */
export const HOCH = 1500;
/** Bildpunkte je Unit: gröber als die Waldgegner, sonst sprengt ihre Breite den Speicher. */
const DICHTE = 20.1;
const FAKTOR = ((1.5 * M) / HOCH) * (DICHTE / MASSSTAB);

function male(b: Fellblatt, k: Koerper): void {
  const { h } = k;
  volk(b, k, false);
  schwanz(b, k);
  arm(b, k.armF, 0.6, 52);
  hand(b, k.armF, h.vd, h.klaue, 0.6, 54);
  bein(b, k.beinF, false);
  rumpf(b, k);
  bein(b, k.beinN, true);
  umhang(b, k);
  kragen(b, k);
  kopf(b, k);
  lampe(b, k);
  arm(b, k.armN, 1, 51);
  hand(b, k.armN, h.nd, h.klaue, 1, 53);
  if (h.krone > 0) krone(b, k);
  volk(b, k, true);
}

function leuchte(l: Glut, k: Koerper, wach: number): void {
  const a = k.kopf(AUGE.u, AUGE.v), { L } = lampenkreuz(k), licht = L(0, 104), g = wach * k.h.glut;
  l.auge({ ort: a, win: (k.h.kw * Math.PI) / 180 + 0.36, l: AUGE.l, b: 9, k: wach });
  l.schein(licht, 200, MAGENTA, 0.5 * g).tupf(licht, 1.57, 34, 20, WEISSGLUT, 0.8 * g, 3);
  volksaugen(l, k);
  widerschein(l, [{ ort: licht, r: 330, k: 0.6 * g }, { ort: a, r: 130, k: 0.4 * wach }]);
}

const wesen: Wesen<Koerper> = {
  faktor: FAKTOR, masstab: DICHTE, fein: 5, feld: [-1150, -1640, 1090, 40], male, leuchte,
  anker: (k) => [k.h.hx - STAND.hx, k.h.hy - STAND.hy],
  merk: (k) => ({ spitze: k.kopf(440, 0), hand: k.armN.hand, auge: k.kopf(AUGE.u, AUGE.v), lampe: lampenkreuz(k).L(0, 104) }),
};
const zu = (h: (i: number) => Haltung) => (i: number) => koerper(h(i));
/** Stellen, aus denen beim Zerfall Rauch steigt. */
const stellen = (k: Koerper): P2[] => [0.1, 0.25, 0.4, 0.55, 0.7, 0.85].flatMap((u): P2[] => [k.haut(u, -0.4), k.haut(u, 0.5)]).concat([k.kopf(150, 0), k.beinN.knie]);
/** Weg je Umlauf in Units. */
const WEG = 2.7;
const FPS = 14;

/** Krallenspuren: drei Streifen im Bogen von der erhobenen Klaue über die Schnauze hinweg bis an die Krallen am Boden; ein Bild später verblassen sie. */
function klauenspur(e: Ebenen, l: Glut, i: number): void {
  const k = i === SCHLAG ? 1 : i === SCHLAG + 1 ? 0.33 : 0, vor = schlaegt(SCHLAG - 1), jetzt = schlaegt(SCHLAG);
  if (k > 0) krallen(e, l, FAKTOR, [0, 1, 2].map((n) => (q: number): P2 => {
    const unten: P2 = [jetzt.vx + 6 + 74 * n, jetzt.vy + 40], aussen: P2 = [jetzt.vx + 220 + 78 * n, vor.vy + 60 - 40 * n], oben: P2 = [vor.vx + 120, vor.vy - 130 - 62 * n], t = q * 0.94;
    return zwischen(zwischen(unten, aussen, t), zwischen(aussen, oben, t), t);
  }), 28, k, hex('#e6d9c8'));
}

export const rattenKoenigin: Stueck = {
  id: 'bosse/ratten-koenigin', masstab: DICHTE,
  bewegungen: {
    idle: bewegung(wesen, { frames: 12, fps: 5.5, gerippe: zu((i) => steht(i / 12)) }),
    lauf: bewegung(wesen, { frames: 14, fps: 15, weg: WEG, gerippe: zu((i) => lauf(i / 14, (WEG * DICHTE) / FAKTOR)) }),
    angriff: bewegung(wesen, {
      frames: SCHLAGBILDER, fps: FPS, gerippe: zu(schlaegt), feld: [-1150, -1980, 1560, 40],
      danach: (e, l, _k, i) => {
        klauenspur(e, l, i);
        aufprall(e, FAKTOR, 1000, (i - SCHLAG + 0.6) / FPS, { gross: 330, hoch: 330, seed: 71 });
      },
    }),
    ruf: bewegung(wesen, {
      frames: RUFBILDER, fps: 10, gerippe: zu(ruft), feld: [-1290, -1900, 1100, 40],
      danach: (e, _l, _k, i) => {
        for (const { x, g, spaet } of RATTEN) aufprall(e, FAKTOR, x, (i - BRICHT - spaet) / 10, { gross: 120 * g, hoch: 130, seed: 72 });
      },
    }),
    death: tod(wesen, {
      frames: 14, fps: 12, gerippe: zu(stirbt), feld: [-1250, -1800, 1330, 40],
      danach: (e, _l, _k, i) => {
        for (const [x, gross] of [[-600, 270], [560, 300], [0, 250]]) aufprall(e, FAKTOR, x, (i - AUFSCHLAG + 0.6) / 12, { gross, hoch: 110, seed: 74 + x });
      },
    }, { treffer: [330, -900], von: 7.8, bis: 12.8, gross: 1300, herz: (k) => k.haut(0.6, 0.3), koerper: stellen, seed: 27 }),
  },
};
