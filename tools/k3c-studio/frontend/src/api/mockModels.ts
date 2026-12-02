import type { AvailableModel, InstalledModel, ModelsBackend } from './typesModels';

// Erfundene Modelle der Einstellungsseite; ein Download läuft je Abfrage ein Stück weiter.

const offer = (id: string, name: string, purpose: string, license: string, sizeMb: number): AvailableModel =>
  ({ id, name, purpose, license, sizeMb, state: 'idle', doneMb: 0, error: '' });

const step = (m: AvailableModel): AvailableModel => {
  if (m.state !== 'running') return m;
  const doneMb = Math.min(m.sizeMb, m.doneMb + Math.ceil(m.sizeMb / 10));
  return { ...m, doneMb, state: doneMb === m.sizeMb ? 'done' : 'running' };
};

export function mockModels(): ModelsBackend {
  let installed: InstalledModel[] = [
    { path: 'models/vision/Qwen3.5-4B-GGUF/Qwen3.5-4B-Q4_K_M.gguf', name: 'Qwen3.5-4B-Q4_K_M.gguf', purpose: 'vision', sizeMb: 3242, mmproj: true, standard: true },
    { path: 'models/vision/gemma-4-E4B-it-GGUF/gemma-4-E4B-it-Q4_0.gguf', name: 'gemma-4-E4B-it-Q4_0.gguf', purpose: 'vision', sizeMb: 4912, mmproj: true, standard: false },
    { path: 'models/whisper/ggml-large-v3.bin', name: 'ggml-large-v3.bin', purpose: 'speech', sizeMb: 2952, mmproj: false, standard: false },
  ];
  let available = [offer('beispiel', 'Textmodell (Beispiel)', 'Spec ändern', 'Apache-2.0', 5000)];
  // Die Laufzeit gilt im Mock als gefunden; die Varianten zeigt die Seite erst ohne Laufzeit.
  let runtimes = [
    offer('llama-vulkan-x64', 'llama.cpp b12776 Vulkan', 'Vulkan (Grafikkarte von Intel, AMD, NVIDIA), empfohlen', 'MIT', 37),
    offer('llama-cpu-x64', 'llama.cpp b12776 CPU', 'Nur CPU', 'MIT', 24),
  ];
  const shared = 'C:\\WORKSPACE\\AI\\models';
  let modelsDir = shared;
  const set = (id: string, patch: Partial<AvailableModel>) => {
    const apply = (m: AvailableModel) => (m.id === id ? { ...m, ...patch } : m);
    available = available.map(apply);
    runtimes = runtimes.map(apply);
  };
  return {
    modelsStatus: async () => {
      available = available.map(step);
      runtimes = runtimes.map(step);
      const modelsFrom = modelsDir === shared ? 'LOCAL_AI_HOME' : 'Einstellung (models/ordner.json)';
      return {
        modelsDir, modelsDirError: '', modelsFrom, modelsShared: modelsDir === shared, runtime: true,
        runtimeDir: 'C:\\WORKSPACE\\AI\\runtimes\\llama.cpp\\b12776-vulkan-x64', runtimeFrom: 'LOCAL_AI_HOME', notes: [],
        gpu: 'AMD Radeon RX 6700 XT', freeMb: 103424, installed, available, runtimes, message: '',
      };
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
      const path = `models/text/${name.replace(/\.gguf$/, '')}/${name}`;
      installed = [...installed, { path, name, purpose: 'text', sizeMb: 1000, mmproj: false, standard: false }];
      return path;
    },
    modelsOpenFolder: async () => undefined,
    modelsTest: async () => ({ model: installed.find((m) => m.standard)?.name ?? '', text: 'blau.', seconds: 4.2 }),
    modelsDownload: async (id) => set(id, { state: 'running', error: '' }),
    modelsPause: async (id) => set(id, { state: 'paused' }),
    modelsCancel: async (id) => set(id, { state: 'idle', doneMb: 0 }),
    modelsFolder: async (dir) => {
      if (dir && !/^([a-z]:[\\/]|\\\\)/i.test(dir)) throw new Error('nur ein absoluter Pfad, z. B. D:\\k3c-models');
      modelsDir = dir || shared;
      return { dir: modelsDir, files: installed.length, sizeMb: installed.reduce((n, m) => n + m.sizeMb, 0) };
    },
  };
}
