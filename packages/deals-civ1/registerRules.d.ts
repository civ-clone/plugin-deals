import '@civ-clone/civ1-diplomacy/registerRules';
import '@civ-clone/deals/registerRules';
import Game from '@civ-clone/core-game/Game';
/** How many deals a leader hears from a person before it has had enough of them. It gets over one of them each turn. */
export declare const PATIENCE = 4;
/** How much more an aggressive leader wants for what it gives, as a part of it. */
export declare const MARGIN_FOR_MOOD = 0.1;
/**
 * Deals under Civilization's rules, in which only computer players open talks: a person with an embassy may ask a leader
 *  for an audience, in which the table is all there is. Leaders still come to them as they always have.
 */
export declare const register: (game: Game) => void;
export default register;
