import Game from '@civ-clone/core-game/Game';
import TermOffered from '@civ-clone/base-diplomacy/Rules/TermOffered';
/**
 * What one person may offer another, beside the peace their rule set has. Whether it can be given is the term's own rules'
 *  to say, as on the table, and a package with a kind of its own adds a rule for it.
 */
export declare const offeredRules: (game: Game) => TermOffered[];
export default offeredRules;
