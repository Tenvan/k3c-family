// Teile der Übersicht in Anzeige-Reihenfolge und die Datenformen der Vorschau (B-1331, B-1332).

/** `letter` ist der Buchstabe im Code (F14), `wide` zeigt die Karten groß. */
export const PARTS = [
  { id: 'spiel', title: 'Im Spiel', letter: 'S', wide: true },
  { id: 'szenen', title: 'Szenen', letter: 'S', wide: true },
  { id: 'gegner', title: 'Gegner der Oberwelt', letter: 'F', wide: false },
  { id: 'zauber', title: 'Zauber des Monarchen', letter: 'Z', wide: false },
  { id: 'koenig', title: 'König', letter: 'F', wide: false },
  { id: 'volk', title: 'Volk', letter: 'F', wide: false },
  { id: 'bauten', title: 'Gebäude und Objekte', letter: 'B', wide: false },
  { id: 'landschaft', title: 'Landschaft', letter: 'L', wide: false },
  { id: 'menue', title: 'Menü und Anzeige', letter: 'M', wide: false },
  { id: 'klang', title: 'Klang', letter: 'K', wide: false },
] as const;

export type PartId = (typeof PARTS)[number]['id'];

/** Ein Stück: Code und Nummer ändern sich nie, der Name verbindet spätere Fassungen mit ihm. */
export interface Piece {
  code: string;
  name: string;
  title: string;
  part: PartId;
  group?: string;
  /** nicht gewählt: steht unter „Abgelegt“, der Code bleibt */
  shelved?: boolean;
}

export interface Version {
  nr: number;
  file: string;
  /** kleine Ausgabe für die Übersicht; fehlt ohne ffmpeg */
  small?: string;
  time: number;
  note?: string;
  sum: string;
}

/** Arbeitsbild eines Malers: eigener Nummernkreis ab E501, nur der letzte Stand. */
export interface Sketch {
  nr: number;
  file: string;
  title: string;
  time: number;
}

export const WISH_STATUS = ['offen', 'in Arbeit', 'erledigt', 'zurückgezogen'] as const;
export type WishStatus = (typeof WISH_STATUS)[number];

/** Änderungswunsch an einem Stück: Rasterfeld, Lage (0 bis 1) und bei Filmen die Sekunde. */
export interface Wish {
  nr: number;
  code: string;
  version: number;
  field?: number;
  x?: number;
  y?: number;
  second?: number;
  text: string;
  time: number;
  status: WishStatus;
  answer?: string;
}

/** codes.json, eingecheckt. */
export interface Codes {
  next: number;
  pieces: Piece[];
}

/** .preview/state.json, nicht eingecheckt. */
export interface State {
  /** Abschrift aus codes.json: Fehlt dort nach einem Branchwechsel ein Stück, kommt es von hier zurück. */
  pieces: Piece[];
  versions: Record<string, Version[]>;
  sketches: Record<string, Sketch>;
  nextSketch: number;
  wishes: Wish[];
  nextWish: number;
}
