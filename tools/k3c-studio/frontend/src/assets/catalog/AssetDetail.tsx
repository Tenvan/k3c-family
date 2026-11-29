import { useState } from 'react';
import { Flex, Text } from '@webkit/atoms';
import { ChipSwitch } from '@webkit/molecules';
import { TeilLayer } from '../prompts/TeilLayer';
import { SizeCompare } from '../size/SizeCompare';
import { NeuRendern } from './NeuRendern';
import { Preview } from './Preview';
import { TeileListe } from './TeileListe';
import { TeilSicht } from './TeilSicht';

type Ansicht = 'vorschau' | 'groesse';
/** Vorschau mit Teil-Auswahl oder Größenvergleich mit dem Monarchen vor einem Biom (B-733). */
const ANSICHTEN = [{ value: 'vorschau', label: 'Vorschau' }, { value: 'groesse', label: 'Größenvergleich' }] as const;

interface Props {
  /** ID des gewählten Assets; leer = Hinweis */
  selected: string;
  /** Stand des Katalogs: ein neuer Stand lädt Vorschau und Größenvergleich neu */
  stand: number | string;
  /** Hinweis ohne Auswahl */
  empty?: string;
  /** Seite Katalog: Teileliste und „Nur neu rendern“ (B-1298); der Welten-Editor bleibt ohne schreibende Controls. */
  werkstatt?: boolean;
}

/** Der Asset-Editor des Katalogs (WB1.2, WB1.3): Vorschau mit Teil-Auswahl per Klick, Größenvergleich.
 *  Seite Katalog und Reiter Katalog des Welten-Editors (B-1216) zeigen dieselbe Ansicht. Spec-Änderungen laufen über die
 *  MCP-Tools assets_* (Entscheidung 005 › 4, 5); nur die Seite Katalog rendert neu (B-1298). Teil und ausgeblendete Teile gelten je Asset: der Aufrufer setzt
 *  `key={selected}`. */
export function AssetDetail({ selected, stand, empty = 'Asset links wählen', werkstatt = false }: Props) {
  const [teil, setTeil] = useState('');
  const [ansicht, setAnsicht] = useState<Ansicht>('vorschau');
  const [ohne, setOhne] = useState<string[]>([]);
  const [gerendert, setGerendert] = useState(0);
  if (!selected) return <Text color="gray">{empty}</Text>;
  return (
    <Flex direction="column" gap="2">
      <ChipSwitch label="Ansicht" options={ANSICHTEN} value={ansicht} onChange={setAnsicht} />
      {/* außerhalb der Vorschau: sie lädt nach dem Rendern neu, die Meldung bleibt */}
      {werkstatt && <NeuRendern id={selected} onFertig={() => setGerendert((n) => n + 1)} />}
      {ansicht === 'groesse' && <SizeCompare key={`${selected}|${stand}`} id={selected} />}
      {ansicht === 'vorschau' && (
        <Preview key={`${selected}|${stand}|${gerendert}`} id={selected} ohne={ohne}
          overlay={(frame, spec) => <TeilLayer teile={frame.teile} reihenfolge={spec.teile.map((t) => t.id)} selected={teil} onSelect={setTeil} />}
          footer={(spec) => (
            <>
              <TeilSicht teil={teil} ohne={ohne} onOhne={setOhne} />
              {!teil && <Text size="1" color="gray">Klick in die Vorschau wählt ein Teil</Text>}
              <TeileListe spec={spec} selected={teil} onSelect={setTeil} />
            </>
          )} />
      )}
    </Flex>
  );
}
