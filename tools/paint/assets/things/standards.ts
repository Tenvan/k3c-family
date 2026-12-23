// Banner des Angriffs (Fahne am Stab im Wind) und Rundschild des Gruppenführers, je in Grundfarbe und den Farben der vier Spieler.
import { Blatt, type Bewegung, type Ebenen, type Stueck } from '../../core';
import { FEIN, fertig, inUnits, still, stueck } from './common';
import { fahnenstab, fahnentuch, schnur } from './flag';
import { Glut } from './glow';
import { rundschild, WAPPEN, type Wappen } from './shield';

/** Eigenlicht, damit die Spielerfarbe auch nachts zu erkennen ist. */
const FARBLICHT = 0.24;

function banner(w: Wappen, i: number, n: number): Ebenen {
  const b = new Blatt(74, 104, 7, -14, -97), oben = -80;
  fahnenstab(b, 0, 3, oben, 1.5);
  fahnentuch(b, { x: 1.2, y: oben + 2.4, l: 46, h: 33, t: i / n }, w);
  for (const y of [oben + 4.4, oben + 18, oben + 33]) schnur(b, 0, y, 1.5);
  const e = fertig(b, FEIN);
  new Glut(e, FEIN).eigen(FARBLICHT);
  return e;
}

function schild(w: Wappen): Ebenen {
  const b = new Blatt(46, 46, 10, -23, -42);
  rundschild(b, 0, -19, 19, w);
  const e = fertig(b, FEIN);
  new Glut(e, FEIN).eigen(FARBLICHT);
  return e;
}

const jeFarbe = (male: (w: Wappen) => Bewegung): Record<string, Bewegung> => Object.fromEntries(Object.entries(WAPPEN).map(([n, w]) => [`idle${n}`, male(w)]));
export const feldzeichen: Stueck[] = [
  stueck('objekte/banner-angriff', jeFarbe((w) => ({ frames: 12, fps: 10, male: (i, n) => banner(w, i, n), punkte: () => inUnits({ spitze: [0, -90] }) })), FEIN),
  stueck('objekte/schild-gruppenfuehrer', jeFarbe((w) => still(() => schild(w), { mitte: [0, -19] })), FEIN),
];
