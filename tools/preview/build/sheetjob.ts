// Zeichnet ein Stück aus den Blättern in einem eigenen Prozess (B-1569): bun sheetjob.ts <ordner> <ziel> <rezept als JSON>.
// Das Rechnen hielte sonst die Spielläufe auf, und große Blätter belegen mehrere Gigabyte, die erst mit dem Prozess frei werden.

import type { SheetRecipe } from './recipes';
import { sheet } from './sheets';

const [root, out, recipe] = process.argv.slice(2);
try {
  await sheet(root, JSON.parse(recipe) as SheetRecipe, out);
} catch (e) {
  console.error(e instanceof Error ? e.message : String(e));
  process.exitCode = 1;
}
