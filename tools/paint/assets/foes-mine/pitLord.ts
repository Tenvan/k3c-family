// Gruben-Fürst (Endboss der Mine): 2,2 M hoch, steht vor dem Ausgang und rührt sich nicht vom Fleck, darum gibt es keinen Lauf.
import { hex, klemme, kurve, M, MASSSTAB, mix, zufall, type Ebenen, type Gl, type Pt, type Stueck } from '../../core';
import { tupfer } from '../foes/dust';
import type { Glut } from '../foes/glow';
import { zwischen, type P2 } from '../foes/rig';
import { bewegung, tod, type Wesen } from '../foes/stage';
import { MAGENTA } from '../foes/tones';
import { bruch, rissglut } from './bossGlow';
import { aufprall, schwaden, schwung } from './bossStrike';
import { AUGEN, leuchte, male } from './pitLordBody';
import { KERN } from './pitLordGear';
import { AUFPRALL, RAMMT, ruft, RUFBILDER, SCHLAG, SCHLAGBILDER, schlaegt, STANDBILDER, steht, stirbt, TODBILDER, TODTAKT } from './pitLordMoves';
import { hackenkopf, koerper, type Haltung, type Koerper } from './pitLordPose';

/** Höhe der Kronenspitze im Stand in Einheiten. */
export const HOCH = 1640;
/** Bildpunkte je Unit: Er ist so groß, dass er gröber gemalt sein muss als die Waldbosse, sonst sprengt er den Speicher. */
const DICHTE = 18.4;
const FAKTOR = ((2.2 * M) / HOCH) * (DICHTE / MASSSTAB);
const FPS = 12;

const wesen: Wesen<Koerper> = {
  faktor: FAKTOR, masstab: DICHTE, fein: 5, feld: [-760, -1980, 1240, 40], male, leuchte,
  anker: (k) => {
    const [x, y] = k.leib(0, 0);
    return [x, y + 500];
  },
  merk: (k) => ({ hand: hackenkopf(k), auge: k.kopf(AUGEN[0].u, AUGEN[0].v), kern: k.an('brust')(...KERN) }),
};
const zu = (h: (i: number) => Haltung) => (i: number) => koerper(h(i));

/** Glühende Sprünge laufen vom Einschlag durch den Boden und verlöschen. */
const SPRUENGE: Gl[][] = [bruch([[-40, -10], [-240, -20], [-470, -8]], 13, 81), bruch([[20, -10], [130, -20], [230, -8]], 13, 82), bruch([[-60, -14], [-160, -44], [-260, -56]], 8, 83)];
function bodenglut(l: Glut, x0: number, s: number): void {
  const k = s < 0 ? 0 : klemme(1.3 - s * 2), lang = klemme(0.45 + s * 4.5);
  if (k <= 0) return;
  for (const z of SPRUENGE) rissglut(l, z.map(([x, y, w]) => [x0 + x * lang, y, w]), k);
  l.schein([x0, -30], 300, MAGENTA, 0.32 * k);
}

/** Wo die Spitze der Hacke in den Boden fährt. */
export const TRIFFT = koerper(schlaegt(SCHLAG)).hacke(330, -schlaegt(SCHLAG).griff + 120)[0];
/** Band hinter der Hackenspitze, wie sie vor q Bildern stand: außen genau die Spitze, innen die Breite des Blatts. */
const LANG = 1, FEIN = 24;
const STATIONEN = [0, 0.25, 0.5, 0.75, 1].map((q) => {
  const h = schlaegt(SCHLAG - q * LANG), A = koerper(h).hacke;
  return [A(300, 310 - h.griff), A(372, 128 - h.griff)];
});
const [INNEN, SPITZE] = [0, 1].map((n) => kurve(STATIONEN.map((s): Pt => s[n]), false, FEIN));
const bahn = (q: number): [P2, P2] => {
  const i = klemme((q / LANG) * (INNEN.length - 1), 0, INNEN.length - 1.001), j = Math.floor(i);
  return [zwischen(INNEN[j], INNEN[j + 1], i - j), zwischen(SPITZE[j], SPITZE[j + 1], i - j)];
};
const SAND = hex('#e2d2b2');
const SANDBODEN = -14;
/** Einmal je Atemzug rieseln feine Körner vom Buckel: erst ein dünner Faden, im Fall immer schneller und weiter gestreut, am Boden ein Wölkchen. */
function sand(e: Ebenen, k: Koerper, i: number): void {
  const r = zufall(47), [x0, y0] = k.an('schulterN')(-196, 70);
  for (let n = 0; n < 64; n++) {
    const ab = 4.6 + 3.4 * r(), z = r() - 0.5, g = r(), t = (i - ab) / 3.4, y = y0 + 1500 * t * t + 30 * t, x = x0 - 26 * t + z * (12 + 150 * t * t);
    if (t > 0 && y < SANDBODEN) tupfer(e, FAKTOR, [x, y], Math.PI / 2, [mix(9, 17, klemme(t * 1.4)) * (0.6 + 0.6 * g), 6 + 6 * g], SAND, (0.5 + 0.35 * g) * (1 - 0.35 * klemme(t)), n);
  }
  const s = (i - 7.2) / 4.4;
  if (s > 0 && s < 1) schwaden(e, FAKTOR, { x0: x0 - 26, breit: 120, hoch: 95, t: s, deck: 0.6 * (1 - s), seed: 90, vor: true });
}

/** Wo die Krone im Tod aufschlägt. */
const KRONE_LIEGT = koerper(stirbt(TODBILDER)).krone(0, 0)[0];
const teile = (k: Koerper): P2[] => (['buckel', 'schulterN', 'brust', 'bauch', 'ruecken', 'schaedel', 'faustN', 'faustS', 'schenkelN', 'schenkelS', 'unterarmN', 'unterarmS'] as const).map((t) => k.lagen[t].ort);

export const grubenFuerst: Stueck = {
  id: 'bosse/gruben-fuerst', masstab: DICHTE,
  bewegungen: {
    idle: bewegung(wesen, { frames: STANDBILDER, fps: 6, gerippe: zu((i) => steht(i / STANDBILDER)), danach: (e, _l, k, i) => sand(e, k, i) }),
    angriff: bewegung(wesen, {
      frames: SCHLAGBILDER, fps: FPS, gerippe: zu(schlaegt), feld: [-1040, -2160, 1420, 40],
      danach: (e, l, _k, i) => {
        const s = (i - SCHLAG + 0.6) / FPS;
        if (i === SCHLAG) schwung(e, l, FAKTOR, { bahn, lang: 0.86, k: 1.1, farbe: hex('#b7a78f'), rand: MAGENTA });
        aufprall(e, FAKTOR, TRIFFT - 80, s, { gross: 280, hoch: 420, seed: 73 });
        bodenglut(l, TRIFFT - 40, s);
      },
    }),
    ruf: bewegung(wesen, {
      frames: RUFBILDER, fps: 10, gerippe: zu(ruft), feld: [-1240, -2060, 1240, 40],
      danach: (e, _l, _k, i) => {
        for (const [n, bild] of RAMMT.entries()) aufprall(e, FAKTOR, 610, (i - bild + 0.5) / 10, { gross: 230 + 60 * n, hoch: 200 + 80 * n, seed: 74 + n });
      },
    }),
    death: tod(wesen, {
      frames: TODBILDER, fps: TODTAKT, gerippe: zu(stirbt), feld: [-1060, -2060, 1240, 40],
      danach: (e, _l, _k, i) => {
        for (const [x, d, gross] of [[-500, 0, 380], [640, 0.7, 430], [KRONE_LIEGT, 2, 230]]) aufprall(e, FAKTOR, x, (i - AUFPRALL + 0.6 - d) / TODTAKT, { gross, hoch: 200, seed: 75 + d });
      },
    }, { treffer: [260, -900], von: 9.8, bis: 13.9, gross: 1600, herz: (k) => k.an('brust')(...KERN), koerper: teile, seed: 21 }, TODBILDER),
  },
};
