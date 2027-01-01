// Plätze der gemeinsamen Seiten (B-1573): König und Volk, Zauber, Menü und Anzeige, Klang, Film und Seekarte. Truppen und
// Zauber kommen aus data/, der Rest steht hier als kurze Liste: Kennung, Name, Wortstämme, gemalte Bilder des Spiels.

import { list, name, readData, record } from './gamedata';
import { picture } from './pictures';
import { slug, type Page, type Section, type Shape, type Slot } from './slots';
import { art } from './slotworlds';
import type { Paths } from './store';

type Row = [id: string, title: string, names: string[], ...pictures: string[]];

const rows = (paths: Paths, entries: Row[]): Slot[] =>
  entries.map(([id, title, names, ...pictures]) => ({ id, title, names, ...art(...pictures.map((piece) => [picture(paths, piece)])) }));
const section = (id: string, title: string, shape: Shape, slots: Slot[]): Section => ({ id, title, shape, slots });
const shared = (id: string, title: string, lead: string, sections: Section[]): Page => ({ id, key: id, title, lead, kind: 'shared', sections });

const KING: Row[] = [
  ['koenig', 'König', ['koenig-spiel-stand', 'koenig-stand', 'koenig-spiel-bogen']],
  ['reiten', 'Reiten', ['koenig-spiel-galopp', 'koenig-galopp', 'koenig-trab', 'koenig-schritt', 'koenig-spiel-schritt', 'film-koenig', 'koenig']],
  ['zweiter', 'Zweiter Spieler', ['koenig-spiel-zuzweit']],
  ['begleiter', 'Begleiter', ['begleiter'], 'figuren/begleiter'],
  ['hieb', 'Schwerthieb', ['koenig-spiel-hieb', 'koenig-schlag', 'koenig-hieb']],
  ['schild', 'Schild heben', ['koenig-spiel-schild', 'koenig-schild']],
  ['zauber', 'Zaubergeste', ['koenig-spiel-zauber', 'koenig-zauber']],
  ['banner', 'Banner tragen', ['banner-in-der-faust']],
  ['grasen', 'Pferd grast', ['grasen']],
];
const THINGS: Row[] = [
  ['muenze', 'Münzen und Krone', ['muenze'], 'objekte/muenzhaufen'],
  ['truhe', 'Truhen und Stern', ['objekte', 'doppeltruhe', 'truhe'], 'objekte/truhe'],
  ['zeichen', 'Rohstoffe und Ausrüstung', ['zeichen', 'traglast']],
  ['haendler', 'Händler', ['haendler'], 'objekte/haendlerstand-kauf'],
  ['einsiedler', 'Hütte des Einsiedlers', ['einsiedler'], 'gebaeude-paper/einsiedler-huette'],
  ['banner', 'Banner', ['feldzeichen', 'banner'], 'objekte/banner-angriff'],
  ['lagerfeuer', 'Lagerfeuer', ['lagerfeuer', 'lager-kleinteile'], 'gebaeude-paper/lagerfeuer'],
  ['fest', 'Fest', ['fest'], 'objekte/fest-laterne'],
  ['gatter', 'Gatter der Reittiere', ['gatter'], 'objekte/gatter'],
  ['geruest', 'Baugerüst', ['geruest', 'gerueste'], 'gebaeude-paper/geruest-4'],
  ['schaden', 'Schäden an Bauten', ['schaden', 'holzschaden', 'dorf-beschaedigt'], 'objekte/schutt'],
  ['geschosse', 'Pfeile und Geschosse', ['geschosse']],
  ['bewegt', 'Bewegte Kleinigkeiten', ['leben-film', 'klein-film']],
];
const FOLK = ['vagrant', 'peasant', 'craftsman'];
/** Truppen, die nur in data/paper.json stehen. */
const TROOP_TITLES: Record<string, string> = { craftsman: 'Handwerker', shieldWarrior: 'Schildkrieger', eliteShieldWarrior: 'Elite-Schildkrieger' };
const MORE: Record<string, string[]> = { craftsman: ['axt-am-baum', 'hammer-am-bau'] };

function king(paths: Paths): Slot[] {
  const body = picture(paths, 'figuren/monarch', 'stand');
  const mounted = art(body ? [body, picture(paths, 'figuren/monarch', 'stand+krone')] : []);
  return rows(paths, KING).map((slot) => (slot.id === 'koenig' ? { ...slot, ...mounted } : slot));
}

function people(paths: Paths): Page {
  const troops = readData(paths, 'troops');
  const slots = Object.entries(record(readData(paths, 'paper').truppen)).map(([id, piece]): Slot => {
    const leaf = String(piece).split('/').at(-1) ?? id;
    return { id, title: name(record(troops[id]).name, TROOP_TITLES[id] ?? id), names: [`${leaf}-film`, leaf, ...(MORE[id] ?? [])], ...art([picture(paths, String(piece))]) };
  });
  return shared('volk', 'König und Volk', 'Der König und alle, die für ihn arbeiten und kämpfen. Sie sehen in jeder Welt gleich aus.', [
    section('koenig', 'König', 'thing', king(paths)),
    section('volk', 'Volk', 'thing', [...slots.filter((slot) => FOLK.includes(slot.id)), ...rows(paths, [
      ['priesterin', 'Priesterin', ['priesterin'], 'figuren/priesterin'], ['schwertschmied', 'Schwertschmied', ['schwertschmied'], 'figuren/schwertschmied'],
    ])]),
    section('truppen', 'Truppen', 'thing', slots.filter((slot) => !FOLK.includes(slot.id))),
    section('dinge', 'Gegenstände', 'thing', rows(paths, THINGS)),
  ]);
}

/** Kürzere Namen einzelner Zauber. */
const SPELLS: Record<string, string[]> = { divineShield: ['zauber-schild'] };
const EFFECTS: Row[] = [
  ['treffer', 'Treffer', ['effekte-treffer']], ['bau', 'Fertiger Bau', ['effekte-bau']], ['bewegt', 'Alles in Bewegung', ['effekte-film']],
  ['zustaende', 'Warnring und Zustände', ['effekte-zeichen']], ['warnflaeche', 'Warnfläche der Bosse', ['gras', 'vorwarnung', 'troll', 'kristall', 'lava']],
  ['flammenspur', 'Flammenspur', ['flammenspur']], ['flaechenschlag', 'Flächenschlag', ['flaechenschlag']],
];

const spellsOf = (paths: Paths): { id: string; line: string; title: string }[] => {
  const texts = new Map(list(readData(paths, 'sounds').slots).map((slot) => [String(slot.id), String(slot.beschreibung ?? '').replace(/^Zauber /, '')]));
  return Object.entries(record(readData(paths, 'monarch').skills)).filter(([, skill]) => record(skill).kind === 'active')
    .map(([id, skill]) => ({ id, line: String(record(skill).line), title: texts.get(`sfx:skill:${id}`) ?? id }));
};

function magic(paths: Paths): Page {
  const spells = spellsOf(paths);
  const lines = Object.entries(record(readData(paths, 'monarch').lines)).filter(([id]) => spells.some((spell) => spell.line === id));
  return shared('zauber', 'Zauber', 'Die vier Klassen und alles, was im Kampf leuchtet.', [
    ...lines.map(([id, line]) => section(slug(name(record(line).name, id)), name(record(line).name, id), 'scene', spells.filter((spell) => spell.line === id)
      .map((spell) => ({ id: spell.id, title: spell.title, names: [`zauber-${slug(spell.title)}`, ...(SPELLS[spell.id] ?? [])] })))),
    section('effekte', 'Effekte', 'scene', rows(paths, EFFECTS)),
  ]);
}

const MENU: Row[] = [
  ['haupt', 'Hauptmenü', ['menue-haupt', 'szene-menue']], ['neu', 'Neues Spiel', ['menue-neu']], ['laden', 'Spielstände', ['menue-laden']],
  ['optionen', 'Optionen', ['menue-optionen']], ['tasten', 'Tasten', ['menue-tasten', 'tasten']], ['skills', 'Fähigkeiten', ['menue-skills']],
  ['insel', 'Lage der Insel', ['menue-insel']], ['weltauswahl', 'Weltauswahl', ['weltauswahl']], ['trophaeen', 'Trophäen', ['trophaeen']],
];
const DISPLAY: Row[] = [
  ['ruhe', 'Münzbeutel', ['anzeige-ruhe', 'anzeige-muenzregen']], ['tageszeit', 'Tageszeit', ['anzeige-tag', 'anzeige-daemmerung', 'anzeige-nacht']],
  ['welle', 'Angriff in der Nacht', ['anzeige-welle', 'ebene-sie-kommen', 'ebene-zwei-welle']], ['bauplatz', 'Bauplatz und Preis', ['anzeige-bauplatz', 'preisschilder', 'schild-saum', 'schilder-nacht']],
  ['hinweis', 'Hinweise', ['anzeige-hinweis', 'anzeige-zwei-hinweis']], ['zwei', 'Zu zweit', ['anzeige-zwei', 'burg-geteilt', 'ebene-zwei-spieler']],
  ['ebene', 'Name der Ebene', ['anzeige-ebene']], ['boss', 'Lebensbalken der Bosse', ['anzeige-boss', 'zwei-bosse']],
  ['radar', 'Umgebungsleiste', ['radar']], ['zeichen', 'Zeichen und Symbole', ['zeichen-gemalt', 'dinge-anzeige']],
];
const NATURE: Row[] = [
  ['wind', 'Laub und Wind', ['wind']], ['voegel-morgen', 'Vögel am Morgen', ['voegel-morgen', 'klang-natur-voegel-morgen']], ['voegel-tag', 'Vögel am Tag', ['voegel-tag', 'klang-natur-voegel-tag']],
  ['grillen', 'Grillen', ['grillen', 'klang-natur-grillen']], ['kauz', 'Waldkauz und Frösche', ['kauz']], ['fluss', 'Fluss', ['fluss', 'klang-natur-fluss']],
  ['feuer', 'Feuer', ['feuer', 'klang-natur-feuer']], ['sturm', 'Sturm', ['sturm']], ['flut', 'Flut', ['flut']], ['portal', 'Portal', ['klang-natur-portal']],
  ['mischung', 'Alles zusammen', ['klang-natur-szene', 'ein-tag', 'musik-ein-tag']],
];
const HOOVES: Row[] = [
  ['schritt', 'Schritt', ['huf-schritt', 'klang-natur-schritt']], ['trab', 'Trab', ['huf-trab', 'klang-natur-trab']], ['galopp', 'Galopp', ['huf-galopp', 'klang-natur-galopp']],
  ['tiefe', 'Hufe in der Tiefe', ['hufe-tiefe', 'ritt-wald-hoehle']], ['treppe', 'Treppe', ['treppe']],
];
const COINS: Row[] = [
  ['aufheben', 'Münze aufheben', ['muenze', 'muenzen-mehrere', 'gold-handvoll']], ['geben', 'Münze geben', ['muenze-geben', 'muenze-wurf']], ['bezahlen', 'Bezahlen', ['bezahlen']],
  ['anwerben', 'Anwerben', ['anwerben']], ['voll', 'Beutel voll', ['beutel-voll', 'muenze-abgelehnt']], ['bau', 'Bau fertig', ['bau-fertig']],
];
const BATTLE: Row[] = [
  ['pfeil', 'Pfeil', ['pfeil']], ['banner', 'Banner', ['banner']], ['ruf', 'Angriffsruf', ['angriffsruf']], ['boss', 'Boss fällt', ['klang-boss-fall']],
];
const BUTTONS: Row[] = [
  ['musik', 'Musik im Hauptmenü', ['musik-menue']], ['zeiger', 'Zeiger bewegen', ['menue-zeiger']], ['bestaetigen', 'Bestätigen', ['menue-bestaetigen']], ['zurueck', 'Zurück', ['menue-zurueck']],
  ['abgelehnt', 'Abgelehnt', ['menue-abgelehnt']], ['pause', 'Pause und weiter', ['menue-pause', 'menue-weiter']], ['zusammen', 'Alles zusammen', ['menue-im-spiel']],
];

const kebab = (id: string): string => id.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

function sound(paths: Paths): Page {
  const spells = spellsOf(paths).map(({ id, title }): Slot => ({ id, title, names: [`klang-${kebab(id)}`] }));
  return shared('klang', 'Klang', 'Natur, Hufe, Münzen, Kampf und Menü zum Anhören. Die Musik steht bei ihrer Welt.', [
    section('natur', 'Natur', 'sound', rows(paths, NATURE)), section('hufe', 'Pferd', 'sound', rows(paths, HOOVES)), section('muenzen', 'Münzen und Bau', 'sound', rows(paths, COINS)),
    section('kampf', 'Kampf', 'sound', rows(paths, BATTLE)), section('zauber', 'Zauber', 'sound', spells), section('menue', 'Menü', 'sound', rows(paths, BUTTONS)),
  ]);
}

const FILM: Row[] = [
  ['ganz', 'Der ganze Startfilm (Trailer)', ['film-ganz', 'trailer', 'film-trailer']], ['wald', 'Morgenritt', ['film-wald']], ['abend', 'Die Sonne sinkt', ['film-abend']], ['portal', 'Die Gier kommt', ['film-portal']],
  ['kampf', 'Nacht an der Mauer', ['film-kampf']], ['ausbau', 'Das Dorf wächst', ['film-ausbau']], ['klassen', 'Klassen gegen den Boss', ['film-klassen']],
  ['haeuptling', 'Der Häuptling', ['film-haeuptling']], ['titel', 'Titel', ['film-titel']],
];
const CHART: Row[] = [
  ['allein', 'Allein', ['nw83-karte-allein', 'seekarte-allein']], ['zu-zweit', 'Zu zweit', ['nw83-karte-zu-zweit', 'seekarte-zu-zweit']], ['wartet', 'Warten auf den anderen', ['nw83-karte-wartet']],
  ['viele', 'Viele Inseln', ['nw83-karte-viele', 'seekarte-spiel-zwoelf', 'seekarte-spiel-sechs']], ['blaettern', 'Blättern', ['seekarte-blaettern']], ['inseln', 'Alle Inseln', ['seekarte-inseln', 'seekarte']],
];
const SENTENCES = 10;

function film(paths: Paths): Page {
  const spoken = Array.from({ length: SENTENCES }, (_, i): Row => {
    const nr = String(i + 1).padStart(2, '0');
    return [`satz-${i + 1}`, `Satz ${i + 1}`, [`intro-${nr}`]];
  });
  return shared('film', 'Film und Seekarte', 'Der Startfilm mit seinen Szenen, die gesprochene Einleitung und die Karte zwischen den Inseln.', [
    section('startfilm', 'Startfilm', 'scene', rows(paths, FILM)),
    section('einleitung', 'Gesprochene Einleitung', 'sound', [...rows(paths, spoken), ...rows(paths, [['tonspur', 'Tonspur des Films', ['startfilm']]])]),
    section('seekarte', 'Seekarte', 'scene', rows(paths, CHART)),
  ]);
}

export function sharedPages(paths: Paths): Page[] {
  return [
    people(paths), magic(paths),
    shared('anzeige', 'Menü und Anzeige', 'Alle Menüs, die Schrift und was über dem Spielbild liegt.', [
      section('menue', 'Menü', 'scene', rows(paths, MENU)), section('anzeige', 'Anzeige im Spiel', 'scene', rows(paths, DISPLAY)),
      section('schrift', 'Schrift', 'scene', rows(paths, [['menue', 'Schrift im Menü', ['schrift-menue']], ['zeichen', 'Alle Zeichen', ['schrift-zeichen']]])),
    ]),
    sound(paths), film(paths),
  ];
}
