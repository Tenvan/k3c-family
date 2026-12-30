// Die GitHub-Pages-Seite (site/, B-183) ist rein statisch: kein Script, keine Anfrage an Server oder Fremddienste.
// Pages lädt nur site/ hoch (B-507): jedes eingebundene Bild und jeder lokale Link zeigt auf eine Datei in site/.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = resolve(__dirname, '..');
const SITE = join(ROOT, 'site');
const html = readFileSync(join(SITE, 'index.html'), 'utf8');

/** Lokale Referenzen aus src/href/url(), ohne Anker, Fremdadressen, mailto und eingebettete data:-Bilder. */
function localRefs(): string[] {
  const refs = [...html.matchAll(/(?:src|href)="([^"]+)"|url\(([^)]+)\)/g)].map((m) => (m[1] ?? m[2]).replace(/["']/g, ''));
  return refs.filter((ref) => !/^(?:#|https?:|mailto:|data:|var\()/.test(ref));
}

/** Aufgaben, die die Seite nennt: `task <name>` in Codeblöcken und im Text, ohne Schalter. */
function namedTasks(): string[] {
  const blocks = [...html.matchAll(/<(pre|code)\b[^>]*>([\s\S]*?)<\/\1>/g)].map((m) => m[2].replace(/<[^>]+>/g, ''));
  return [...new Set(blocks.flatMap((text) => [...text.matchAll(/^\s*task +([\w:-]+)/gm)].map((m) => m[1])))];
}

/** Was es nicht mehr gibt oder nie stimmte (B-908 AC-01). „Go Task“ heißt auf der Seite nur „Task“. */
const FORBIDDEN = [
  /\bgo\b/i, /golang/i, /ebitengine/i, /studio/i, /papier/i, /\bpaper/i, /open[ -]?source/i, /native:game/,
  /assets_\w/, /sim_run|sim_test|level_generate|replay_run/, /werkbank/i, /\b(?:linux|macos)\b/i,
];

describe('GitHub-Pages-Seite', () => {
  it('lädt kein Script und spricht keinen Server an', () => {
    expect(html).not.toMatch(/<script|\/api\/|["'(]\/?ws\b|fetch\(|new WebSocket|<form|<iframe/);
  });

  it('bindet nichts von fremden Adressen ein (Links sind erlaubt)', () => {
    const embeds = [...html.matchAll(/(?:src|url\()\s*["']?(https?:)?\/\//g)];
    const remoteLinkTags = [...html.matchAll(/<link[^>]+href="https?:/g)];
    expect([...embeds, ...remoteLinkTags]).toEqual([]);
  });

  it('der Deploy-Workflow lädt nur site/ hoch, ohne Node und ohne Build', () => {
    const workflow = readFileSync(join(ROOT, '.github/workflows/deploy-pages.yml'), 'utf8');
    expect(workflow).not.toMatch(/setup-node|setup-go|setup-task|npm |npx |task /);
    expect(workflow).toMatch(/path:\s*site\/\s*$/m);
  });

  it('jede lokale Referenz zeigt auf eine Datei in site/ (kein Spiel-Build unter app/)', () => {
    const refs = localRefs();
    expect(refs.some((ref) => /\.(?:png|webp|jpg)$/.test(ref))).toBe(true);
    for (const ref of refs) {
      expect(ref.startsWith('/') || ref.includes('..'), ref).toBe(false);
      expect(existsSync(join(SITE, ref)), ref).toBe(true);
    }
  });

  it('AC-01: nennt keine abgelösten Techniken und Werkzeuge und nicht „Open Source“', () => {
    for (const word of FORBIDDEN) expect(html).not.toMatch(word);
  });

  it('AC-02: jeder Befehl der Anleitung steht in task --list', () => {
    const list = JSON.parse(execFileSync('task', ['--list', '--json', '--no-status'], { cwd: ROOT, encoding: 'utf8' })) as {
      tasks: { name: string; aliases: string[] }[];
    };
    const known = new Set(list.tasks.flatMap((t) => [t.name, ...t.aliases]));
    const named = namedTasks();
    expect(named.length).toBeGreaterThan(0);
    expect(named.filter((name) => !known.has(name))).toEqual([]);
  });

  it('verrät keine E-Mail-Adressen, lokalen Pfade oder internen Nummern', () => {
    expect(html).not.toMatch(/[\w.+-]+@[\w-]+\.\w{2,}|mailto:|\b[A-Z]:\\|127\.0\.0\.1|localhost|\bB-\d{2,}/);
  });

  it('jedes Bild hat einen Alt-Text und eine Größe', () => {
    for (const [tag] of html.matchAll(/<img\b[^>]*>/g)) {
      expect(tag).toMatch(/\balt="/);
      expect(tag).toMatch(/\bwidth="\d+" height="\d+"/);
    }
  });

  it('site/img enthält nur benutzte Bilder, die Seite bleibt unter 4 MB', () => {
    const used = new Set(localRefs());
    expect(readdirSync(join(SITE, 'img')).filter((name) => !used.has(`img/${name}`))).toEqual([]);
    const bytes = [...used].reduce((sum, ref) => sum + statSync(join(SITE, ref)).size, html.length);
    expect(bytes).toBeLessThan(4_000_000);
  });
});
