// @vitest-environment happy-dom
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { backend } from '../api';
import { buttons, mount, unmount } from '../assets/testing';
import { until } from '../assets/catalog/catalogTesting';
import { ModelsPage } from './ModelsPage';

// B-1297/AC-01 bis AC-04 (Oberfläche; das Backend prüfen die Rust-Tests von localmodels).

afterEach(() => {
  unmount();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

async function page() {
  const host = await mount(<ModelsPage />);
  await until('Modelle', () => host.querySelector('[data-model]'));
  return host;
}

const click = async (el: Element) => act(async () => (el as HTMLElement).click());
const row = (host: HTMLElement, name: string) => host.querySelector<HTMLElement>(`[data-model="${name}"]`)!;

describe('Einstellungen: Lokale Modelle (B-1297)', () => {
  it('AC-01: Laufzeit, Modelle mit Größe und Standardwahl', async () => {
    const standard = vi.spyOn(backend, 'modelsStandard');
    const host = await page();
    expect(host.textContent).toContain('· gefunden');
    expect(host.textContent).toContain('AMD Radeon RX 6700 XT');
    expect(row(host, 'Qwen3.5-4B-Q4_K_M.gguf').textContent).toContain('3.242 MB');
    expect(row(host, 'ggml-large-v3.bin').querySelector('[role="radio"], input[type="radio"]')).toBeNull();
    await click(row(host, 'gemma-4-E4B-it-Q4_0.gguf').querySelector('[role="radio"], input[type="radio"]')!);
    expect(standard).toHaveBeenCalledWith('models/vision/gemma-4-E4B-it-GGUF/gemma-4-E4B-it-Q4_0.gguf');
  });

  it('AC-02: Herunterladen, Anhalten, Fortsetzen, Abbrechen', async () => {
    const host = await page();
    const name = 'Textmodell (Beispiel)';
    for (const [knopf, danach] of [['Herunterladen', 'Anhalten'], ['Anhalten', 'Fortsetzen'], ['Fortsetzen', 'Anhalten'], ['Abbrechen', 'Herunterladen']]) {
      await click(buttons(row(host, name), knopf)[0]);
      await until(danach, () => buttons(row(host, name), danach).length > 0);
    }
  });

  it('AC-03: Löschen erst nach Bestätigung, mit Warnung bei Spracherkennung', async () => {
    const del = vi.spyOn(backend, 'modelsDelete');
    const host = await page();
    await click(buttons(row(host, 'ggml-large-v3.bin'), 'Löschen')[0]);
    await until('Rückfrage', () => document.body.textContent?.includes('Die Workbench kann es dann nicht mehr nutzen.'));
    expect(del).not.toHaveBeenCalled();
    await click(buttons(document.body, 'Endgültig löschen')[0]);
    expect(del).toHaveBeenCalledWith('models/whisper/ggml-large-v3.bin', true);
    await until('entfernt', () => !row(host, 'ggml-large-v3.bin'));
  });

  it('B-1308/AC-05: ohne Laufzeit llama.cpp laden, anhalten, fortsetzen, abbrechen', async () => {
    const real = backend.modelsStatus.bind(backend);
    vi.spyOn(backend, 'modelsStatus').mockImplementation(async () => ({ ...(await real()), runtime: false, gpu: '' }));
    const download = vi.spyOn(backend, 'modelsDownload');
    const host = await page();
    expect(host.textContent).toContain('· fehlt');
    const name = 'llama.cpp b12776 Vulkan';
    expect(row(host, name).textContent).toContain('37 MB');
    expect(row(host, 'llama.cpp b12776 CPU')).toBeTruthy();
    for (const [knopf, danach] of [['Herunterladen', 'Anhalten'], ['Anhalten', 'Fortsetzen'], ['Fortsetzen', 'Anhalten'], ['Abbrechen', 'Herunterladen']]) {
      await click(buttons(row(host, name), knopf)[0]);
      await until(danach, () => buttons(row(host, name), danach).length > 0);
    }
    expect(download).toHaveBeenCalledWith('llama-vulkan-x64');
  });

  it('AC-04: Testlauf und Ordner öffnen', async () => {
    const open = vi.spyOn(backend, 'modelsOpenFolder');
    const host = await page();
    await click(buttons(host, 'Ordner öffnen')[0]);
    expect(open).toHaveBeenCalled();
    await click(buttons(host, 'Testlauf')[0]);
    await until('Antwort', () => host.textContent?.includes('„blau.“'));
  });
});

describe('Einstellungen: Modell-Ordner (B-1309, B-1310)', () => {
  const type = async (host: HTMLElement, text: string) => {
    const field = host.querySelector<HTMLInputElement>('input[aria-label="Neuer Modell-Ordner"]')!;
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
      setter.call(field, text);
      field.dispatchEvent(new Event('input', { bubbles: true }));
    });
  };

  it('B-1309/AC-04: Modell-Ordner wechseln erst nach Rückfrage', async () => {
    const real = backend.modelsStatus.bind(backend);
    vi.spyOn(backend, 'modelsStatus').mockImplementation(async () => ({
      ...(await real()), modelsFrom: 'Einstellung (models/ordner.json)', modelsShared: false,
    }));
    const folder = vi.spyOn(backend, 'modelsFolder');
    const host = await page();
    await type(host, 'D:\\k3c-models');
    await click(buttons(host, 'Ordner wechseln')[0]);
    await until('Rückfrage', () => document.body.textContent?.includes('Gleichnamige Dateien dort werden überschrieben.'));
    expect(folder).not.toHaveBeenCalled();
    await click(buttons(document.body, 'Verschieben')[0]);
    expect(folder).toHaveBeenCalledWith('D:\\k3c-models');
    await until('neuer Ordner', () => host.querySelector('[data-models-dir]')?.textContent === 'D:\\k3c-models');
    expect(host.textContent).toContain('nach D:\\k3c-models verschoben');
  });

  it('B-1310: Herkunft der Ordner, alte Ablage, gemeinsame Ablage wird nur umgestellt', async () => {
    const real = backend.modelsStatus.bind(backend);
    const note = '1 Modelldatei(en) liegen flach unter text\\ oder vision\\';
    vi.spyOn(backend, 'modelsStatus').mockImplementation(async () => ({ ...(await real()), notes: [note] }));
    await backend.modelsFolder(''); // Der Mock merkt sich den Ordner aus dem Test davor.
    const folder = vi.spyOn(backend, 'modelsFolder');
    const host = await page();
    expect(host.querySelector('[data-models-from]')?.textContent).toBe('aus LOCAL_AI_HOME');
    expect(host.textContent).toContain('b12776-vulkan-x64 · aus LOCAL_AI_HOME');
    expect(host.querySelector('[data-models-note]')?.textContent).toBe(note);
    await type(host, 'D:\\k3c-models');
    await click(buttons(host, 'Ordner wechseln')[0]);
    await until('Rückfrage', () => document.body.textContent?.includes('Aus der gemeinsamen Ablage wird nichts verschoben.'));
    await click(buttons(document.body, 'Umstellen')[0]);
    expect(folder).toHaveBeenCalledWith('D:\\k3c-models');
  });
});
