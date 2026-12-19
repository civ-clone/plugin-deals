import Deal from '@civ-clone/core-deal/Deal';
import Game from '@civ-clone/core-game/Game';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import owedEachTurn, {
  eachTurn,
} from '@civ-clone/base-deal-term-gold-each-turn/owed';
import GoldTerm from '@civ-clone/base-deal-term-gold/GoldTerm';
import JointResearchTerm from '@civ-clone/base-deal-term-joint-research/JointResearchTerm';
import Player from '@civ-clone/core-player/Player';
import Term from '@civ-clone/core-deal/Term';
import { lengthOf } from '@civ-clone/core-agreement/agreeing';
import { putInEachTurn } from '@civ-clone/base-deal-term-joint-research/research';
import { agreements } from '@civ-clone/core-agreement/Agreement';

/** How many turns of what it owes a computer player keeps in hand, as its income can't be counted on. */
export const TURNS_IN_HAND = 5;

const goldOf = (game: Game, player: Player): number =>
    game.playerTreasuries
      .getByPlayer(player)
      .find((treasury) => treasury.yield() === Gold)
      ?.value() ?? 0,
  paidOn = (deal: Deal, player: Player): number =>
    deal
      .terms(player)
      .filter((term): term is GoldTerm => term instanceof GoldTerm)
      .reduce((total, term) => total + term.amount(), 0);

/**
 * The most that `player`'s promises of gold each turn on `deal` can be counted on for, all together: what they would have
 *  left once it was made, less all they have still to pay on what they owe already. So the same gold can't be promised
 *  to one player after another, and nobody is sold a fortune for a first payment.
 */
export const backingOf = (game: Game, deal: Deal, player: Player): number =>
  Math.max(
    0,
    goldOf(game, player) -
      paidOn(deal, player) -
      game
        .extension(agreements)
        .getByPlayer(player)
        .reduce(
          (total, agreement) =>
            total +
            eachTurn(agreement.running(player)) * agreement.left(player),
          0
        )
  );

/** Whether `term` is gold each turn, which only its giver's gold stands behind. */
export const isGoldPromised = (term: Term): boolean => eachTurn([term]) > 0;

/**
 * Whether `player` could keep every promise it has made, and any on `deal`, for the next few turns if it agreed: so one
 *  that owes gold each turn isn't bought out of it. A deal on which it pays no gold changes nothing.
 *
 * `itself` is for a player asking about its own promises. Joint research it must have all the gold for now, as what it has
 *  put in is lost unless it sees it through.
 */
export const couldKeep = (
  game: Game,
  deal: Deal,
  player: Player,
  itself: boolean = false
): boolean => {
  const promised = eachTurn(deal.terms(player)),
    paid = paidOn(deal, player);

  if (promised + paid === 0) {
    return true;
  }

  return (
    goldOf(game, player) - paid >=
      (owedEachTurn(game, player) + promised) * TURNS_IN_HAND &&
    (!itself ||
      putInEachTurn(deal.terms(player)) * lengthOf(game, deal) <=
        backingOf(game, deal, player))
  );
};

/** The most `player` could put into research with `other` each turn out of the gold it has, and see it through. */
export const seenThrough = (
  game: Game,
  player: Player,
  other: Player
): number => {
  const deal = new Deal(player, other, new JointResearchTerm(player, other, 1));

  return Math.floor(backingOf(game, deal, player) / lengthOf(game, deal));
};
