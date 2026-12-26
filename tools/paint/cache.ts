// Schlüssel und Ablage der fertigen Bilder: gemalt wird nur, was sich geändert hat.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const HIER = import.meta.dirname;
const WURZEL = path.resolve(HIER, '../..');
/** Fertige Bilder fürs Spiel, nicht eingecheckt. */
export const ZIEL = process.env.K3C_PAINT_OUT ?? path.join(WURZEL, 'public/grafik/gemalt');

/** Alle Quelldateien unter einem Ordner, sortiert. */
function quellen(ordner: string): string[] {
  const dateien = readdirSync(ordner, { recursive: true, withFileTypes: true }).filter((e) => e.isFile() && e.name.endsWith('.ts') && !e.name.endsWith('.test.ts'));
  return dateien.map((e) => path.join(e.parentPath, e.name)).sort();
}

/** Quelldateien, die `start` über relative Importe zieht und noch nicht enthält, auch aus anderen Gruppen (B-1416). */
function importiert(start: string[]): string[] {
  const bekannt = new Set(start), offen = [...start];
  for (let datei = offen.pop(); datei !== undefined; datei = offen.pop()) {
    for (const [, ziel] of readFileSync(datei, 'utf8').matchAll(/(?:from|import\(|^import)\s*['"](\.[^'"]+)['"]/gm)) {
      const roh = path.resolve(path.dirname(datei), ziel);
      const fund = [roh, `${roh}.ts`, path.join(roh, 'index.ts')].find((k) => k.endsWith('.ts') && existsSync(k));
      if (fund && !bekannt.has(fund)) {
        bekannt.add(fund);
        offen.push(fund);
      }
    }
  }
  return [...bekannt].slice(start.length).sort();
}

/** Schlüssel einer Gruppe: Malbibliothek, Packer (`make.ts`), gemeinsame Teile, die Dateien der Gruppe selbst und alles, was sie importieren. `hier` ist der Ordner des Malers. */
export function schluessel(gruppe: string, hier = HIER): string {
  const h = createHash('sha256'), gemeinsam = path.join(hier, 'assets', 'shared');
  const ordner = [path.join(hier, 'core'), path.join(hier, 'assets', gruppe), ...(existsSync(gemeinsam) ? [gemeinsam] : [])];
  const packer = path.join(hier, 'make.ts');
  const eigene = [...(existsSync(packer) ? [packer] : []), ...ordner.flatMap(quellen)];
  for (const datei of [...eigene, ...importiert(eigene)]) {
    h.update(path.relative(hier, datei).replaceAll('\\', '/'));
    h.update(readFileSync(datei, 'utf8').replaceAll('\r\n', '\n'));
  }
  return h.digest('hex').slice(0, 16);
}

/** Schlüssel, mit dem ein Stück zuletzt gemalt wurde. */
export function gemaltMit(id: string): string | undefined {
  const datei = path.join(ZIEL, id, 'manifest.json');
  if (!existsSync(datei)) return undefined;
  return (JSON.parse(readFileSync(datei, 'utf8')) as { schluessel?: string }).schluessel;
}

/** Löscht Stücke, die kein Maler mehr kennt (umbenannt oder entfernt); liefert ihre Kennungen. */
export function raeume(bekannt: ReadonlySet<string>): string[] {
  if (!existsSync(ZIEL)) return [];
  const ordner = (d: string) => readdirSync(d, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
  const weg = ordner(ZIEL).flatMap((g) => ordner(path.join(ZIEL, g)).map((id) => `${g}/${id}`)).filter((id) => !bekannt.has(id) && existsSync(path.join(ZIEL, id, 'manifest.json')) && !id.includes('.neu-'));
  for (const id of weg) rmSync(path.join(ZIEL, id), { recursive: true, force: true });
  return weg;
}

/** Benennt um; Windows sperrt frische Ordner manchmal kurz (Virenscanner, Vorschau), darum mehrere Anläufe. */
export function tausche(von: string, nach: string): void {
  for (let anlauf = 1; ; anlauf++) {
    try {
      return renameSync(von, nach);
    } catch (e) {
      if (anlauf >= 12) throw e;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 25 * anlauf);
    }
  }
}

/** Schreibt alle Dateien eines Stücks erst daneben und tauscht dann den Ordner, damit nie ein halbes Stück liegt. */
export function lege(id: string, dateien: [string, Buffer | string][]): void {
  const ziel = path.join(ZIEL, id), neu = `${ziel}.neu-${process.pid}`;
  rmSync(neu, { recursive: true, force: true });
  mkdirSync(neu, { recursive: true });
  for (const [name, inhalt] of dateien) writeFileSync(path.join(neu, name), inhalt);
  rmSync(ziel, { recursive: true, force: true, maxRetries: 8, retryDelay: 40 });
  tausche(neu, ziel);
}
