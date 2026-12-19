import Game from '@civ-clone/core-game/Game';
import TermAsked from './Rules/TermAsked';
/** What a player may ask another for, of the kinds of term that any rule set may have. */
export declare const askedRules: (game: Game) => TermAsked[];
export default askedRules;
