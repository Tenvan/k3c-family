// Läufe ohne Studio (B-1404): Taskfile, Sperre und Doku passen zusammen. Das Werkzeug selbst prüft tools/simrun.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LOCKED } from '../tools/simrun/app';

const taskfile = readFileSync('rust/crates/k3c-balance/Taskfile.yml', 'utf8').replaceAll('\r\n', '\n');
const bodies = new Map(taskfile.split('\ntasks:\n')[1].split(/\n(?=  [a-z-]+:\n)/).map((b) => [/^\s*([a-z-]+):/.exec(b)?.[1] ?? '', b]));

describe('Aufgaben im Namensraum balance', () => {
  it.each(LOCKED)('%s geht über das Werkzeug mit Sperre', (name) => {
    expect(bodies.get(name)).toContain(`{{.SIMRUN}} ${name} {{.CLI_ARGS}}`);
  });

  it.each(['fullgame', 'milestone'])('%s prüft die Sperre vor cargo', (name) => {
    const cmds = (bodies.get(name) ?? '').split('cmds:')[1].trim().split('\n');
    expect(cmds[0]).toContain(`main.ts lock balance:${name} {{.CLI_ARGS}}`);
    expect(cmds[1]).toContain('cargo test');
  });

  it('keine Aufgabe startet die Spiel-EXE am Werkzeug vorbei', () => {
    expect(taskfile).not.toMatch(/^\s+- .*k3c-game\S* sim/m);
  });
});

describe('docs/arbeitsweise.md', () => {
  const rows = readFileSync('docs/arbeitsweise.md', 'utf8').split('\n').filter((l) => l.startsWith('| `'));
  it.each(['sim_test', 'sim_run', 'replay_run', 'level_generate', 'reports_list', 'report_read', 'saves_list'])('nennt den Ersatz für %s', (tool) => {
    const row = rows.find((r) => r.startsWith(`| \`${tool}\``)) ?? '';
    const task = /task balance:([a-z-]+)/.exec(row)?.[1] ?? '';
    expect([...bodies.keys()]).toContain(task);
  });
});
