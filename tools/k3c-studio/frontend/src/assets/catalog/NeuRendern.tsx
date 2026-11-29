import { useState } from 'react';
import { Button, Flex, Text } from '@webkit/atoms';
import { backend } from '../../api';

/** „Nur neu rendern“ (B-1298/AC-02): PNGs aus der gespeicherten Spec, ohne Modell. */
export function NeuRendern({ id, onFertig }: { id: string; onFertig: () => void }) {
  const [stand, setStand] = useState<{ laeuft: boolean; text: string; fehler?: boolean }>({ laeuft: false, text: '' });
  const rendern = () => {
    setStand({ laeuft: true, text: '' });
    backend.assetsRender(id).then(
      (pngs) => {
        setStand({ laeuft: false, text: `${pngs} Bilder gerendert` });
        onFertig();
      },
      (e) => setStand({ laeuft: false, text: e instanceof Error ? e.message : String(e), fehler: true }),
    );
  };
  return (
    <Flex gap="2" align="center" wrap="wrap">
      <Button variant="soft" disabled={stand.laeuft} onClick={rendern}>{stand.laeuft ? 'Rendert …' : 'Nur neu rendern'}</Button>
      {stand.text && <Text size="1" color={stand.fehler ? 'red' : 'gray'} role="status">{stand.text}</Text>}
    </Flex>
  );
}
