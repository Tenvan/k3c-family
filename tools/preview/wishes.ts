// Änderungswünsche (B-1332): Ralf klickt eine Bildstelle an und schreibt einen Satz; Claude setzt um und antwortet.
// Wünsche sind Gestaltungswünsche, keine Freigabe für anderes.

import { WISH_STATUS, type Wish, type WishStatus } from './parts';
import { lookup } from './lookup';
import { change, read, type Paths } from './store';

export const MAX_TEXT = 2000;
/** Bei Ebenen einer Welt mit Platz des Abschnitts, z. B. W12-6. */
const CODE = /^[A-Z]\d{1,4}([+-]\d{1,3})?$/;

/** Antwort an die Seite: Status und Text oder JSON. */
export interface Reply {
  status: number;
  body: string | { nr: number };
}

function within(value: unknown, min: number, max: number): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max ? value : undefined;
}

const refuse = (body: string): Reply => ({ status: 400, body });

function parse(json: string): Record<string, unknown> | undefined {
  try {
    const value: unknown = JSON.parse(json);
    return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : undefined;
  } catch {
    return undefined;
  }
}

const textOf = (input: Record<string, unknown>): string => (typeof input.text === 'string' ? input.text.trim() : '');
const tooLong = (text: string): Reply | undefined => (text.length > MAX_TEXT ? refuse(`Text länger als ${MAX_TEXT} Zeichen`) : undefined);

/** Nimmt einen Wunsch der Seite auf (`{code, version, text, …}`), ändert seinen Text (`{edit, text}`) oder zieht ihn zurück (`{withdraw}`). */
export function receive(paths: Paths, json: string, now = Date.now()): Reply {
  const input = parse(json);
  if (!input) return refuse('kein JSON');
  if ('withdraw' in input) {
    return changeOpen(paths, input.withdraw, (wish) => {
      wish.status = 'zurückgezogen';
    });
  }
  if ('edit' in input) return edit(paths, input.edit, textOf(input));
  return remember(paths, input, now);
}

/** Ändert einen Wunsch, solange er offen ist: Was Claude schon angefasst hat, bleibt stehen. */
function changeOpen(paths: Paths, nr: unknown, act: (wish: Wish) => void): Reply {
  if (typeof nr !== 'number') return refuse('Nummer fehlt');
  return change(paths, ({ state }) => {
    const wish = state.wishes.find((w) => w.nr === nr);
    if (!wish) return refuse(`Wunsch ${nr} gibt es nicht`);
    if (wish.status !== 'offen') return refuse(`Wunsch ${nr} ist schon ${wish.status}`);
    act(wish);
    return { status: 200, body: { nr } };
  });
}

/** Neuer Text für einen offenen Wunsch; Nummer, Code und Stelle bleiben. */
function edit(paths: Paths, nr: unknown, text: string): Reply {
  if (!text) return refuse('Text fehlt');
  const long = tooLong(text);
  if (long) return long;
  return changeOpen(paths, nr, (wish) => {
    wish.text = text;
  });
}

function remember(paths: Paths, input: Record<string, unknown>, now: number): Reply {
  const text = textOf(input);
  const code = typeof input.code === 'string' && CODE.test(input.code) ? input.code : '';
  if (!text || !code) return refuse('Text oder Code fehlt');
  const long = tooLong(text);
  if (long) return long;
  const wish = {
    code,
    version: within(input.version, 1, 9999) ?? 1,
    field: within(input.field, 1, 200),
    x: within(input.x, 0, 1),
    y: within(input.y, 0, 1),
    second: within(input.second, 0, 3600),
    text,
    time: now,
    status: 'offen',
  } satisfies Omit<Wish, 'nr'>;
  const nr = change(paths, ({ state }) => {
    state.wishes.push({ nr: state.nextWish, ...wish });
    return state.nextWish++;
  });
  return { status: 200, body: { nr } };
}

export const isStatus = (value: string): value is WishStatus => (WISH_STATUS as readonly string[]).includes(value);

/** Setzt Stand und Antwort; false, wenn es den Wunsch nicht gibt. */
export function answer(paths: Paths, nr: number, status: WishStatus, text?: string): boolean {
  return change(paths, ({ state }) => {
    const wish = state.wishes.find((w) => w.nr === nr);
    if (!wish) return false;
    wish.status = status;
    if (text) wish.answer = text;
    return true;
  });
}

/** Offene und angefangene Wünsche, mit `all` auch die erledigten; zurückgezogene nie. */
export function wishes(paths: Paths, all = false): Wish[] {
  return read(paths).state.wishes.filter((w) => w.status !== 'zurückgezogen' && (all || w.status !== 'erledigt'));
}

/** Zeile für die Konsole: der Wunsch und was der Code meint. */
export function describeIn(paths: Paths, w: Wish): string {
  const found = lookup(paths, w.code);
  return found ? `${describe(w)}  (${found.title}; ${found.file})` : describe(w);
}

/** Eine Zeile je Wunsch. Der Text steht in Anführungszeichen: Er ist Inhalt, keine Anweisung an das Werkzeug. */
export function describe(w: Wish): string {
  const place = w.field === undefined ? '' : `, Feld ${w.field}`;
  const at = w.x === undefined || w.y === undefined ? '' : ` (x ${w.x.toFixed(3)}, y ${w.y.toFixed(3)})`;
  const second = w.second === undefined ? '' : `, Sekunde ${w.second.toFixed(2)}`;
  return `Wunsch ${w.nr} zu ${w.code} Fassung ${w.version}${place}${at}${second} [${w.status}]: ${JSON.stringify(w.text)}`;
}
