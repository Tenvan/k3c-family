// B-1429: Die Regeltexte passen zum heutigen Spiel: erzeugte Tabellen sind aktuell, überholte Wege stehen nur als früher da.

import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { COST_END, COST_START, costBlock } from '../tools/ruletable/costs';
import { compareBlock } from '../tools/ruletable/table';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const read = (rel: string) => readFileSync(path.join(ROOT, rel), 'utf8').replaceAll('\r\n', '\n');
const DOC = 'docs/rules/materialien-gebaeude.md';

/** Zeilen, die Tiefen-Eingänge nennen, ohne sie als früher oder als Regel des alten Stands zu kennzeichnen. */
function todayEntrances(text: string): string[] {
  const old = /früher|ohne native Regeln|entf(a|ä)ll|gibt es nicht/i;
  return text.split('\n').filter((line) => /Tiefen-Ein(gang|gäng)/.test(line) && !old.test(line));
}

describe('Regeltexte (B-1429)', () => {
  it('erzeugte Tabellen sind aktuell (sonst: task gen:rules)', () => {
    const doc = read(DOC);
    const hub = compareBlock(doc, read('data/hub.json'));
    expect(hub.actual).toBe(hub.wanted);
    const costs = doc.slice(doc.indexOf(COST_START), doc.indexOf(COST_END) + COST_END.length);
    expect(costs).toBe(costBlock(read('data/buildings.json')));
  });

  it('kein Text nennt Tiefen-Eingänge als heutigen Weg', () => {
    expect(todayEntrances('- Tiefen-Eingänge führen eine Stufe tiefer')).toHaveLength(1);
    const found: string[] = [];
    for (const dir of ['docs/rules', 'docs/release']) {
      for (const file of readdirSync(path.join(ROOT, dir)).filter((name) => name.endsWith('.md'))) {
        for (const line of todayEntrances(read(`${dir}/${file}`))) found.push(`${file}: ${line.slice(0, 160)}`);
      }
    }
    expect(found).toEqual([]);
  });
});
