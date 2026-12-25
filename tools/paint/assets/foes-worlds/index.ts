// Gegner eigener Welten: römischer Späher und Moorgeist (Britannien), Skorpion und Mumie (Nil). Jeder ersetzt einen gemalten Gegner der Oberwelt oder Tiefe.
import type { Stueck } from '../../core';
import { moorgeist } from './bog';
import { mumie } from './mummy';
import { spaeher } from './scout';
import { skorpion } from './scorpion';

export const stuecke: Stueck[] = [spaeher, moorgeist, skorpion, mumie];
