import { TermType } from '@civ-clone/core-deal/Term';
import Game from '@civ-clone/core-game/Game';
/**
 * Every kind of term that `game` has, whichever package brings it: they are all registered to be saved. In the order of
 *  their names, as packages may load in any order.
 */
export declare const kindsIn: (game: Game) => TermType[];
export default kindsIn;
