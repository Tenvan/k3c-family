// Ansicht „Stall“ der Seite „Reittiere“: vorn die Tiere der gewählten Welt in ihrer Landschaft, dann die der anderen
// Welten, zuletzt die Koppel mit allen, die noch keinen Platz haben. Entwürfe erscheinen von selbst.

import { el, get, pieces } from './data.js';
import { table } from './drawer.js';
import { arrange, moving } from './gallery.js';
import { route } from './route.js';
import { layered, place } from './sprite.js';
import { worldById } from './worlds.js';

const model = { text: '', mounts: [] };
/** Bildpunkte je Unit und Höhe der Landschaft: Tiere der gewählten Welt stehen vorn und sind größer. */
const NEAR = { scale: 62, height: 330 };
const FAR = { scale: 42, height: 220 };
/** Boden unter den Hufen in Bildpunkten */
const GROUND = 34;

export async function loadMounts() {
  const { world } = route;
  const reply = await get(`/reittiere?welt=${encodeURIComponent(world)}`);
  const text = JSON.stringify(reply);
  // inzwischen eine andere Welt gewählt: deren Antwort zählt
  if (world !== route.world || text === model.text) return false;
  Object.assign(model, reply, { text });
  return true;
}

const kept = new Map();
/** Teil der Seite, der stehen bleibt, solange sein Inhalt gleich ist: Filme laufen weiter, die Tastatur behält ihren Platz. */
function keep(key, content, build) {
  const text = JSON.stringify(content);
  if (kept.get(key)?.text !== text) kept.set(key, { text, node: build() });
  return kept.get(key).node;
}
const line = (tag, className, text) => keep(`${tag}/${className}/${text}`, '', () => el(tag, className, text));

const pieceOf = (code) => pieces().find((piece) => piece.code === code);

/** Landschaft hinter einem Tier: die gewählte Welt, sonst seine erste. */
const landOf = (mount) => worldById(mount.homes.includes(route.world) ? route.world : (mount.homes[0] ?? route.world));

/** Alles, was in der Reihe eines Tiers zu sehen ist; ändert sich nichts davon, bleibt sie stehen. */
const contentOf = (mount, size) => [mount, size, landOf(mount)?.layers, mount.codes.map((code) => [pieceOf(code)?.title, pieceOf(code)?.versions.at(-1).url])];

/** Der König auf seinem Tier in der Landschaft der Welt. */
function meadow(mount, { scale, height }) {
  const world = landOf(mount);
  const box = layered((world?.layers ?? []).slice(0, 1), 'meadow');
  box.style.height = `${height}px`;
  const stand = el('div', 'meadow-stand');
  stand.style.bottom = `${GROUND}px`;
  stand.append(...mount.pictures.map((picture) => place(picture, scale, 0, 0)));
  box.append(stand);
  return box;
}

/** Leere Koppel: ein Zaun, hinter dem das Tier noch fehlt. */
function pen() {
  const box = el('div', 'pen');
  box.append(el('span', '', 'wird noch gemalt'));
  return box;
}

/** Bild eines Tiers: das des Spiels, sonst sein Entwurf, sonst die leere Koppel. */
function portrait(mount, size) {
  const piece = pieceOf(mount.codes[0]);
  if (mount.pictures.length > 0) return meadow(mount, size);
  return piece ? moving(piece) : pen();
}

/** Bild zum Anklicken, sobald es dazu ein Stück gibt. */
function opener(mount, content, open) {
  const code = mount.codes.find(pieceOf);
  if (!code) return content;
  const button = el('button', 'mount-picture');
  button.setAttribute('aria-label', `${mount.title} groß ansehen`);
  button.append(content);
  button.onclick = () => open(code);
  return button;
}

function heading(mount, open) {
  const head = el('div', 'mount-head');
  head.append(el('h3', '', mount.title), ...mount.codes.filter(pieceOf).map((code) => {
    const button = el('button', 'code', code);
    button.dataset.code = code;
    button.title = pieceOf(code).title;
    button.onclick = () => open(code);
    return button;
  }));
  // die leere Koppel sagt es schon im Bild
  if (mount.state !== 'wird noch gemalt') head.append(el('small', mount.state === 'Entwurf' ? 'draft' : '', mount.state));
  return head;
}

// Schlüssel ist nur das Tier: Sein Film ist ein einziges Element und darf nie in zwei gemerkten Reihen stecken.
const mountRow = (mount, size, open) => keep(mount.id, contentOf(mount, size), () => {
  const row = el('article', size === NEAR ? 'mount near' : 'mount');
  const words = el('div', 'mount-words');
  words.append(heading(mount, open), table(mount.facts));
  row.append(opener(mount, portrait(mount, size), open), words);
  return row;
});

const stallBox = (mount, open) => keep(mount.id, ['paddock', ...contentOf(mount, FAR)], () => {
  const box = el('article');
  box.append(opener(mount, portrait(mount, FAR), open), heading(mount, open), ...(mount.facts.length > 0 ? [table(mount.facts)] : []));
  return box;
});

/** Tiere ohne Welt: erst die Entwürfe, dann die leeren Koppeln an einem gemeinsamen Zaun. */
function paddocks(list, open) {
  const waiting = (mount) => mount.state === 'wird noch gemalt';
  const row = (className, mounts) => {
    const box = line('div', className, '');
    arrange(box, mounts.map((mount) => stallBox(mount, open)));
    return mounts.length > 0 ? [box] : [];
  };
  return [...row('paddock drafted', list.filter((mount) => !waiting(mount))), ...row('paddock', list.filter(waiting))];
}

/** `open` öffnet ein Stück in der Großansicht. */
export function showMounts(open) {
  const of = (kind) => model.mounts.filter((mount) => mount.kind === kind);
  const [here, away, free] = ['here', 'away', 'free'].map(of);
  const world = worldById(route.world)?.title ?? route.world;
  return [
    line('h2', '', route.world === 'standard' ? 'In der Standard-Welt' : `In ${world}`), ...here.map((mount) => mountRow(mount, NEAR, open)),
    ...(away.length > 0 ? [line('h2', '', 'In anderen Welten'), ...away.map((mount) => mountRow(mount, FAR, open))] : []),
    ...(free.length > 0 ? [line('h2', '', 'Noch ohne Welt'), line('p', 'empty', 'Wo diese Tiere stehen, was sie kosten und was sie können, ist noch offen.'), ...paddocks(free, open)] : []),
  ];
}
