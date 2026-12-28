import '@civ-clone/civ2-diplomacy/registerRules';
import '@civ-clone/deals/registerRules';
import Game from '@civ-clone/core-game/Game';
/** How much more a player wants for each band colder its attitude is than the warmest, as a part of what it gives. */
export declare const MARGIN_FOR_ATTITUDE = 0.05;
/** The same for each point of the other's reputation it holds against them. */
export declare const MARGIN_FOR_REPUTATION = 0.1;
/** How much less of a promise it counts on for each of those points. */
export declare const TRUST_FOR_REPUTATION = 0.1;
/** How many deals one its talks leave out hears before it has had enough, for now: as many as under Civilization. */
export declare const PATIENCE = 4;
/** What part of what it demanded a computer player that isn't cold settles for. */
export declare const SETTLES_FOR = 0.75;
/** The patience showing its map costs a computer player, as its talks have it. */
export declare const MAPS_PATIENCE = 2;
/** What help in a war is worth from a player it has no alliance with, as a part of what an ally's is. */
export declare const HELP_FOR_HIRE = 0.25;
/** What breaking an agreement costs a player's reputation, where a war that broke it hasn't already. */
export declare const REPUTATION_FOR_BREAKING = 1;
/** The attitude above which it settles for no less than it demanded. */
export declare const COLD = 50;
/** The coldest attitude either of two computer players may have of the other for them to trade. */
export declare const TRADES_UP_TO = 61;
/**
 * Deals under Civilization II's rules: the table in a meeting between a computer player and a person, beside its talks,
 *  and what its computer players make of what only those rules have.
 */
export declare const register: (game: Game) => void;
export default register;
