// Prüft die Angaben zu `main.ts`, bevor etwas gemalt oder aufgeräumt wird: Ein Tippfehler darf nicht den ganzen Bestand malen.

/** Schalter: `--alles` malt auch, was aktuell ist. */
const SCHALTER = ['--alles'];

export interface Wahl { wahl: string[]; alles: boolean }

/** Wirft bei einem unbekannten Schalter; braucht die Stücke nicht und gilt darum schon vor dem Laden der Gruppen. */
export function pruefeSchalter(angaben: readonly string[]): void {
  const fremd = angaben.filter((a) => a.startsWith('-') && !SCHALTER.includes(a));
  if (fremd.length) throw new Error(`Nichts gemalt: unbekannter Schalter ${fremd.join(', ')} (gültig: ${SCHALTER.join(', ')})`);
}

/** Zerlegt die Angaben; wirft bei einem unbekannten Schalter, einer unbekannten Gruppe und einem unbekannten Stück. */
export function lies(angaben: readonly string[], gruppen: readonly string[], stuecke: ReadonlySet<string>): Wahl {
  pruefeSchalter(angaben);
  const wahl = angaben.filter((a) => !a.startsWith('-'));
  const fremd = wahl.filter((a) => !gruppen.includes(a) && !stuecke.has(a)).map((a) => `unbekannte Gruppe oder unbekanntes Stück „${a}“`);
  if (fremd.length) throw new Error(`Nichts gemalt: ${fremd.join('; ')}. Gruppen: ${gruppen.join(', ')}`);
  return { wahl, alles: angaben.includes('--alles') };
}
