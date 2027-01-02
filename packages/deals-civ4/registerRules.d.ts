import '@civ-clone/civ4/approaches/registerRules';
import '@civ-clone/civ4/diplomacy/registerRules';
import '@civ-clone/base-deal-term-right-of-passage/registerRules';
import '@civ-clone/deals/registerRules';
import { AttitudeLevel } from '@civ-clone/civ4/diplomacy/lib/attitude';
import Game from '@civ-clone/core-game/Game';
/** For how many turns anything given each turn runs: as long as such a deal has to be kept in the game, where it goes on until it's called off. */
export declare const LENGTH = 10;
/** How much more than it gives a leader wants, for how it feels about whoever it deals with, as a part of it. Ours. */
export declare const MARGIN_FOR_ATTITUDE: Record<AttitudeLevel, number>;
/**
 * Deals under Civilization IV's rules: a person may talk to any leader they've met, unless it's at war with them and won't
 *  hear of it yet. What can be traded goes by what either has learnt, and what a leader will part with by how it feels.
 */
export declare const register: (game: Game) => void;
export default register;
