import Game from '@civ-clone/core-game/Game';
import Player from '@civ-clone/core-player/Player';
import { hasEmbassy } from '@civ-clone/base-diplomacy/lib/embassy';

/** Whether `player` may be told how much gold `other` has, and the like: they have an embassy there. */
export const knowsOf = (game: Game, player: Player, other: Player): boolean =>
  hasEmbassy(
    { interactionRegistry: game.interactions, ruleRegistry: game.rules },
    player,
    other
  );

export default knowsOf;
