import { useEffect, useState } from 'react';
import { Button, Flex, SelectField, Text, TextArea } from '@webkit/atoms';
import { backend } from '../../api';
import type { AssetEintrag } from '../../api/typesAssets';
import { verweise } from './useRevise';

/** Satzanfänge zum Übernehmen (B-1298, Anforderung 7). */
const VORLAGEN = [
  { label: 'Material', text: 'Das Material … statt … an …' },
  { label: 'Ton', text: 'Mach … heller.' },
  { label: 'Detail', text: 'Am Teil … soll …' },
  { label: 'Wie ein anderes', text: 'Passe die Farben an @… an.' },
];

const VORLAGEN_ABLEITEN = [
  { label: 'Verbesserte Stufe', text: 'Eine verbesserte Fassung: edlere Materialien.' },
  { label: 'Farbvarianten', text: 'Varianten in anderen Farben: …' },
  { label: 'Teil übernehmen', text: 'Übernimm das Teil … von @…' },
];

function useAssetListe() {
  const [assets, setAssets] = useState<AssetEintrag[]>([]);
  useEffect(() => {
    backend.assetsList().then(setAssets, () => undefined);
  }, []);
  return assets;
}

/** Der deutsche Name je Asset: der Anfang seiner Beschreibung („Priesterin: …“). Erst beim Öffnen der Auswahl geladen. */
function useNamen(assets: readonly AssetEintrag[], offen: boolean) {
  const [namen, setNamen] = useState<Record<string, string>>({});
  const ids = offen ? assets.map((a) => a.id).join(',') : '';
  useEffect(() => {
    let live = true;
    for (const id of ids.split(',').filter(Boolean)) {
      backend.assetsGet(id).then((s) => {
        const name = s.beschreibung?.split(/[:,(]/)[0].trim().slice(0, 40);
        if (live && name) setNamen((alt) => ({ ...alt, [id]: name }));
      }, () => undefined);
    }
    return () => {
      live = false;
    };
  }, [ids]);
  return namen;
}

/** Gewählte Vorbilder mit Bild; Unbekanntes wird gemeldet. */
function Vorbild({ id, bekannt, onEntfernen }: { id: string; bekannt: boolean; onEntfernen: () => void }) {
  const [bild, setBild] = useState('');
  useEffect(() => {
    if (!bekannt) return;
    backend.assetsFrame(id, '', 0, '', '').then((f) => setBild(f.bild), () => undefined);
  }, [id, bekannt]);
  return (
    <Flex gap="2" align="center" data-vorbild={id}>
      {bild && <img src={bild} alt="" style={{ height: 40 }} />}
      <Text size="2" color={bekannt ? undefined : 'red'}>{bekannt ? `@${id}` : `@${id} gibt es nicht`}</Text>
      <Button size="1" variant="ghost" color="gray" aria-label={`Vorbild ${id} entfernen`} onClick={onEntfernen}>✕</Button>
    </Flex>
  );
}

interface Props {
  id: string;
  text: string;
  onText: (text: string) => void;
  disabled: boolean;
  /** Variation ableiten statt überarbeiten. */
  ableiten: boolean;
}

/** Das Prompt-Feld mit Satzvorlagen und Verweisen auf andere Assets (`@id`, getippt oder gewählt). */
export function PromptField({ id, text, onText, disabled, ableiten }: Props) {
  const assets = useAssetListe().filter((a) => a.id !== id);
  const [offen, setOffen] = useState(false);
  const namen = useNamen(assets, offen);
  const refs = verweise(text);
  // Beim Tippen von „@sch“ am Ende die passenden Assets anbieten.
  const angefangen = /@([a-z0-9-]*)$/.exec(text)?.[1];
  const passend = angefangen === undefined ? [] : assets.filter((a) => a.id.startsWith(angefangen) && a.id !== angefangen).slice(0, 6);
  const haenge = (zusatz: string) => onText(`${text.trimEnd()}${text.trim() ? ' ' : ''}${zusatz}`);
  return (
    <Flex direction="column" gap="2">
      <Text as="label" size="2" weight="bold" htmlFor="redraw-prompt">{ableiten ? 'Prompt: Wie soll sich die Variation unterscheiden?' : 'Prompt: Was soll sich ändern?'}</Text>
      <TextArea id="redraw-prompt" size="3" rows={3} value={text} disabled={disabled}
        placeholder="z. B. Die Hose blau statt rot, oder: Passe die Farben an @monarch an." onChange={(e) => onText(e.target.value)} />
      {passend.length > 0 && (
        <Flex gap="2" wrap="wrap" aria-label="Passende Assets">
          {passend.map((a) => (
            <Button key={a.id} size="1" variant="soft" onClick={() => onText(text.replace(/@[a-z0-9-]*$/, `@${a.id} `))}>@{a.id}</Button>
          ))}
        </Flex>
      )}
      <Flex gap="2" wrap="wrap" align="center">
        {(ableiten ? VORLAGEN_ABLEITEN : VORLAGEN).map((v) => <Button key={v.label} size="1" variant="outline" color="gray" disabled={disabled} onClick={() => haenge(v.text)}>{v.label}</Button>)}
        <SelectField aria-label="Vorbild" value="" disabled={disabled} onPointerDown={() => setOffen(true)} onFocus={() => setOffen(true)}
          options={[{ value: '', label: 'Vorbild wählen …' }, ...assets.map((a) => ({ value: a.id, label: namen[a.id] ? `${namen[a.id]} · ${a.id}` : a.id }))]}
          onChange={(v) => v && !refs.includes(v) && haenge(`@${v} `)} />
      </Flex>
      {refs.length > 0 && assets.length > 0 && (
        <Flex gap="4" wrap="wrap">
          {refs.map((r) => (
            <Vorbild key={r} id={r} bekannt={assets.some((a) => a.id === r)}
              onEntfernen={() => onText(text.replace(new RegExp(`@${r}(?![a-z0-9-])\\s?`, 'g'), ''))} />
          ))}
        </Flex>
      )}
    </Flex>
  );
}
