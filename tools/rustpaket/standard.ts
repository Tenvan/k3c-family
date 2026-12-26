// Standardtexte unter texte/ für Crates ohne eigene Lizenzdatei (NW5.6): Kopien aus Lizenzdateien der Cargo-Registry
// (MIT: log, Apache-2.0: winit, MPL-2.0: cssparser); bei MIT setzt `{{INHABER}}` den Urheber aus `authors` ein.

import { readFileSync } from 'node:fs';
import type { Pkg, Text } from './lizenzen';

// Feste Liste: Die Kennung kommt aus fremden Cargo.toml und darf keinen Dateipfad bilden.
const KNOWN = ['MIT', 'Apache-2.0', 'MPL-2.0'];

/** spdxIds nennt die Kennungen eines SPDX-Ausdrucks („MIT OR Apache-2.0“, „Apache-2.0/MIT“). */
export function spdxIds(expr: string): string[] {
  return expr.split(/[ /()]+/).filter((id) => id !== '' && id !== 'OR' && id !== 'AND' && id !== 'WITH');
}

/** inhaber nennt die Urheber ohne E-Mail-Adressen; ohne Angabe „The <Name> developers“. */
export function inhaber(p: Pkg): string {
  const names = (p.authors ?? []).map((a) => a.replace(/<[^>]*>/g, '').replace(/\S+@\S+/g, '').trim()).filter((a) => a !== '');
  return names.length > 0 ? names.join(', ') : `The ${p.name} developers`;
}

function standardText(p: Pkg, id: string): Text {
  if (!KNOWN.includes(id)) throw new Error(`kein Standardtext für ${id} (Crate ${p.name} ${p.version}, ohne eigene Lizenzdatei)`);
  const raw = readFileSync(new URL(`texte/${id}.txt`, import.meta.url), 'utf8').replaceAll('\r', '');
  // Ersetzung als Funktion: ein `$` im Namen bleibt, wie es ist
  return { name: `${id} (Standardtext)`, body: Buffer.from(raw.replace('{{INHABER}}', () => inhaber(p))) };
}

/** standardTexts liefert zu jeder Kennung des Ausdrucks den vollen Text; unbekannte Kennungen brechen ab. */
export function standardTexts(p: Pkg, spdx: string): Text[] {
  return spdxIds(spdx).map((id) => standardText(p, id));
}
