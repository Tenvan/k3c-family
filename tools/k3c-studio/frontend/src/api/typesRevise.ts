// „Neu zeichnen“ (B-1298). Backend: rust/tools/crates/k3c-studio/src/revise.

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
}

export interface ReviseBackend {
  reviseStart(id: string, teil: string, text: string, vorbilder: string[], hinweis: string): Promise<void>;
  reviseStatus(): Promise<ReviseState>;
  reviseCancel(): Promise<void>;
  /** Frame des Vorschlags als Data-URL. */
  reviseFrame(lauf: number, animation: string, frame: number): Promise<string>;
  reviseApply(lauf: number): Promise<void>;
  reviseDiscard(): Promise<void>;
}
