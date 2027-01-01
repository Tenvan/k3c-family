import { pruefeLandschaft } from '../landscape-nil/kit/checks';
import { stuecke } from './index';
import { TOENE } from './tones';

pruefeLandschaft('britannien', stuecke, TOENE, [1, 2, 3, 4, 5].map((i) => `tanne-${i}-stamm`)); // braunes Holz der Kiefern
