// Was ein gemaltes Stück ausmacht: Kennung, Maßstab und Bewegungen. Jede Datei in assets/<gruppe>/ liefert davon eine Liste.
import type { Ebenen } from './bake';

/** Bildpunkte je Unit bei 1080p und einer Ansicht: Der Monarch zu Pferd ist dann 172 Punkte hoch. */
export const MASSSTAB = 45.3;
/** Höhe des Monarchen zu Pferd in Punkten, die Bezugsgröße aller Figuren. */
export const M = 172;

export interface Bewegung {
  frames: number;
  /** Bilder je Sekunde; bei `frames: 1` ohne Bedeutung. */
  fps: number;
  /** Weg je Umlauf in Units: Das Spiel schreibt die Phase damit aus der Strecke fort, die Füße rutschen nicht. */
  weg?: number;
  /** Merkpunkte je Bild in Units ab Fußpunkt, y nach unten (Hand, Klingenspitze, Laterne): Dort setzt das Spiel Licht und Geschosse an. */
  punkte?: (i: number, frames: number) => Record<string, [number, number]>;
  /** Malt Bild `i` von `frames`; Schleifen gehen bei i = frames in i = 0 über. */
  male: (i: number, frames: number) => Ebenen;
}

export interface Stueck {
  /** `<gruppe>/<id>`, Ordner unter public/grafik/gemalt. */
  id: string;
  /** Bildpunkte je Unit im gemalten Bild, meist MASSSTAB. */
  masstab?: number;
  /** Bild läuft in x ohne Naht um (Panorama); dann bleiben Breite und Höhe unbeschnitten. */
  ring?: boolean;
  /** Die Deckkraft trägt einen Wert statt Deckung (Datenbild): Das Spiel lädt das Bild dann unverändert. */
  roh?: boolean;
  bewegungen: Record<string, Bewegung>;
}
