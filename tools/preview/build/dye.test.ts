import { describe, expect, it } from 'vitest';
import { dyed, readDye } from './dye';

const pixel = (r: number, g: number, b: number, a: number) => ({ w: 1, h: 1, d: Uint8Array.from([r, g, b, a]) });

describe('Farben für Landschaftsblätter', () => {
  const dye = readDye('forest/day');

  it('macht aus Tonwert, Neigung und Moos eine Farbe der Ebene', () => {
    const [r, g, b] = dyed(pixel(128, 128, 255, 255), 'gegend-wald/wurzelbogen-1', dye).d;
    expect(g).toBeGreaterThan(r);
    expect(g).toBeGreaterThan(b);
  });

  it('lässt farbig Gemaltes und Durchsichtiges, wie es ist', () => {
    expect([...dyed(pixel(10, 20, 30, 255), 'objekte/busch', dye).d]).toEqual([10, 20, 30, 255]);
    expect([...dyed(pixel(0, 0, 0, 0), 'landschaft/busch-1', dye).d]).toEqual([0, 0, 0, 0]);
  });

  it('meldet eine unbekannte Farbtafel', () => {
    expect(() => readDye('forest/mittag')).toThrow('forest/mittag');
  });
});
