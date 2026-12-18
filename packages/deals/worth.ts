import Deal from '@civ-clone/core-deal/Deal';
import DealMargin from './Rules/DealMargin';
import Game from '@civ-clone/core-game/Game';
import Player from '@civ-clone/core-player/Player';
import Term from '@civ-clone/core-deal/Term';
import TermValue from '@civ-clone/core-deal/Rules/TermValue';
import TrustIn from './Rules/TrustIn';
import { valueOf } from '@civ-clone/core-deal/terms';

/** The player on `deal` who isn't `player`. */
export const otherOn = (deal: Deal, player: Player): Player =>
  deal.players().find((one) => one !== player)!;

/** What part of a promise over time `player` expects `other` to keep. */
export const trustIn = (game: Game, player: Player, other: Player): number =>
  Math.min(
    1,
    Math.max(
      0,
      game.rules
        .process(TrustIn, player, other)
        .reduce((total, trust) => total * trust, 1)
    )
  );

/** How much more than it gives `player` wants from a deal with `other`, as a part of what it gives. */
export const marginWith = (game: Game, player: Player, other: Player): number =>
  Math.max(
    0,
    game.rules
      .process(DealMargin, player, other)
      .reduce((total, margin) => total + margin, 0)
  );

/** Whether anything says what `term` is worth to `player`. */
export const isValued = (game: Game, term: Term, player: Player): boolean =>
  game.rules.process(TermValue, term, player).length > 0;

/**
 * What `term` is worth to `player`. What they would get over time is worth less than its face, as it may stop. What they
 *  would give over time counts in full.
 */
export const termWorth = (game: Game, term: Term, player: Player): number => {
  const value = valueOf(term, player, game.rules);

  return value > 0 && term.runs() && term.from() !== player
    ? value * trustIn(game, player, term.from())
    : value;
};

/** What `player` would gain and lose by `deal`, in gold. */
export const worthOf = (
  game: Game,
  deal: Deal,
  player: Player
): { gains: number; losses: number } => {
  const worths = deal.terms().map((term) => termWorth(game, term, player)),
    total = (some: number[]): number =>
      some.reduce((sum, worth) => sum + worth, 0);

  return {
    gains: total(worths.filter((worth) => worth > 0)),
    // Not `-0`, where there are none.
    losses: 0 - total(worths.filter((worth) => worth < 0)),
  };
};
