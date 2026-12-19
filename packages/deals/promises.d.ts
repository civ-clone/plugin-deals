import Deal from '@civ-clone/core-deal/Deal';
import Game from '@civ-clone/core-game/Game';
import Player from '@civ-clone/core-player/Player';
/** How many turns of what it owes a computer player keeps in hand, as its income can't be counted on. */
export declare const TURNS_IN_HAND = 5;
/** Whether `player` could keep every promise it has made, and any on `deal`, for the next few turns if it agreed. */
export declare const couldKeep: (
  game: Game,
  deal: Deal,
  player: Player
) => boolean;
