// Seite „Einstellungen“ (B-1297): lokale Modelle. Backend: rust/tools/crates/k3c-studio/src/localmodels.

export interface InstalledModel {
  /** Pfad relativ zur Repo-Wurzel, z. B. `models/vision/x.gguf`. */
  path: string;
  name: string;
  purpose: 'text' | 'vision' | 'speech';
  sizeMb: number;
  mmproj: boolean;
  standard: boolean;
}

export interface AvailableModel {
  id: string;
  name: string;
  purpose: string;
  license: string;
  sizeMb: number;
  state: 'idle' | 'running' | 'paused' | 'done' | 'error';
  doneMb: number;
  error: string;
}

export interface ModelsStatus {
  runtime: boolean;
  runtimeDir: string;
  gpu: string;
  freeMb: number;
  installed: InstalledModel[];
  available: AvailableModel[];
  /** Fehler der Download-Liste, sonst leer. */
  message: string;
}

export interface ModelTest {
  model: string;
  text: string;
  seconds: number;
}

export interface ModelsBackend {
  modelsStatus(): Promise<ModelsStatus>;
  modelsStandard(path: string): Promise<void>;
  modelsDelete(path: string, confirm: boolean): Promise<void>;
  modelsAdd(source: string): Promise<string>;
  modelsOpenFolder(): Promise<void>;
  modelsTest(): Promise<ModelTest>;
  modelsDownload(id: string): Promise<void>;
  modelsPause(id: string): Promise<void>;
  modelsCancel(id: string): Promise<void>;
}
