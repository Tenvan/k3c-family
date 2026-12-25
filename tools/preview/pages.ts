// Menüpunkte der Seite (B-1410): welche Gruppen auf welcher Seite stehen. Der Teil eines Stücks (parts.ts) bestimmt nur
// noch den Buchstaben im Code; gezeigt wird es dort, wo man es sucht. Unbekannte Gruppen landen auf der Seite ihres Teils.

import type { PartId } from './parts';

export interface Page {
  id: string;
  title: string;
  /** ein Satz unter der Überschrift */
  lead: string;
  /** Stück, dessen Bild den Streifen im Menü füllt; `focus` ist die Höhe des Ausschnitts in Prozent */
  cover: string;
  /** Der Umschalter der Welt gilt hier */
  worlds?: boolean;
  focus: number;
  /** eigene Ansicht aus den Spieldaten vor den Bildern */
  plan?: { id: string; title: string };
  /** Teile, die hier landen, wenn keine Gruppe passt */
  parts: PartId[];
  /** Gruppen in Anzeige-Reihenfolge */
  groups: string[];
  /** volle Seiten: Reiter in Zeilen mit Überschrift; die eigene Ansicht steht vorn in der ersten */
  rows?: Row[];
}

export interface Row {
  title: string;
  groups: string[];
}

const inRows = (...rows: [title: string, ...groups: string[]][]): Pick<Page, 'groups' | 'rows'> =>
  ({ groups: rows.flatMap(([, ...groups]) => groups), rows: rows.map(([title, ...groups]) => ({ title, groups })) });

const DEPTHS = ['Höhle', 'Mine', 'Eisenstollen', 'Kristallhöhle'];

export const PAGES: Page[] = [
  {
    id: 'start', title: 'Start', lead: 'Der Startfilm und alles, was zuletzt dazugekommen ist.', cover: 'S89', focus: 30,
    plan: { id: 'neu', title: 'Neu' }, parts: [], groups: ['Startfilm'],
  },
  {
    id: 'welten', title: 'Welten', lead: 'Jede Welt mit ihren Inseln und Ebenen, so wie das Spiel sie baut.', cover: 'S463', focus: 50, worlds: true,
    plan: { id: 'plan', title: 'Aufbau' }, parts: [], groups: ['Seekarte', 'Ladebilder', 'Eigene Welten'],
  },
  {
    id: 'landschaft', title: 'Landschaft', lead: 'Wald, Höhle, Mine, Eisenstollen, Kristallhöhle und die Gebiete der Endbosse.', cover: 'S91', focus: 62, worlds: true,
    parts: ['landschaft', 'spiel'],
    ...inRows(
      ['Überblick', 'Stand der gemalten Welt', 'Alle Ebenen im Spiel', 'Endboss-Gebiete'],
      ['In der Tiefe', ...DEPTHS, 'Fluss je Tiefe', 'Ebenen unter dem Wald'],
      ['Werkstatt', 'Bausteine', 'Befunde gemalte Welt'],
    ),
  },
  {
    id: 'gebaeude', title: 'Gebäude', lead: 'Was du wann wo bauen kannst, was es kostet und wie es aussieht.', cover: 'S128', focus: 58, worlds: true,
    plan: { id: 'plan', title: 'Bauplan' }, parts: ['bauten'],
    ...inRows(
      ['Überblick', 'Bauten im Spiel'],
      ['In allen Welten', 'Burg und Wehr', 'Häuser der Siedlung', 'Gegenstände'],
      ['In der Tiefe', 'Treppenpaar', 'Rohstoffe der Tiefe'],
    ),
  },
  {
    id: 'volk', title: 'König und Volk', lead: 'Der König auf seinem Pferd und alle, die für ihn arbeiten und kämpfen.', cover: 'S92', focus: 64, worlds: true,
    parts: ['koenig', 'volk'],
    ...inRows(
      ['König', 'König im Spiel', 'König zu Pferd', 'Zwei Spieler'],
      ['Volk', 'Landstreicher', 'Bauer', 'Handwerker', 'Priesterin', 'Schwertschmied'],
      ['Truppen', 'Bogenschütze', 'Krieger', 'Elite-Bogenschütze', 'Elite-Krieger'],
    ),
  },
  {
    id: 'reittiere', title: 'Reittiere', lead: 'Alle Tiere, auf denen der König reiten kann: wo sie stehen, was sie kosten und was sie können.', cover: 'F622', focus: 42, worlds: true,
    plan: { id: 'stall', title: 'Stall' }, parts: [], groups: ['Reittiere', 'Reittiere im Spiel', 'Reittiere: Entwürfe'],
  },
  {
    id: 'gegner', title: 'Gegner', lead: 'Vom Wolf bis zum Endboss, alle im richtigen Größenverhältnis zum König.', cover: 'S412', focus: 60, worlds: true,
    parts: ['gegner'],
    ...inRows(
      ['Überblick', 'Wesen im Spiel', 'Vorwarnung', 'Spielgrafik'],
      ['In allen Welten', 'Wolf', 'Goblin', 'Goblin-Bogenschütze', 'Gierling (Greed)'],
      ['In der Tiefe', ...DEPTHS],
    ),
    // „Höhle“ und die anderen Ebenen gehören der Landschaft; Gegner kommen über ihren Teil hierher
    groups: ['Wesen im Spiel', 'Vorwarnung', 'Wolf', 'Goblin', 'Goblin-Bogenschütze', 'Gierling (Greed)', 'Spielgrafik'],
  },
  {
    id: 'zauber', title: 'Zauber', lead: 'Die vier Klassen und alles, was im Kampf leuchtet.', cover: 'S259', focus: 60,
    parts: ['zauber'], groups: ['Zauber im Spiel', 'Tank', 'Heiler', 'Zauberer', 'Dieb', 'Effekte'],
  },
  {
    id: 'anzeige', title: 'Menü und Anzeige', lead: 'Hauptmenü, Spielstände, Schrift und alles, was über dem Spielbild liegt.', cover: 'S183', focus: 40,
    parts: ['menue'], groups: ['Menü', 'Anzeige', 'Schrift'],
  },
  {
    id: 'klang', title: 'Klang', lead: 'Musik, Natur, Kampf und Menü zum Anhören.', cover: 'S90', focus: 34,
    parts: ['klang'], groups: ['Musik im Spiel', 'Klang im Spiel', 'Menüklänge', 'Zauber und Boss', 'Klang der Tiefe'],
  },
  {
    id: 'werkbank', title: 'Werkbank', lead: 'Frühe Entwürfe, Arbeitsbilder und nicht gewählte Stücke.', cover: 'S264', focus: 70,
    parts: ['szenen'], groups: [],
  },
];

/** Gruppen, die es in mehreren Teilen gibt: hier entscheidet der Teil über Seite und Reiter. */
const BY_PART: Record<string, { page: string; group: string }> = {
  'gegner/Eigene Welten': { page: 'gegner', group: 'Eigene Welten' },
  'bauten/Eigene Welten': { page: 'gebaeude', group: 'Eigene Welten' },
  'gegner/Höhle': { page: 'gegner', group: 'Höhle' },
  'gegner/Mine': { page: 'gegner', group: 'Mine' },
  'gegner/Eisenstollen': { page: 'gegner', group: 'Eisenstollen' },
  'gegner/Kristallhöhle': { page: 'gegner', group: 'Kristallhöhle' },
  'landschaft/Eigene Welten': { page: 'landschaft', group: 'Eigene Welten' },
  'spiel/Höhle im Spiel': { page: 'landschaft', group: 'Höhle' },
  'spiel/Mine im Spiel': { page: 'landschaft', group: 'Mine' },
  'spiel/Eisenstollen im Spiel': { page: 'landschaft', group: 'Eisenstollen' },
  'spiel/Kristallhöhle im Spiel': { page: 'landschaft', group: 'Kristallhöhle' },
};

/** Name des Reiters für Stücke ohne Gruppe. */
export const LOOSE = 'Einzelstücke';

export interface Place {
  page: string;
  group: string;
}

/** Seite und Reiter eines Stücks; jedes Stück hat genau einen Platz. */
export function placeOf(part: PartId, group: string | undefined): Place {
  const name = group ?? LOOSE;
  const fixed = BY_PART[`${part}/${name}`];
  if (fixed) return fixed;
  const home = PAGES.find((page) => page.parts.includes(part));
  const page = (home?.groups.includes(name) ? home : PAGES.find((p) => p.groups.includes(name))) ?? home ?? PAGES[PAGES.length - 1];
  return { page: page.id, group: name };
}
