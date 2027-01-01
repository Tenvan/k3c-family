// Stempelt nach dem Malen Angaben in die Manifeste, die kein Bild ändern:
// - `quelle`: die Quellgruppe (Ordner unter assets/); daraus schnürt das Spiel die Pakete je Ebene.
// - `treffer` je Bewegung, Sekunden ab Bild 0: wann ein Schlag trifft, ein Geschoss die Hand verlässt oder ein Ruf seinen Höhepunkt
//   hat; das Spiel steigt passend in die Bewegung ein. Unten steht das Bild (ab 0).
// - `maske` je Bewegung: Die Deckkraft der Normalen trägt den Stoff in Spielerfarbe (assets/king/mask.ts, B-1373).
// Das steht bewusst nicht in make.ts: Die Datei geht in den Mal-Schlüssel ein, eine Änderung malte alle Blätter neu.
// Der Maler (`main.ts`) trägt sie bei jedem Lauf auch auf aktuellen Blättern nach. Nur nachtragen, ohne zu malen: `bun tools/paint/stamp.ts [gruppe | gruppe/id] …`
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { tausche, ZIEL } from './cache';
import { gruppen, lade } from './registry';

/** `gruppe/id` → Bewegung → Bild des Treffers. Die Wesen des Waldes fehlen: Sie behalten ihre Zeiten aus dem Spiel (`actors/painted.rs`). */
export const TREFFER: Record<string, Record<string, number>> = {
  'gegner/skelett': { angriff: 6 },
  'gegner/fledermaus': { angriff: 7 },
  'gegner/hoehlentroll': { angriff: 7 },
  'bosse/troll-koenig': { angriff: 6, ruf: 4 }, // die Keule rammt in den Boden
  'bosse/hoehlen-koloss': { angriff: 6, ruf: 6 },
  'gegner/lavaschleim': { angriff: 5 },
  'gegner/eisenkaefer': { angriff: 5 },
  'gegner/feuergeist': { angriff: 8 },
  'bosse/lava-golem': { angriff: 6, ruf: 6 }, // die Flammen schlagen heraus
  'bosse/schmelz-titan': { angriff: 6, ruf: 6 },
  'gegner/zombie': { angriff: 7 },
  'gegner/rattenschwarm': { angriff: 6 },
  'bosse/ratten-koenigin': { angriff: 6, ruf: 6 },
  'gegner/grubengeist': { angriff: 7 },
  'bosse/gruben-fuerst': { angriff: 6, ruf: 6 },
  'gegner/kristallspinne': { angriff: 6 },
  'gegner/splitterling': { angriff: 6 },
  'gegner/kristallwaechter': { angriff: 7 },
  'bosse/splitter-titan': { angriff: 6, ruf: 5 }, // der Splitter verlässt die Hand
  'bosse/kristallherz-waechter': { angriff: 6, ruf: 5 },
  'gegner/roemischer-spaeher': { angriff: 8 }, // der Pfeil verlässt die Sehne
  'gegner/moorgeist': { angriff: 7 },
  'gegner/skorpion': { angriff: 5 },
  'gegner/mumie': { angriff: 7 },
  'gegner/kappa': { angriff: 5 },
  'gegner/ronin': { angriff: 5 },
  'gegner/tengu': { angriff: 8 },
  'gegner/schattenkrieger': { angriff: 5 },
  'gegner/schattenmeister': { angriff: 5 },
  'gegner/knochensamurai': { angriff: 6 },
  'gegner/laternengeist': { angriff: 7 },
  'gegner/oni': { angriff: 7 },
  'gegner/yurei': { angriff: 7 },
  'gegner/wegelagerer': { angriff: 5 },
  'gegner/sachsenkrieger': { angriff: 5 },
  'gegner/wildeber': { angriff: 5 },
  'gegner/schwarzer-hund': { angriff: 5 },
  'gegner/huegelgrabkrieger': { angriff: 6 },
  'gegner/schlachtenrabe': { angriff: 7 },
  'gegner/gruener-ritter': { angriff: 7 },
  'gegner/grabraeuber': { angriff: 5 },
  'gegner/schakalkrieger': { angriff: 5 },
  'gegner/krokodilschuetze': { angriff: 8 },
  'gegner/koenigsskorpion': { angriff: 5 },
  'gegner/grabwaechter': { angriff: 6 },
  'gegner/seelenvogel': { angriff: 7 },
  'gegner/steinwaechter': { angriff: 7 },
  'gegner/skarabaeen': { angriff: 6 },
};

/** Reiter und ihre Gesten, Begleiter (B-1333); die Krone hat keinen Stoff. */
const maskiert = (id: string, bewegung: string) => /^figuren\/((nil|sengoku|britannien)-)?(monarch|gesten|begleiter)/.test(id) && !bewegung.includes('+');

interface Bewegung { frames: number; fps: number; treffer?: number; maske?: boolean }
interface Manifest { quelle?: string; animationen: Record<string, Bewegung> }

/** Stempelt das Manifest von `id` aus der Quellgruppe `quelle`. `false`: nichts zu tun, auch wenn das Stück noch nicht gemalt ist. */
export function stemple(quelle: string, id: string): boolean {
  const datei = path.join(ZIEL, id, 'manifest.json');
  if (!existsSync(datei)) return false;
  const alt = readFileSync(datei, 'utf8'), m = JSON.parse(alt) as Manifest;
  m.quelle = quelle;
  for (const [name, b] of Object.entries(m.animationen)) {
    const bild = TREFFER[id]?.[name];
    if (bild === undefined) delete b.treffer;
    else b.treffer = Math.round((bild / b.fps) * 1000) / 1000;
    if (maskiert(id, name)) b.maske = true;
    else delete b.maske;
  }
  const neu = `${JSON.stringify(m, null, 1)}\n`, neben = `${datei}.neu-${process.pid}`;
  if (neu === alt) return false;
  // Als Ganzes tauschen: Spiel und andere Maler lesen nie ein halbes Manifest
  writeFileSync(neben, neu);
  try {
    tausche(neben, datei);
  } catch (e) {
    rmSync(neben, { force: true });
    throw e;
  }
  return true;
}

/** Stempelt alle gemalten Stücke der Auswahl (leer: alle) und schreibt nur, was sich unterscheidet. */
export async function stempleAlle(wahl: readonly string[]): Promise<void> {
  for (const gruppe of gruppen()) {
    const ids = (await lade(gruppe)).map((st) => st.id).filter((id) => !wahl.length || wahl.includes(gruppe) || wahl.includes(id));
    const neu = ids.filter((id) => stemple(gruppe, id));
    if (neu.length) console.log(`✅ ${gruppe}: ${neu.length} Manifeste gestempelt`);
  }
}

if (import.meta.main) await stempleAlle(process.argv.slice(2));
