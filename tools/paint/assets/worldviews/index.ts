// Weltbilder: vier Welten und vier Tiefen in je drei Ebenen (hinten, mitte, vorn), dazu je Welt eine kleine Karte für die Auswahl und die Trophäe.
// Alle Ebenen eines Bildes sind gleich groß und haben ihren Fußpunkt in der Bildmitte; sichtbar sind 1920 × 1080 davon, der Rest ist Luft zum Verschieben.
import { MASSSTAB, type Bewegung, type Stueck } from '../../core';
import { karteBritannien, male as britannien } from './britain';
import { male as hoehle } from './cave';
import { male as kristall } from './crystal';
import { alsEbene, alsKarte, KARTE } from './finish';
import { male as eisen } from './ironhold';
import { male as mine } from './mine';
import { male as nil } from './nile';
import { male as standard } from './realm';
import { male as sengoku } from './sengoku';
import { TROPHAEE_WELTEN, TROPHAE_MASSSTAB, trophaee } from './trophies';
import type { Szene } from './stage';

const SZENEN: Record<string, () => Szene> = { standard, sengoku, nil, britannien, cave: hoehle, mine, ironhold: eisen, crystal: kristall };

/** Welten, deren Karte einen eigenen Vordergrund hat. */
const KARTEN: Record<string, () => Szene> = { britannien: karteBritannien };

function weltbild(name: string, male: () => Szene): Stueck {
  let fertig: Szene | undefined;
  const ebene = (k: keyof Szene): Bewegung => ({ frames: 1, fps: 1, male: () => alsEbene((fertig ??= male())[k]) });
  return { id: `weltbilder/${name}`, bewegungen: { hinten: ebene('hinten'), mitte: ebene('mitte'), vorn: ebene('vorn') } };
}

export const stuecke: Stueck[] = [
  ...Object.entries(SZENEN).map(([name, male]) => weltbild(name, male)),
  ...TROPHAEE_WELTEN.map((welt): Stueck => ({ id: `weltbilder/${welt}-karte`, masstab: (MASSSTAB * KARTE[1]) / 1080, bewegungen: { stand: { frames: 1, fps: 1, male: () => alsKarte((KARTEN[welt] ?? SZENEN[welt])()) } } })),
  ...TROPHAEE_WELTEN.map((welt): Stueck => ({ id: `weltbilder/trophaee-${welt}`, masstab: TROPHAE_MASSSTAB, bewegungen: { stand: { frames: 1, fps: 1, male: () => trophaee(welt) } } })),
];
