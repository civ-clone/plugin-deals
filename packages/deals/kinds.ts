import { Term, TermType } from '@civ-clone/core-deal/Term';
import Game from '@civ-clone/core-game/Game';
import OpenTerm from '@civ-clone/core-deal/OpenTerm';
import { inRules } from '@civ-clone/core-deal/terms';

/**
 * Every kind of term that `game` has, whichever package brings it: they are all registered to be saved. In the order of
 *  their names, as packages may load in any order.
 */
export const kindsIn = (game: Game): TermType[] =>
  game.classes
    .names()
    .sort()
    .map((name) => game.classes.get(name) as unknown as TermType)
    .filter(
      (kind) =>
        kind !== (OpenTerm as unknown as TermType) &&
        kind.prototype instanceof Term &&
        inRules(kind, game.rules)
    );

export default kindsIn;
