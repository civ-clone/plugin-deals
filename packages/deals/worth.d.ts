import Deal from '@civ-clone/core-deal/Deal';
import Game from '@civ-clone/core-game/Game';
import Player from '@civ-clone/core-player/Player';
import Term from '@civ-clone/core-deal/Term';
/** The player on `deal` who isn't `player`. */
export declare const otherOn: (deal: Deal, player: Player) => Player;
/** What part of a promise over time `player` expects `other` to keep. */
export declare const trustIn: (
  game: Game,
  player: Player,
  other: Player
) => number;
/** How much more than it gives `player` wants from a deal with `other`, as a part of what it gives. */
export declare const marginWith: (
  game: Game,
  player: Player,
  other: Player
) => number;
/** What `player` takes an offer of `by`'s to count for, where `by` came looking for the deal. */
export declare const tradeRate: (
  game: Game,
  player: Player,
  by: Player
) => number;
/** Whether anything says what `term` is worth to `player`. */
export declare const isValued: (
  game: Game,
  term: Term,
  player: Player,
  deal?: Deal | null
) => boolean;
/**
 * What `term` is worth to `player` on `deal`, or alone. What they would get over time is worth less than its face, as it may stop. What they
 *  would give over time counts in full.
 */
export declare const termWorth: (
  game: Game,
  term: Term,
  player: Player,
  deal?: Deal | null
) => number;
/**
 * What `player` would gain and lose by `deal`, in gold, and how much of each is handed over as it is made. Gold promised
 *  to them counts for no more than its giver has to back it (`backingOf`).
 */
export declare const worthOf: (
  game: Game,
  deal: Deal,
  player: Player
) => {
  gains: number;
  losses: number;
  lostNow: number;
  now: number;
};
