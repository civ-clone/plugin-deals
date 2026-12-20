import Deal from '@civ-clone/core-deal/Deal';
import Game from '@civ-clone/core-game/Game';
import Player from '@civ-clone/core-player/Player';
/**
 * What `player` would give for `deal`, on which only the other gives anything: as much as they would agree to, or `null`
 *  if they'd give nothing for it, or don't want it. It is paid in gold if they have enough, and otherwise in advances, or
 *  their map, with gold for what is left. What runs is paid for each turn, as it comes.
 *
 * Someone with no embassy is only offered gold where there is enough of it for all that it would pay, as less would say
 *  how much they have.
 */
export declare const giveFor: (
  game: Game,
  deal: Deal,
  player: Player
) => Deal | null;
export default giveFor;
