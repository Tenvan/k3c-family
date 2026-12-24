// Die Bosse des Eisenstollens: Lava-Golem (Miniboss) und Schmelz-Titan (Endboss).
import type { Stueck } from '../../core';
import { lavagolem } from './golem';
import { schmelztitan } from './titan';

export const bosse: Stueck[] = [lavagolem, schmelztitan];
