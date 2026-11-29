// B-1305/AC-01: Wiederholen bei kurz gesperrten Dateien und endgültiges Scheitern.
import { describe, expect, it } from 'vitest';
import { umbenennenGeduldig } from './umbenennen';

const fehler = (code: string) => Object.assign(new Error(code), { code });

/** Scheitert `male`-mal mit `code`, dann gelingt es. */
function lauf(male: number, code: string) {
  let versuche = 0;
  const pausen: number[] = [];
  const start = () =>
    umbenennenGeduldig('a', 'b', () => {
      if (++versuche <= male) throw fehler(code);
    }, (ms) => pausen.push(ms));
  return { start, versuche: () => versuche, pausen };
}

describe('Umbenennen mit Geduld', () => {
  it.each(['EPERM', 'EBUSY', 'EACCES'])('gelingt nach zwei Fehlern %s', (code) => {
    const l = lauf(2, code);
    l.start();
    expect(l.versuche()).toBe(3);
    expect(l.pausen).toEqual([50, 100]);
  });

  it('scheitert nach zehn Versuchen mit dem ursprünglichen Fehler', () => {
    const l = lauf(99, 'EPERM');
    expect(l.start).toThrow('EPERM');
    expect(l.versuche()).toBe(10);
  });

  it('wiederholt andere Fehler nicht', () => {
    const l = lauf(99, 'ENOENT');
    expect(l.start).toThrow('ENOENT');
    expect(l.versuche()).toBe(1);
  });
});
