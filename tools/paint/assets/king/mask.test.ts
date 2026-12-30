// Spielerfarbe über die Maske (B-1373): Der Shader trifft damit das Weinrot, in dem Umhang, Rock und Schild von Spieler 2 früher eigens gemalt waren.
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { Bild, hex, type RGB } from '../../core';
import { MASKE, mitMaske } from './mask';
import { STOFFE, type Paar, type Stoff } from './measures';

const WEINROT = hex('#a6283c'), BLAU: RGB = [0.114, 0.247, 0.58];
/** Dieselbe Rechnung wie `faerbe` in paint.wgsl. */
const faerbe = (c: RGB, m: number, f: RGB) => c.map((v, i) => Math.min(1, Math.max(0, v + ((Math.min(1, m / 0.7) * c[2]) / BLAU[2]) * (f[i] * (1 - 0.6 * Math.max(0, m - 0.7)) - BLAU[i])))) as RGB;
const FRUEHER: Record<Stoff, Paar> = {
  umhang: [hex('#a6283c'), hex('#5a1628')], rock: [hex('#873648'), hex('#4e1c2a')], schild: [hex('#a52a3a'), hex('#5a1422')],
};

it.each(Object.keys(STOFFE) as Stoff[])('%s wird so rot wie früher', (s) => {
  for (const i of [0, 1]) faerbe(STOFFE[s][i], MASKE[s], WEINROT).forEach((v, c) => expect(Math.abs(v - FRUEHER[s][i][c]) * 255, `${i} ${c}`).toBeLessThan(14));
});

it('der Shader rechnet mit denselben Zahlen', () => {
  const wgsl = readFileSync('rust/crates/k3c-platform/src/backend/scene/paint.wgsl', 'utf8');
  expect(wgsl).toContain(`STOFFBLAU = vec3(${BLAU.join(', ')})`);
  expect(wgsl).toMatch(/1\.0 - 0\.6 \* max\(m - 0\.7, 0\.0\)/);
});

it('die Normalen bleiben unter der Maske erhalten und laufen über die Kante hinaus', () => {
  const normal = new Bild(12, 1), maske = new Bild(12, 1);
  normal.d.set([0.4, 0.3, 0.2, 0.5], 5 * 4);
  maske.d.set([0.35, 0, 0, 0.5], 5 * 4);
  normal.d.set([0.8, 0.6, 0.4, 1], 6 * 4); // kein Stoff
  const o = mitMaske(normal, maske), gerade = (x: number) => [0, 1, 2].map((c) => Math.round((o.d[x * 4 + c] / o.d[x * 4 + 3]) * 100) / 100);
  for (const x of [1, 5, 6, 10]) expect(gerade(x), `${x}`).toEqual([0.8, 0.6, 0.4]);
  expect(o.d[5 * 4 + 3]).toBeCloseTo(0.7);
  expect(o.d[6 * 4 + 3] * 255).toBeCloseTo(2);
  expect(o.d[3]).toBe(0);
});
