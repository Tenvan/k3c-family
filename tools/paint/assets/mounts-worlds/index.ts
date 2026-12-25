// Reittiere eigener Welten: der König auf Rappe (Sengoku) und Kamel (Nil) mit allen Bewegungen des Standardpferds, dazu beide Tiere ohne Reiter fürs Gatter.
// Namen der Ordner wie in data/paper.json › reittiere; das Gatter zeichnet deren Bewegung `schritt` (props/plan_sites_gate.rs), hier atmet das Tier im Stand.
import type { Stueck } from '../../core';
import { dromedar } from './camel';
import { beritten, reiterlos } from './mount';
import { rappe } from './stallion';

export const stuecke: Stueck[] = [
  { id: 'figuren/monarch-rappe', bewegungen: beritten(rappe, 'rappe') },
  { id: 'figuren/monarch-kamel', bewegungen: beritten(dromedar, 'kamel', 146) },
  { id: 'reittiere/rappe', bewegungen: reiterlos(rappe) },
  { id: 'reittiere/kamel', bewegungen: reiterlos(dromedar, 122) },
];
