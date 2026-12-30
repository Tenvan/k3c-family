// Server: nur eigene Medien, nur eigene Seite (B-1331/AC-03, B-1332/AC-01 bis AC-03).

import { request, type IncomingHttpHeaders, type Server } from 'node:http';
import { writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import type { Engine } from './level';
import { createPreview, insideMedia, rangeOf } from './server';
import type { PageView } from './listing';
import { show } from './show';
import { read } from './store';
import { box, type Box } from './testbox';
import { fillData, LEVEL } from './testworld';
import { answer, describe as line, describeIn, MAX_TEXT, wishes } from './wishes';

let b: Box;
let server: Server;
let port = 0;
let engine: Mock<Engine>;

interface Reply {
  status: number;
  body: string;
  headers: IncomingHttpHeaders;
}

/** Roher Aufruf ohne Auflösung von `..`, mit freiem Host und Origin. */
function call(method: string, url: string, headers: Record<string, string> = {}, body = ''): Promise<Reply> {
  return new Promise((done, fail) => {
    const req = request({ host: '127.0.0.1', port, method, path: url, headers: { host: `127.0.0.1:${port}`, ...headers } }, (res) => {
      let text = '';
      res.setEncoding('latin1');
      res.on('data', (chunk: string) => (text += chunk));
      res.on('end', () => done({ status: res.statusCode ?? 0, body: text, headers: res.headers }));
    });
    req.on('error', fail);
    req.end(body);
  });
}

const own = () => ({ origin: `http://127.0.0.1:${port}`, 'content-type': 'application/json' });
const wish = (data: unknown, headers: Record<string, string> = own()) => call('POST', '/wish', headers, typeof data === 'string' ? data : JSON.stringify(data));

beforeEach(async () => {
  b = box();
  fillData(b);
  engine = vi.fn(() => Promise.resolve(LEVEL as Record<string, unknown>));
  server = createPreview(b.paths, () => port, engine);
  await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready));
  port = (server.address() as AddressInfo).port;
  await show(b.paths, { part: 'gegner', name: 'wolf', file: b.image('a.png') });
});
afterEach(async () => {
  await new Promise((closed) => server.close(closed));
  b.remove();
});

describe('Medien (B-1331/AC-03)', () => {
  it('liefert Seite, Liste und Medien', async () => {
    expect((await call('GET', '/')).headers['content-type']).toContain('text/html');
    expect((await call('GET', '/viewer.js')).status).toBe(200);
    const list = JSON.parse((await call('GET', '/list')).body);
    const pieces = list.pages.flatMap((page: PageView) => page.sections.flatMap((section) => section.tiles.flatMap((tile) => tile.pieces)));
    expect(pieces).toHaveLength(1);
    expect(pieces[0]).toMatchObject({ code: 'F1', versions: [{ nr: 1, url: '/media/F1/1.png' }] });
    const image = await call('GET', '/media/F1/1.png');
    expect([image.status, image.headers['content-type']]).toEqual([200, 'image/png']);
  });

  it.each([
    '/media/../../tools/preview/codes.json',
    '/media/..%2F..%2Ftools%2Fpreview%2Fcodes.json',
    '/media/..%5C..%5Cgeheim.png',
    '/media/C:%5CWindows%5Cx.png',
    '/media/../sketches-fremd/x.png',
    '/media/%ZZ.png',
    '/media/F1/notiz.txt',
    '/sketch/../media/F1/1.png',
  ])('%s wird abgelehnt', async (url) => {
    writeFileSync(path.join(b.root, 'geheim.png'), 'x');
    expect((await call('GET', url)).status).toBe(403);
  });

  it('fremder Host, andere Methoden und fremde Seitendateien', async () => {
    expect((await call('GET', '/list', { host: 'boese.example' })).status).toBe(403);
    expect((await call('GET', '/list', { host: `localhost:${port}` })).status).toBe(200);
    expect((await call('PUT', '/list')).status).toBe(405);
    expect((await call('GET', '/../store.ts')).status).toBe(404);
    expect((await call('GET', '/media/F1/99.png')).status).toBe(404);
  });

  it('Teilstücke für Film und Ton', async () => {
    const part = await call('GET', '/media/F1/1.png', { range: 'bytes=0-7' });
    expect([part.status, part.body.length, part.body.slice(1, 4)]).toEqual([206, 8, 'PNG']);
    expect(part.headers['content-range']).toMatch(/^bytes 0-7\/\d+$/);
    expect((await call('GET', '/media/F1/1.png', { range: 'bytes=99999-' })).status).toBe(416);
    expect(rangeOf('bytes=-10', 100)).toEqual({ start: 90, end: 99 });
    expect(rangeOf('bytes=5-500', 100)).toEqual({ start: 5, end: 99 });
    expect(rangeOf('unsinn', 100)).toBeNull();
  });

  it('leere Datei und kaputter Zustand legen den Server nicht lahm', async () => {
    writeFileSync(path.join(b.paths.media, 'F1', '7.png'), '');
    expect((await call('GET', '/media/F1/7.png')).status).toBe(404);
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    writeFileSync(b.paths.state, '{ kaputt');
    expect((await call('GET', '/list')).status).toBe(500);
    expect((await wish({ code: 'F1', text: 'x' })).status).toBe(500);
    expect(quiet).toHaveBeenCalledTimes(2);
    quiet.mockRestore();
    expect((await call('GET', '/')).status).toBe(200);
  });

  it('insideMedia lässt nur Medien unterhalb des Ordners zu', () => {
    expect(insideMedia(b.paths.media, 'F1/1.png')).toBe(path.join(b.paths.media, 'F1', '1.png'));
    expect(insideMedia(b.paths.media, '')).toBeUndefined();
  });
});

describe('Welten und Gebäude (B-1402, B-1403)', () => {
  const json = async (url: string) => JSON.parse(Buffer.from((await call('GET', url)).body, 'latin1').toString('utf8'));

  it('liefert Welten, Gebäude, eine Ebene und gemalte Bilder', async () => {
    const { worlds: all } = await json('/welten');
    expect(all.map((w: { title: string }) => w.title)).toEqual(['Standard', 'Nil']);
    expect((await json('/gebaeude')).buildings).toHaveLength(2);
    const { code } = all[0].islands[0].stages[1];
    expect((await json(`/ebene?code=${code}&seed=abc`)).sections).toHaveLength(4);
    expect(engine).toHaveBeenCalledWith({ op: 'level', world: 'standard', island: 'a', stage: 1, seed: 'abc' });
    expect((await call('GET', '/bild/objekte/portal/stand.png?z=1')).status).toBe(200);
  });

  it('das Spiel startet nur für bekannte Ebenen und einfache Seeds', async () => {
    const { worlds: all } = await json('/welten');
    const { code } = all[0].islands[0].stages[0];
    for (const query of ['', '?code=constructor', '?code=toString', `?code=${all[0].code}`, '?code=W999', `?code=${code}&seed=--data`, `?code=${code}&seed=${'a'.repeat(17)}`, `?code=${code}&seed=A%20B`]) {
      expect((await call('GET', `/ebene${query}`)).status, query).toBe(404);
    }
    expect(engine).not.toHaveBeenCalled();
    engine.mockRejectedValueOnce(new Error('kein Aufbau'));
    expect(await call('GET', `/ebene?code=${code}`)).toMatchObject({ status: 502, body: 'kein Aufbau' });
  });

  it('nichts außerhalb der Bilder und Schriften, nichts lässt sich ändern', async () => {
    writeFileSync(path.join(b.root, 'geheim.png'), 'x');
    for (const url of ['/bild/../../../geheim.png', '/bild/..%2F..%2F..%2Fgeheim.png', '/schrift/../../geheim.png', '/bild/objekte/portal/manifest.json']) {
      expect((await call('GET', url)).status, url).toBe(403);
    }
    for (const url of ['/welten', '/gebaeude', '/reittiere', '/ebene', '/list', '/bild/objekte/portal/stand.png']) {
      for (const method of ['POST', 'PUT', 'DELETE']) expect((await call(method, url, own(), '{}')).status, `${method} ${url}`).toBe(405);
    }
    expect((await call('GET', '/welten', { host: 'boese.example' })).status).toBe(403);
    expect((await call('GET', '/ebene?code=W3', { ...own(), 'sec-fetch-site': 'cross-site' })).status).toBe(403);
    expect((await call('GET', '/', { ...own(), 'sec-fetch-site': 'cross-site' })).status).toBe(200);
  });
});

describe('Wünsche (B-1332)', () => {
  it('ein Wunsch zu einem Abschnitt nennt Ort und Datei', async () => {
    await call('GET', '/welten');
    expect((await wish({ code: 'W3-6', text: 'mehr Eisen' })).status).toBe(200);
    expect(describeIn(b.paths, wishes(b.paths)[0])).toContain('(Standard, Insel 1, Insel a, Wald, Platz -6; data/worlds/standard.json)');
  });

  it('AC-01: speichert Nummer, Code, Fassung, Feld, Lage und Sekunde', async () => {
    const reply = await wish({ code: 'F1', version: 1, field: 41, x: 0.5, y: 0.25, second: 1.5, text: ' Beine länger ' });
    expect(JSON.parse(reply.body)).toEqual({ nr: 1 });
    expect(wishes(b.paths)).toMatchObject([{ nr: 1, code: 'F1', version: 1, field: 41, x: 0.5, y: 0.25, second: 1.5, text: 'Beine länger', status: 'offen' }]);
    expect(line(wishes(b.paths)[0])).toBe('Wunsch 1 zu F1 Fassung 1, Feld 41 (x 0.500, y 0.250), Sekunde 1.50 [offen]: "Beine länger"');
  });

  it('AC-01: unsinnige Lagen fallen weg, der Wunsch bleibt', async () => {
    await wish({ code: 'F1', version: 'zwei', field: -3, x: 7, y: null, text: 'dunkler' });
    const [saved] = wishes(b.paths);
    expect(saved).toMatchObject({ version: 1, text: 'dunkler' });
    expect([saved.field, saved.x, saved.y]).toEqual([undefined, undefined, undefined]);
  });

  it('AC-02: fremde Seite, falscher Typ, leerer, zu langer und kaputter Text', async () => {
    const good = { code: 'F1', text: 'x' };
    expect((await wish(good, { ...own(), origin: 'http://boese.example' })).status).toBe(403);
    expect((await wish(good, { 'content-type': 'application/json' })).status).toBe(403);
    expect((await wish(good, { ...own(), 'content-type': 'text/plain' })).status).toBe(403);
    expect((await wish({ code: 'F1', text: '  ' })).status).toBe(400);
    expect((await wish({ code: '../x', text: 'x' })).status).toBe(400);
    expect((await wish({ code: 'F1', text: 'x'.repeat(MAX_TEXT + 1) })).status).toBe(400);
    expect((await wish({ code: 'F1', text: 'x'.repeat(20_000) })).status).toBe(413);
    expect((await wish('kein json')).status).toBe(400);
    expect(read(b.paths).state.wishes).toEqual([]);
  });

  it('B-1415/AC-01: ein offener Wunsch bekommt einen neuen Text und behält Nummer und Stelle', async () => {
    await wish({ code: 'F1', field: 41, x: 0.5, y: 0.25, text: 'mehr Äste' });
    const [before] = wishes(b.paths);
    const reply = await wish({ edit: 1, text: ' mehr Äste links ', code: 'F9' });
    expect([reply.status, JSON.parse(reply.body)]).toEqual([200, { nr: 1 }]);
    expect(wishes(b.paths)).toEqual([{ ...before, text: 'mehr Äste links' }]);
    for (const status of ['in Arbeit', 'erledigt', 'zurückgezogen'] as const) {
      answer(b.paths, 1, status);
      for (const data of [{ edit: 1, text: 'anders' }, { withdraw: 1 }]) {
        const refused = await wish(data);
        expect([refused.status, Buffer.from(refused.body, 'latin1').toString('utf8')]).toEqual([400, `🚫 Wunsch 1 ist schon ${status}`]);
      }
      expect(read(b.paths).state.wishes[0].status).toBe(status);
    }
    expect(read(b.paths).state.wishes[0].text).toBe('mehr Äste links');
  });

  it('B-1415/AC-02: nur die eigene Seite ändert, unsinnige Änderungen fallen durch', async () => {
    await wish({ code: 'F1', text: 'eins' });
    expect((await wish({ edit: 1, text: 'x' }, { ...own(), origin: 'http://boese.example' })).status).toBe(403);
    for (const bad of [{ edit: 1, text: '  ' }, { edit: 1 }, { edit: 9, text: 'x' }, { edit: '1a', text: 'x' }, { edit: true, text: 'x' }, { edit: [1], text: 'x' }, { withdraw: '1' }, { edit: null, code: 'F1', text: 'x' }, { edit: 1, text: 'x'.repeat(MAX_TEXT + 1) }]) {
      expect((await wish(bad)).status, JSON.stringify(bad).slice(0, 40)).toBe(400);
    }
    expect(read(b.paths).state.wishes.map((w) => w.text)).toEqual(['eins']);
  });

  it('B-1415/AC-01: die Liste nennt zu Orten und Gebäuden den Namen', async () => {
    const { buildings } = JSON.parse(Buffer.from((await call('GET', '/gebaeude')).body, 'latin1').toString('utf8'));
    await wish({ code: buildings[0].code, text: 'höher' });
    await wish({ code: 'F1', text: 'dunkler' });
    const list = JSON.parse(Buffer.from((await call('GET', '/list')).body, 'latin1').toString('utf8'));
    expect(list.wishes.map((w: { title?: string }) => w.title)).toEqual(['Mauer', undefined]);
  });

  it('AC-03: Stand und Antwort setzen, Zurückgezogenes verschwindet', async () => {
    await wish({ code: 'F1', text: 'eins' });
    await wish({ code: 'F1', text: 'zwei' });
    expect(answer(b.paths, 1, 'erledigt', 'ist länger')).toBe(true);
    expect(answer(b.paths, 9, 'erledigt')).toBe(false);
    expect(wishes(b.paths).map((w) => w.nr)).toEqual([2]);
    expect((await wish({ withdraw: 2 })).status).toBe(200);
    expect((await wish({ withdraw: 9 })).status).toBe(400);
    expect(wishes(b.paths, true)).toMatchObject([{ nr: 1, status: 'erledigt', answer: 'ist länger' }]);
    const list = JSON.parse((await call('GET', '/list')).body);
    expect(list.wishes.map((w: { nr: number }) => w.nr)).toEqual([1]);
  });
});
