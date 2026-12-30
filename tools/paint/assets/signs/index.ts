// Info-Schilder an jedem Gebäude (B-1432): je Welt und Tiefe eine Machart, rund 75 Punkte hoch, dazu die Tafel, die daraus aufklappt.
// `idle` trägt die eingerollte Tafel, bei `offen` ist sie hochgezogen und fehlt am Schild. Am leeren Platz kommt das Zeichen der Bauart dazu
// (`trade.ts`). Vor den Gattern der Reittiere stehen große Schilder mit dem Preis (B-1433).
import type { Bewegung, Stueck } from '../../core';
import { tafeln } from './banner';
import { britannien } from './britannien';
import { hoehle } from './cave';
import { kristallhoehle } from './crystal';
import { eigen, muenze, PREISE, ziffer } from './digits';
import { wald } from './forest';
import { eisenGatter, hoehleGatter, kristallGatter } from './gate-depths';
import { britannienGatter, nilGatter, sengokuGatter, waldGatter } from './gate-surface';
import { eisen } from './iron';
import { Schildblatt } from './kit';
import { mine } from './mine';
import { nil } from './nile';
import { sengoku } from './sengoku';
import { ZEICHEN, zeichen } from './trade';

/** Größe im Spiel gegen das Blatt: aus 64 werden rund 75 Punkte. */
const GROSS = 1.2;
type Maler = (b: Schildblatt, zu: boolean) => void;
const MALER: Record<string, Maler> = { wald, nil, sengoku, britannien, hoehle, mine, eisen, kristall: kristallhoehle };
/** Die Mine hat kein Gatter (data/mounts.json › depthMounts). */
const GATTER: Record<string, Maler> = { wald: waldGatter, nil: nilGatter, sengoku: sengokuGatter, britannien: britannienGatter, hoehle: hoehleGatter, eisen: eisenGatter, kristall: kristallGatter };

const bild = (breit: number, hoch: number, tief: number, k: number, male: (b: Schildblatt) => void): Bewegung => ({
  frames: 1, fps: 1,
  male: () => {
    const b = new Schildblatt(breit, hoch, tief);
    male(b);
    return b.gross(k);
  },
});
const schilder: Stueck[] = Object.entries(MALER).map(([art, male]) => ({
  id: `objekte/infoschild-${art}`,
  bewegungen: {
    idle: bild(66, 72, 12, GROSS, (b) => male(b, true)), offen: bild(66, 72, 12, GROSS, (b) => male(b, false)),
    ...Object.fromEntries(ZEICHEN.flatMap((z) => [[z, bild(36, 32, 6, GROSS, (b) => zeichen(b, art, z, false))], [`${z}-hell`, bild(36, 32, 6, GROSS, (b) => zeichen(b, art, z, true))]])),
  },
}));
const gatterschilder: Stueck[] = Object.entries(GATTER).map(([art, male]) => ({
  id: `objekte/gatterschild-${art}`,
  bewegungen: {
    idle: bild(124, 122, 14, 1, (b) => male(b, true)), offen: bild(124, 122, 14, 1, (b) => male(b, false)),
    ...Object.fromEntries(Array.from({ length: 10 }, (_v, n) => [String(n), bild(26, 66, 0, 1, (b) => ziffer(b, n, PREISE[art]))])),
    muenze: bild(30, 66, 0, 1, (b) => muenze(b, PREISE[art])), hufeisen: bild(40, 66, 0, 1, (b) => eigen(b, PREISE[art])),
  },
}));

const alle = [...schilder, ...gatterschilder, ...tafeln], tief = /-(hoehle|mine|eisen|kristall)$/;
/** Nur unter Tage: Sie laden mit den Tiefen (`signs-depths`), nicht immer. */
export const tiefen: Stueck[] = alle.filter((s) => tief.test(s.id));
export const stuecke: Stueck[] = alle.filter((s) => !tief.test(s.id));
