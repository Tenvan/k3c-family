// Adresse der Seite: `#/landschaft/Höhle` für Menüpunkt und Reiter, `#/welten/Aufbau/standard/island1` für eine Insel,
// `#F14` für ein Stück und `#W3-6` oder `#G7` für einen Ort oder ein Gebäude.

export const PIECE = /^#[A-Z]\d+$/;
export const PLACE = /^#[WG]\d+([+-]\d+)?$/;

/** Wo die Seite gerade steht; `rest` ist die Auswahl innerhalb einer Ansicht. */
export const route = { page: 'start', tab: '', rest: [], world: localStorage.getItem('k3c-welt') ?? 'standard' };

/** Die gewählte Welt gilt auf allen Seiten und auch beim nächsten Besuch. */
export function chooseWorld(id) {
  route.world = id;
  localStorage.setItem('k3c-welt', id);
}

export function parse(hash) {
  const [page = '', tab = '', ...rest] = hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  return { page, tab, rest };
}

export const hashOf = ({ page, tab, rest }) => `#/${[page, tab, ...rest].filter(Boolean).map(encodeURIComponent).join('/')}`;
