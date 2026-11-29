import { useCallback, useEffect, useState } from 'react';
import { Button, Code, Flex, Heading, SelectField, Spinner, Text } from '@webkit/atoms';
import { Card } from '@webkit/molecules';
import { backend } from '../../api';
import type { Spec } from '../../api/typesAssets';
import type { InstalledModel } from '../../api/typesModels';
import type { ReviseState } from '../../api/typesRevise';
import { NeuRendern } from '../catalog/NeuRendern';
import { PromptField } from './PromptField';
import { Changes, Compare } from './Proposal';
import { useRevise, verweise } from './useRevise';

/** Installierte Textmodelle und die Laufzeit; die Wahl ist das Standardmodell der Einstellungen. */
function useModell() {
  const [stand, setStand] = useState<{ bereit: boolean; modelle: InstalledModel[] } | null>(null);
  const lade = useCallback(() => {
    backend.modelsStatus().then(
      (s) => setStand({ bereit: s.runtime, modelle: s.installed.filter((m) => m.purpose !== 'speech') }),
      () => setStand({ bereit: false, modelle: [] }),
    );
  }, []);
  useEffect(lade, [lade]);
  const waehle = (path: string) => void backend.modelsStandard(path).then(lade);
  return { stand, waehle };
}

function Anleitung() {
  return (
    <Card data-kein-modell>
      <Text as="div" size="2" weight="bold">Kein lokales Modell bereit</Text>
      <Text as="div" size="2">
        llama.cpp nach <Code>models/vision/llama/</Code> entpacken und unter Einstellungen › Lokale Modelle ein Textmodell
        wählen. „Nur neu rendern“ geht auch ohne.
      </Text>
    </Card>
  );
}

function Abgelehnt({ stand }: { stand: ReviseState }) {
  return (
    <Card role="alert" data-abgelehnt>
      <Text as="div" size="2" weight="bold" color="red">Abgelehnt, nichts geschrieben</Text>
      <Text as="div" size="2">{stand.fehler?.feld} · {stand.fehler?.regel}: {stand.fehler?.text}</Text>
    </Card>
  );
}

interface Props {
  spec: Spec;
  /** Gewähltes Teil: der Auftrag gilt nur ihm. */
  teil: string;
  onTeil: (teil: string) => void;
  /** Spec oder Ausgabe haben sich geändert: Vorschau neu laden. */
  onGeaendert: () => void;
}

function Ergebnis({ stand, spec }: { stand: ReviseState; spec: Spec }) {
  return (
    <>
      {(stand.phase === 'proposal' || stand.phase === 'applying') && (
        <><Compare key={stand.lauf} spec={spec} lauf={stand.lauf} /><Changes felder={stand.felder} spec={spec} /></>
      )}
      {stand.phase === 'unchanged' && <Text size="2" role="status">Die Antwort ändert nichts. Prompt genauer fassen.</Text>}
      {stand.phase === 'rejected' && <Abgelehnt stand={stand} />}
      {stand.antwort && (
        <details>
          <summary><Text size="1" color="gray">Antwort von {stand.model}</Text></summary>
          <Code size="1" style={{ whiteSpace: 'pre-wrap' }}>{stand.antwort}</Code>
        </details>
      )}
    </>
  );
}

/** „Neu zeichnen“ (B-1298, Design docs/decisions/005/mockup-katalog-neuzeichnen.html): Prompt, Vorschlag, Übernehmen. */
export function RedrawPanel({ spec, teil, onTeil, onGeaendert }: Props) {
  const { stand, fehler, tun } = useRevise();
  const { stand: modell, waehle } = useModell();
  const [text, setText] = useState('');
  const ohneModell = modell !== null && (!modell.bereit || modell.modelle.length === 0);
  const laeuft = stand?.phase === 'running';
  // Ergebnisse eines anderen Assets erscheinen hier nicht.
  const meins = stand && stand.id === spec.id ? stand : null;
  const start = (hinweis: string) => void tun(() => backend.reviseStart(spec.id, teil, text, verweise(text), hinweis));
  // Übernehmen dauert Sekunden: bis dahin sind Übernehmen, Verwerfen und Neu erzeugen gesperrt.
  const [uebernimmt, setUebernimmt] = useState(false);
  const schreibt = uebernimmt || stand?.phase === 'applying';
  const vorschlag = meins?.phase === 'proposal' || meins?.phase === 'applying';
  const uebernehmen = (lauf: number) => {
    setUebernimmt(true);
    void tun(() => backend.reviseApply(lauf)).then((ok) => {
      setUebernimmt(false);
      if (ok) onGeaendert();
    });
  };
  const hinweis = meins?.fehler ? `${meins.fehler.feld} – ${meins.fehler.regel}: ${meins.fehler.text}` : '';
  const gesperrt = ohneModell || laeuft || schreibt || !text.trim();
  return (
    <Flex direction="column" gap="3" data-redraw>
      <Heading size="3">Neu zeichnen</Heading>
      {ohneModell && <Anleitung />}
      <PromptField id={spec.id} text={text} onText={setText} disabled={ohneModell} />
      <Flex gap="2" wrap="wrap" align="center">
        {teil && <Button size="1" variant="soft" onClick={() => onTeil('')}>Nur Teil {teil} ✕</Button>}
        {modell && modell.modelle.length > 0 && (
          <SelectField aria-label="Modell" value={modell.modelle.find((m) => m.standard)?.path ?? ''} disabled={laeuft}
            options={modell.modelle.map((m) => ({ value: m.path, label: m.name }))} onChange={waehle} />
        )}
        {laeuft ? (
          <>
            <Spinner size="2" />
            <Text size="2" role="status">{meins ? 'Das Modell arbeitet' : `Läuft für ${stand.id}`} seit {Math.round(stand.seconds)} s</Text>
            <Button variant="soft" color="gray" onClick={() => void tun(() => backend.reviseCancel())}>Abbrechen</Button>
          </>
        ) : (
          <Button disabled={gesperrt} onClick={() => start('')}>{vorschlag ? 'Neu erzeugen' : 'Vorschlag erzeugen'}</Button>
        )}
        {meins && vorschlag && (
          <>
            <Button color="green" disabled={schreibt} onClick={() => uebernehmen(meins.lauf)}>Übernehmen</Button>
            <Button variant="soft" color="gray" disabled={schreibt} onClick={() => void tun(() => backend.reviseDiscard())}>Verwerfen</Button>
          </>
        )}
        {meins?.phase === 'rejected' && <Button variant="soft" disabled={gesperrt} onClick={() => start(hinweis)}>Noch einmal mit diesem Hinweis</Button>}
        <NeuRendern id={spec.id} onFertig={onGeaendert} />
      </Flex>
      {fehler && <Text size="2" color="red" role="alert">{fehler}</Text>}
      {meins && <Ergebnis stand={meins} spec={spec} />}
    </Flex>
  );
}
