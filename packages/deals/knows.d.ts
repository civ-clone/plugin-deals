import Game from '@civ-clone/core-game/Game';
import Player from '@civ-clone/core-player/Player';
/** Whether `player` may be told how much gold `other` has, and the like: they have an embassy there. */
export declare const knowsOf: (
  game: Game,
  player: Player,
  other: Player
) => boolean;
export default knowsOf;
