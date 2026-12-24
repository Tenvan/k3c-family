// Einstieg von task gen:lettering: `bun tools/lettering/main.ts` zeichnet die Schriften des Spiels nach public/schrift.
// Eigenes Werk: Alle Formen stehen als Federzüge in glyphs/, keine fremde Schrift ist abgezeichnet oder ausgemessen.

import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { TEXT_FACE, TITLE_FACE } from './faces';
import { buildFont, type FaceSpec } from './font';

const DIR = fileURLToPath(new URL('../../public/schrift/', import.meta.url));

function write(face: FaceSpec, name: string): void {
  const { file, glyphs } = buildFont(face);
  writeFileSync(DIR + name, file);
  console.log(`✅ ${name}: ${glyphs.length - 1} Zeichen, ${(file.length / 1024).toFixed(1)} KB`);
}

write(TEXT_FACE, 'k3c-feder.ttf');
write(TITLE_FACE, 'k3c-feder-titel.ttf');
