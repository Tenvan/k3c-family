// Stützwerk am Weg und dahinter: Türstöcke aus dicken Pfosten, Querbalken und Kopfbändern, je mit einer Laterne unter dem Balken.
// Die Flamme sitzt in jeder Fassung an derselben Stelle (`FLAMME`).
import { zufall, type Ebenen, type Stueck } from '../../core';
import { Bau } from '../shared/build/sheet';
import { alsStamm, familie, halbiert, HALB, ruhend } from './common';
import { FLAMME, GALGEN, laterne } from './lantern';
import { rubble } from './rubble';
import { balken, bund, kette, leiter, reif, seil, splitter } from './timber';

const OBEN = -690;

interface Pfosten { x: number; d: number; oben?: number; neig?: number; seed: number }

/** Pfosten vom Boden bis zum Balken, mit Seilbund am Fuß, Reif am Kopf und Keilen im Geröll. */
function pfosten(b: Bau, p: Pfosten): void {
  const { x, d, seed } = p, oben = p.oben ?? -492, kopf = x + (p.neig ?? 0);
  balken(b, [x, 6], [kopf, oben], d, { seed, rund: 0.75 });
  bund(b, [x + (kopf - x) * 0.13, -80], d, 5, seed + 3);
  reif(b, [x + (kopf - x) * 0.94, oben + 34], d, seed + 4);
  for (const e of [-1, 1]) balken(b, [x + e * (d + 24), 6], [x + e * d * 0.7, -34 - (seed % 9)], 8, { seed: seed + 10 + e, rund: 0.5 });
}

/** Kopfband zwischen Pfosten und Querbalken. */
const kopfband = (b: Bau, x: number, e: number, seed: number, y = -500): void => balken(b, [x + e * 26, y + 124], [x + e * 138, y + 8], 17, { seed, rund: 0.35 });

/** Rundhölzer und Bohlen über dem Querbalken bis unter die Decke. */
function verzug(b: Bau, x0: number, x1: number, y: number, seed: number): void {
  const r = zufall(seed);
  for (let x = x0 + 22; x < x1 - 10; x += 34 + r() * 26) balken(b, [x, y - 26], [x + (r() - 0.5) * 16, OBEN], 13 + r() * 6, { seed: seed + Math.floor(x), lk: 0.42, rund: 0.9 });
  balken(b, [x0 + 8, y - 74 - r() * 12], [x1 - 14, y - 76 - r() * 14], 15, { seed: seed + 1, lk: 0.55 });
}

/** Türstock wie im Vorbild: zwei Pfosten, schwerer Balken, Leiter. */
function halle(): Ebenen {
  const b = new Bau(640, -OBEN - 14, 16, 2), y = -519;
  verzug(b, -292, 296, y, 40);
  balken(b, [-196, 4], [-190, -470], 20, { seed: 91, lk: 0.5, rund: 0.8 });
  leiter(b, [-236, 4], [-206, -480], 21, 5, { seed: 60, hell: 0.95 });
  pfosten(b, { x: -132, d: 41, seed: 21 });
  pfosten(b, { x: 158, d: 45, seed: 34, neig: -3 });
  balken(b, [-300, y - 3], [292, y + 3], 34, { seed: 12, rund: 0.3 });
  kopfband(b, -132, -1, 15);
  kopfband(b, -132, 1, 16);
  kopfband(b, 158, -1, 17);
  kopfband(b, 158, 1, 18);
  for (const x of [-132, 158]) reif(b, [x, y], 37, 70 + x, 0, 5);
  kette(b, FLAMME.x, y + 34, FLAMME.y - 38, 8, 5);
  laterne(b, FLAMME.x, FLAMME.y, 1.65);
  rubble(b, -132, 78, 17, 200);
  rubble(b, 158, 84, 19, 260);
  return b.fertig();
}

/** Einzelner Pfosten mit Galgen: Arm nach rechts, Strebe, Laterne, Seil. Der Fußpunkt ist der Pfosten, so passt er auch zwischen dichte Rohstoffe. */
function galgen(): Ebenen {
  const b = new Bau(330, -OBEN - 14, 16, 2), x = -GALGEN.x;
  balken(b, [x + 26, 4], [x + 20, OBEN], 17, { seed: 131, lk: 0.45, rund: 0.85 });
  pfosten(b, { x, d: 38, oben: OBEN, seed: 103 });
  balken(b, [x - 58, -486], [104, -480], 23, { seed: 108, rund: 0.35 });
  balken(b, [x + 20, -348], [28, -468], 14, { seed: 110, rund: 0.35 });
  reif(b, [x, -483], 41, 115, Math.PI / 2, 9);
  seil(b, [92, -470], [96, -250], 0, 2.2);
  seil(b, [92, -470], [x + 34, -190], 40, 2);
  kette(b, FLAMME.x, -458, FLAMME.y - 36, 7, 9);
  laterne(b, FLAMME.x, FLAMME.y, 1.55);
  rubble(b, x, 80, 20, 320);
  return b.fertig([x, 0]);
}

/** Alter Türstock: niedriger Balken, eine Seite gebrochen, notdürftig abgestützt. */
function bruch(): Ebenen {
  const b = new Bau(620, -OBEN - 14, 16, 2), y = -478;
  verzug(b, -270, 60, y, 150);
  balken(b, [96, 4], [40, -430], 21, { seed: 161, lk: 0.6, rund: 0.8 });
  pfosten(b, { x: -168, d: 44, seed: 141, oben: -452 });
  pfosten(b, { x: 196, d: 37, seed: 152, oben: OBEN, neig: 10 });
  balken(b, [-284, y - 2], [112, y + 6], 31, { seed: 143, rund: 0.3 });
  splitter(b, [112, y + 6], 31, 60, 0.12, { seed: 144 });
  balken(b, [130, -350], [216, -508], 15, { seed: 146, rund: 0.4 });
  kopfband(b, -168, 1, 147, -458);
  kopfband(b, -168, -1, 148, -458);
  reif(b, [-168, y], 34, 149, 0, 5);
  bund(b, [196, -300], 38, 6, 155);
  kette(b, FLAMME.x, y + 32, FLAMME.y - 36, 7, 13);
  laterne(b, FLAMME.x, FLAMME.y, 1.55);
  rubble(b, -168, 80, 18, 420);
  rubble(b, 196, 70, 16, 460);
  return b.fertig();
}

/** Türstock in der Tiefe: schlanker, ohne Laterne, nur Tonwerte. */
interface Tief { breit: number; d: number; oben: number; seed: number; leiter?: boolean }
const TIEF: readonly Tief[] = [{ breit: 300, d: 24, oben: -430, seed: 501, leiter: true }, { breit: 210, d: 20, oben: -500, seed: 522 }, { breit: 380, d: 27, oben: -396, seed: 543 }];

function tief(q: Tief): Ebenen {
  const { d, seed } = q, m = q.breit / 2, b = new Bau(q.breit + 170, -OBEN - 14, 12, 2);
  for (const e of [-1, 1]) {
    balken(b, [e * m, 4], [e * m, q.oben], d, { seed: seed + e, rund: 0.75 });
    balken(b, [e * m * 1.02, q.oben - 20], [e * m * 1.02, OBEN], d * 0.8, { seed: seed + 6 + e, rund: 0.75, lk: 0.7 });
    balken(b, [e * m - e * 14, q.oben + 92], [e * m - e * 96, q.oben + 6], d * 0.45, { seed: seed + 3 + e });
    reif(b, [e * m, q.oben + 26], d, seed + 9, Math.PI / 2, 5);
  }
  balken(b, [-m - 62, q.oben - 8], [m + 66, q.oben - 5], d * 0.85, { seed: seed + 20, rund: 0.35 });
  kette(b, 0, q.oben + 10, -330, 6, seed);
  laterne(b, 0, -308, 1.25);
  if (q.leiter) leiter(b, [m * 0.3, 4], [m * 0.42, OBEN], 15, 3.4, { seed: seed + 30 });
  return alsStamm(b.fertig(), 0.96);
}

export const stuetzen: Stueck[] = [...familie('stuetzwerk', [halle, bruch], (f) => f()), ruhend('galgen', galgen), ...familie('stuetzwerk-tief', TIEF, (q) => halbiert(tief(q)), { masstab: HALB })];
