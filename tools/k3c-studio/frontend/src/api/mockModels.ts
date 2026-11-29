import type { AvailableModel, InstalledModel, ModelsBackend } from './typesModels';

// Erfundene Modelle der Einstellungsseite; ein Download läuft je Abfrage ein Stück weiter.

export function mockModels(): ModelsBackend {
  let installed: InstalledModel[] = [
    { path: 'models/vision/Qwen3.5-4B-Q4_K_M.gguf', name: 'Qwen3.5-4B-Q4_K_M.gguf', purpose: 'vision', sizeMb: 3242, mmproj: true, standard: true },
    { path: 'models/vision/gemma-4-E4B-it-Q4_0.gguf', name: 'gemma-4-E4B-it-Q4_0.gguf', purpose: 'vision', sizeMb: 4912, mmproj: true, standard: false },
    { path: 'models/ggml-large-v3.bin', name: 'ggml-large-v3.bin', purpose: 'speech', sizeMb: 2952, mmproj: false, standard: false },
  ];
  let available: AvailableModel[] = [
    { id: 'beispiel', name: 'Textmodell (Beispiel)', purpose: 'Spec ändern', license: 'Apache-2.0', sizeMb: 5000, state: 'idle', doneMb: 0, error: '' },
  ];
  const set = (id: string, patch: Partial<AvailableModel>) => {
    available = available.map((m) => (m.id === id ? { ...m, ...patch } : m));
  };
  return {
    modelsStatus: async () => {
      available = available.map((m) => {
        if (m.state !== 'running') return m;
        const doneMb = Math.min(m.sizeMb, m.doneMb + 500);
        return { ...m, doneMb, state: doneMb === m.sizeMb ? 'done' : 'running' };
      });
      return { runtime: true, runtimeDir: 'models/vision/llama', gpu: 'AMD Radeon RX 6700 XT', freeMb: 103424, installed, available, message: '' };
    },
    modelsStandard: async (path) => {
      installed = installed.map((m) => ({ ...m, standard: m.path === path }));
    },
    modelsDelete: async (path, confirm) => {
      if (!confirm) throw new Error('Löschen nicht bestätigt');
      installed = installed.filter((m) => m.path !== path);
    },
    modelsAdd: async (source) => {
      const name = source.split(/[\\/]/).pop() ?? '';
      if (!name.endsWith('.gguf')) throw new Error('nur .gguf-Dateien');
      installed = [...installed, { path: `models/text/${name}`, name, purpose: 'text', sizeMb: 1000, mmproj: false, standard: false }];
      return `models/text/${name}`;
    },
    modelsOpenFolder: async () => undefined,
    modelsTest: async () => ({ model: installed.find((m) => m.standard)?.name ?? '', text: 'blau.', seconds: 4.2 }),
    modelsDownload: async (id) => set(id, { state: 'running', error: '' }),
    modelsPause: async (id) => set(id, { state: 'paused' }),
    modelsCancel: async (id) => set(id, { state: 'idle', doneMb: 0 }),
  };
}
