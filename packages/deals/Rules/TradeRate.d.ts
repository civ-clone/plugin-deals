import Player from '@civ-clone/core-player/Player';
import Rule from '@civ-clone/core-rule/Rule';
/**
 * What a computer player takes another's offer to be worth, where that other came looking for the deal: 1.5 for half as much
 *  again as it is. They multiply, and with none it's what it is. It makes the computer players quicker to trade with each
 *  other, and nothing of what one makes of a person's deal.
 */
export declare class TradeRate extends Rule<
  [player: Player, by: Player],
  number
> {}
export default TradeRate;
