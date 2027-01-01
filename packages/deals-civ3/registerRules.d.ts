import '@civ-clone/civ3/diplomacy/registerRules';
import '@civ-clone/base-deal-term-embassy/registerRules';
import '@civ-clone/base-deal-term-alliance-against/registerRules';
import '@civ-clone/base-deal-term-contact/registerRules';
import '@civ-clone/base-deal-term-embargo/registerRules';
import '@civ-clone/base-deal-term-mutual-protection/registerRules';
import '@civ-clone/base-deal-term-resource/registerRules';
import '@civ-clone/base-deal-term-right-of-passage/registerRules';
import '@civ-clone/base-deal-term-unit/registerRules';
import '@civ-clone/civ3/resources/registerRules';
import '@civ-clone/deals/registerRules';
import { AttitudeLevel } from '@civ-clone/civ3/diplomacy/lib/attitude';
import Game from '@civ-clone/core-game/Game';
/** For how many turns anything given each turn runs. */
export declare const LENGTH = 20;
/** How much more than it gives a leader wants, for how it feels about whoever it deals with, as a part of it. */
export declare const MARGIN_FOR_ATTITUDE: Record<AttitudeLevel, number>;
/** For each this much a leader is given at once over what it wanted, in gold's worth, it thinks 1 the better of them. */
export declare const GIFT_FOR_ONE = 10;
/** What help in a war is worth, in gold for each city of whoever gives it, and what joining one costs, for each of the enemy's. */
export declare const WAR_WORTH = 15;
/** The most of those cities that count towards either. */
export declare const WAR_CITIES = 12;
/**
 * What a leader wants for each source it can spare, as a part of what one could be worth to whoever borrows it. Low enough
 *  that two leaders of a few cities each can agree on it, as each wants a margin, and counts on less of what runs than
 *  it's told.
 */
export declare const LENT_FOR = 0.35;
/**
 * What it's worth to meet somebody, and what a leader wants for introducing them. Less than an embassy (`EMBASSY_WORTH`), or
 *  the many a leader could introduce would be all a computer player ever asked it for.
 */
export declare const CONTACT_WORTH = 25;
export declare const CONTACT_COST = 12;
/**
 * What it is worth to somebody at war that another stops trading with their enemy, and what it costs whoever does: 3 gold
 *  a turn, and 1. Far enough apart for two leaders to agree on what's paid.
 */
export declare const EMBARGO_WORTH: number;
export declare const EMBARGO_COST = 20;
/**
 * What the citizen in a Worker is worth, on top of what it cost to build, to whoever is given one, and to whoever gives it up,
 *  one of whose cities it grew in. Far enough apart that few leaders sell theirs. Whoever has one for each of their cities
 *  has enough, and another is worth no more than it cost, so that nobody builds them to sell.
 */
export declare const WORKER_WORTH = 20;
export declare const WORKER_COST = 60;
/**
 * Deals under Civilization III's rules: a person may talk to any leader they've met, embassy or not, and what a leader
 *  wants for a deal goes by how it feels about them.
 */
export declare const register: (game: Game) => void;
export default register;
