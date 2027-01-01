// Prüfungen, die für jede eigene Welt gleich sind: Landschaft und Bauten passen ohne Umbau an die Stelle der Waldteile.
import { describe, expect, it } from 'vitest';
import type { Bild, Stueck } from '../../../core';
import { stuecke as haeuser } from '../../houses';
import { stuecke as wald } from '../../landscape';
import { stuecke as feste } from '../../stronghold';
import type { Tonsatz, Zeit } from './tone';
import { PFLICHT } from './world';

const finde = (liste: Stueck[], id: string): Stueck => {
  const s = liste.find((q) => q.id === id);
  if (!s) throw new Error(`❌ ${id} fehlt`);
  return s;
};
const bilder = (s: Stueck) => Object.fromEntries(Object.entries(s.bewegungen).map(([n, b]) => [n, b.frames]));

/** Mittlerer Unterschied zwischen der letzten und der ersten Spalte, gemessen am Unterschied zweier Nachbarspalten. */
function naht(m: Bild): number {
  const sprung = (a: number, b: number) => { let s = 0; for (let y = 0; y < m.h; y++) for (let c = 0; c < 4; c++) s += Math.abs(m.d[(y * m.w + a) * 4 + c] - m.d[(y * m.w + b) * 4 + c]); return s / m.h; };
  let innen = 0;
  for (let x = 40; x < m.w - 40; x += 40) innen = Math.max(innen, sprung(x, x + 1));
  return sprung(m.w - 1, 0) / Math.max(innen, 1e-6);
}

/** `mehr`: Stücke dieser Welt ohne Gegenstück im Wald. */
export function pruefeLandschaft(welt: string, stuecke: Stueck[], toene: Record<Zeit, Tonsatz>, mehr: string[] = []): void {
  describe(`Landschaft ${welt}`, () => {
    it('bringt alle Teile mit und kachelt dieselben Bahnen wie der Wald', () => {
      expect(stuecke.map((s) => s.id).sort()).toEqual([...PFLICHT, ...mehr].map((n) => `landschaft-${welt}/${n}`).sort());
      for (const n of PFLICHT) {
        const da = finde(stuecke, `landschaft-${welt}/${n}`), vor = wald.find((s) => s.id === `landschaft/${n}`);
        if (vor) expect([n, !!da.ring, bilder(da)]).toEqual([n, !!vor.ring, bilder(vor)]);
      }
    });

    it.each(['wiese', 'ufer', 'grasnarbe'])('%s hat Breite und Fußpunkt der Waldbahn und läuft ohne Naht um', (n) => {
      const a = finde(stuecke, `landschaft-${welt}/${n}`).bewegungen.ruhe.male(0, 1), b = finde(wald, `landschaft/${n}`).bewegungen.ruhe.male(0, 1);
      expect([a.farbe.w, a.fx]).toEqual([b.farbe.w, b.fx]);
      expect(naht(a.farbe)).toBeLessThan(1.6);
    }, 60_000);

    it('schlägt für jede Tageszeit Himmel und Farbreihen vor', () => {
      expect(Object.keys(toene).sort()).toEqual(['day', 'ember', 'evening', 'morning', 'night']);
      for (const t of Object.values(toene)) {
        expect(t.sky).toHaveLength(7);
        for (const r of Object.values(t.ramps)) for (const f of r.split(' ')) expect(f).toMatch(/^#[0-9a-f]{6}$/);
      }
    });
  });
}

/** Bauten, die eine Welt mitbringt; alle anderen (Treppen, Gerüste, Feuer) bleiben gemeinsam. */
export const BAUTEN = ['burg', 'turm', 'mauer', 'hintergrundmauer', 'werkstatt', 'bogner', 'schmiede', 'taverne', 'lager', 'kaserne', 'heilplatz', 'ruestkammer', 'farm', 'rekrutierungslager', 'hafen', 'schiff'];
/** Größter Abstand eines Merkpunkts zur Vorlage in Units: Licht, Rauch und Schützen sitzen im Spiel an der alten Stelle. Das Rundhaus aus `things-worlds/` liegt mit 0,36 am weitesten weg. */
const ABSTAND = 0.4;
/** Fenster und Kristalle des Turms leuchten nur, dort steht niemand: Die Pagode trägt sie an anderer Stelle. Platz und Flamme bleiben streng. */
const ABSTAND_LICHT = 2;

/** `mehr`: weitere Bauten dieser Welt, für die sonst der gemeinsame einspringt. */
export function pruefeBauten(welt: string, stuecke: Stueck[], mehr: string[] = []): void {
  const alle = [...haeuser, ...feste], bauten = [...BAUTEN, ...mehr];
  describe(`Bauten ${welt}`, () => {
    it('bringt jeden Bau und zwei bis drei Skizzen mit', () => {
      expect(stuecke.filter((s) => s.id.startsWith('gebaeude-')).map((s) => s.id).sort()).toEqual(bauten.map((n) => `gebaeude-${welt}/${n}`).sort());
      const skizzen = stuecke.filter((s) => s.id.startsWith(`skizzen-${welt}/`)).length;
      expect(skizzen + bauten.length).toBe(stuecke.length);
      expect([2, 3]).toContain(skizzen);
    });

    it.each(bauten)('%s kennt Stufen und Merkpunkte der Vorlage', (n) => {
      const a = finde(stuecke, `gebaeude-${welt}/${n}`), b = finde(alle, `gebaeude-paper/${n}`), fehler: string[] = [];
      expect([bilder(a), !!a.ring]).toEqual([bilder(b), !!b.ring]);
      const namen = Object.keys(b.bewegungen).filter((q) => !q.includes('+')), rand = [namen[0], namen[namen.length - 1]];
      for (const m of new Set(rand)) {
        const da = a.bewegungen[m].punkte?.(0, 1) ?? {}, vor = b.bewegungen[m].punkte?.(0, 1) ?? {};
        for (const [p, [x, y]] of Object.entries(vor)) if (!da[p] || Math.hypot(da[p][0] - x, da[p][1] - y) > (n === 'turm' && /^(fenster|kristall)/.test(p) ? ABSTAND_LICHT : ABSTAND)) fehler.push(`${m}:${p} ${da[p] ? `${(da[p][0] - x).toFixed(2)}|${(da[p][1] - y).toFixed(2)}` : 'fehlt'}`);
      }
      expect(fehler).toEqual([]);
    }, 60_000);
  });
}
