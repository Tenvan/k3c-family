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

/** Nimmt einen Wunsch der Seite auf (`{code, version, text, field, x, y, second}`) oder zieht einen zurück (`{withdraw}`). */
export function receive(paths: Paths, json: string, now = Date.now()): Reply {
  const input = parse(json);
  if (!input) return refuse('kein JSON');
  if (typeof input.withdraw === 'number') {
    const nr = input.withdraw;
    return answer(paths, nr, 'zurückgezogen') ? { status: 200, body: { nr } } : refuse(`Wunsch ${nr} gibt es nicht`);
  }
  const text = typeof input.text === 'string' ? input.text.trim() : '';
  const code = typeof input.code === 'string' && CODE.test(input.code) ? input.code : '';
  if (!text || !code) return refuse('Text oder Code fehlt');
  if (text.length > MAX_TEXT) return refuse(`Text länger als ${MAX_TEXT} Zeichen`);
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
