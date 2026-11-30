// „Neu zeichnen“ (B-1298). Backend: rust/tools/crates/k3c-studio/src/revise.

/** Überarbeiten (`edit`) oder eine Variation ableiten (B-1299). */
/** `new` und `rewrite`: das Modell liefert die ganze Spec (B-1313). */
export type Art = 'edit' | 'copy' | 'variant' | 'stage' | 'new' | 'rewrite';

/** `claude` = Claude CLI, sonst das lokale Standardmodell. */
export type ReviseModell = 'lokal' | 'claude';

export interface Variation {
  /** Vorgeschlagene, nach „anlegen“ die vergebene ID; bei Ausbaustufen die Stufe. */
  id: string;
  unterschiede: string[];
  angelegt: boolean;
}

export interface ReviseState {
  phase: 'idle' | 'running' | 'proposal' | 'applying' | 'unchanged' | 'rejected';
  /** Nummer des Laufs; Bilder und Übernehmen nennen sie. */
  lauf: number;
  /** Asset des Laufs. */
  id: string;
  seconds: number;
  model: string;
  felder: { pfad: string; alt: unknown; neu: unknown }[];
  animationen: string[];
  vorbilder: string[];
  fehler: { feld: string; regel: string; text: string } | null;
  /** Rohe Antwort des Modells. */
  antwort: string;
  art: Art;
  variationen: Variation[];
}

export interface ReviseBackend {
  reviseStart(id: string, teil: string, text: string, vorbilder: string[], hinweis: string, art: Art, anzahl: number, modell: ReviseModell): Promise<void>;
  reviseStatus(): Promise<ReviseState>;
  reviseCancel(): Promise<void>;
  /** Frame des Vorschlags als Data-URL. */
  reviseFrame(lauf: number, animation: string, frame: number): Promise<string>;
  reviseApply(lauf: number): Promise<void>;
  reviseDiscard(): Promise<void>;
  reviseVariationFrame(lauf: number, index: number, animation: string, frame: number): Promise<string>;
  /** Schreibt genau die gewählte Variation unter `id` (bei Ausbaustufen leer). */
  reviseCreate(lauf: number, index: number, id: string): Promise<void>;
}
