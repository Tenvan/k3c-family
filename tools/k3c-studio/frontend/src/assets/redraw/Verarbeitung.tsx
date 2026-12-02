import { useState } from 'react';
import { Button, Flex, Spinner, Text } from '@webkit/atoms';
import { Dialog } from '@webkit/organisms';
import type { ReviseState } from '../../api/typesRevise';

const ARTEN: Record<ReviseState['art'], string> = {
  edit: 'Überarbeiten', copy: 'Kopie', variant: 'Farbvariante', stage: 'Ausbaustufe', new: 'Neue Figur', rewrite: 'Komplett umbauen',
};

/** Modal zur laufenden Verarbeitung (B-1313): Modell, Art, Dauer und Schritte; ausblendbar, der Lauf geht weiter. */
export function Verarbeitung({ stand, prompt, onAbbrechen }: { stand: ReviseState; prompt: string; onAbbrechen: () => void }) {
  const [weg, setWeg] = useState(0);
  const offen = stand.phase === 'running' && weg !== stand.lauf;
  const sekunden = Math.round(stand.seconds);
  return (
    <Dialog.Root open={offen} onOpenChange={(o) => !o && setWeg(stand.lauf)}>
      <Dialog.Content maxWidth="520px" aria-describedby={undefined} data-verarbeitung>
        <Dialog.Title>{ARTEN[stand.art]} · {stand.id}</Dialog.Title>
        <Flex direction="column" gap="2">
          <Text size="2">✓ Auftrag gebaut{stand.vorbilder.length > 0 ? ` (Vorbilder: ${stand.vorbilder.join(', ')})` : ''}</Text>
          <Flex gap="2" align="center">
            <Spinner size="2" />
            <Text size="2" role="status">{stand.model} rechnet seit {sekunden} s</Text>
          </Flex>
          <Text size="2" color="gray">○ Antwort prüfen und rendern</Text>
          {prompt && <Text as="div" size="1" color="gray" style={{ whiteSpace: 'pre-wrap' }}>Prompt: {prompt}</Text>}
          <Text size="1" color="gray">Höchstens 15 Minuten; ganze Specs dauern lokal oft mehrere Minuten.</Text>
        </Flex>
        <Flex justify="end" gap="2" mt="4">
          <Button variant="soft" color="gray" onClick={() => setWeg(stand.lauf)}>Im Hintergrund weiter</Button>
          <Button color="red" variant="soft" onClick={onAbbrechen}>Abbrechen</Button>
        </Flex>
      </Dialog.Content>
    </Dialog.Root>
  );
}
