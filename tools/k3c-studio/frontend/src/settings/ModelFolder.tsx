import { useState } from 'react';
import { Box, Button, Code, Flex, Text, TextField } from '@webkit/atoms';
import { Card } from '@webkit/molecules';
import type { ConfirmRequest } from '@webkit/organisms';
import { backend } from '../api';
import type { ModelsStatus } from '../api/typesModels';
import { mb, type useModels } from './useModels';

type Run = ReturnType<typeof useModels>['run'];

/** Modell-Ordner wählen (B-1309): alles zieht mit um, gleichnamige Dateien im Ziel werden überschrieben. */
export function ModelFolder({ status, run, ask }: { status: ModelsStatus; run: Run; ask: (r: ConfirmRequest) => void }) {
  const [dir, setDir] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState('');
  const shown = dir.trim() || 'models/ im Repo';
  const move = () => {
    setBusy(true);
    setDone('');
    void run(async () => {
      const moved = await backend.modelsFolder(dir.trim());
      setDone(`${moved.files} Dateien (${mb(moved.sizeMb)}) nach ${moved.dir} verschoben.`);
      setDir('');
    }).finally(() => setBusy(false));
  };
  const request: ConfirmRequest = {
    title: 'Modelle verschieben?',
    text: `Alle Modelle, die Laufzeit und angefangene Downloads ziehen nach ${shown} um. Gleichnamige Dateien dort werden überschrieben.`,
    action: 'Verschieben',
    danger: true,
    run: move,
  };
  return (
    <Card>
      <Text as="div" size="2" weight="bold">Modell-Ordner</Text>
      <Text as="div" size="2" color="gray" data-models-dir>{status.modelsDir}</Text>
      {status.modelsDirError && <Text as="div" size="2" color="red" role="alert">{status.modelsDirError}</Text>}
      <Flex gap="2" align="center" wrap="wrap" mt="2">
        <TextField.Root style={{ width: 420 }} aria-label="Neuer Modell-Ordner" placeholder="z. B. D:\k3c-models (leer: models/ im Repo)"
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
