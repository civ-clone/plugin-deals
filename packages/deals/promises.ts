import Deal from '@civ-clone/core-deal/Deal';
import Game from '@civ-clone/core-game/Game';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import owedEachTurn, {
  eachTurn,
} from '@civ-clone/base-deal-term-gold-each-turn/owed';
import GoldTerm from '@civ-clone/base-deal-term-gold/GoldTerm';
import Player from '@civ-clone/core-player/Player';

/** How many turns of what it owes a computer player keeps in hand, as its income can't be counted on. */
export const TURNS_IN_HAND = 5;

/** Whether `player` could keep every promise it has made, and any on `deal`, for the next few turns if it agreed. */
export const couldKeep = (game: Game, deal: Deal, player: Player): boolean => {
  const promised = eachTurn(deal.terms(player)),
    paid = deal
      .terms(player)
      .filter((term): term is GoldTerm => term instanceof GoldTerm)
      .reduce((total, term) => total + term.amount(), 0);

  if (promised + paid === 0) {
    return true;
  }

  const [treasury] = game.playerTreasuries
    .getByPlayer(player)
    .filter((one) => one.yield() === Gold);

  return (
    (treasury?.value() ?? 0) - paid >=
    (owedEachTurn(game, player) + promised) * TURNS_IN_HAND
  );
};
