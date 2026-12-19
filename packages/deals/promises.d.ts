import Deal from '@civ-clone/core-deal/Deal';
import Game from '@civ-clone/core-game/Game';
import Player from '@civ-clone/core-player/Player';
import Term from '@civ-clone/core-deal/Term';
/** How many turns of what it owes a computer player keeps in hand, as its income can't be counted on. */
export declare const TURNS_IN_HAND = 5;
/**
 * The most that `player`'s promises of gold each turn on `deal` can be counted on for, all together: what they would have
 *  left once it was made, less all they have still to pay on what they owe already. So the same gold can't be promised
 *  to one player after another, and nobody is sold a fortune for a first payment.
 */
export declare const backingOf: (
  game: Game,
  deal: Deal,
  player: Player
) => number;
/**
 * What part of all it promises on `deal` `player` has the gold for now. Research comes to nothing unless it is seen
 *  through, so that is how likely it counts as being.
 */
export declare const shareBacked: (
  game: Game,
  deal: Deal | null,
  player: Player
) => number;
/** Whether `term` costs its giver gold each turn, whatever it pays for: only their gold stands behind that. */
export declare const isGoldPromised: (term: Term) => boolean;
/**
 * Whether `player` could keep every promise it has made, and any on `deal`, for the next few turns if it agreed: so one
 *  that owes gold each turn isn't bought out of it. A deal on which it pays no gold changes nothing.
 *
 * `itself` is for a player asking about its own promises. With joint research on `deal`, or under way, it must have the
 *  gold now for all it owes and promises, whichever of them puts it in: what is paid for research is lost unless it is
 *  seen through.
 */
export declare const couldKeep: (
  game: Game,
  deal: Deal,
  player: Player,
  itself?: boolean
) => boolean;
/** The most `player` could put into research with `other` each turn out of the gold it has, and see it through. */
export declare const seenThrough: (
  game: Game,
  player: Player,
  other: Player
) => number;
