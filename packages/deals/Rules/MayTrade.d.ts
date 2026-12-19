import Player from '@civ-clone/core-player/Player';
import Rule from '@civ-clone/core-rule/Rule';
/**
 * Whether one computer player looks for a deal with another at the start of its turn. They do if some rule says so and
 *  none says not, so a rule set with nothing to say about it has no such trading.
 */
export declare class MayTrade extends Rule<
  [player: Player, other: Player],
  boolean
> {}
export default MayTrade;
