import Game from '@civ-clone/core-game/Game';
import { IncomePart } from '@civ-clone/core-treasury/Rules/Income';
import Player from '@civ-clone/core-player/Player';
import PlayerTreasury from '@civ-clone/core-treasury/PlayerTreasury';
import Term from '@civ-clone/core-deal/Term';
/** What `terms` come to for `player`, in gold each turn: less than 0 where they pay. What goes into research is gone. */
export declare const goldIn: (terms: Term[], player: Player) => number;
/** The gold `player` gains each turn, as their treasury counts it (`PlayerTreasury#perTurn`, by the rules' `Income`). */
export declare const goldPerTurn: (game: Game, player: Player) => number;
/** What their agreements give and take each turn, as one part of a Gold treasury's `Income`: none where it's nothing. */
export declare const agreementsIncome: (
  game: Game,
  treasury: PlayerTreasury
) => IncomePart[];
