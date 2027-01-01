// Verkleinert ganze Stücke: Was fern im Dunst oder als weicher Schein steht, braucht den vollen Maßstab nicht (Speicher je Ebene).
import { MASSSTAB, skaliere, type Bild, type Ebenen, type Stueck } from '../../core';

/** Bild auf den Anteil `s` seiner Größe; der Fußpunkt rückt mit. */
function kleiner(e: Ebenen, s: number): Ebenen {
  const w = Math.ceil(e.farbe.w * s), h = Math.ceil(e.farbe.h * s), auf = (b?: Bild) => b && skaliere(b, w, h);
  return { ...e, farbe: skaliere(e.farbe, w, h), glut: auf(e.glut), normal: auf(e.normal), fx: (e.fx * w) / e.farbe.w, fy: (e.fy * h) / e.farbe.h };
}

/** Das Stück im Anteil `s` seines Maßstabs, üblich die Hälfte. */
export const verkleinert = (q: Stueck, s = 0.5): Stueck => ({
  ...q, masstab: (q.masstab ?? MASSSTAB) * s,
  bewegungen: Object.fromEntries(Object.entries(q.bewegungen).map(([name, b]) => [name, { ...b, male: (i: number, n: number) => kleiner(b.male(i, n), s) }])),
});

/** Verkleinert aus einer Liste die Stücke, deren Kennung passt. */
export const verkleinere = (liste: readonly Stueck[], welche: RegExp, s = 0.5): Stueck[] => liste.map((q) => (welche.test(q.id) ? verkleinert(q, s) : q));
