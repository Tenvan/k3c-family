// Ninja-Dojo von Sengoku (B-1431): Haus mit Baustelle und Schaden, Katanas, der Ninja mit Versteck und Hinterhalt. Lädt nur in dieser Welt.
import { MASSSTAB, skaliere, type Bild, type Bewegung, type Ebenen, type Stueck } from '../../core';
import type { Haus } from '../houses/sheet';
import { hinterhalt } from './ambush';
import { versteck } from './cover';
import { dojoschaden } from './damage';
import { dojo } from './house';
import { ninja } from './ninjaMoves';
import { katanas, liegend } from './rack';
import { baustelle } from './scaffold';

/** Ein Bild; die Merkpunkte (Lichter) sammelt der Bau beim Malen. */
function ruhend(male: () => Haus): Bewegung {
  let h: Haus | undefined;
  return { frames: 1, fps: 1, male: () => (h = male()).fertig(), punkte: () => (h ??= male()).punkte };
}

/** Baustelle und Schaden sieht man selten, das Laub des Hinterhalts nur im Flug: Gut die halbe Feinheit spart zwei Drittel des Speichers. */
const GROB = 0.6;
function grob(s: Stueck): Stueck {
  const klein = (b: Bild): Bild => skaliere(b, Math.round(b.w * GROB), Math.round(b.h * GROB));
  const male = (e: Ebenen): Ebenen => ({ farbe: klein(e.farbe), ...(e.normal ? { normal: klein(e.normal) } : {}), ...(e.glut ? { glut: klein(e.glut) } : {}), fx: e.fx * GROB, fy: e.fy * GROB });
  return { ...s, masstab: MASSSTAB * GROB, bewegungen: Object.fromEntries(Object.entries(s.bewegungen).map(([k, b]) => [k, { ...b, male: (i, n) => male(b.male(i, n)) }])) };
}

export const stuecke: Stueck[] = [
  { id: 'gebaeude-paper/ninja-dojo', bewegungen: { stand: ruhend(dojo) } },
  grob({ id: 'gebaeude-paper/geruest-dojo', bewegungen: { stand: ruhend(baustelle) } }),
  { id: 'objekte/dojo-katanas', bewegungen: { n1: ruhend(() => katanas(1)), n2: ruhend(() => katanas(2)), n3: ruhend(() => katanas(3)) } },
  // Anderthalbfach so fein: am Boden so lang wie in der Hand des Ninjas
  { id: 'objekte/katana', masstab: MASSSTAB * 1.5, bewegungen: { stand: ruhend(liegend) } },
  ...dojoschaden.map(grob),
  ninja,
  ...hinterhalt.map((s) => (s.masstab ? s : grob(s))),
  versteck,
];
