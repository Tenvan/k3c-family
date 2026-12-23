// Überträgt die Partitur der Harfenstücke (Abend, Nacht) auf das Mischpult: jede Streichergruppe ist eine eigene Spur.
import type { Spur, Stueck } from '../desk';
import { ausspielen, ton, type Partitur } from './notation';

const anteil = (x: number): number => 20 * Math.log10(x * 1.5);

/** Streicher im Raum: der Bass bleibt trockener, die hohen Geigen klingen weiter. */
const FERNE: Record<string, number> = { bass: 0.5, geige1: 1.3 };

export function harfenstueck(s: Partitur): Stueck {
  const a = ausspielen(s), spuren: Record<string, Spur> = {
    harfe: { auftrag: [{ art: 'harfe', toene: a.harfe, start: s.start + 1, resonanz: s.resonanz.split(' ').map(ton) }], ziel: s.pegel.harfe, raum: anteil(s.hall.harfe) },
  };
  Object.entries(s.streicher).forEach(([gruppe, g], i) => {
    spuren[gruppe] = { auftrag: [{ art: 'streicher', gruppe, toene: a.streicher[gruppe], start: s.start + 10 + i }], ziel: g.pegel, raum: anteil(s.hall.streicher * (FERNE[gruppe] ?? 1)) };
  });
  if (a.glocke.length > 0) spuren.glocke = { auftrag: [{ art: 'glocke', toene: a.glocke, start: s.start + 30 }], ziel: s.pegel.glocke, raum: anteil(s.hall.glocke) };
  if (a.trommel.length > 0) spuren.trommel = { auftrag: [{ art: 'trommel', toene: a.trommel, start: s.start + 40 }], ziel: s.pegel.trommel, raum: anteil(s.hall.trommel) };
  return {
    name: s.name, laenge: a.dauer, schleife: true, nachklang: 6.5, lufs: s.lufs, ausgleich: s.ausgleich, einstieg: s.einstieg, spuren,
    hall: { art: 'halle', nachhall: 3.3, vorlauf: 0.03, hoehenHz: 3200, start: 5 },
  };
}
