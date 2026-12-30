// Teile (Buchstabe im Code) und die Datenformen der Vorschau (B-1331, B-1332). Wo ein Stück steht, sagt pages.ts.

/** `letter` ist der Buchstabe im Code (F14). */
export const PARTS = [
  { id: 'spiel', title: 'Im Spiel', letter: 'S' },
  { id: 'szenen', title: 'Szenen', letter: 'S' },
  { id: 'gegner', title: 'Gegner der Oberwelt', letter: 'F' },
  { id: 'zauber', title: 'Zauber des Monarchen', letter: 'Z' },
  { id: 'koenig', title: 'König', letter: 'F' },
  { id: 'volk', title: 'Volk', letter: 'F' },
  { id: 'bauten', title: 'Gebäude und Objekte', letter: 'B' },
  { id: 'landschaft', title: 'Landschaft', letter: 'L' },
  { id: 'menue', title: 'Menü und Anzeige', letter: 'M' },
  { id: 'klang', title: 'Klang', letter: 'K' },
] as const;

export type PartId = (typeof PARTS)[number]['id'];

/** Ein Stück: Code und Nummer ändern sich nie, der Name verbindet spätere Fassungen mit ihm. */
export interface Piece {
  code: string;
  name: string;
  title: string;
  part: PartId;
  group?: string;
  /** Kennung der Welt, wenn es das nur dort gibt; die Seite zeigt es dann nur bei dieser Welt */
  world?: string;
  /** nicht gewählt: steht unter „Abgelegt“, der Code bleibt */
  shelved?: boolean;
  /** warum es abgelegt ist */
  reason?: string;
}

export interface Version {
  nr: number;
  file: string;
  /** kleine Ausgabe für die Übersicht; fehlt ohne ffmpeg */
  small?: string;
  time: number;
  note?: string;
  sum: string;
  /** aus dem Rezept gebaut: Schlüssel aus Rezept, Spiel, Daten und Blättern (build/) */
  built?: string;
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
