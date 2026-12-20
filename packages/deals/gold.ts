import { agreements } from '@civ-clone/core-agreement/Agreement';
import EachTurnTerm from '@civ-clone/base-deal-term-gold-each-turn/EachTurnTerm';
import Game from '@civ-clone/core-game/Game';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import { IncomePart } from '@civ-clone/core-treasury/Rules/Income';
import GoldEachTurnTerm from '@civ-clone/base-deal-term-gold-each-turn/GoldEachTurnTerm';
import Player from '@civ-clone/core-player/Player';
import PlayerTreasury from '@civ-clone/core-treasury/PlayerTreasury';
import Term from '@civ-clone/core-deal/Term';

// Exactly Gold, as gold each turn is paid (`treasuryOf`).
const isGold = (Type: ReturnType<PlayerTreasury['yield']>): boolean =>
  Type === Gold;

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

/** The gold `player` gains each turn, as their treasury counts it (`PlayerTreasury#perTurn`, by the rules' `Income`). */
export const goldPerTurn = (game: Game, player: Player): number =>
  game.playerTreasuries
    .getByPlayer(player)
    .find((treasury) => isGold(treasury.yield()))
    ?.perTurn() ?? 0;

/** What their agreements give and take each turn, as one part of a Gold treasury's `Income`: none where it's nothing. */
export const agreementsIncome = (
  game: Game,
  treasury: PlayerTreasury
): IncomePart[] => {
  const value = isGold(treasury.yield())
    ? game
        .extension(agreements)
        .getByPlayer(treasury.player())
        .reduce(
          (total, agreement) =>
            total + goldIn(agreement.running(), treasury.player()),
          0
        )
    : 0;

  return value === 0 ? [] : [{ source: 'agreements', value }];
};
