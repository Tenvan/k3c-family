import { useCallback, useEffect, useState } from 'react';
import { Button, Code, Flex, Heading, SelectField, Spinner, Text } from '@webkit/atoms';
import { Card, ChipSwitch } from '@webkit/molecules';
import { backend } from '../../api';
import type { Spec } from '../../api/typesAssets';
import type { InstalledModel } from '../../api/typesModels';
import type { ReviseModell, ReviseState } from '../../api/typesRevise';
import { NeuRendern } from '../catalog/NeuRendern';
import { PromptField } from './PromptField';
import { Changes, Compare } from './Proposal';
import { useRevise, verweise } from './useRevise';
import { VariationWahl, Variations, type Wahl } from './Variations';
import { Verarbeitung } from './Verarbeitung';

/** Wert der Modellwahl für den Claude CLI (B-1313). */
const CLAUDE = '@claude';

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
  const [claude, setClaude] = useState(false);
  const waehle = (path: string) => {
    setClaude(path === CLAUDE);
    if (path !== CLAUDE) void backend.modelsStandard(path).then(lade);
  };
  const ohneModell = !claude && stand !== null && (!stand.bereit || stand.modelle.length === 0);
  const modell: ReviseModell = claude ? 'claude' : 'lokal';
  return { stand, waehle, ohneModell, claude, modell };
}

function Anleitung() {
  return (
    <Card data-kein-modell>
      <Text as="div" size="2" weight="bold">Kein lokales Modell bereit</Text>
      <Text as="div" size="2">
        Unter Einstellungen › Lokale Modelle llama.cpp und ein Modell laden und ein Textmodell wählen. „Nur neu rendern“
        geht auch ohne.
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

function Ergebnis({ stand, spec, tun, onGeaendert }: { stand: ReviseState; spec: Spec; tun: Tun; onGeaendert: () => void }) {
  const vorschlag = stand.phase === 'proposal' || stand.phase === 'applying';
  return (
    <>
      {vorschlag && stand.art !== 'edit' && <Variations stand={stand} spec={spec} tun={tun} onGeaendert={onGeaendert} />}
      {vorschlag && stand.art === 'edit' && (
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

type Tun = ReturnType<typeof useRevise>['tun'];

function Speichert({ aktiv }: { aktiv: boolean }) {
  if (!aktiv) return null;
  return <Text size="2" role="status">Wird gespeichert und vollständig gerendert; bei Figuren dauert das Minuten.</Text>;
}

/** Übernehmen dauert bis Minuten; `uebernimmt` sperrt die Knöpfe sofort, noch vor dem nächsten Stand. */
function useUebernehmen(tun: Tun, onGeaendert: () => void) {
  const [uebernimmt, setUebernimmt] = useState(false);
  const uebernehmen = (lauf: number) => {
    setUebernimmt(true);
    void tun(() => backend.reviseApply(lauf)).then((ok) => {
      setUebernimmt(false);
      if (ok) onGeaendert();
    });
  };
  return { uebernimmt, uebernehmen };
}

/** Was die Knöpfe aus dem Stand brauchen; Ergebnisse eines anderen Assets zählen nicht. */
function lage(stand: ReviseState | null, id: string, uebernimmt: boolean) {
  const meins = stand && stand.id === id ? stand : null;
  const fehler = meins?.fehler;
  return {
    meins,
    laeuft: stand?.phase === 'running',
    schreibt: uebernimmt || stand?.phase === 'applying',
    vorschlag: meins?.art === 'edit' && (meins.phase === 'proposal' || meins.phase === 'applying'),
    abgelehnt: meins?.phase === 'rejected',
    hinweis: fehler ? `${fehler.feld} – ${fehler.regel}: ${fehler.text}` : '',
  };
}

function ModellWahl({ modell, disabled }: { modell: ReturnType<typeof useModell>; disabled: boolean }) {
  const modelle = modell.stand?.modelle ?? [];
  const wert = modell.claude ? CLAUDE : (modelle.find((m) => m.standard)?.path ?? '');
  return (
    <SelectField aria-label="Modell" value={wert} disabled={disabled}
      options={[...modelle.map((m) => ({ value: m.path, label: m.name })), { value: CLAUDE, label: 'Claude CLI' }]} onChange={modell.waehle} />
  );
}

function Laufend({ stand, meins, tun }: { stand: ReviseState; meins: boolean; tun: Tun }) {
  return (
    <>
      <Spinner size="2" />
      <Text size="2" role="status">{meins ? 'Das Modell arbeitet' : `Läuft für ${stand.id}`} seit {Math.round(stand.seconds)} s</Text>
      <Button variant="soft" color="gray" onClick={() => void tun(() => backend.reviseCancel())}>Abbrechen</Button>
    </>
  );
}

function Entscheiden({ gesperrt, onUebernehmen, tun }: { gesperrt: boolean; onUebernehmen: () => void; tun: Tun }) {
  return (
    <>
      <Button color="green" disabled={gesperrt} onClick={onUebernehmen}>Übernehmen</Button>
      <Button variant="soft" color="gray" disabled={gesperrt} onClick={() => void tun(() => backend.reviseDiscard())}>Verwerfen</Button>
    </>
  );
}

const MODI = [
  { value: 'edit', label: 'Überarbeiten' },
  { value: 'ableiten', label: 'Variation ableiten' },
] as const;

/** Überarbeiten oder ableiten, samt Art und Anzahl. */
function useModus() {
  const [modus, setModus] = useState<(typeof MODI)[number]['value']>('edit');
  const [wahl, setWahl] = useState<Wahl>({ art: 'copy', anzahl: 2 });
  const ableiten = modus === 'ableiten';
  // Farbvariante und Ausbaustufe tauschen im ganzen Asset: keine Teil-Auswahl.
  const ganzes = ableiten && wahl.art !== 'copy';
  return {
    ganzes, modus, setModus, wahl, setWahl, ableiten, art: ableiten ? wahl.art : ('edit' as const), anzahl: ableiten ? wahl.anzahl : 1 };
}

function startText(ableiten: boolean, vorschlag: boolean) {
  if (ableiten) return 'Variationen erzeugen';
  return vorschlag ? 'Neu erzeugen' : 'Vorschlag erzeugen';
}

/** „Neu zeichnen“ (B-1298, Design docs/decisions/005/mockup-katalog-neuzeichnen.html): Prompt, Vorschlag, Übernehmen. */
export function RedrawPanel({ spec, teil, onTeil, onGeaendert }: Props) {
  const { stand, fehler, tun } = useRevise();
  const modell = useModell();
  const [text, setText] = useState('');
  const { uebernimmt, uebernehmen } = useUebernehmen(tun, onGeaendert);
  const { ohneModell } = modell;
  const l = lage(stand, spec.id, uebernimmt);
  const m = useModus();
  const start = (hinweis: string) => void tun(() => backend.reviseStart(spec.id, m.ganzes ? '' : teil, text, verweise(text), hinweis, m.art, m.anzahl, modell.modell));
  const gesperrt = ohneModell || l.laeuft || l.schreibt || !text.trim();
  return (
    <Flex direction="column" gap="3" data-redraw>
      <Heading size="3">Neu zeichnen</Heading>
      {ohneModell && <Anleitung />}
      <ChipSwitch label="Was tun" options={MODI} value={m.modus} onChange={m.setModus} />
      {m.ableiten && <VariationWahl rig={spec.rig} wahl={m.wahl} onWahl={m.setWahl} disabled={l.laeuft} />}
      <PromptField id={spec.id} text={text} onText={setText} disabled={ohneModell} ableiten={m.ableiten} />
      <Flex gap="2" wrap="wrap" align="center">
        {teil && !m.ganzes && <Button size="1" variant="soft" onClick={() => onTeil('')}>Nur Teil {teil} ✕</Button>}
        <ModellWahl modell={modell} disabled={l.laeuft} />
        {stand && l.laeuft
          ? <Laufend stand={stand} meins={l.meins !== null} tun={tun} />
          : <Button disabled={gesperrt} onClick={() => start('')}>{startText(m.ableiten, l.vorschlag)}</Button>}
        {l.meins && l.vorschlag && <Entscheiden gesperrt={l.schreibt} onUebernehmen={() => uebernehmen(l.meins!.lauf)} tun={tun} />}
        {l.abgelehnt && <Button variant="soft" disabled={gesperrt} onClick={() => start(l.hinweis)}>Noch einmal mit diesem Hinweis</Button>}
        <NeuRendern id={spec.id} onFertig={onGeaendert} />
      </Flex>
      <Unten l={l} fehler={fehler} prompt={text} spec={spec} tun={tun} onGeaendert={onGeaendert} />
    </Flex>
  );
}

/** Verarbeitung, Speichern, Fehler und Ergebnis unter der Knopfzeile. */
function Unten({ l, fehler, prompt, spec, tun, onGeaendert }: {
  l: ReturnType<typeof lage>; fehler: string | null | undefined; prompt: string; spec: Spec; tun: Tun; onGeaendert: () => void;
}) {
  return (
    <>
      {l.meins && <Verarbeitung stand={l.meins} prompt={prompt} onAbbrechen={() => void tun(() => backend.reviseCancel())} />}
      <Speichert aktiv={l.schreibt} />
      {fehler && <Text size="2" color="red" role="alert">{fehler}</Text>}
      {l.meins && <Ergebnis stand={l.meins} spec={spec} tun={tun} onGeaendert={onGeaendert} />}
    </>
  );
}
