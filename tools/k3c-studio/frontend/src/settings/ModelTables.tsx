import { Button, Flex, Progress, Radio, Text } from '@webkit/atoms';
import { Table } from '@webkit/organisms';
import { backend } from '../api';
import type { AvailableModel, InstalledModel } from '../api/typesModels';
import { mb } from './useModels';

type Run = (action: () => Promise<unknown>) => void;

const PURPOSE = { text: 'Text', vision: 'Text, Bild verstehen', speech: 'Spracherkennung' } as const;

export function InstalledTable({ models, run, onDelete }: { models: InstalledModel[]; run: Run; onDelete: (m: InstalledModel) => void }) {
  if (models.length === 0) return <Text size="2" color="gray">Noch kein Modell installiert.</Text>;
  return (
    <Table.Root size="1">
      <Table.Header>
        <Table.Row>
          <Table.ColumnHeaderCell>Modell</Table.ColumnHeaderCell>
          <Table.ColumnHeaderCell>Wofür</Table.ColumnHeaderCell>
          <Table.ColumnHeaderCell justify="end">Größe</Table.ColumnHeaderCell>
          <Table.ColumnHeaderCell>Standard für Assets</Table.ColumnHeaderCell>
          <Table.ColumnHeaderCell />
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {models.map((m) => (
          <Table.Row key={m.path} data-model={m.name}>
            <Table.RowHeaderCell>
              <Text as="div" size="2">{m.name}</Text>
              {m.mmproj && <Text size="1" color="gray">mit mmproj-Datei</Text>}
              {m.purpose === 'speech' && <Text size="1" color="gray">nutzt die Workbench im Spieltest</Text>}
            </Table.RowHeaderCell>
            <Table.Cell>{PURPOSE[m.purpose]}</Table.Cell>
            <Table.Cell justify="end">{mb(m.sizeMb)}</Table.Cell>
            <Table.Cell>
              {m.purpose === 'speech' ? <Text color="gray">–</Text> : (
                <Radio name="standard" value={m.path} aria-label={`Standard: ${m.name}`} checked={m.standard}
                  onValueChange={() => run(() => backend.modelsStandard(m.path))} />
              )}
            </Table.Cell>
            <Table.Cell justify="end">
              <Button size="1" variant="ghost" color="gray" onClick={() => onDelete(m)}>Löschen</Button>
            </Table.Cell>
          </Table.Row>
        ))}
      </Table.Body>
    </Table.Root>
  );
}

function DownloadActions({ model, run }: { model: AvailableModel; run: Run }) {
  const get = () => run(() => backend.modelsDownload(model.id));
  const cancel = <Button size="1" variant="ghost" color="gray" onClick={() => run(() => backend.modelsCancel(model.id))}>Abbrechen</Button>;
  if (model.state === 'done') return <Text size="2" color="green">geladen und geprüft</Text>;
  if (model.state === 'idle' || model.state === 'error') return <Button size="1" onClick={get}>Herunterladen</Button>;
  const percent = Math.floor((100 * model.doneMb) / Math.max(1, model.sizeMb));
  return (
    <Flex gap="3" align="center" justify="end">
      <Progress value={percent} style={{ width: 160 }} aria-label={`Fortschritt ${model.name}`} />
      <Text size="1">{percent} %</Text>
      {model.state === 'running'
        ? <Button size="1" variant="soft" onClick={() => run(() => backend.modelsPause(model.id))}>Anhalten</Button>
        : <Button size="1" variant="soft" onClick={get}>Fortsetzen</Button>}
      {cancel}
    </Flex>
  );
}

export function AvailableTable({ models, run, label = 'Modell' }: { models: AvailableModel[]; run: Run; label?: string }) {
  if (models.length === 0) return <Text size="2" color="gray">Die geprüfte Liste ist noch leer.</Text>;
  return (
    <Table.Root size="1">
      <Table.Header>
        <Table.Row>
          <Table.ColumnHeaderCell>{label}</Table.ColumnHeaderCell>
          <Table.ColumnHeaderCell>Wofür</Table.ColumnHeaderCell>
          <Table.ColumnHeaderCell justify="end">Größe</Table.ColumnHeaderCell>
          <Table.ColumnHeaderCell>Lizenz</Table.ColumnHeaderCell>
          <Table.ColumnHeaderCell />
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {models.map((m) => (
          <Table.Row key={m.id} data-model={m.name}>
            <Table.RowHeaderCell>
              <Text as="div" size="2">{m.name}</Text>
              {m.error && <Text size="1" color="red" role="alert">{m.error}</Text>}
            </Table.RowHeaderCell>
            <Table.Cell>{m.purpose}</Table.Cell>
            <Table.Cell justify="end">{mb(m.sizeMb)}</Table.Cell>
            <Table.Cell>{m.license}</Table.Cell>
            <Table.Cell justify="end"><DownloadActions model={m} run={run} /></Table.Cell>
          </Table.Row>
        ))}
      </Table.Body>
    </Table.Root>
  );
}
