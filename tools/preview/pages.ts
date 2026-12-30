// Alle Seiten der Vorschau in der Folge des Menüs (B-1573): Start, Welten, Tiefen, Gemeinsames, Werkbank. Die Welten und
// Tiefen baut slotworlds.ts aus den Spieldaten, das Gemeinsame slotshared.ts.

import type { PageKind, Page, Section } from './slots';
import { sharedPages } from './slotshared';
import { groundPages } from './slotworlds';
import type { Paths } from './store';

/** Überschriften im Menü. */
export const MENU: { kind: PageKind; title: string }[] = [
  { kind: 'start', title: '' }, { kind: 'world', title: 'Welten' }, { kind: 'depth', title: 'Tiefen' }, { kind: 'shared', title: 'Überall gleich' }, { kind: 'bench', title: '' },
];

const START: Page = {
  id: 'start', key: 'start', title: 'Start', kind: 'start', lead: 'Der Startfilm, der Stand der Welten und was zuletzt dazugekommen ist.',
  sections: [{ id: 'neu', title: 'Überblick', shape: 'scene', slots: [] }, { id: 'wuensche', title: 'Gemerkte Änderungen', shape: 'scene', slots: [] }],
};

const loose = (id: string, title: string): Section => ({ id, title, shape: 'scene', slots: [] });
/** Die Werkbank hat keine festen Plätze: Hier steht je Stück eine Kachel. */
export const BENCH: Page = {
  id: 'werkbank', key: 'werkbank', title: 'Werkbank', kind: 'bench', lead: 'Entwürfe, Vergleiche und Arbeitsbilder. Nichts davon ist im Spiel zu sehen.',
  sections: [
    loose('entwuerfe', 'Entwürfe'), loose('bausteine', 'Bausteine'), loose('vergleiche', 'Vergleiche'), loose('befunde', 'Befunde'), loose('ohne-platz', 'Ohne Platz'),
    loose('skizzen', 'Skizzen'), loose('abgelegt', 'Abgelegt'),
  ],
};

export const allPages = (paths: Paths): Page[] => [START, ...groundPages(paths), ...sharedPages(paths), BENCH];
