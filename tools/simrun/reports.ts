// Lesen ohne Lauf und ohne EXE: Berichte, Spielstände und benannte Baselines (vorher `reports_list`, `report_read`,
// `saves_list` und `sim_test baseline` des Studios, dieselben Pfade und Namen).

import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { checkName, checkRelative, EXIT, fileInside, RunFail } from './common';

type Json = Record<string, unknown>;

function readJson(file: string): Json | undefined {
  try {
    const value: unknown = JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
    return value && typeof value === 'object' && !Array.isArray(value) ? value as Json : undefined;
  } catch {
    return undefined;
  }
}

const list = (v: unknown): Json[] => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') as Json[] : []);
const num = (v: unknown): number => (typeof v === 'number' ? v : 0);
const text = (v: unknown): string => (typeof v === 'string' ? v : '');

/** Ortszeit `JJJJ-MM-TT hh:mm`. */
function minute(time: Date): string {
  const p = (n: number): string => String(n).padStart(2, '0');
  return `${time.getFullYear()}-${p(time.getMonth() + 1)}-${p(time.getDate())} ${p(time.getHours())}:${p(time.getMinutes())}`;
}

const jsonIn = (dir: string): string[] => (existsSync(dir) ? readdirSync(dir) : [])
  .filter((n) => n.endsWith('.json') && statSync(path.join(dir, n)).isFile()).sort();

/** Berichte in Lauf-Ordnern; dort liegen sonst auch Replays und fremde Dateien. */
const RUN_REPORT = /^(balance|tuning|sensitivity|matrix)-.*\.json$/;

/** Kurzform eines Berichts: Ziele, Abstimmung oder die Art. */
function summary(name: string, r: Json): string {
  const file = path.posix.basename(name);
  const targets = list(r.targets);
  const parts = [text(r.label)];
  if (file.startsWith('balance-')) {
    parts.push(`${num(r.seeds)} Seeds`, r.pass ? 'Pass' : 'Fail', `${targets.filter((t) => t.pass).length}/${targets.length} Ziele`);
  } else if (file.startsWith('tuning-')) parts.push(`Abstimmung ${text(r.mode)}`, `${list(r.points).length} Punkte`);
  else parts.push(text(r.kind), text(r.seed) && `Seed ${text(r.seed)}`);
  return parts.filter(Boolean).join(' · ') || 'Bericht';
}

/** `reports_list`: neueste zuerst, eine Zeile je Bericht in `reports/` und den Lauf-Ordnern. */
export function listReports(root: string): string[] {
  const base = path.join(root, 'reports');
  const runs = existsSync(base) ? readdirSync(base).filter((n) => statSync(path.join(base, n)).isDirectory()) : [];
  const names = [...jsonIn(base), ...runs.flatMap((d) => jsonIn(path.join(base, d)).filter((n) => RUN_REPORT.test(n)).map((n) => `${d}/${n}`))];
  if (!names.length) return ['keine Berichte'];
  return names
    .map((name) => ({ name, time: statSync(path.join(base, name)).mtime, report: readJson(path.join(base, name)) }))
    .sort((a, b) => b.time.getTime() - a.time.getTime() || a.name.localeCompare(b.name))
    .map((r) => `${r.name} · ${minute(r.time)} · ${r.report ? summary(r.name, r.report) : 'nicht lesbar'}`);
}

/** Eine Zeile je Ziel, z. B. „Fail Burg hält Nacht 1–5: 4 % (75–90 %)“ (wie `simrun/reports.rs`). */
function targetLine(t: Json): string {
  const unit = t.kind === 'share' ? ' %' : '';
  const mark = t.pass ? 'Pass' : ['guard', 'info'].includes(text(t.role)) ? 'Warn' : 'Fail';
  const [low, high] = [t.lower ?? undefined, t.upper ?? undefined];
  const bounds = low === undefined ? `≤ ${high ?? '–'}${unit}` : high === undefined ? `≥ ${low}${unit}` : `${low}–${high}${unit}`;
  return `${mark} ${text(t.name)}: ${t.value ?? '–'}${unit} (${bounds})`;
}

function progressLines(r: Json): string[] {
  const out: string[] = [];
  const [goal, quality, progress] = [r.goal, r.quality, r.progress].map((v) => (v ?? undefined) as Json | undefined);
  if (goal && num(goal.total) > 0) out.push(`Ziel ${goal.reached ? 'erreicht' : 'nicht erreicht'} (${num(goal.hit)} von ${num(goal.total)})`);
  if (quality) out.push(`Qualität ${num(quality.passed)} von ${num(quality.total)} Korridoren`);
  if (progress) {
    const ladder = list(progress.ladder);
    const done = ladder.filter((l) => num(l.runs) > 0 && l.reached === l.runs).length;
    out.push(`Meilensteine ${done} von ${ladder.length} in allen Seeds`, text(progress.blocker));
  }
  return out.filter(Boolean);
}

/** Beliebiger Bericht: einfache Felder als Zeilen, Listen und Objekte nur mit ihrer Größe. */
function plainLines(r: Json): string[] {
  return Object.entries(r).map(([key, v]) => {
    if (Array.isArray(v)) return `${key}: ${v.length} Einträge`;
    if (v && typeof v === 'object') return `${key}: ${Object.keys(v).join(', ')}`;
    return `${key}: ${v}`;
  });
}

/** Datei zu `name`: Pfad unter `reports/` oder ein Lauf-Ordner (`simtest-run-3`), dann sein neuester Bericht. */
export function reportFile(root: string, name: string): string {
  const rel = checkRelative('Bericht', name).replace(/^reports\//, '');
  const base = path.join(root, 'reports');
  const dir = path.join(base, rel);
  if (existsSync(dir) && statSync(dir).isDirectory()) {
    const newest = jsonIn(dir).filter((n) => RUN_REPORT.test(n)).at(-1);
    if (!newest) throw new RunFail(`🚫 kein Bericht in reports/${rel}`);
    return `${rel}/${newest}`;
  }
  if (!rel.endsWith('.json')) throw new RunFail(`🚫 Bericht ${name}: nur .json oder ein Lauf-Ordner`);
  fileInside(base, 'Bericht', rel);
  return rel;
}

/** `report_read`: ein Bericht in wenigen Zeilen; `full` gibt die Datei aus. */
export function readReport(root: string, name: string, full: boolean): string[] {
  const rel = reportFile(root, name);
  const file = path.join(root, 'reports', rel);
  if (full) return [readFileSync(file, 'utf8').trimEnd()];
  const r = readJson(file);
  if (!r) throw new RunFail(`❌ reports/${rel} nicht lesbar`, EXIT.failed);
  const out = [`reports/${rel} · ${summary(rel, r)}`];
  if (path.basename(rel).startsWith('balance-')) out.push(...progressLines(r), ...list(r.targets).map(targetLine));
  else if (typeof r.text === 'string') out.push(r.text);
  else out.push(...plainLines(r));
  const pages = ['.md', '.html'].map((ext) => rel.replace(/\.json$/, ext)).filter((p) => existsSync(path.join(root, 'reports', p)));
  return [...out, ...pages.map((p) => `📄 reports/${p}`)];
}

/** Sekunden eines Tages und des Morgengrauens aus `data/biomes/forest.json`. */
function cycleOf(root: string): { length: number; dawn: number } | undefined {
  const c = readJson(path.join(root, 'data', 'biomes', 'forest.json'))?.cycle as Json | undefined;
  if (!c) return undefined;
  const length = (num(c.dayMinutes) + num(c.twilightMinutes) + num(c.nightMinutes) + num(c.dawnMinutes)) * 60;
  return length > 0 ? { length, dawn: num(c.dawnMinutes) * 60 } : undefined;
}

/** `saves_list`: eine Zeile je Datei im Spielstand-Ordner (`saves/` oder `K3C_SAVES_DIR`). */
export function listSaves(root: string, env = process.env.K3C_SAVES_DIR ?? ''): string[] {
  const dir = path.resolve(root, env || 'saves');
  const cycle = cycleOf(root);
  const lines = jsonIn(dir).map((name) => {
    const slot = name.slice(0, -5);
    const s = readJson(path.join(dir, name));
    if (!s) return `${slot} · nicht lesbar`;
    // das Morgengrauen am Ende des Zyklus gehört schon zum nächsten Tag
    const day = cycle ? Math.trunc((num(s.time) + cycle.dawn) / cycle.length) + 1 : '?';
    const saved = new Date(text(s.savedAt));
    const when = Number.isNaN(saved.getTime()) ? text(s.savedAt) : minute(saved);
    return `${slot} · Stufe ${num(s.depth)}/${num(s.unlockedDepth)} · Tag ${day} · ${list(s.players).length} Spieler · ${when}`;
  });
  return lines.length ? lines : ['keine Spielstände'];
}

export const baselineFile = (name: string): string => `reports/baseline/${checkName('Baseline', name)}/balance.json`;

export function listBaselines(root: string): string[] {
  const base = path.join(root, 'reports', 'baseline');
  const lines = (existsSync(base) ? readdirSync(base) : []).sort().flatMap((name) => {
    const info = readJson(path.join(base, name, 'run.json'));
    return info ? [`${name} · ${text(info.saved)} · ${text(info.run)} · ${num(info.seeds)} Seeds · Bots ${(info.bots as string[] ?? []).join(',')}`] : [];
  });
  return lines.length ? lines : ['keine gesicherten Baselines'];
}

/** Sichert den Bericht eines Laufs als `reports/baseline/<name>/`; ein vergebener Name wird nie überschrieben. */
export function saveBaseline(root: string, name: string, report: string, open: boolean): string {
  const target = path.dirname(path.join(root, baselineFile(name)));
  const rel = reportFile(root, report);
  const r = readJson(path.join(root, 'reports', rel));
  const targets = list(r?.targets);
  if (!r || !path.basename(rel).startsWith('balance-')) throw new RunFail('🚫 Baseline nur aus einem balance-*.json');
  if (!r.pass && !open) throw new RunFail('🚫 der Lauf hat sein Ziel nicht erreicht; offenen Meilenstein mit --ohne-pass sichern');
  if (!num(r.seeds) || targets.every((t) => t.status === 'ungültig')) throw new RunFail('🚫 der Bericht hat keine gültige Messung');
  if (existsSync(target)) throw new RunFail(`🚫 Baseline ${name} gibt es schon`);
  const unique = (key: string): string[] => [...new Set(targets.map((t) => text(t[key])).filter(Boolean))];
  const info = {
    name, saved: new Date().toISOString(), run: path.basename(path.dirname(path.join(root, 'reports', rel))), seeds: r.seeds,
    seedMode: text(r.seedMode), bots: unique('bot'), worlds: unique('world'), pass: r.pass === true,
    frozen: readJson(path.join(root, 'data', 'balance-targets.json'))?.frozen ?? null, spec: r.spec,
  };
  mkdirSync(target, { recursive: true });
  try {
    copyFileSync(path.join(root, 'reports', rel), path.join(target, 'balance.json'));
    writeFileSync(path.join(target, 'run.json'), JSON.stringify(info, null, 2));
  } catch (e) {
    rmSync(target, { recursive: true, force: true });
    throw e;
  }
  return `💾 Baseline ${name} gesichert aus reports/${rel}; vergleichen mit balance:targets … --baseline ${name}`;
}
