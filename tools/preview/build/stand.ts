// Spielstände und Datenvarianten der Aufnahmen (B-1569). Ein Stand steht in Kurzform im Rezept; das Spiel ergänzt beim Laden,
// was fehlt (Bauplätze, Natur, Landstreicher). Darum überlebt er auch neue Bauplätze und Karten.

import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { DataVariant, Stand, StandLevel } from './recipes';

/** Mitte der Burg je Tiefe auf der ersten Insel. */
const CENTRES = [400, 400, 400, 200, 200];
const HIT_POINTS = 400;
const SPREAD = 2;
const VERSION_SOURCE = 'rust/crates/k3c-sim/src/island/save_version.rs';

/** Die Version der Spielstände steht nur im Quelltext des Spiels; so passt der Stand auch nach einem Versionssprung. */
export function saveVersion(repo: string): number {
  const m = /NATIVE_SAVE_VERSION: i64 = (\d+)/.exec(readFileSync(path.join(repo, VERSION_SOURCE), 'utf8'));
  if (!m) throw new Error(`Version der Spielstände nicht gefunden (${VERSION_SOURCE})`);
  return Number(m[1]);
}

const people = (list: StandLevel['leute'] = []): object[] =>
  list.flatMap(([kind, x, count, job]) =>
    Array.from({ length: count }, (_, i) => ({
      kind, x: x + i * SPREAD, anchorX: x + i * SPREAD,
      ...(job ? { profession: job, hammer: true } : {}),
    })));

const buildings = (list: StandLevel['bauten'] = []): object[] =>
  list.map(([kind, x, level, health = 1]) => ({
    kind, x, state: 'built', paidGold: 0, buildProgress: 1, hp: HIT_POINTS * health, level,
  }));

function level(stand: Stand, depth: number, stock: object): object {
  const own = stand.stufen?.[String(depth)] ?? {};
  const founding = { unfounded: true, paid: 0, gold: 100, wood: 100, allowance: 6, castle: 0, hammers: 0 };
  return {
    depth, castleHp: 1000, stock, wave: own.welle ?? 0, aggression: own.zorn ?? null, chunkCount: 16,
    ...(own.ungegruendet ? { founding } : { hubLevel: own.hub ?? stand.hub ?? 5 }),
    troops: people(own.leute ?? [['peasant', CENTRES[depth] - 6, 2]]),
    ...(own.bauten ? { sites: buildings(own.bauten) } : {}),
    ...(depth === 0 ? { planned: [{ slot: -2, kind: 'harbor' }] } : {}),
  };
}

export function standJson(stand: Stand, version: number): string {
  const [wood, stone, copper] = stand.vorrat ?? [100, 50, 50];
  const stock = { wood, stone, copper };
  return JSON.stringify({
    version, minor: 0, patch: 0, campaignId: stand.id, world: stand.welt ?? 'standard', islandId: stand.insel ?? 'island1',
    savedAt: '2026-01-01T12:00:00.000Z', day: stand.tag ?? 1, phase: stand.phase ?? 'day', seed: 'k3c', time: stand.zeit ?? 60,
    stock, options: { grade: stand.grad ?? 'normal', goal: 'endboss', defeat: 'resources' }, skillPool: stand.punkte ?? 0,
    stages: CENTRES.map((_, depth) => level(stand, depth, stock)),
    players: (stand.spieler ?? [{}]).map((p, index) => ({
      index, gold: p.gold ?? 100, depth: p.ebene ?? 0,
      ...(p.x === undefined ? {} : { x: p.x }), ...(p.zauber ? { skills: p.zauber } : {}),
      ...(p.plaetze ? { slots: p.plaetze } : {}), ...(p.tier ? { mount: p.tier } : {}),
    })),
    ...(stand.einsiedler ? { hermitPaid: true } : {}),
    ...(stand.besiegt ? { defeatedBosses: stand.besiegt } : {}),
  });
}

/** Der Spielstand als Datei: aus der Vorlage im Repo oder aus der Kurzform. */
export function standFile(stand: Stand, repo: string): string {
  const version = saveVersion(repo);
  if (!stand.vorlage) return standJson(stand, version);
  const scene = JSON.parse(readFileSync(path.join(repo, stand.vorlage), 'utf8')) as Tree;
  return JSON.stringify({ ...changed(scene, stand), version, campaignId: stand.id });
}

type Tree = Record<string, unknown>;

/** Die Vorlage mit den Angaben des Rezepts: Zeit, Phase, Orte der Spieler und Welle; alles andere bleibt. */
function changed(scene: Tree, { zeit, phase, spieler, stufen }: Stand): Tree {
  const players = (scene.players as Tree[] | undefined)?.map((p, i) => ({ ...p, ...(spieler?.[i] ? { x: spieler[i].x, depth: spieler[i].ebene ?? 0 } : {}) }));
  const stages = (scene.stages as Tree[] | undefined)?.map((s) => ({ ...s, wave: stufen?.[String(s.depth)]?.welle ?? s.wave }));
  return {
    ...scene, ...(zeit === undefined ? {} : { time: zeit }), ...(phase ? { phase } : {}),
    ...(spieler ? { players } : {}), ...(stufen ? { stages } : {}),
  };
}

/** Läuft bis vor das letzte Feld; Zahlen meinen Stellen einer Liste, `*` gibt es nicht. */
function holder(root: unknown, keys: string[], where: string): Tree {
  let at = root as Tree;
  for (const key of keys) {
    at = at?.[key] as Tree;
    if (typeof at !== 'object' || at === null) throw new Error(`Feld ${where} gibt es nicht`);
  }
  return at;
}

function only(value: unknown, names: string[]): unknown {
  if (!Array.isArray(value)) return Object.fromEntries(Object.entries(value as Tree).filter(([key]) => names.includes(key)));
  return value.filter((item) => names.some((name) => JSON.stringify(item).includes(`"${name}"`)));
}

/** Wiederholt die vorderen Einträge; der letzte bleibt der letzte (bei Inseln das Ziel der Reise). */
function repeated(value: unknown, count: number): unknown {
  const list = value as Array<{ id: string }>;
  const front = list.slice(0, -1);
  const more = Array.from({ length: count - list.length }, (_, i) => ({ ...front[i % front.length], id: `${front[i % front.length].id}-${i + 1}` }));
  return [...front, ...more, ...list.slice(-1)];
}

export function applyVariant(dir: string, variant: DataVariant): void {
  for (const { datei, feld, wert, nur, anzahl } of variant.aendern) {
    const file = path.join(dir, datei);
    const where = `${datei} › ${feld}`;
    const tree = JSON.parse(readFileSync(file, 'utf8')) as unknown;
    const keys = feld.split('/');
    const last = keys.pop() ?? '';
    const box = holder(tree, keys, where);
    if (nur) box[last] = only(box[last], nur);
    else box[last] = anzahl ? repeated(box[last], anzahl) : wert;
    writeFileSync(file, JSON.stringify(tree));
  }
}

/** Legt die Spieldaten einer Variante als Kopie an; ohne Variante gilt der Stand vom Beginn des Baus. */
export function dataDir(own: string, work: string, variant?: DataVariant): string {
  if (!variant) return own;
  const copy = path.join(work, `daten-${variant.id}`, 'data');
  mkdirSync(copy, { recursive: true });
  cpSync(own, copy, { recursive: true });
  applyVariant(copy, variant);
  return copy;
}
