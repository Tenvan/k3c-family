// Höhlen-Koloss (Endboss der Höhle): 2,2 M hoch, steht vor dem Ausgang und rührt sich nicht vom Fleck, darum gibt es keinen Lauf.
import { hex, klemme, M, MASSSTAB, mix, zufall, type Ebenen, type Gl, type Stueck } from '../../core';
import { tupfer } from '../foes/dust';
import type { Glut } from '../foes/glow';
import type { P2 } from '../foes/rig';
import { bewegung, tod, type Wesen } from '../foes/stage';
import { MAGENTA } from '../foes/tones';
import { HOCH, leuchte, male } from './colossusBody';
import { AUFPRALL, NIEDER, ruft, RUFBILDER, SCHLAG, SCHLAGBILDER, schlaegt, steht, stirbt, TODBILDER, TODTAKT } from './colossusMoves';
import { faustrand, koerper, type Haltung, type Koerper } from './colossusPose';
import { bruch, rissglut } from './glimmer';
import { aufprall, schwung } from './strike';

/** Bildpunkte je Unit: Er ist so groß, dass er gröber gemalt sein muss als die Waldbosse, sonst sprengt er den Speicher. */
const DICHTE = 21.4;
const FAKTOR = ((2.2 * M) / HOCH) * (DICHTE / MASSSTAB);
const FPS = 12;

const wesen: Wesen<Koerper> = {
  faktor: FAKTOR, masstab: DICHTE, fein: 5, feld: [-830, -1700, 860, 40], male, leuchte,
  anker: (k) => {
    const [x, y] = k.leib(0, 0);
    return [x, y + 505];
  },
  merk: (k) => ({ hand: k.lagen.faustV.ort, auge: k.kopf(116, -22), maul: k.an('kiefer')(60, -60) }),
};
const zu = (h: (i: number) => Haltung) => (i: number) => koerper(h(i));

/** Glühende Sprünge laufen vom Aufschlag durch den Boden und verlöschen. */
const SPRUENGE: Gl[][] = [bruch([[-40, -10], [-220, -20], [-430, -8]], 13, 81), bruch([[30, -10], [140, -20], [250, -8]], 13, 82), bruch([[-60, -14], [-150, -44], [-250, -56]], 8, 83)];
function bodenglut(l: Glut, x0: number, s: number): void {
  const k = s < 0 ? 0 : klemme(1.3 - s * 2.2), lang = klemme(0.45 + s * 4.5);
  if (k <= 0) return;
  for (const z of SPRUENGE) rissglut(l, z.map(([x, y, w]) => [x0 + x * lang, y, w]), k);
  l.schein([x0, -30], 300, MAGENTA, 0.32 * k);
}

/** Wo die Faust aufschlägt. */
const TRIFFT = koerper(schlaegt(SCHLAG)).lagen.faustV.ort[0];
const SAND = hex('#c2b490');
/** Einmal je Atemzug rieselt Sand aus der Fuge unter der nahen Schulter. */
function sand(e: Ebenen, k: Koerper, i: number): void {
  const r = zufall(47), [x0, y0] = k.an('schulterN')(196, 150);
  for (let n = 0; n < 60; n++) {
    const ab = 4 + 3.4 * r(), z = r(), g = r(), t = (i - ab) / 5, y = y0 + 1500 * t * t + 60 * t;
    if (t > 0 && y < -20) tupfer(e, FAKTOR, [x0 + (z - 0.5) * (34 + 100 * t) + 20 * t, y], Math.PI / 2, [mix(12, 30, klemme(t * 1.6)), 8 + 6 * g], SAND, 0.95 - 0.4 * klemme(t), n);
  }
}

const herz = (k: Koerper): P2 => k.an('brust')(-46, -4);
const teile = (k: Koerper): P2[] => (['buckel', 'schulterN', 'schulterV', 'brust', 'bauch', 'schaedel', 'faustN', 'faustV', 'schenkelN', 'schenkelV', 'unterarmN', 'unterarmV'] as const).map((t) => k.lagen[t].ort);

export const koloss: Stueck = {
  id: 'bosse/hoehlen-koloss', masstab: DICHTE,
  bewegungen: {
    idle: bewegung(wesen, { frames: 12, fps: 5, gerippe: zu((i) => steht(i / 12)), danach: (e, _l, k, i) => sand(e, k, i) }),
    angriff: bewegung(wesen, {
      frames: SCHLAGBILDER, fps: FPS, gerippe: zu(schlaegt), feld: [-900, -1700, 1340, 40],
      danach: (e: Ebenen, l, _k, i) => {
        const faust = (q: number) => koerper(schlaegt(i - q)), bahn = (q: number): [P2, P2] => faustrand(faust(q), faust(q + 0.04), 165), s = (i - SCHLAG + 0.6) / FPS;
        if (i === SCHLAG) schwung(e, l, FAKTOR, { bahn, lang: 0.92, k: 1.3, farbe: hex('#c2bda6') });
        // Staub und Sprünge laufen auf ihn zu, so bleibt das Blatt schmal
        aufprall(e, FAKTOR, TRIFFT - 100, s, { gross: 330, hoch: 400, seed: 73 });
        bodenglut(l, TRIFFT - 100, s);
      },
    }),
    ruf: bewegung(wesen, { frames: RUFBILDER, fps: 10, gerippe: zu(ruft), feld: [-960, -1700, 960, 40],
      danach: (e, _l, _k, i) => {
        for (const x of [-520, 550]) aufprall(e, FAKTOR, x, (i - NIEDER + 0.6) / 10, { gross: 250, hoch: 150, seed: 74 });
      },
    }),
    death: tod(wesen, {
      frames: TODBILDER, fps: TODTAKT, gerippe: zu(stirbt), feld: [-1000, -1700, 1020, 40],
      danach: (e, _l, _k, i) => {
        for (const [x, d] of [[-300, 0], [250, 0.7]]) aufprall(e, FAKTOR, x, (i - AUFPRALL + 1.2 - d) / TODTAKT, { gross: 400, hoch: 240, seed: 75 });
      },
    }, { treffer: [300, -900], von: 8.2, bis: 13.6, gross: 1600, herz, koerper: teile, seed: 21 }, TODBILDER),
  },
};
