import Game from '@civ-clone/core-game/Game';
import Player from '@civ-clone/core-player/Player';
/** Whether `player` may be told what `other` has: they have an embassy there. */
export declare const knowsOf: (
  game: Game,
  player: Player,
  other: Player
) => boolean;
export default knowsOf;
