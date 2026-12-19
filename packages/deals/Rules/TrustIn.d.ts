import Player from '@civ-clone/core-player/Player';
import Rule from '@civ-clone/core-rule/Rule';
/**
 * What part of a promise over time `player` expects `other` to keep, from 0 to 1. Every rule's answer is multiplied
 *  together.
 */
export declare class TrustIn extends Rule<
  [player: Player, other: Player],
  number
> {}
export default TrustIn;
