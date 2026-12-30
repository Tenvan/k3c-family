// Werte und Ausbaustufen eines Platzes für die Großansicht: Gebäude aus /gebaeude, Reittiere aus /reittiere.

import { get } from './data.js';

/** Welt, deren Werte gelten; in den Tiefen ist es überall dasselbe. */
const worldOf = (page) => (page.kind === 'world' ? page.key : 'standard');

/** Werte des Gebäudes; `unlockDepth` hat im Spiel keine Wirkung. */
async function building(page, id) {
  const { buildings } = await get(`/gebaeude?welt=${encodeURIComponent(worldOf(page))}`);
  const own = buildings.find((entry) => entry.id === id);
  if (!own) return {};
  return {
    lead: own.effect,
    steps: own.steps.map((step) => ({ ...step, title: `Stufe ${step.nr}` })),
    parts: [{ title: 'Werte', facts: own.facts.filter((fact) => fact.path !== 'unlockDepth') }, ...own.differs.map((fact) => ({ title: `Anders in ${fact.world}`, facts: [fact] }))],
  };
}

async function mount(page, id) {
  const { mounts } = await get(`/reittiere?welt=${encodeURIComponent(worldOf(page))}`);
  const own = mounts.find((entry) => entry.id === id);
  return own ? { parts: [{ title: 'Werte', facts: own.facts }] } : {};
}

export async function valuesOf({ page, tile }) {
  if (tile.detail?.building) return building(page, tile.detail.building);
  if (tile.detail?.mount) return mount(page, tile.detail.mount);
  return {};
}
