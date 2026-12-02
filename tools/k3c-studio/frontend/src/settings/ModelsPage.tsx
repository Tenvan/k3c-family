import { useState } from 'react';
import { Box, Button, Code, Flex, Heading, Text, TextField } from '@webkit/atoms';
import { Card, LoadingNote, NoticeCard } from '@webkit/molecules';
import { Confirm, type ConfirmRequest } from '@webkit/organisms';
import { backend } from '../api';
import type { InstalledModel, ModelsStatus } from '../api/typesModels';
import { ModelFolder } from './ModelFolder';
import { AvailableTable, InstalledTable } from './ModelTables';
import { mb, useModels } from './useModels';

type Models = ReturnType<typeof useModels>;

/** Ohne Laufzeit: llama.cpp aus dem festen Release laden (B-1308). */
function RuntimeDownload({ status, run }: { status: ModelsStatus; run: Models['run'] }) {
  return (
    <Box mt="3">
      <Text as="div" size="2" mb="2">
        llama.cpp aus dem offiziellen Release laden (feste Version, Prüfsumme; landet unter <Code>runtimes\llama.cpp\&lt;tag&gt;-&lt;variante&gt;</Code>)
        oder <Code>K3C_LLAMA_DIR</Code> setzen.
      </Text>
      <AvailableTable models={status.runtimes} run={(a) => void run(a)} label="Laufzeit" />
    </Box>
  );
}

function RuntimeCard({ status, models }: { status: ModelsStatus; models: Models }) {
  const { test, run, runTest } = models;
  return (
    <Card>
      <Flex gap="3" justify="between" align="center" wrap="wrap">
        <Box>
          <Text as="div" size="2" weight="bold">
            Laufzeit llama.cpp <Text color={status.runtime ? 'green' : 'red'}>{status.runtime ? '· gefunden' : '· fehlt'}</Text>
          </Text>
          <Text as="div" size="2" color="gray">
            {[status.runtimeDir, `aus ${status.runtimeFrom}`, status.gpu && `Grafikkarte ${status.gpu}`, `${mb(status.freeMb)} frei`].filter(Boolean).join(' · ')}
          </Text>
        </Box>
        <Flex gap="2">
          <Button variant="soft" disabled={!status.runtime || test === 'running'} onClick={runTest}>
            {test === 'running' ? 'Testlauf läuft …' : 'Testlauf'}
          </Button>
          <Button variant="soft" onClick={() => void run(() => backend.modelsOpenFolder())}>Ordner öffnen</Button>
        </Flex>
      </Flex>
      {!status.runtime && <RuntimeDownload status={status} run={run} />}
      {test !== null && test !== 'running' && (
        <Text as="div" size="2" mt="2" role="status">
          {test.model} antwortet nach {test.seconds.toLocaleString('de-DE', { maximumFractionDigits: 1 })} s: „{test.text}“
        </Text>
      )}
    </Card>
  );
}

function AddFile({ run }: { run: Models['run'] }) {
  const [path, setPath] = useState('');
  const [busy, setBusy] = useState(false);
  // Große Dateien kopieren lange: solange kein zweiter Start.
  const add = () => {
    setBusy(true);
    void run(async () => {
      await backend.modelsAdd(path);
      setPath('');
    }).finally(() => setBusy(false));
  };
  return (
    <Flex gap="2" align="center" wrap="wrap">
      <TextField.Root style={{ width: 420 }} aria-label="Pfad der .gguf-Datei" placeholder="Pfad der .gguf-Datei"
        value={path} onChange={(e) => setPath(e.target.value)} />
      <Button variant="soft" disabled={busy || !path.trim()} onClick={add}>{busy ? 'Kopiert …' : 'Datei hinzufügen'}</Button>
      <Text size="2" color="gray">kopiert die Datei in den Modellordner</Text>
    </Flex>
  );
}

/** Rückfrage vor dem Löschen; erst sie ruft das Backend. */
function deleteRequest(m: InstalledModel, run: Models['run']): ConfirmRequest {
  const warning = m.purpose === 'speech' ? ' Die Workbench kann es dann nicht mehr nutzen.' : '';
  return {
    title: `${m.name} löschen?`,
    text: `${mb(m.sizeMb)} werden endgültig entfernt.${warning}`,
    action: 'Endgültig löschen',
    danger: true,
    run: () => void run(() => backend.modelsDelete(m.path, true)),
  };
}

/** Seite „Einstellungen“ › Lokale Modelle (B-1297, Design docs/decisions/005/mockup-modelle-einstellungen.html). */
export function ModelsPage() {
  const models = useModels();
  const { status, error, run } = models;
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  return (
    <Box p="4" style={{ overflow: 'auto', height: '100%' }}>
      <Flex direction="column" gap="4" style={{ maxWidth: 1100 }}>
        <Box>
          <Heading size="4">Lokale Modelle</Heading>
          <Text size="2" color="gray">
            Alles läuft auf diesem Rechner. Modelle und Laufzeiten liegen in der gemeinsamen Ablage <Code>LOCAL_AI_HOME</Code>,
            sonst unter <Code>models/</Code> und <Code>runtimes/</Code> im Repo; nichts davon wird eingecheckt.
          </Text>
        </Box>
        {error && <NoticeCard title="Nicht ausgeführt" tone="error">{error}</NoticeCard>}
        {status === null ? <LoadingNote id="models" text="Modelle werden gesucht …" /> : (
          <>
            {status.notes.length > 0 && (
              <NoticeCard title="Alte Ablage gefunden" tone="warn">
                {status.notes.map((note) => <Text as="div" size="2" key={note} data-models-note>{note}</Text>)}
              </NoticeCard>
            )}
            <RuntimeCard status={status} models={models} />
            <ModelFolder status={status} run={run} ask={setConfirm} />
            <Heading size="3">Installiert</Heading>
            <InstalledTable models={status.installed} run={(a) => void run(a)} onDelete={(m) => setConfirm(deleteRequest(m, run))} />
            <Heading size="3">Verfügbar zum Herunterladen</Heading>
            <Text size="2" color="gray">Nur Einträge aus der geprüften Liste im Projekt: feste Adresse, Größe, Prüfsumme und Lizenz.</Text>
            {status.message && <NoticeCard title="Download-Liste fehlerhaft" tone="error">{status.message}</NoticeCard>}
            <AvailableTable models={status.available} run={(a) => void run(a)} />
            <Heading size="3">Eigene Datei</Heading>
            <AddFile run={run} />
          </>
        )}
      </Flex>
      <Confirm request={confirm} onClose={() => setConfirm(null)} />
    </Box>
  );
}
