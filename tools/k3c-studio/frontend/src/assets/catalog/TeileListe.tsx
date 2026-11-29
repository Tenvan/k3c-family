import { useEffect, useState } from 'react';
import { CardButton, Flex, Grid, Heading, Text } from '@webkit/atoms';
import { backend } from '../../api';
import type { Box, Frame, Spec } from '../../api/typesAssets';

type Teil = Spec['teile'][number];

/** Materialien der Lagen eines Teils, jede einmal, in ihrer Reihenfolge. */
export function materialien(teil: Teil): string[] {
  const lagen = Array.isArray(teil.lagen) ? (teil.lagen as { material?: unknown }[]) : [];
  return [...new Set(lagen.map((l) => l.material).filter((m): m is string => typeof m === 'string'))];
}

/** Ein Bild je Teil (alle anderen ausgeblendet), nacheinander geladen: jedes ist ein eigener Render-Aufruf. */
function useTeilBilder(spec: Spec): Record<string, Frame> {
  const [bilder, setBilder] = useState<Record<string, Frame>>({});
  useEffect(() => {
    let live = true;
    const ids = spec.teile.map((t) => t.id);
    const animation = Object.keys(spec.animationen ?? {})[0] ?? '';
    const lade = async () => {
      for (const id of ids) {
        const bild = await backend.assetsFrameOhne(spec.id, animation, 0, ids.filter((o) => o !== id)).catch(() => null);
        if (!live) return;
        if (bild) setBilder((alt) => ({ ...alt, [id]: bild }));
      }
    };
    void lade();
    return () => {
      live = false;
    };
  }, [spec]);
  return bilder;
}

const SEITE = 64;

/** Ausschnitt des Teils aus seinem Frame, in ein Quadrat eingepasst. */
function Ausschnitt({ bild, box }: { bild: Frame; box?: Box }) {
  const [x, y, b, h] = box ?? [0, 0, SEITE, SEITE];
  const faktor = Math.min(2, SEITE / Math.max(b, h, 1));
  return (
    <span style={{ width: SEITE, height: SEITE, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <span style={{ width: b * faktor, height: h * faktor, overflow: 'hidden', display: 'block' }}>
        <img src={bild.bild} alt="" style={{ display: 'block', transformOrigin: '0 0', transform: `scale(${faktor}) translate(${-x}px, ${-y}px)` }} />
      </span>
    </span>
  );
}

interface Props {
  spec: Spec;
  /** Gewähltes Teil, dieselbe Wahl wie in der Vorschau; leer = keins. */
  selected: string;
  onSelect: (teil: string) => void;
}

/** Alle Einzelteile mit Bild, Elternteil, Lagenzahl und Materialien (B-1298/AC-01). Ein zweiter Klick hebt die Wahl auf. */
export function TeileListe({ spec, selected, onSelect }: Props) {
  const bilder = useTeilBilder(spec);
  return (
    <Flex direction="column" gap="2" data-teile>
      <Heading size="2">Einzelteile ({spec.teile.length})</Heading>
      <Grid columns="repeat(auto-fill, minmax(170px, 1fr))" gap="2">
        {spec.teile.map((t) => {
          const bild = bilder[t.id];
          const lagen = Array.isArray(t.lagen) ? t.lagen.length : 0;
          return (
            <CardButton key={t.id} data-teil={t.id} aria-pressed={selected === t.id}
              style={selected === t.id ? { outline: '2px solid var(--accent-9)' } : undefined} onClick={() => onSelect(selected === t.id ? '' : t.id)}>
              <Flex gap="2" align="center">
                {bild ? <Ausschnitt bild={bild} box={bild.teile[t.id]} /> : <span style={{ width: SEITE, height: SEITE }} />}
                <Flex direction="column" align="start">
                  <Text size="2" weight="bold">{t.id}</Text>
                  <Text size="1" color="gray">{typeof t.eltern === 'string' ? `an ${t.eltern}` : 'Wurzel'} · {lagen} {lagen === 1 ? 'Lage' : 'Lagen'}</Text>
                  <Text size="1" color="gray">{materialien(t).join(', ') || 'ohne Material'}</Text>
                </Flex>
              </Flex>
            </CardButton>
          );
        })}
      </Grid>
    </Flex>
  );
}
