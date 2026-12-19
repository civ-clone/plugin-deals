import '@civ-clone/civ1-diplomacy/registerRules';
import '@civ-clone/deals/registerRules';
import Game from '@civ-clone/core-game/Game';
/** How many deals a leader hears from a person before it has had enough of them. It gets over one of them each turn. */
export declare const PATIENCE = 4;
/** How much of what it demanded a leader takes something else for, as a part of what that was worth to it. */
export declare const SETTLES_FOR = 0.75;
/**
 * How many turns must pass after a leader made peace with a person before it makes another for nothing, as a leader comes
 *  no more often than that of its own accord.
 */
export declare const PEACE_EVERY = 16;
/** What it says once a deal has settled what it raised: after the first it goes on to what it has to say next. */
export declare const CARRIES_ON = 'exchange-knowledge.deal',
  WELCOMES_PEACE = 'accept-peace.neutral';
/** How much more an aggressive leader wants for what it gives, as a part of it. */
export declare const MARGIN_FOR_MOOD = 0.1;
/**
 * Deals under Civilization's rules, in which only computer players open talks: a person with an embassy may ask a leader
 *  for an audience, in which the table is all there is. Leaders still come to them as they always have, and what one
 *  asks for or offers can be answered with a deal.
 */
export declare const register: (game: Game) => void;
export default register;
