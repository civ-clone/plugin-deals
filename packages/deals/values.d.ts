import Advance from '@civ-clone/core-science/Advance';
import City from '@civ-clone/core-city/City';
import Game from '@civ-clone/core-game/Game';
import Player from '@civ-clone/core-player/Player';
import TermValue from '@civ-clone/core-deal/Rules/TermValue';
import UnitTerm from '@civ-clone/base-deal-term-unit/UnitTerm';
/**
 * What giving an advance away loses its giver, as a part of what it is worth to whoever gets it. They still know it, but
 *  the other player catches up. It is below 1, or two players with an advance each would never swap them.
 */
export declare const ADVANCE_GIVEN = 0.6;
/**
 * The least it loses them, as a part of what the next advance would cost them: whoever is far ahead doesn't give up one
 *  after another for something that is cheap only to a player who knows little.
 */
export declare const ADVANCE_KEPT = 0.3;
/** How much less an advance is worth once everyone else knows it. */
export declare const ADVANCE_COMMON = 0.5;
/** What a tile a player hasn't seen is worth to them, in gold. */
export declare const TILE_SEEN = 0.25;
/** What showing a map loses its giver, as a part of what it is worth to whoever sees it. */
export declare const MAPS_GIVEN = 0.5;
/** What a unit is worth to whoever loses it, as a part of what it cost: it has to be built again, and takes time to. */
export declare const UNIT_GIVEN = 1.5;
/**
 * What each of a city's people is worth to whoever is given it, in gold: less than the Settlers that would found one cost,
 *  so that nobody founds cities to sell.
 */
export declare const CITIZEN_WORTH = 20;
/** What each of its buildings is worth to them, as a part of what it cost: they didn't choose it, and have to keep it up. */
export declare const BUILDING_WORTH = 0.5;
/** What a city is worth to whoever loses it, as a part of what it is to whoever gets it. Computer players give none. */
export declare const CITY_GIVEN = 5;
/** What an embassy is worth to whoever is let have one, in gold, and what it is to whoever lets them. */
export declare const EMBASSY_WORTH = 30,
  EMBASSY_GIVEN = 10;
/** What a right of passage is worth to whoever is let through, in gold for each city its giver has: there's more to cross. */
export declare const PASSAGE_WORTH = 10;
/** The most of its giver's cities that count towards that, or a great empire would live by selling it. */
export declare const PASSAGE_CITIES = 12;
/** What it is to whoever lets them, as a part of that. Below 1, or no two would ever let each other through. */
export declare const PASSAGE_GIVEN = 0.6;
/** What a mutual protection pact is worth to whoever is protected, in gold for each city whoever protects them has. */
export declare const PROTECTION_WORTH = 10;
/** The most of those cities that count towards that. */
export declare const PROTECTION_CITIES = 12;
/** What it is to whoever may have to go to war for it, as a part of that. Below 1, or nobody would ever sign one. */
export declare const PROTECTION_GIVEN = 0.6;
/**
 * What `AdvanceType` is worth to `player`: what it would cost them to research once they know `before`, less the more
 *  players know it, not counting whoever would give it to them.
 */
export declare const advanceWorth: (
  game: Game,
  AdvanceType: typeof Advance,
  player: Player,
  from: Player,
  before?: (typeof Advance)[]
) => number;
/** What being shown `from`'s map is worth to `to`. */
export declare const mapsWorth: (
  game: Game,
  from: Player,
  to: Player
) => number;
/** What being shown only the map of `from`'s territory is worth to `to`. */
export declare const territoryMapWorth: (
  game: Game,
  from: Player,
  to: Player
) => number;
/** What `term`'s unit cost to build. */
export declare const unitWorth: (game: Game, term: UnitTerm) => number;
/** What `city` is worth to whoever is given it: its people and what is built in it, whatever units come with it. */
export declare const cityWorth: (game: Game, city: City) => number;
/** What each kind of term that any rule set may have is worth. Treaties that are made at once are for the rule set to say. */
export declare const valueRules: (game: Game) => TermValue[];
export default valueRules;
