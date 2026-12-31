import ProposeDeal from '@civ-clone/core-diplomacy/Negotiation/ProposeDeal';
import Game from '@civ-clone/core-game/Game';
import Peace from '@civ-clone/base-diplomacy-declaration-peace/Peace';
import Player from '@civ-clone/core-player/Player';
import { Dependencies } from '@civ-clone/base-diplomacy/lib/Dependencies';
import { Stance } from '@civ-clone/base-diplomacy/lib/stance';
/** How many deals a leader hears from a person before it has had enough of them. It gets over one of them each turn. */
export declare const PATIENCE = 4;
/** How much of what it demanded a leader takes something else for, as a part of what that was worth to it. */
export declare const SETTLES_FOR = 0.75;
/**
 * How many turns must pass after a leader made peace with a person before it makes another for nothing, as a leader comes
 *  no more often than that of its own accord.
 */
export declare const PEACE_EVERY = 16;
/** What it says once a deal has settled what it raised: after the first it goes on to what it has to say next. */
export declare const CARRIES_ON = 'exchange-knowledge.deal',
  WELCOMES_PEACE = 'accept-peace.neutral';
/** What a rule set says of its leaders, for deals with them. */
export interface LeaderRules {
  dependencies: Dependencies;
  /** The rule set's glue's own, that these rules' ids start with. */
  prefix: string;
  /** What the ids of the steps of its meetings start with. */
  meetingStepRule: string;
  atPeace: (player: Player, other: Player) => boolean;
  atWar: (player: Player, other: Player) => boolean;
  isHuman: (player: Player) => boolean;
  /** Whether a person may ask `other` for an audience, which has met them. */
  mayAsk: (player: Player, other: Player) => boolean;
  haveMet: (player: Player, other: Player) => boolean;
  /** How much more than it gives a leader wants from `other`, for how it feels, as a part of it. */
  margin: (player: Player, other: Player) => number;
  /** How `computer` would come to a meeting with `person` of its own accord, without anything left to chance. */
  stance: (computer: Player, person: Player) => Stance;
  /** Whether `peace` is only the one the two met in, which says nothing of who breaks one. None is, without it. */
  isFirstPeace?: (peace: Peace) => boolean;
  /**
   * What a leader makes of a deal with a person, once it is made: `over` is what it was handed in gold's worth, less all
   *  it wanted for what it gave, and `raised` what it had asked for or offered that still stood. Nothing over time is
   *  counted, as it can still be broken off, nor is anything over on a deal the leader put itself: it named the price.
   */
  onDealt?: (
    computer: Player,
    person: Player,
    over: number,
    raised: ProposeDeal | null
  ) => void;
  /** What it costs a leader to make peace with `other`, in gold: somebody it has promised to fight, say. Nothing, without it. */
  peaceCosts?: (player: Player, other: Player) => number;
  /** What a leader does besides, as it makes peace. */
  withdrawOnPeace: (computer: Player, person: Player) => void;
}
/**
 * Deals where only computer players open talks, as in Civilization and Civilization III: a person may ask a leader for an
 *  audience, in which the table is all there is. Leaders still come to them as they always have, and what one asks for or
 *  offers can be answered with a deal.
 */
export declare const registerLeaders: (
  game: Game,
  leaders: LeaderRules
) => void;
export default registerLeaders;
