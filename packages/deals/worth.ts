import Deal from '@civ-clone/core-deal/Deal';
import DealMargin from './Rules/DealMargin';
import Game from '@civ-clone/core-game/Game';
import Player from '@civ-clone/core-player/Player';
import Term from '@civ-clone/core-deal/Term';
import TermValue from '@civ-clone/core-deal/Rules/TermValue';
import TrustIn from './Rules/TrustIn';
import { backingOf, isGoldPromised } from './promises';
import TradeRate from './Rules/TradeRate';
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

/** What `player` takes an offer of `by`'s to count for, where `by` came looking for the deal. */
export const tradeRate = (game: Game, player: Player, by: Player): number =>
  game.rules
    .process(TradeRate, player, by)
    .reduce((total, rate) => total * rate, 1);

/** Whether anything says what `term` is worth to `player`. */
export const isValued = (
  game: Game,
  term: Term,
  player: Player,
  deal: Deal | null = null
): boolean => game.rules.process(TermValue, term, player, deal).length > 0;

/**
 * What `term` is worth to `player` on `deal`, or alone. What they would get over time is worth less than its face, as it may stop. What they
 *  would give over time counts in full.
 */
export const termWorth = (
  game: Game,
  term: Term,
  player: Player,
  deal: Deal | null = null
): number => {
  const value = valueOf(term, player, game.rules, deal);

  return value > 0 && term.runs() && term.from() !== player
    ? value * trustIn(game, player, term.from())
    : value;
};

/**
 * What `player` would gain and lose by `deal`, in gold, and how much of each is handed over as it is made. Gold promised
 *  to them counts for no more than its giver has to back it (`backingOf`).
 */
export const worthOf = (
  game: Game,
  deal: Deal,
  player: Player
): { gains: number; losses: number; lostNow: number; now: number } => {
  const worths = deal
      .terms()
      .map((term): [Term, number] => [
        term,
        termWorth(game, term, player, deal),
      ]),
    total = (some: [Term, number][]): number =>
      some.reduce((sum, [, worth]) => sum + worth, 0),
    got = worths.filter(([, worth]) => worth > 0),
    lost = worths.filter(([, worth]) => worth < 0),
    gold = got.filter(([term]) => isGoldPromised(term)),
    now = total(got.filter(([term]) => !term.runs()));

  return {
    gains:
      now +
      total(got.filter(([term]) => term.runs() && !isGoldPromised(term))) +
      (gold.length === 0
        ? 0
        : Math.min(total(gold), backingOf(game, deal, otherOn(deal, player)))),
    now,
    // Not `-0`, where there are none.
    losses: 0 - total(lost),
    lostNow: 0 - total(lost.filter(([term]) => !term.runs())),
  };
};
