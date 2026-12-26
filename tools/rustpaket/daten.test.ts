// Aufräumen von `<Paket>/data` (B-1443), nur auf Wegwerf-Ordnern unter .work/tmp.

import { existsSync, lstatSync, mkdirSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { sandbox, type Sandbox } from '../checkdiff/testrepo';
import { main } from './app';

const boxes: Sandbox[] = [];
afterEach(() => {
  for (const box of boxes.splice(0)) box.remove();
});

function write(root: string, ...files: string[]): void {
  for (const file of files) {
    mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    writeFileSync(path.join(root, file), 'x');
  }
}

/** Repo mit zwei Datendateien und ein dazu passendes Paket. */
function setup(): { root: string; paket: string; data: string } {
  const box = sandbox('raeumen');
  boxes.push(box);
  const root = box.root;
  const data = path.join(root, 'repo', 'data');
  const paket = path.join(root, 'paket');
  write(path.join(root, 'repo'), 'data/coop.json', 'data/worlds/standard.json');
  write(paket, 'k3c-game.exe', 'data/coop.json', 'data/worlds/standard.json');
  return { root, paket, data };
}

function raeumen(paket: string, data: string): { code: number; out: string; err: string } {
  let out = '';
  let err = '';
  const code = main(['raeumen', '-data', data, paket], { out: (t) => void (out += t.toString()), err: (t) => void (err += t) });
  return { code, out, err };
}

const exist = (root: string, ...files: string[]) => files.map((f) => existsSync(path.join(root, f)));
const link = (target: string, at: string) => symlinkSync(target, at, 'junction');

describe('raeumen', () => {
  it('entfernt und nennt fremde Dateien, Spielstände daneben bleiben', () => {
    const { paket, data } = setup();
    write(paket, 'data/altwert.json', 'data/worlds/rom.json', 'data/alt/x/y.json', 'saves/s1.json', 'reports/r.json', 'altwert.json');
    expect(raeumen(paket, data)).toEqual({
      code: 0,
      out: ['data/alt/x/y.json', 'data/altwert.json', 'data/worlds/rom.json'].map((f) => `🧹 nicht im Repo, entfernt: ${f}\n`).join(''),
      err: '',
    });
    expect(exist(paket, 'data/altwert.json', 'data/worlds/rom.json', 'data/alt')).toEqual([false, false, false]);
    expect(exist(paket, 'data/coop.json', 'data/worlds/standard.json', 'saves/s1.json', 'reports/r.json', 'altwert.json')).toEqual(
      [true, true, true, true, true],
    );
  });

  it('entfernt eine nur in der Schreibweise abweichende Datei', () => {
    const { paket, data } = setup();
    write(paket, 'data/Alt.json');
    write(path.dirname(data), 'data/alt.json');
    expect(raeumen(paket, data).out).toBe('🧹 nicht im Repo, entfernt: data/Alt.json\n');
  });

  it('tut ohne data/ im Paket nichts', () => {
    const { root, data } = setup();
    expect(raeumen(path.join(root, 'neu'), data)).toEqual({ code: 0, out: '', err: '' });
    expect(existsSync(path.join(root, 'neu'))).toBe(false);
  });

  it('lehnt leeren Pfad, `..`, Ordner ohne Spiel und die Repo-Daten ab', () => {
    const { root, paket, data } = setup();
    write(root, 'fremd/data/wichtig.json', 'repo/k3c-game.exe');
    write(paket, 'data/altwert.json');
    for (const [dir, grund] of [
      ['', 'leerer Paketpfad'],
      ['  ', 'leerer Paketpfad'],
      [`${paket}/../fremd`, '„..“'],
      [path.join(root, 'fremd'), 'kein Paketordner'],
      [path.join(root, 'repo'), 'Repo-Daten'],
    ]) {
      const res = raeumen(dir, data);
      expect(res.code).toBe(1);
      expect(res.err).toContain(grund);
    }
    expect(exist(root, 'fremd/data/wichtig.json', 'paket/data/altwert.json', 'repo/data/coop.json')).toEqual([true, true, true]);
  });

  it('löscht nichts, wenn die Repo-Daten fehlen', () => {
    const { root, paket } = setup();
    const res = raeumen(paket, path.join(root, 'gibt-es-nicht'));
    expect(res.err).toContain('fehlen oder sind leer');
    expect(exist(paket, 'data/coop.json')).toEqual([true]);
  });

  it('entfernt in data/ nur die Verknüpfung, nie ihr Ziel', () => {
    const { root, paket, data } = setup();
    write(root, 'aussen/wichtig.json');
    link(path.join(root, 'aussen'), path.join(paket, 'data', 'fremd'));
    expect(raeumen(paket, data).out).toBe('🧹 Verknüpfung entfernt: data/fremd\n');
    expect(() => lstatSync(path.join(paket, 'data', 'fremd'))).toThrow();
    expect(exist(root, 'aussen/wichtig.json')).toEqual([true]);
  });

  it('lehnt ein verknüpftes data/ oder Paket ab', () => {
    const { root, paket, data } = setup();
    write(root, 'aussen/wichtig.json', 'zwei/k3c-game.exe');
    link(path.join(root, 'aussen'), path.join(root, 'zwei', 'data'));
    write(paket, 'data/altwert.json');
    link(paket, path.join(root, 'verweis'));
    for (const dir of ['zwei', 'verweis']) expect(raeumen(path.join(root, dir), data).err).toContain('Verknüpfung');
    expect(exist(root, 'aussen/wichtig.json', 'paket/data/altwert.json')).toEqual([true, true]);
  });
});
