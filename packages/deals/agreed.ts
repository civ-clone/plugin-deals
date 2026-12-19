import { Row, rowsOfTerms } from './rows';
import Action from '@civ-clone/core-player/Rules/Action';
import Agreement, { agreements } from '@civ-clone/core-agreement/Agreement';
import EachTurnTerm from '@civ-clone/base-deal-term-gold-each-turn/EachTurnTerm';
import Effect from '@civ-clone/core-rule/Effect';
import Game from '@civ-clone/core-game/Game';
import GoldEachTurnTerm from '@civ-clone/base-deal-term-gold-each-turn/GoldEachTurnTerm';
import Player from '@civ-clone/core-player/Player';
import PlayerAction from '@civ-clone/core-player/PlayerAction';
import Term from '@civ-clone/core-deal/Term';
import { breakOff } from '@civ-clone/core-agreement/agreeing';

/** An agreement still running, as one of its players is told of it: plain data, for a page to word. */
export type Agreed = {
  id: string;
  // The other player, by their civilization's class.
  with: string;
  // What each gives, and for how many more of their turns.
  rows: (Row & { left: number })[];
  // What they come to for that player, in gold each turn: less than 0 where they pay.
  gold: number;
};

/**
 * A player's agreements can be broken off, offered as one action for all of them: which, whoever takes it says. Not
 *  mandatory, so computer players, who keep theirs, are never offered it.
 */
export class BreakOffAgreement extends PlayerAction<null> {
  constructor(player: Player) {
    super(player, null);
  }
}

// What is put into joint research is gone, for both: nobody is paid it.
const goldIn = (terms: Term[], player: Player): number =>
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

/** What `player` is told of `agreement`, which is theirs: what is still given, or `terms` of it. */
export const agreedFor = (
  agreement: Agreement,
  player: Player,
  terms: Term[] = agreement.running()
): Agreed => {
  const other = agreement.players().find((one) => one !== player)!;

  return {
    id: agreement.id(),
    gold: goldIn(terms, player),
    with: other.civilization().constructor.name,
    rows: rowsOfTerms(terms, player).map((row) => ({
      ...row,
      left: agreement.left(row.from === 'other' ? other : player),
    })),
  };
};

/** `player`'s agreements still running, oldest first. */
export const agreedBy = (game: Game, player: Player): Agreed[] =>
  game
    .extension(agreements)
    .getByPlayer(player)
    .map((agreement) => agreedFor(agreement, player));

/** `player` breaks off their agreement with this `id`. Whether they had one. */
export const breakOffById = (
  game: Game,
  player: Player,
  id: unknown
): boolean => {
  const agreement = game
    .extension(agreements)
    .getByPlayer(player)
    .find((one) => one.id() === id);

  if (agreement === undefined) {
    return false;
  }

  breakOff(game, agreement, player);

  return true;
};

/** The action that breaks one of a player's agreements off, for as long as they have any. */
export const agreedRules = (game: Game): Action[] => [
  new Action(
    'deals:player/action/break-off-agreement',
    new Effect((player: Player): PlayerAction[] =>
      game.extension(agreements).getByPlayer(player).length > 0
        ? [new BreakOffAgreement(player)]
        : []
    )
  ),
];

export default agreedBy;
