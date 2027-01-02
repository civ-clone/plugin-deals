import Approaching from '@civ-clone/civ4/approaches/Rules/Approaching';
import Game from '@civ-clone/core-game/Game';
/** What part of what it gets a leader has to give for it, for a trade to be worth putting to anybody. */
export declare const NEAR_ENOUGH: number;
/** The trades a leader comes to a person with: an advance for another, evened up in gold, and a map for a map. */
export declare const getErrands: (game: Game, prefix: string) => Approaching[];
export default getErrands;
