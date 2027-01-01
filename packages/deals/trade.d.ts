import Deal from '@civ-clone/core-deal/Deal';
import Game from '@civ-clone/core-game/Game';
import Player from '@civ-clone/core-player/Player';
/** How many turns go by between one computer player's looks at what another has. */
export declare const EVERY = 10;
/** How many of the things it would most like a player asks another the price of. */
export declare const ASKED_FOR = 3;
/** What part of its gold a player keeps back from a deal it went looking for. */
export declare const KEPT = 0.5;
/** Whether a computer player may look for a deal with another. */
export declare const mayTrade: (
  game: Game,
  player: Player,
  other: Player
) => boolean;
/** What gold `player` has. */
export declare const goldOf: (game: Game, player: Player) => number;
/**
 * The deal `player` finds with `other`, or `null`: it asks for what it would like most, and `other` names its price
 *  (`counterTo`). Where that is more gold than `player` can spare, or than it is worth to them, it offers an advance
 *  instead, and `other` takes that or says what would even it up. What runs, such as a loan, it pays for each turn, and
 *  it asks for no more of it than it has a use for. Research together is put to them as it is, with as
 *  much from each. Both come out ahead by what each thinks things worth,
 *  as with any deal a computer player agrees to, but that `other` may count what `player` offers for more than it is
 *  (`TradeRate`).
 */
export declare const dealBetween: (
  game: Game,
  player: Player,
  other: Player
) => Deal | null;
/**
 * `player`'s turn starts: it looks for a deal with the players whose turn it is to be asked, each pair every `EVERY`
 *  turns, until it has made one. Nothing is remembered and nothing drawn by chance, so a saved game goes on as it would
 *  have.
 */
export declare const lookForDeals: (
  game: Game,
  player: Player
) => Promise<Deal | null>;
export default lookForDeals;
