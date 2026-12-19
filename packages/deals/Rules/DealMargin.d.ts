import Player from '@civ-clone/core-player/Player';
import Rule from '@civ-clone/core-rule/Rule';
/**
 * How much more than it gives a player wants from a deal with another, as a part of what it gives: 0.25 for a quarter
 *  more. Every rule's answer is added up, and less than nothing counts as nothing.
 */
export declare class DealMargin extends Rule<
  [player: Player, other: Player],
  number
> {}
export default DealMargin;
