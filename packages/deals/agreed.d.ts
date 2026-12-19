import { Row } from './rows';
import Action from '@civ-clone/core-player/Rules/Action';
import Agreement from '@civ-clone/core-agreement/Agreement';
import Game from '@civ-clone/core-game/Game';
import Player from '@civ-clone/core-player/Player';
import PlayerAction from '@civ-clone/core-player/PlayerAction';
import Term from '@civ-clone/core-deal/Term';
/** An agreement still running, as one of its players is told of it: plain data, for a page to word. */
export type Agreed = {
  id: string;
  with: string;
  rows: (Row & {
    left: number;
  })[];
  gold: number;
};
/**
 * A player's agreements can be broken off, offered as one action for all of them: which, whoever takes it says. Not
 *  mandatory, so computer players, who keep theirs, are never offered it.
 */
export declare class BreakOffAgreement extends PlayerAction<null> {
  constructor(player: Player);
}
/** What `player` is told of `agreement`, which is theirs: what is still given, or `terms` of it. */
export declare const agreedFor: (
  agreement: Agreement,
  player: Player,
  terms?: Term[]
) => Agreed;
/** `player`'s agreements still running, oldest first. */
export declare const agreedBy: (game: Game, player: Player) => Agreed[];
/** `player` breaks off their agreement with this `id`. Whether they had one. */
export declare const breakOffById: (
  game: Game,
  player: Player,
  id: unknown
) => boolean;
/** The action that breaks one of a player's agreements off, for as long as they have any. */
export declare const agreedRules: (game: Game) => Action[];
export default agreedBy;
