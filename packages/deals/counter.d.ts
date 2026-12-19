import Deal from '@civ-clone/core-deal/Deal';
import Game from '@civ-clone/core-game/Game';
import Player from '@civ-clone/core-player/Player';
/**
 * The deal `player` would take in place of `deal`, which they won't as it is, or `null` if they have none to offer. What
 *  they won't agree to at any price comes off it, and what they won't agree without goes on. Then what they are short of
 *  is made up by what suits them least badly to ask for: as much from the other in research together, giving less gold, then more gold each turn where that was
 *  offered, then more gold, then an advance.
 *
 * It is always something the other player might say yes to: it gives them something, and it can be made as it stands.
 *  `least` is as for `judge`, and then it may give them nothing: what it stands in for didn't either.
 *
 * `further` is for one that a person is waiting on: where none of that is enough it puts several things together, and then
 *  gives less of what they asked for. Computer players looking for deals with each other don't go so far.
 */
export declare const counterTo: (
  game: Game,
  deal: Deal,
  player: Player,
  least?: number,
  further?: boolean
) => Deal | null;
export default counterTo;
