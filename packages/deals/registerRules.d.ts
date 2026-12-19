import '@civ-clone/core-agreement/registerRules';
import '@civ-clone/base-agreement-ends-at-war/registerRules';
import Game from '@civ-clone/core-game/Game';
/** What part of a promise over time a player expects to be kept by one who has broken none. */
export declare const TRUSTED = 0.8;
/** What each agreement broken, with them or anyone else, leaves of that. */
export declare const TRUST_LEFT = 0.5;
/** How much more than it gives a player wants, whoever it is dealing with. */
export declare const MARGIN = 0.1;
/** Deals between players in `game`: what their terms are worth, and what a computer player makes of one. */
export declare const register: (game: Game) => void;
export default register;
