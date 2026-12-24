// Zauber der Klasse Zauberer.
import type { Stueck } from '../../core';
import { feuerball } from './fireball';
import { eiswall } from './iceWall';
import { meteor } from './meteor';
import { gewitter } from './storm';

export const stuecke: Stueck[] = [feuerball, eiswall, gewitter, meteor];
