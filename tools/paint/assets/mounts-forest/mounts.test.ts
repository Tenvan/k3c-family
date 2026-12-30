// Entwürfe Hirsch und Elefant: Die Füße rutschen im Gang nicht, der Umlauf schließt ohne Sprung, und der König sitzt auf dem Elefanten deutlich höher als auf dem Pferd.
import { describe, expect, it } from 'vitest';
import { haltung } from '../king/pose';
import { Farbblatt } from '../mounts-worlds/tintSheet';
import { zeichneElefant } from './elephant';
import { SOHLE } from './elephantBody';
import { elefant, WEG } from './elephantPose';

const BEINE = ['vn', 'vf', 'hn', 'hf'] as const;

describe('Reittiere der Wälder', () => {
  it('stehende Füße des Elefanten laufen genau mit dem Boden', () => {
    let fest = 0;
    for (let i = 0; i < 50; i++) {
      const a = elefant('schritt', i / 50), z = elefant('schritt', (i + 0.5) / 50);
      for (const b of BEINE) {
        if (a[b].heb > 0 || z[b].heb > 0) continue;
        fest++;
        expect(a[b].fuss[0] - z[b].fuss[0], `${b} ${i}`).toBeCloseTo((0.01 * WEG.schritt) / 0.17, 3);
      }
    }
    expect(fest).toBeGreaterThan(60);
  });

  it('nie sind alle vier Beine in der Luft, der Umlauf schließt', () => {
    for (let i = 0; i < 40; i++) {
      const e = elefant('schritt', i / 40);
      expect(BEINE.some((b) => e[b].heb === 0), `${i}`).toBe(true);
    }
    const a = elefant('schritt', 0), z = elefant('schritt', 0.99999);
    for (const b of BEINE) expect(Math.hypot(a[b].fuss[0] - z[b].fuss[0], a[b].fuss[1] - z[b].fuss[1]), b).toBeLessThan(0.5);
  });

  it('die Sohle ist flach und breiter als das Gelenk darüber, in keiner Phase ragt ein Fuß in den Boden', { timeout: 30_000 }, () => {
    const unten = SOHLE.filter(([, y]) => y === 0).map(([x]) => x), oben = SOHLE.filter(([, y]) => y === -88).map(([x]) => x);
    expect(Math.max(...unten) - Math.min(...unten)).toBeGreaterThan(1.4 * (Math.max(...oben) - Math.min(...oben)));
    for (let i = 0; i < 8; i++) {
      const b = new Farbblatt([170, 8, 160, 20]);
      zeichneElefant(b, elefant('schritt', i / 8));
      const zeile = Math.ceil((1004 - b.oy) * b.S) * b.w;
      expect(b.a.subarray(zeile).reduce((m, a) => Math.max(m, a), 0), `Phase ${i}`).toBeLessThan(0.05);
    }
  });

  it('der König thront deutlich höher als auf dem Pferd', () => {
    expect(haltung('stand', 0).TK(598, 40)[1] - elefant('stand', 0).reiter.TK(598, 40)[1]).toBeGreaterThan(300);
  });
});
