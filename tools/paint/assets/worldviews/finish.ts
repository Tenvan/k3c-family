// Abschluss: Überstrahlen, Randabdunkelung, Farbe. Die Ebenen bleiben getrennt und ergeben übereinander dasselbe Bild wie ein Stück.
import { Bild, glatt, helligkeit, klemme, lege, mix, rausch, skaliere, weich, type Ebenen } from '../../core';
import { H, MX, MY, W, zusammen, type Stimmung, type Szene } from './stage';

/** Weicher Lichtsaum um alles sehr Helle, in Viertelgröße gerechnet. */
function lichtsaum(voll: Bild, k: number): Bild {
  const klein = skaliere(voll, W / 4, H / 4), hell = new Bild(klein.w, klein.h);
  for (let i = 0; i < hell.d.length; i += 4) {
    const a = glatt(0.72, 1.2, Math.max(klein.d[i], klein.d[i + 1], klein.d[i + 2]));
    for (let c = 0; c < 3; c++) hell.d[i + c] = klein.d[i + c] * a;
  }
  const eng = weich(hell, 3), weit = weich(hell, 14), z = new Bild(hell.w, hell.h);
  for (let i = 0; i < z.d.length; i++) z.d[i] = (eng.d[i] * 0.3 + weit.d[i] * 0.42) * k;
  return skaliere(z, W, H);
}

/** Randabdunkelung und Ruhezone unten als Faktor. */
function schatten(s: Stimmung, x: number, y: number): number {
  const u = (x / W - 0.5) * 1.05, v = (y / H - 0.46) * 1.12;
  const rand = 1 - s.vign * glatt(0.12, 0.62, u * u + v * v) - s.vign * 0.25 * glatt(0.25, 0.95, Math.abs(u) * 1.6);
  return rand * (1 - s.ruhe * glatt(H * 0.75, H * 0.93, y));
}

/** Wie stark eine Stelle zum Feld hinter Balken, Prozentzahl und Hinweis gehört (0..1). */
const textfeld = (x: number, y: number) => glatt(H * 0.785, H * 0.83, y) * glatt(690, 430, Math.abs(x - MX));

/** Tonkurve: weiche Schulter in den Lichtern, etwas Kontrast. */
function kurve(w: number, kontrast: number): number {
  const v = w > 0.8 ? 0.8 + 0.2 * (1 - Math.exp(-(w - 0.8) / 0.2)) : Math.max(0, w);
  return mix(v, v * v * (3 - 2 * v), (kontrast - 1) * 4);
}

function ebene(s: Stimmung, b: Bild, saum: Bild): void {
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
    const a = b.d[i + 3];
    if (a <= 0.002) continue;
    const dunkel = schatten(s, x, y), still = textfeld(x, y), korn = (rausch(x * 0.9, y * 0.9, 1) - 0.5) * 0.014;
    const c = [0, 1, 2].map((k) => b.d[i + k] / a + saum.d[i + k]), l = helligkeit(c[0], c[1], c[2]);
    const fertig = c.map((v) => kurve(mix(l, v, s.saett) * dunkel, s.kontrast)), hell = still * helligkeit(fertig[0], fertig[1], fertig[2]);
    for (let k = 0; k < 3; k++) b.d[i + k] = klemme(fertig[k] / (1 + s.still[k] * hell) + korn) * a;
  }
}

/** Schließt alle Ebenen mit demselben Licht ab. */
export function abschluss(s: Stimmung, z: Szene): Szene {
  const saum = lichtsaum(zusammen(z.hinten, z.mitte, z.vorn), s.bluete);
  for (const b of [z.hinten, z.mitte, z.vorn]) ebene(s, b, saum);
  return z;
}

/** Ein Bild als Ebene mit dem Fußpunkt in der Bildmitte. */
export const alsEbene = (farbe: Bild): Ebenen => ({ farbe, fx: MX, fy: MY });

/** Größe der Karten für die Weltauswahl und ihr Maßstab: der mittlere Ausschnitt 864 × 1080, verkleinert. */
export const KARTE: [number, number] = [560, 700];

/** Hochkant-Ausschnitt um die Bildmitte, alle Ebenen in einem Bild. */
export function alsKarte(z: Szene): Ebenen {
  const [w, h] = KARTE, breit = Math.round((1080 * w) / h), stueck = new Bild(breit, 1080);
  lege(stueck, zusammen(z.hinten, z.mitte, z.vorn), breit / 2 - MX, 540 - MY);
  return { farbe: skaliere(stueck, w, h), fx: w / 2, fy: h / 2 };
}
