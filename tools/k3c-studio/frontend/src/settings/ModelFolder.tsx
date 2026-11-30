import { useState } from 'react';
import { Box, Button, Code, Flex, Text, TextField } from '@webkit/atoms';
import { Card } from '@webkit/molecules';
import type { ConfirmRequest } from '@webkit/organisms';
import { backend } from '../api';
import type { ModelsStatus } from '../api/typesModels';
import { mb, type useModels } from './useModels';

type Run = ReturnType<typeof useModels>['run'];

/**
 * Modell-Ordner wählen (B-1309): alles zieht mit um, gleichnamige Dateien im Ziel werden überschrieben. Aus der
 * gemeinsamen Ablage `LOCAL_AI_HOME` wird nichts verschoben, dann ändert sich nur die Einstellung (B-1310).
 */
export function ModelFolder({ status, run, ask }: { status: ModelsStatus; run: Run; ask: (r: ConfirmRequest) => void }) {
  const [dir, setDir] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState('');
  const shown = dir.trim() || 'den Standard (LOCAL_AI_HOME, sonst models/ im Repo)';
  const shared = status.modelsShared;
  const move = () => {
    setBusy(true);
    setDone('');
    void run(async () => {
      const moved = await backend.modelsFolder(dir.trim());
      setDone(shared && moved.files === 0
        ? `Modell-Ordner ist jetzt ${moved.dir}; die gemeinsame Ablage bleibt unverändert.`
        : `${moved.files} Dateien (${mb(moved.sizeMb)}) nach ${moved.dir} verschoben.`);
      setDir('');
    }).finally(() => setBusy(false));
  };
  const request: ConfirmRequest = shared
    ? {
      title: 'Modell-Ordner umstellen?',
      text: `Studio und Workbench lesen danach aus ${shown}. Aus der gemeinsamen Ablage wird nichts verschoben.`,
      action: 'Umstellen',
      run: move,
    }
    : {
      title: 'Modelle verschieben?',
      text: `Alle Modelle und angefangene Downloads ziehen nach ${shown} um. Gleichnamige Dateien dort werden überschrieben.`,
      action: 'Verschieben',
      danger: true,
      run: move,
    };
  return (
    <Card>
      <Text as="div" size="2" weight="bold">Modell-Ordner</Text>
      <Text as="div" size="2" color="gray" data-models-dir>{status.modelsDir}</Text>
      <Text as="div" size="1" color="gray" data-models-from>aus {status.modelsFrom}</Text>
      {status.modelsDirError && <Text as="div" size="2" color="red" role="alert">{status.modelsDirError}</Text>}
      <Flex gap="2" align="center" wrap="wrap" mt="2">
        <TextField.Root style={{ width: 420 }} aria-label="Neuer Modell-Ordner" placeholder="z. B. D:\k3c-models (leer: Standard)"
          value={dir} onChange={(e) => setDir(e.target.value)} />
        <Button variant="soft" disabled={busy} onClick={() => ask(request)}>{busy ? 'Verschiebt …' : 'Ordner wechseln'}</Button>
      </Flex>
      <Box mt="1">
        <Text size="1" color="gray">Studio und Workbench dieses Checkouts lesen danach dort; die Wahl steht in <Code>models/ordner.json</Code>.</Text>
      </Box>
      {done && <Text as="div" size="2" mt="2" role="status">{done}</Text>}
    </Card>
  );
}
