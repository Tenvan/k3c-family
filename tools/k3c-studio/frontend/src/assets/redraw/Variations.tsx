import { useEffect, useState } from 'react';
import { Button, Flex, SelectField, Text, TextField } from '@webkit/atoms';
import { Card } from '@webkit/molecules';
import { backend } from '../../api';
import type { Spec } from '../../api/typesAssets';
import type { Art, ReviseState, Variation } from '../../api/typesRevise';
import { useZoom } from '../zoom';
import { fehlerText, type useRevise } from './useRevise';

type Tun = ReturnType<typeof useRevise>['tun'];

export interface Wahl {
  art: Exclude<Art, 'edit'>;
  anzahl: number;
}

/** Art und Anzahl der Variationen; Ausbaustufen gibt es nur bei Gebäuden (B-1299/AC-03). */
export function VariationWahl({ rig, wahl, onWahl, disabled }: { rig: string; wahl: Wahl; onWahl: (w: Wahl) => void; disabled: boolean }) {
  const gebaeude = rig === 'gebaeude';
  return (
    <Flex gap="3" wrap="wrap">
      <SelectField aria-label="Art der Variation" value={wahl.art} disabled={disabled} onChange={(art) => onWahl({ ...wahl, art })}
        options={[
          { value: 'copy', label: 'Neues Asset als Kopie' },
          { value: 'variant', label: 'Farbvariante im selben Asset' },
          { value: 'stage', label: gebaeude ? 'Ausbaustufe' : 'Ausbaustufe (nur Gebäude)', disabled: !gebaeude },
          { value: 'new', label: 'Neue Figur (ganze Spec)' },
          { value: 'rewrite', label: 'Komplett umbauen (ganze Spec)' },
        ]} />
      <SelectField aria-label="Anzahl Vorschläge" value={String(wahl.anzahl)} disabled={disabled}
        options={['1', '2', '3'].map((n) => ({ value: n, label: n === '1' ? '1 Vorschlag' : `${n} Vorschläge` }))}
        onChange={(n) => onWahl({ ...wahl, anzahl: Number(n) })} />
    </Flex>
  );
}

function useBild(lauf: number, index: number, animation: string) {
  const [stand, setStand] = useState({ bild: '', fehler: '' });
  useEffect(() => {
    let live = true;
    backend.reviseVariationFrame(lauf, index, animation, 0).then(
      (bild) => live && setStand({ bild, fehler: '' }),
      (e) => live && setStand({ bild: '', fehler: fehlerText(e) }),
    );
    return () => {
      live = false;
    };
  }, [lauf, index, animation]);
  return stand;
}

interface KarteProps {
  lauf: number;
  index: number;
  art: Art;
  variation: Variation;
  animation: string;
  zoom: number;
  gesperrt: boolean;
  onAnlegen: (id: string) => void;
}

function Karte({ lauf, index, art, variation, animation, zoom, gesperrt, onAnlegen }: KarteProps) {
  const [id, setId] = useState(variation.id);
  const { bild, fehler } = useBild(lauf, index, animation);
  const stufe = art === 'stage' || art === 'rewrite';
  return (
    <Card data-variation={index} style={{ flex: '1 1 140px', minWidth: 0 }}>
      <Flex direction="column" gap="2">
        <Text size="2" weight="bold">{variation.id}</Text>
        <div className="as-stage" style={{ overflow: 'auto' }}>
          {bild && <img src={bild} alt={variation.id} className="as-frame" style={{ zoom }} />}
          {fehler && <Text size="1" color="red">{fehler}</Text>}
        </div>
        {variation.unterschiede.map((u) => <Text key={u} as="div" size="1">{u}</Text>)}
        {variation.angelegt ? (
          <Text size="2" color="green" role="status">angelegt ✓{art === 'copy' || art === 'new' ? ' · in der Liste nach „Neu laden“' : ''}</Text>
        ) : (
          <>
            {!stufe && <TextField.Root size="1" aria-label={`ID für ${variation.id}`} value={id} onChange={(e) => setId(e.target.value)} />}
            <Button disabled={gesperrt || (!stufe && !id.trim())} style={{ height: 'auto', whiteSpace: 'normal', minHeight: 32 }} onClick={() => onAnlegen(stufe ? '' : id.trim())}>
              {art === 'rewrite' ? `${variation.id} ersetzen` : stufe ? `${variation.id} anlegen` : `${id.trim() || '…'} anlegen`}
            </Button>
          </>
        )}
      </Flex>
    </Card>
  );
}

interface Props {
  stand: ReviseState;
  spec: Spec;
  tun: Tun;
  onGeaendert: () => void;
}

/** Die Vorschläge nebeneinander; erst „anlegen“ schreibt, und nur den gewählten (B-1299/AC-01). */
export function Variations({ stand, spec, tun, onGeaendert }: Props) {
  const animation = Object.keys(spec.animationen ?? {})[0] ?? '';
  const zoom = useZoom('variationen', '2');
  const [schreibt, setSchreibt] = useState(false);
  const anlegen = (index: number, id: string) => {
    setSchreibt(true);
    void tun(() => backend.reviseCreate(stand.lauf, index, id)).then((ok) => {
      setSchreibt(false);
      if (ok) onGeaendert();
    });
  };
  const gesperrt = schreibt || stand.phase === 'applying';
  return (
    <Flex direction="column" gap="2" data-variationen>
      {zoom.schalter}
      {stand.art === 'rewrite' && <Text size="2" color="orange">„ersetzen“ überschreibt die ganze Spec; Varianten und Stufen bleiben nur, wenn das Modell sie mitliefert.</Text>}
      {gesperrt && <Text size="2" role="status">Wird gespeichert und vollständig gerendert; bei Figuren dauert das Minuten.</Text>}
      {stand.fehler && <Text size="1" color="orange">Verworfen: {stand.fehler.feld} · {stand.fehler.regel}: {stand.fehler.text}</Text>}
      <Flex gap="3" wrap="wrap" align="start">
        {stand.variationen.map((v, i) => (
          <Karte key={`${stand.lauf}-${i}`} lauf={stand.lauf} index={i} art={stand.art} variation={v} animation={animation}
            zoom={zoom.faktor} gesperrt={gesperrt} onAnlegen={(id) => anlegen(i, id)} />
        ))}
      </Flex>
      <Flex>
        <Button variant="soft" color="gray" disabled={gesperrt} onClick={() => void tun(() => backend.reviseDiscard())}>Alle verwerfen</Button>
      </Flex>
    </Flex>
  );
}
