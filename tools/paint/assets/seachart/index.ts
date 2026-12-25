// Stücke der gemalten Seekarte „Lebendes Meer“ (B-1382): Meer, Inseln je Welt, Schiff, Zeichen und Schmuck. Anordnung und Bedeutung stehen in
// `data/painted-scenes/sea-chart.json`. Eine Unit = ein Bildpunkt der Karte bei 1080p; Fußpunkt ist die Stelle, die das Spiel setzt.
import { Bild, skaliere, type Bewegung, type Ebenen, type Stueck } from '../../core';
import { ABENDWOLKE, maleWolke, maleWolkenschatten, NEBELART } from './clouds';
import { maleGlanz } from './glints';
import { malePlan, type Plan } from './isle';
import { camelot, hochland, kreideklippen } from './isles-britain';
import { feuerberg, fuerstenland, kirschpagode } from './isles-east';
import { alpenquelle, hansestadt, loreley, waldburg, wattenmeer } from './isles-forest';
import { oase, pyramiden, tempelinsel } from './isles-nile';
import { maleEcke, maleKompass, maleLeiste, maleNamensband, maleTitelband, maleWeiter } from './ornament';
import { BREIT, DUNSTHOEHE, KACHELBREITE, LICHTDICHTE, malebahn, malehimmel, malelicht, malemeer } from './sea';
import { maleSchiff } from './ship';
import { maleBanner, maleGischt, malePerle, maleRing, maleSiegel } from './signs';
import { malekueste } from './sky';

const still = (male: () => Ebenen): Bewegung => ({ frames: 1, fps: 1, male });
const schleife = (frames: number, fps: number, male: (t: number) => Ebenen): Bewegung => ({ frames, fps, male: (i, n) => male(i / n) });
const stueck = (name: string, bewegungen: Record<string, Bewegung>, dichte = 1): Stueck => ({ id: `seekarte/${name}`, masstab: dichte, bewegungen });

const flaeche = (male: () => Bild, fy = 0): Bewegung => still(() => ({ farbe: male(), fx: 0, fy }));
/** Nahtlose Kachel: unbeschnitten und ohne Rand, damit das Spiel sie Kante an Kante legen kann. */
const kachel = (name: string, male: () => Bild, fy = 0): Stueck => ({ ...stueck(name, { ruhe: flaeche(male, fy) }), ring: true });
const verkleinert = (e: Ebenen, k: number): Ebenen => ({ farbe: skaliere(e.farbe, e.farbe.w * k, e.farbe.h * k), fx: e.fx * k, fy: e.fy * k });
/** Weiche Bilder in halber Dichte: sieht gleich aus und kostet ein Viertel. */
const halb = (e: Ebenen): Ebenen => verkleinert(e, 0.5);

/** Schmuck am Rand, für rechts und unten gespiegelt; Fußpunkt bleibt die Ecke, an der das Spiel ihn anlegt. */
const rand = (male: () => Ebenen, rechts = false, unten = false): Bewegung => still(() => {
  const q = male().farbe, m = new Bild(q.w, q.h).fuelle((x, y) => {
    const i = ((unten ? q.h - 1 - y : y) * q.w + (rechts ? q.w - 1 - x : x)) * 4, a = q.d[i + 3];
    return a > 0 ? [q.d[i] / a, q.d[i + 1] / a, q.d[i + 2] / a, a] : null;
  });
  return { farbe: m, fx: rechts ? q.w : 0, fy: unten ? q.h : 0 };
});
/** Kantenlänge der Ecken; die Leisten füllen genau den Rest zwischen ihnen. */
const ECKE = 210, eck = () => maleEcke(ECKE), quer = (b: number) => () => maleLeiste(b - ECKE * 2, false), hochkant = () => maleLeiste(BREIT.h - ECKE * 2, true);

/** Inseln: Name des Bildes = Name in `islands` der Anordnung. */
export const INSELN: Record<string, () => Plan> = {
  alpenquelle, waldburg, loreley, hansestadt, wattenmeer, kirschpagode, fuerstenland, feuerberg, pyramiden, tempelinsel, oase, kreideklippen, camelot, hochland,
};
/** Fahrtrichtungen gegen den Uhrzeigersinn ab Osten, je 45 Grad. */
export const RICHTUNGEN = ['ost', 'nordost', 'nord', 'nordwest', 'west', 'suedwest', 'sued', 'suedost'];
/** Dichte des Schiffs: Auf der Karte steht es bis zum 1,4-fachen. */
const SCHIFFSDICHTE = 1.4;
const BAHNDICHTE = 0.7, KUESTENHOEHE = 64;
const WOLKEN: [string, number, number, number, number][] = [['gross', 620, 300, 46, 3], ['breit', 760, 260, 50, 29], ['klein', 460, 220, 34, 12]];

export const stuecke: Stueck[] = [
  stueck('himmel', { breit: flaeche(() => malehimmel(BREIT)) }),
  kachel('kueste', () => malekueste(KACHELBREITE, KUESTENHOEHE), KUESTENHOEHE),
  kachel('meer', () => malemeer(BREIT.h - BREIT.hh)),
  // Der Fußpunkt ist der Horizont: Der Dunst reicht darüber hinaus bis vor die Küsten
  stueck('abendlicht', { breit: flaeche(() => malelicht(BREIT), DUNSTHOEHE * LICHTDICHTE) }, LICHTDICHTE),
  stueck('sonnenbahn', { ruhe: schleife(8, 7, (t) => verkleinert(malebahn(t), BAHNDICHTE)) }, BAHNDICHTE),
  // Sieben Bilder: So viele passen in eine Zeile des Rasters, eine zweite bliebe fast leer und kostete 5 MiB
  stueck('wellenglanz', { ruhe: schleife(7, 6, maleGlanz) }),
  stueck('wolken', Object.fromEntries(WOLKEN.map(([name, ...w]) => [name, still(() => maleWolke(...w, ABENDWOLKE))]))),
  stueck('wolkenschatten', Object.fromEntries(WOLKEN.map(([name, ...w]) => [name, still(() => halb(maleWolkenschatten(...w)))])), 0.5),
  stueck('nebel', { dicht: still(() => maleWolke(520, 260, 40, 8, NEBELART)), schleier: still(() => maleWolke(440, 200, 30, 21, NEBELART)) }),
  ...Object.entries(INSELN).map(([name, plan]) => stueck(`insel-${name}`, { ruhe: still(() => malePlan(plan())) })),
  stueck('schiff', Object.fromEntries(RICHTUNGEN.map((r, i) => [r, schleife(6, 5, (t) => maleSchiff((i * Math.PI) / 4, t * Math.PI * 2, SCHIFFSDICHTE))])), SCHIFFSDICHTE),
  stueck('gischt', Object.fromEntries([1, 2, 3].map((k) => [`fleck-${k}`, schleife(8, 5, (t) => maleGischt(t, k * 31))]))),
  stueck('banner', { ruhe: schleife(8, 7, (t) => maleBanner(t * Math.PI * 2)) }),
  stueck('siegel', { ruhe: still(maleSiegel) }),
  stueck('leuchtring', { ruhe: schleife(12, 8, (t) => halb(maleRing(t, 232, 150))) }, 0.5),
  stueck('perle', { hell: still(() => malePerle(1)), mittel: still(() => malePerle(0.6)), matt: still(() => malePerle(0.15)) }),
  stueck('titelband', { breit: still(() => maleTitelband(520, 74, true)) }),
  stueck('namensband', { ruhe: still(() => maleNamensband(220, 34)) }),
  // Fußzeile für Wählen, Segel setzen und Zurück; darüber hinaus eine Fläche für „Warten auf Spieler 2“
  stueck('fusszeile', { breit: still(() => maleNamensband(760, 42)) }),
  stueck('hinweis', { ruhe: still(() => maleNamensband(440, 44)) }),
  stueck('weiter', { links: still(() => maleWeiter(-1)), rechts: still(() => maleWeiter(1)) }),
  stueck('kompassrose', { ruhe: still(() => maleKompass(96)) }),
  stueck('rahmen', { 'ecke-lo': rand(eck), 'ecke-ro': rand(eck, true), 'ecke-lu': rand(eck, false, true), 'ecke-ru': rand(eck, true, true) }),
  stueck('leiste', {
    'oben-breit': rand(quer(BREIT.w)), 'unten-breit': rand(quer(BREIT.w), false, true), links: rand(hochkant), rechts: rand(hochkant, true),
  }),
];
