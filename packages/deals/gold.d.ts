import Game from '@civ-clone/core-game/Game';
import Player from '@civ-clone/core-player/Player';
import Term from '@civ-clone/core-deal/Term';
/** What `terms` come to for `player`, in gold each turn: less than 0 where they pay. What goes into research is gone. */
export declare const goldIn: (terms: Term[], player: Player) => number;
/**
 * The gold `player` gains each turn, as their treasury counts it: their cities', less what those cost to keep up, where
 *  it's collected (`GoldCollected`), and what their agreements give and take.
 */
export declare const goldPerTurn: (game: Game, player: Player) => number;
