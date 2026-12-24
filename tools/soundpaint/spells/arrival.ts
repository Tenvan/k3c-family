// Ankunft auf einer anderen Ebene (B-1351): ein Schritt aus dem Licht ins Dunkel. Ein Luftzug, zwei Hufe auf dem neuen Boden, darunter
// ein tiefer, weicher Streicherton im Grundton der Ebene. Zurück an der Oberfläche geht der Zug ins Helle, der Boden ist Gras.
import { filter, sek, type Mono, type Stereo, type Zufall } from '../dsp/field';
import { nah, wald, type Buehne } from '../dsp/stage';
import { GRUPPEN, harfe, streicher } from '../instruments/orchestra';
import { trittTief, type Tiefe } from '../nature/grounds';
import { tritt } from '../nature/hooves';
import { bauch, glas, gleite, hauch, lege, szene } from './parts';

interface Ziel {
  /** Boden unter den Hufen */ boden: Tiefe | 'gras';
  /** Tonlage des Luftzugs, Anfang und Ende in Hz */ zug: [number, number];
  /** Grundton und Quinte (MIDI) */ ton: number[];
  /** was die Ebene dazugibt */ farbe?: (z: Zufall, b: Buehne, H: number) => void;
}

const G2 = 43, D2 = 38, A2 = 45, D3 = 50, A3 = 57, FIS4 = 66, A4 = 69;

const ZIELE = {
  hoehle: { boden: 'fels', zug: [950, 260], ton: [D2, D3, A3] },
  mine: { boden: 'bohlen', zug: [520, 180], ton: [G2, D3] },
  eisen: { boden: 'eisen', zug: [620, 180], ton: [D2, A2, D3] },
  // Kristall antwortet leise auf den ersten Huf (D-Lydisch: E und Gis darüber blieben der Musik)
  kristall: { boden: 'kristall', zug: [1100, 380], ton: [D3, A3], farbe: (z, b, H) => b.setze(glas(z, 587.33, 1.1, 0.03), sek(H + 0.06), { g: 0.06, pan: 0.3, hall: 0.6 }) },
  oben: { boden: 'gras', zug: [320, 1000], ton: [D3, A3], farbe: (_z, b, H) => lege(b, harfe([{ t: H + 0.12, midi: FIS4, staerke: 0.4 }, { t: H + 0.27, midi: A4, staerke: 0.36 }], b.n, 961, [D3, A3]), 0.13, 0.8) },
} satisfies Record<string, Ziel>;

export type Ankunft = keyof typeof ZIELE;

/** Der Einsatz eines Tritts liegt 30 ms nach seinem Anfang. */
const VOR = 0.03;

/** H = erster Huf auf dem neuen Boden. Trocken gebaut: Den Raum der Ebene gibt das Spiel dazu, nur oben klingt der Wald mit. */
export const ankunft = (wohin: Ankunft) => (z: Zufall, _L: number, H: number, dauer: number): Stereo => szene(dauer, wohin === 'oben' ? wald(z) : nah(z), (b) => {
  const q: Ziel = ZIELE[wohin], huf = (nr: number, kraft: number): Mono => (q.boden === 'gras' ? tritt(z, 'gras', nr, kraft) : trittTief(z, q.boden, nr, kraft));
  b.setze(hauch(z, dauer * 0.8, gleite(...q.zug), bauch(0.17), { q: 0.6 }), 0, { g: 0.34, hall: 0.3 });
  b.setze(filter(huf(0, 0.8), 'tp', 2600, 0.6), sek(H - VOR), { g: 1, pan: -0.12, hall: 0.3 });
  b.setze(filter(huf(2, 0.6), 'tp', 2200, 0.6), sek(H - VOR + 0.24), { g: 0.6, pan: 0.14, hall: 0.35 });
  const lang = dauer - H - 0.35;
  lege(b, streicher(q.ton.map((midi) => ({ t: H, dauer: lang, midi, von: 0.5, bis: 0.36, ende: true })), b.n, 951, { ...GRUPPEN.cello, ansatz: 0.22 }), 0.2, 0.6);
  q.farbe?.(z, b, H);
});
