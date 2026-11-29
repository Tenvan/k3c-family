import { useCallback, useEffect, useRef, useState } from 'react';
import { Flex, Text } from '@webkit/atoms';
import { ChipSwitch, FramePlayer } from '@webkit/molecules';
import { backend } from '../../api';
import type { Spec } from '../../api/typesAssets';
import type { ReviseState } from '../../api/typesRevise';
import { usePlayback } from '../catalog/useCatalog';
import { useZoom } from '../zoom';
import { fehlerText } from './useRevise';

/** Ein Bild mit Überschrift; beim Laden bleibt das alte stehen. */
function Bild({ titel, stand, zoom }: { titel: string; stand: Geladen; zoom: number }) {
  return (
    <figure style={{ margin: 0 }}>
      <figcaption><Text size="2" weight="bold">{titel}</Text></figcaption>
      <div className="as-stage" style={{ overflow: 'auto' }}>
        {stand.bild && <img src={stand.bild} alt={titel} className="as-frame" style={{ zoom }} />}
        {stand.fehler && <Text size="1" color="red">{stand.fehler}</Text>}
      </div>
    </figure>
  );
}

interface Geladen {
  bild: string;
  fehler: string;
}
const NICHTS: Geladen = { bild: '', fehler: '' };
const geladen = (r: PromiseSettledResult<string>): Geladen =>
  r.status === 'fulfilled' ? { bild: r.value, fehler: '' } : { bild: '', fehler: fehlerText(r.reason) };

/** Beide Bilder eines Frames, jedes nur einmal angefragt; `busy` hält das Abspielen an, bis sie da sind. */
function useVergleich(id: string, lauf: number, animation: string, nr: number, busy: { current: boolean }) {
  const cache = useRef(new Map<string, Promise<string>>()).current;
  const [bilder, setBilder] = useState({ jetzt: NICHTS, neu: NICHTS });
  useEffect(() => {
    let live = true;
    const hole = (key: string, lade: () => Promise<string>) => {
      let bild = cache.get(key);
      if (!bild) {
        bild = lade();
        cache.set(key, bild);
        bild.catch(() => cache.delete(key));
      }
      return bild;
    };
    busy.current = true;
    void Promise.allSettled([
      hole(`jetzt|${id}|${animation}|${nr}`, () => backend.assetsFrame(id, animation, nr, '', '').then((f) => f.bild)),
      hole(`neu|${lauf}|${animation}|${nr}`, () => backend.reviseFrame(lauf, animation, nr)),
    ]).then(([jetzt, neu]) => {
      if (!live) return;
      busy.current = false;
      setBilder({ jetzt: geladen(jetzt), neu: geladen(neu) });
    });
    return () => {
      live = false;
    };
  }, [cache, id, lauf, animation, nr, busy]);
  return bilder;
}

/** „Jetzt“ und „Vorschlag“ nebeneinander in gewählter Animation und Zoomstufe (B-1298, Anforderung 9). */
export function Compare({ spec, lauf }: { spec: Spec; lauf: number }) {
  const namen = Object.keys(spec.animationen ?? {});
  const [animation, setAnimation] = useState(namen[0] ?? '');
  const [frame, setFrame] = useState(0);
  const frames = spec.animationen?.[animation]?.frames ?? 1;
  const busy = useRef(false);
  const advance = useCallback((next: (f: number) => number) => setFrame((f) => (busy.current ? f : next(f))), []);
  const playback = usePlayback(frames, spec.animationen?.[animation]?.fps ?? 8, advance);
  const zoom = useZoom('vergleich', '2');
  const nr = Math.min(frame, frames - 1);
  const bilder = useVergleich(spec.id, lauf, animation, nr, busy);
  return (
    <Flex direction="column" gap="2" data-vergleich>
      {namen.length > 0 && <ChipSwitch label="Animation im Vergleich" options={namen.map((n) => ({ value: n, label: n }))} value={animation} onChange={(a) => { setAnimation(a); setFrame(0); }} />}
      {zoom.schalter}
      <Flex gap="4" wrap="wrap">
        <Bild titel="Jetzt" stand={bilder.jetzt} zoom={zoom.faktor} />
        <Bild titel="Vorschlag (noch nicht gespeichert)" stand={bilder.neu} zoom={zoom.faktor} />
      </Flex>
      {frames > 1 && <FramePlayer frame={nr} frames={frames} playing={playback.playing} onFrame={setFrame} onPlaying={playback.setPlaying} />}
    </Flex>
  );
}

const PFAD = /^teile\[(\d+)\]\.(?:lagen\[(\d+)\]\.)?(.+)$/;
const wert = (v: unknown) => (v === null || v === undefined ? 'basis' : typeof v === 'string' ? v : JSON.stringify(v));

/** Geänderte Felder je Teil mit vorher und nachher (B-1298, Anforderung 10). */
export function Changes({ felder, spec }: { felder: ReviseState['felder']; spec: Spec }) {
  const jeTeil = new Map<string, string[]>();
  for (const f of felder) {
    const neuesTeil = /^teile\[\d+\]$/.test(f.pfad) ? (f.neu as { id?: string } | null)?.id : undefined;
    if (neuesTeil) {
      jeTeil.set(neuesTeil, ['neues Teil']);
      continue;
    }
    const m = PFAD.exec(f.pfad);
    const teil = m ? (spec.teile[Number(m[1])]?.id ?? `Teil ${m[1]}`) : 'Asset';
    const was = m ? `${m[2] === undefined ? '' : `Lage ${Number(m[2]) + 1} `}${m[3]}` : f.pfad;
    jeTeil.set(teil, [...(jeTeil.get(teil) ?? []), `${was}: ${wert(f.alt)} → ${wert(f.neu)}`]);
  }
  return (
    <Flex direction="column" gap="1" data-aenderungen>
      {[...jeTeil].map(([teil, zeilen]) => (
        <details key={teil} open={jeTeil.size <= 3}>
          <summary><Text size="2" weight="bold">{teil}</Text> <Text size="1" color="gray">{zeilen.length} Änderungen</Text></summary>
          {zeilen.map((z) => <Text key={z} as="div" size="1">{z}</Text>)}
        </details>
      ))}
    </Flex>
  );
}
