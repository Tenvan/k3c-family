// Bosse der Kristallhöhle: Bewegungen beim Namen, Treffer weit vorn, kein Stein am Bildrand, Speicher unter der Grenze.
import { describe, expect, it } from 'vitest';
import type { Bewegung, Bild } from '../../core';
import { packe } from '../../core/pack';
import { drehe, drehung, type Stein } from './bossCut';
import { bosse } from './bosses';
import type { Kristallblatt, Lage } from './bossSheet';
import { PROBEN } from './bossStage';

/** So viele Punkte am Rand läuft jedes Bild weich aus: Dort darf kein Stein liegen. */
const SAUM = 6;

/** Stärkster Wert auf den äußersten Zeilen und Spalten. */
function amRand(b: Bild): number {
  let m = 0;
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x += y === 0 || y === b.h - 1 ? 1 : b.w - 1) for (let c = 0; c < 4; c++) m = Math.max(m, b.d[(y * b.w + x) * 4 + c]);
  return m;
}

/** Äußerste Punkte aller Steine eines Bildes in Einheiten: links, oben, rechts. Ein Blatt, das nur mitschreibt, statt zu malen. */
function reichweite(b: Bewegung, i: number): [number, number, number] {
  const r: [number, number, number] = [0, 0, 0], merke = (k: Stein, l: Lage) => {
    const m = drehung(l.w, l.gier, l.nick), s = l.s ?? 1;
    for (const p of k.punkte) {
      const q = drehe(m, p), x = l.ort[0] + q[0] * s;
      r[0] = Math.min(r[0], x);
      r[1] = Math.min(r[1], l.ort[1] + q[1] * s);
      r[2] = Math.max(r[2], x);
    }
  };
  PROBEN.get(b)?.steine({ kerne: [], stein: merke, glutstein: merke, glutsplitter: merke, riss: () => undefined } as unknown as Kristallblatt, i);
  return r;
}

const namen = (id: string) => Object.entries(bosse.find((b) => b.id === id)?.bewegungen ?? {}).map(([n, b]) => [n, b.frames]);

describe('Bosse der Kristallhöhle', () => {
  it('Bewegungen und Bildzahl nach Vertrag; nur der Titan wandert', () => {
    expect(namen('bosse/splitter-titan')).toEqual([['idle', 12], ['lauf', 14], ['angriff', 14], ['ruf', 14], ['death', 14]]);
    expect(namen('bosse/kristallherz-waechter')).toEqual([['idle', 12], ['angriff', 14], ['ruf', 14], ['death', 16]]);
    expect(bosse[0].bewegungen.lauf.weg).toBeGreaterThan(1);
  });

  it('Der Wächter trifft auf Bild 6 weit vor dem Fußpunkt, die Faust vor dem Kopf', () => {
    const p = bosse[1].bewegungen.angriff.punkte?.(6, 14) ?? {};
    expect(p.hand[0]).toBeGreaterThan(5);
    expect(p.hand[0]).toBeGreaterThan(p.auge[0] + 0.5);
  });

  it('In keinem Bild liegt ein Stein auf den äußeren 6 Punkten', () => {
    const am: string[] = [];
    for (const st of bosse) for (const [name, b] of Object.entries(st.bewegungen)) {
      const { feld, faktor } = PROBEN.get(b) ?? { feld: [0, 0, 0, 0], faktor: 1 }, s = SAUM / faktor;
      for (let i = 0; i < b.frames; i++) {
        const [l, o, r] = reichweite(b, i);
        if (l < feld[0] + s || o < feld[1] + s || r > feld[2] - s) am.push(`${st.id} ${name} ${i}: ${[l, o, r].map(Math.round)}`);
      }
    }
    expect(am).toEqual([]);
  });

  // Der Ausschnitt ist das Maß: Beim Packen fällt der ausgelaufene Rand weg und 4 Punkte Abstand je Seite kommen dazu, das hebt sich auf
  it('Speicher: Titan höchstens 25, Wächter höchstens 35, kein Blatt über 16 MiB', () => {
    for (const [n, grenze] of [25, 35].entries()) {
      const mib = Object.values(bosse[n].bewegungen).map((b) => {
        const { feld: [l, o, r, u], faktor } = PROBEN.get(b) ?? { feld: [0, 0, 0, 0], faktor: 1 };
        return ((r - l) * (u - o) * faktor ** 2 * b.frames * 16) / 2 ** 20;
      });
      expect(Math.max(...mib)).toBeLessThan(16);
      expect(mib.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(grenze);
    }
  });

  // Der Schlag des Wächters füllt das größte Blatt; mehr als ein Bild zu malen dauert für einen Test zu lange
  it('Schlag des Wächters: Rand leer, drei Blätter', () => {
    const { bewegungen, masstab } = bosse[1], b: Bewegung = bewegungen.angriff, e = b.male(6, b.frames);
    expect(Object.keys(packe([e], masstab ?? 1).bilder)).toHaveLength(3);
    expect(Math.max(amRand(e.farbe), e.glut ? amRand(e.glut) : 1)).toBeLessThanOrEqual(0.03);
  }, 20_000);
});
