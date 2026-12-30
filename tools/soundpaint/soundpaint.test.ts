// Generator der Klänge (B-1338): Bausteine der Schleifen, Liste der Klänge und ihr Vertrag mit dem Spiel.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { METALL, SIGNALE, WARM, baueSignal } from './cues/recipes';
import { mischeSpur } from './dayTrack';
import { drehe, schliesse } from './desk';
import { SR, stereo } from './dsp/core';
import { momentan } from './dsp/loudness';
import { Zufall, filter } from './dsp/field';
import { farbe } from './dsp/spectrum';
import { einschlag, naht } from './encode';
import { trittTief } from './nature/grounds';
import { klaenge } from './registry';
import { EREIGNISSE, ZAUBER, baueZauber } from './spells/recipes';

const wurzel = path.resolve(import.meta.dirname, '../..');
const lies = (p: string): string => readFileSync(path.join(wurzel, p), 'utf8');

/** Rampe 1, 2, 3 … auf beiden Kanälen (rechts negativ). */
function rampe(n: number) {
  const s = stereo(n);
  for (let i = 0; i < n; i++) { s.l[i] = i + 1; s.r[i] = -(i + 1); }
  return s;
}

describe('Schleifen', () => {
  it('schliesse legt den Nachklang auf den Anfang', () => {
    const s = schliesse(rampe(6), 4);
    expect([...s.l]).toEqual([1 + 5, 2 + 6, 3, 4]);
    expect([...s.r]).toEqual([-6, -8, -3, -4]);
  });

  it('drehe verlegt den Einstieg, ohne Samples zu verlieren', () => {
    expect([...drehe(rampe(4), 1 / SR).l]).toEqual([2, 3, 4, 1]);
  });

  it('naht erkennt einen Sprung an der Nahtstelle', () => {
    const rund = stereo(SR), kaputt = stereo(SR);
    for (let i = 0; i < SR; i++) {
      const w = Math.sin((2 * Math.PI * 200 * i) / SR), x = Math.sin((2 * Math.PI * 200.3 * i) / SR);
      rund.l[i] = rund.r[i] = w; kaputt.l[i] = kaputt.r[i] = x;
    }
    expect(naht(rund)).toBeLessThanOrEqual(1.01);
    expect(naht(kaputt)).toBeGreaterThan(5);
  });
});

describe('Klänge', () => {
  const alle = klaenge();

  it('haben eindeutige Namen, eine Datei und eine Zeile mit Herkunft', () => {
    const readme = lies('public/audio/README.md');
    expect(new Set(alle.map((k) => k.name)).size).toBe(alle.length);
    for (const k of alle) {
      const datei = `selbst-erzeugt-${k.name}.ogg`;
      expect(existsSync(path.join(wurzel, 'public/audio', datei)), datei).toBe(true);
      expect(readme, datei).toContain(`| ${datei} |`);
    }
  });

  it('sind alle im Register des Spiels als erste Wahl vergeben', () => {
    const slots = (JSON.parse(lies('data/sounds.json')) as { slots: { bus?: string; wahl: { datei: string }[] }[] }).slots;
    const klingt = new Map(slots.flatMap((s) => (s.wahl[0] ? [[s.wahl[0].datei, s.bus] as const] : [])));
    for (const k of alle) expect(klingt.get(`audio/selbst-erzeugt-${k.name}.ogg`), k.name).toBe('musik' in k ? 'music' : 'zauber' in k || 'signal' in k ? 'sfx' : 'ambient');
  });

  it('halten den Kampf leise, den Boss knapp darüber und Warnung wie Entwarnung einmalig', () => {
    const von = (name: string) => alle.find((k) => k.name === name)!;
    expect(von('musik-kampf').lufs).toBeLessThanOrEqual(von('musik-warnung').lufs - 7);
    const mehr = von('musik-boss').lufs - von('musik-kampf').lufs;
    expect(mehr).toBeGreaterThanOrEqual(2);
    expect(mehr).toBeLessThanOrEqual(3);
    expect(von('musik-boss').lufs).toBeLessThan(von('musik-menue').lufs);
    expect(alle.filter((k) => !k.schleife && !('zauber' in k) && !('signal' in k)).map((k) => k.name)).toEqual(['musik-warnung', 'musik-entwarnung']);
  });

  it('sind so lang, wie das Spiel es erwartet', () => {
    const zeiten = (JSON.parse(lies('data/sounds.json')) as { mischung: { uebergaenge: Record<string, number> } }).mischung.uebergaenge;
    for (const [name, schluessel] of [['musik-warnung', 'warnungDauer'], ['musik-entwarnung', 'entwarnungDauer']]) {
      const k = alle.find((x) => x.name === name)!;
      expect('musik' in k && k.musik().laenge, name).toBeCloseTo(zeiten[schluessel], 1);
    }
  });
});

describe('Zauber', () => {
  const skills = (JSON.parse(lies('data/monarch.json')) as { skills: Record<string, { kind: string }> }).skills;
  const slots = (JSON.parse(lies('data/sounds.json')) as { slots: { id: string; wahl: { datei: string }[] }[] }).slots;

  it('haben je aktiver Fertigkeit einen eigenen Klang in ihrem Slot, Fall des Bosses und Ankunft ihren', () => {
    const aktiv = Object.keys(skills).filter((id) => skills[id].kind === 'active');
    expect(Object.keys(ZAUBER).sort()).toEqual(aktiv.sort());
    for (const k of klaenge()) if ('zauber' in k) {
      const slot = EREIGNISSE[k.zauber]?.slot ?? `sfx:skill:${k.zauber}`;
      expect(slots.find((s) => s.id === slot)?.wahl[0].datei).toBe(`audio/selbst-erzeugt-${k.name}.ogg`);
    }
  });

  it('treffen, wenn das Bild trifft: Zeiten wie in spelltime.rs', () => {
    const tafel = new Map<string, [number, number]>();
    for (const [, namen, loose, hit] of lies('rust/crates/k3c-game/src/art/spelltime.rs').matchAll(/^\s*("[^=]+") => \(([\d.]+), ([\d.]+)\)/gm)) {
      for (const [, id] of namen.matchAll(/"(\w+)"/g)) tafel.set(id, [Number(loose), Number(hit)]);
    }
    for (const [id, z] of Object.entries(ZAUBER)) {
      expect(z.zeit, id).toEqual(tafel.get(id));
      expect(z.dauer, id).toBeGreaterThanOrEqual(0.6);
      expect(z.dauer, id).toBeLessThanOrEqual(3);
    }
  });

  // B-1412/AC-01, Regel docs/rules/klang.md › 4. Zauber: gemessen gegen die übrigen Zauber, nicht gegen das eigene Rezept
  it('halten Meteor, Gewitter und Eisenwall im Rahmen der übrigen: gleiche Spitzen, lauter nur mit Ausnahme', () => {
    const messe = (id: string) => { const s = baueZauber(id); let m = 0; for (const x of [s.l, s.r]) for (const v of x) m = Math.max(m, Math.abs(v)); return { laut: momentan(s), spitze: 20 * Math.log10(m) }; };
    /** So viel lauter (LU) als der lauteste übrige Zauber darf ein Klang sein; Spitzen bekommen keine Ausnahme. */
    const mehr: Record<string, number> = { ironWall: 0, lightningStorm: 2.5, meteor: 5 }, UNGENAU = 0.5;
    const uebrige = Object.keys(ZAUBER).filter((id) => !(id in mehr)).map(messe), laut = uebrige.map((w) => w.laut), spitze = Math.max(...uebrige.map((w) => w.spitze));
    expect(uebrige).toHaveLength(11);
    for (const [id, lu] of Object.entries(mehr)) {
      const w = messe(id);
      expect(w.spitze, id).toBeLessThanOrEqual(spitze + UNGENAU);
      expect(w.laut, id).toBeLessThanOrEqual(Math.max(...laut) + lu + UNGENAU);
      expect(w.laut, id).toBeGreaterThanOrEqual(Math.min(...laut) - UNGENAU);
    }
  }, 60_000);

  it('lassen die Ankunft leise und kurz: 1 bis 1,5 Sekunden, unter jedem Zauber', () => {
    const an = Object.entries(EREIGNISSE).filter(([id]) => id.startsWith('ankunft-')).map(([, e]) => e);
    expect(an.map((e) => e.slot).sort()).toEqual(['sfx:arrived', 'sfx:arrived:cave', 'sfx:arrived:crystal', 'sfx:arrived:ironhold', 'sfx:arrived:mine']);
    for (const e of an) {
      expect(e.dauer).toBeGreaterThanOrEqual(1);
      expect(e.dauer).toBeLessThanOrEqual(1.5);
      expect(e.laut).toBeLessThan(Math.min(...Object.values(ZAUBER).map((q) => q.laut)));
    }
  });

  // B-1430/AC-01: Vor dem Umbau lag der Schwerpunkt bei 540 Hz (dumpfer Schlag mit Glocken); Knistern braucht Höhen und viele Einsätze
  it('lassen den Eiswall knistern: hell und in vielen kleinen Rissen', () => {
    const s = baueZauber('iceWall'), w = farbe(s), h = SR / 200, pegel: number[] = [];
    for (let i = 0; i + h <= s.l.length; i += h) { let p = 0; for (let j = i; j < i + h; j++) p += s.l[j] ** 2 + s.r[j] ** 2; pegel.push(10 * Math.log10(p / h / 2 + 1e-9)); }
    expect(w.mitte).toBeGreaterThan(1200);
    expect(pegel.filter((p, i) => i > 1 && p > -45 && p - Math.max(pegel[i - 1], pegel[i - 2]) > 5).length).toBeGreaterThan(25);
  });

  it('einschlag findet den Schlag auf 2 ms genau', () => {
    const s = stereo(SR);
    for (let i = SR * 0.4; i < SR; i++) s.l[i] = s.r[i] = Math.sin((2 * Math.PI * 900 * i) / SR) * Math.exp((-8 * (i - SR * 0.4)) / SR);
    expect(Math.abs(einschlag(s, 0.38) - 0.4)).toBeLessThanOrEqual(0.002);
  });
});

describe('Signale', () => {
  const slots = (JSON.parse(lies('data/sounds.json')) as { slots: { id: string; wahl: { datei: string }[] }[] }).slots;
  const menue = klaenge().find((k) => k.name === 'musik-menue')!.lufs;

  it('stehen in ihrem Slot, Fassungen lückenlos ab 2', () => {
    for (const [name, q] of Object.entries(SIGNALE)) expect(slots.find((s) => s.id === q.slot)?.wahl[0].datei, name).toBe(`audio/selbst-erzeugt-${name}.ogg`);
    for (const [slot, zahl] of [['sfx:uiSelect', 5], ['sfx:coin', 3], ['sfx:coinPay', 3], ['sfx:coinDrop', 2]] as const) {
      const alle = Object.values(SIGNALE).map((q) => q.slot).filter((s) => s === slot || s.startsWith(`${slot}:`));
      expect(alle).toEqual([slot, ...Array.from({ length: zahl - 1 }, (_, i) => `${slot}:${i + 2}`)]);
    }
  });

  it.each(Object.keys(SIGNALE).filter((n) => !/-[2-9]$/.test(n)))('%s hält seine Klangfarbe, beginnt und endet ohne Knacken', (name) => {
    const q = SIGNALE[name], s = baueSignal(name), w = farbe(s), n = s.l.length;
    // Nur Münzen dürfen hell sein (B-1430): Metall klingt über 3 kHz, darunter klänge es nach Glöckchen
    const g = q.farbe ?? WARM;
    expect(q.farbe).toBe(name.startsWith('muenze') ? METALL : undefined);
    expect(w.mitte).toBeGreaterThanOrEqual(g.von);
    expect(w.mitte).toBeLessThan(g.bis);
    expect(w.hoch).toBeLessThan(g.hoch);
    expect(Math.abs(momentan(s) - q.laut)).toBeLessThan(0.5);
    if (name.startsWith('ui-')) expect(q.laut).toBeLessThanOrEqual(menue - 4);
    for (const x of [s.l, s.r]) {
      expect(Math.abs(x[0])).toBeLessThan(1e-4);
      for (const v of x.subarray(n - 48)) expect(Math.abs(v)).toBeLessThan(1e-4);
    }
  }, 30_000);
});

// B-1560/AC-01: Hufe auf hartem Boden klacken. Die alte Fassung hatte 88 % ihrer Energie unter 300 Hz und klang nach Trommel.
describe('Hufe', () => {
  it.each(['fels', 'eisen', 'kristall', 'bohlen'] as const)('klacken auf %s statt zu trommeln', (boden) => {
    const x = trittTief(new Zufall(`test/${boden}`), boden, 1, 1), tief = filter(x, 'tp', 300, 0.7, false, 2), e = (y: ArrayLike<number>) => Array.from(y).reduce((s, v) => s + v * v, 0);
    expect(e(tief) / e(x)).toBeLessThan(0.4);
  });
});

describe('Mitschnitt', () => {
  it('beginnt Stimmen mit dem ersten hörbaren Pegel, wiederholt Schleifen und lässt Einmaliges enden', () => {
    const eins = stereo(SR / 100).l.fill(1), klang = { l: eins, r: eins };
    const zeile = (laut: number): [string, string, number, boolean][] => [['m1', 'a', laut, true], ['u1', 'b', laut / 2, false]];
    const aus = mischeSpur({ takt: 100, spur: [zeile(0), zeile(1), zeile(1), []] }, () => klang);
    const n = SR / 100;
    expect(aus.l.length).toBe(4 * n);
    expect(aus.l[n - 1]).toBe(0);
    expect(aus.l[n]).toBe(1); // das Einmalige setzt voll ein, die Schleife blendet auf
    expect(aus.l[2 * n + 10]).toBeCloseTo(0.5, 5); // nur die Schleife läuft weiter
    expect(aus.l[4 * n - 1]).toBeLessThan(0.01);
  });
});
