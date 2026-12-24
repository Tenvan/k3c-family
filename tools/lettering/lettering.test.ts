import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { TEXT_FACE, TITLE_FACE } from './faces';
import { area, outline } from './field';
import { toOutline, type OutlinePoint } from './fit';
import { buildFont, kerning, placeAll, type Font } from './font';
import { FIGURE } from './glyphs/signs';
import { hull, parsePath, sweep, type Point } from './nib';
import { boxOf, checksum } from './ttf';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const read = (p: string): string => readFileSync(ROOT + p, 'utf8');
const FONTS: [string, Font][] = [
  ['public/schrift/k3c-feder.ttf', buildFont(TEXT_FACE)],
  ['public/schrift/k3c-feder-titel.ttf', buildFont(TITLE_FACE)],
];

/** Zeichenketten eines Rust-Quelltexts, ohne Kommentarzeilen. */
function rustStrings(p: string): string[] {
  const code = read(p).split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
  return [...code.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]);
}

function files(dir: string, ext: string): string[] {
  return readdirSync(ROOT + dir).flatMap((n) => {
    const p = `${dir}/${n}`;
    return statSync(ROOT + p).isDirectory() ? files(p, ext) : p.endsWith(ext) ? [p] : [];
  });
}

/** Alle Texte einer Datendatei, wenn `all`, sonst nur Namen und Beschriftungen. */
function jsonStrings(v: unknown, all: boolean, key = ''): string[] {
  if (typeof v === 'string') return all || ['name', 'label', 'title', 'titel'].includes(key) ? [v] : [];
  if (v === null || typeof v !== 'object') return [];
  return Object.entries(v).flatMap(([k, o]) => jsonStrings(o, all, Array.isArray(v) ? key : k));
}

/** Emojis stehen nur in Log-Zeilen und als eigene Zeichnung, nie in der Schrift. */
const isEmoji = (c: string): boolean => /\p{Extended_Pictographic}/u.test(c) && !/[▶◀]/u.test(c);

function missing(texts: readonly string[], font: Font): string {
  const have = new Set(font.glyphs.map((g) => g.code));
  const used = new Set(texts.flatMap((t) => [...t]).filter((c) => (c.codePointAt(0) ?? 0) >= 32 && !isEmoji(c)));
  return [...used].filter((c) => !have.has(c.codePointAt(0) ?? 0)).join(' ');
}

/** Fläche eines TrueType-Umrisses (quadratische Bögen, fein geteilt); im Uhrzeigersinn positiv. */
function outlineArea(loop: readonly OutlinePoint[]): number {
  const full = loop.flatMap((p, i) => {
    const q = loop[(i + 1) % loop.length];
    return p.on || q.on ? [p] : [p, { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, on: true }];
  });
  const line: Point[] = [];
  full.forEach((p, i) => {
    const [a, b] = [full[(i + full.length - 1) % full.length], full[(i + 1) % full.length]];
    if (p.on) line.push([p.x, p.y]);
    else for (const t of [0.25, 0.5, 0.75]) {
      const [u, v, w] = [(1 - t) ** 2, 2 * t * (1 - t), t * t];
      line.push([u * a.x + v * p.x + w * b.x, u * a.y + v * p.y + w * b.y]);
    }
  });
  return -area(line);
}

describe.each(FONTS)('Schrift %s', (path, font) => {
  it('ist bitgleich mit der eingecheckten Datei (sonst: task gen:lettering)', () => {
    expect(Buffer.compare(Buffer.from(font.file), readFileSync(ROOT + path))).toBe(0);
  });

  it('bleibt unter 120 KB und hat eine gültige Prüfsumme', () => {
    expect(font.file.length).toBeLessThan(120 * 1024);
    expect(checksum(font.file)).toBe(0xb1b0afba);
  });

  it('kennt jedes Zeichen aus Menü und HUD', () => {
    const rust = ['menu', 'hud'].flatMap((d) => files(`rust/crates/k3c-game/src/${d}`, '.rs')).filter((p) => !p.includes('_tests'));
    expect(rust.some((p) => p.endsWith('texts_data.rs')) && rust.some((p) => p.endsWith('texts_de.rs'))).toBe(true);
    expect(missing(rust.flatMap(rustStrings), font)).toBe('');
  });

  it('kennt jedes Zeichen aus Namen, Beschriftungen und Welt-Texten in data/', () => {
    const all = files('data', '.json').flatMap((p) => jsonStrings(JSON.parse(read(p)), p.startsWith('data/worlds/')));
    expect(all.length).toBeGreaterThan(200);
    expect(missing(all, font)).toBe('');
  });

  it('kennt A–Z, Umlaute, Ziffern, Satzzeichen und Pfeile', () => {
    const must = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzÄÖÜäöüß0123456789·–…„“\'()/+-%:;,.!?×→←↑↓◄►▶◀▮▯■□';
    expect(missing([must], font)).toBe('');
    expect(missing(['Aж漢'], font), 'die Prüfung erkennt Lücken').toBe('ж 漢');
  });

  it('hat gleich breite Ziffern', () => {
    const widths = font.glyphs.filter((g) => g.code >= 48 && g.code <= 57).map((g) => g.advance);
    expect(widths).toHaveLength(10);
    expect(new Set(widths).size).toBe(1);
    expect(widths[0]).toBeGreaterThan(FIGURE);
  });

  it('hat keine leeren oder verdrehten Umrisse', () => {
    for (const g of font.glyphs) {
      const name = `U+${g.code.toString(16)}`;
      if (g.code === 32 || g.code === 0xa0) {
        expect(g.outline, name).toHaveLength(0);
        continue;
      }
      const areas = g.outline.map(outlineArea);
      expect(Math.max(...areas), `${name}: größte Linie läuft im Uhrzeigersinn`).toBeGreaterThan(0);
      const sum = areas.reduce((a, b) => a + b, 0) / 2.06 ** 2;
      const want = font.ink.get(String.fromCharCode(g.code)) ?? sum;
      expect(Math.abs(sum / want - 1), `${name}: Kurven treffen die gezeichnete Fläche`).toBeLessThan(0.02);
      expect(Math.min(...g.outline.map((l) => l.length)), name).toBeGreaterThan(2);
    }
  });

  it('bleibt in der Zeile, auch mit Umlautpunkten auf Versalien', () => {
    for (const g of font.glyphs.filter((q) => 'ÄÖÜgjpqyß'.includes(String.fromCharCode(q.code)))) {
      const b = boxOf(g.outline);
      expect(b.y1, String.fromCharCode(g.code)).toBeLessThanOrEqual(1890);
      expect(b.y0, String.fromCharCode(g.code)).toBeGreaterThanOrEqual(-460);
    }
  });
});

describe('Zurichtung', () => {
  const placed = placeAll(TEXT_FACE);
  const pairs = new Map(kerning(placed).map(([a, b, v]) => [a + b, v]));

  it('zieht offene Paare zusammen und lässt gerade Stämme in Ruhe', () => {
    for (const p of ['Te', 'To', 'Ve', 'We', 'AV', 'Ta']) expect(pairs.get(p) ?? 0, p).toBeLessThan(-10);
    for (const p of ['nn', 'in', 'HH', 'hi']) expect(pairs.get(p) ?? 0, p).toBe(0);
  });

  it('gibt Umlauten die Breite ihres Grundbuchstabens', () => {
    const adv = new Map(placed.map((g) => [g.char, g.advance]));
    for (const p of ['Aä', 'Oö', 'Uü']) expect(adv.get(p[1].toUpperCase())).toBe(adv.get(p[0]));
    expect(adv.get('ä')).toBe(adv.get('a'));
  });
});

describe('Feder und Umriss', () => {
  const nib = { width: 100, thick: 30, angle: 30 };

  it('vereinigt gekreuzte Züge zu einer einzigen Linie', () => {
    const cross = [{ d: 'M 0 200 L 400 200' }, { d: 'M 200 0 L 200 400' }].flatMap((s) => sweep(s, nib));
    expect(outline(cross)).toHaveLength(1);
  });

  it('lässt einem Ring sein Loch: außen und innen laufen gegenläufig', () => {
    const ring = outline(sweep({ d: 'M 0 200 C 0 0 400 0 400 200 C 400 400 0 400 0 200' }, nib));
    expect(ring.map((l) => Math.sign(area(l))).sort()).toEqual([-1, 1]);
    const curves = toOutline(ring, 1);
    expect(curves.flat().length).toBeLessThan(70);
  });

  it('meldet unlesbare Pfade', () => {
    expect(() => parsePath('L 0 0')).toThrow('beginnt nicht mit M');
    expect(() => parsePath('M 0 0 H 5')).toThrow('Pfad unlesbar');
    expect(() => parsePath('M 0 0 C 1 2 3')).toThrow('Pfad unlesbar');
  });

  it('bildet die Hülle gegen den Uhrzeigersinn', () => {
    const h = hull([[0, 0], [10, 0], [10, 10], [0, 10], [5, 5]]);
    expect(h).toHaveLength(4);
    expect(area(h)).toBe(100);
  });
});
