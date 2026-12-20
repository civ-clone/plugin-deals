import { agreements } from '@civ-clone/core-agreement/Agreement';
import EachTurnTerm from '@civ-clone/base-deal-term-gold-each-turn/EachTurnTerm';
import Game from '@civ-clone/core-game/Game';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import GoldCollected from './Rules/GoldCollected';
import GoldEachTurnTerm from '@civ-clone/base-deal-term-gold-each-turn/GoldEachTurnTerm';
import Player from '@civ-clone/core-player/Player';
import Term from '@civ-clone/core-deal/Term';

/** What `terms` come to for `player`, in gold each turn: less than 0 where they pay. What goes into research is gone. */
export const goldIn = (terms: Term[], player: Player): number =>
  terms.reduce(
    (total, term) =>
      !(term instanceof EachTurnTerm)
        ? total
        : term.from() === player
        ? total - term.amount()
        : term instanceof GoldEachTurnTerm
        ? total + term.amount()
        : total,
    0
  );

/**
 * The gold `player` gains each turn, as their treasury counts it: their cities', less what those cost to keep up, where
 *  it's collected (`GoldCollected`), and what their agreements give and take.
 */
export const goldPerTurn = (game: Game, player: Player): number =>
  (game.rules.process(GoldCollected, player).every((collected) => collected)
    ? game.cities
        .getByPlayer(player)
        .flatMap((city) => city.yields())
        .filter((cityYield) => cityYield instanceof Gold)
        .reduce((total, cityYield) => total + cityYield.value(), 0)
    : 0) +
  game
    .extension(agreements)
    .getByPlayer(player)
    .reduce(
      (total, agreement) => total + goldIn(agreement.running(), player),
      0
    );
