import { PutFailure, Row, TableData } from './rows';
import Deal from '@civ-clone/core-deal/Deal';
import Game from '@civ-clone/core-game/Game';
import Offer from '@civ-clone/base-diplomacy/Offer';
import Player from '@civ-clone/core-player/Player';
/** What is on an offer, as one of its two players is told of it. `ours`: whether they sent it. */
export type OfferedTold = {
  ours: boolean;
  rows: Row[];
};
export declare const ACCEPT = 'accept',
  DECLINE = 'decline';
/**
 * What `player`'s page is told of the table with the person called `civilization`, or `null` if they can't be sent an
 *  offer. With the id of an offer of theirs that's waiting on the player's answer, `answering`, it starts with that, and
 *  otherwise with what the player has sent them. There's none for an offer that no longer waits.
 *
 * It says nothing of how much gold the other has without an embassy. Which advances each has that the other lacks is there to
 *  see, as in talks, and a city that isn't there to give is one they haven't seen.
 */
export declare const tableBetween: (
  game: Game,
  player: Player,
  civilization: unknown,
  answering?: unknown
) => TableData | null;
/** The deal `player` is offering `other`, or `null` if what their page sent isn't one. */
export declare const dealPut: (
  game: Game,
  player: Player,
  other: Player,
  put: unknown
) => Deal | null;
/**
 * Why `player` couldn't send or accept `put`, or `null` if they could, as far as they may know: that the other player can't
 *  give something isn't said. `accepting` is the id of the offer of theirs that it is, unchanged, which may have lapsed.
 */
export declare const failureOf: (
  game: Game,
  player: Player,
  civilization: unknown,
  put: unknown,
  accepting?: unknown
) => PutFailure | null;
/**
 * What `player` is told is on `offer`, or `null` for peace alone, which needs no table: unless it would break an agreement
 *  of theirs, which the table warns them of before they accept.
 */
export declare const toldOf: (
  game: Game,
  offer: Offer,
  player: Player
) => OfferedTold | null;
