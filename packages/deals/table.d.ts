import Deal from '@civ-clone/core-deal/Deal';
import Game from '@civ-clone/core-game/Game';
import { IAction } from '@civ-clone/core-diplomacy/Negotiation/Action';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import Player from '@civ-clone/core-player/Player';
import ProposeDeal from '@civ-clone/core-diplomacy/Negotiation/ProposeDeal';
import TableDeal from './TableDeal';
import Term from '@civ-clone/core-deal/Term';
/** What the computer player says once a deal has taken the place of what it raised, before it goes on. */
export declare const AGREED = 'deals.agreed';
/** What a rule set says about the table in its meetings between a computer player and a person. */
export interface TableTalks {
  /** Whose meeting it is, or `null` for one with no table. */
  sides(negotiation: Negotiation): {
    computer: Player;
    person: Player;
  } | null;
  /** Whether the computer player will hear another deal. */
  isPatient(negotiation: Negotiation): boolean;
  /** Whether the person may put a deal of their own where they could leave: not given, they always may. */
  mayPropose?(negotiation: Negotiation): boolean;
  /** Whether the person may answer what the computer player raised with a deal of their own. */
  isNegotiable(negotiation: Negotiation, raised: ProposeDeal): boolean;
  /** What a deal must leave the computer player ahead by while `raised` stands, such as most of what it demanded. */
  leastFor(negotiation: Negotiation, raised: ProposeDeal): number;
  /** Whether agreeing `deal` settles what the computer player raised, so it needn't be answered. */
  settles(negotiation: Negotiation, raised: ProposeDeal, deal: Deal): boolean;
  /**
   * What settling it leads to, where the rule set can't simply hear it as accepted: one whose rules give what a
   *  proposal asked for when no deal of its own was carried out would give it besides.
   */
  onSettled?(
    negotiation: Negotiation,
    raised: ProposeDeal,
    deal: Deal
  ): Promise<void> | void;
  /** What the computer player says then, `AGREED` if not given: its rule set's steps must have something after it. */
  agreed?(raised: ProposeDeal): string;
  /**
   * What the rule set's own talks would say to `proposal`, one from its menu that comes to the same as a deal the person
   *  asks about: `agreed` where that is all there is to it, `asks` where they'd first want something the person could
   *  give, `refused`, or `null` where the table judges it as it would any other.
   */
  wouldSay?(
    negotiation: Negotiation,
    proposal: ProposeDeal
  ): 'agreed' | 'asks' | 'refused' | null;
  /**
   * Judges something with this meeting's circumstances in force, for the rules that need them. Where it's only `asked`
   *  about, they are what they would be if it were put now.
   */
  during<T>(negotiation: Negotiation, run: () => T, asked?: boolean): T;
}
/**
 * What a computer player makes of a deal it is only asked about:
 *
 * - `agreed`: it would take it;
 * - `instead`: it would take `deal`;
 * - `asks`: it would want something for it that it only names once it's put;
 * - `short`: it would want more for it than the person has to give;
 * - `never`: it won't at any price, for `terms` where it's only some of them. It's also all it says of what can't be made, unless that's
 *  only for asking for more than there is.
 */
export type Would =
  | {
      would: 'agreed';
    }
  | {
      would: 'asks';
    }
  | {
      would: 'instead';
      deal: Deal;
    }
  | {
      would: 'never';
      terms: Term[];
    }
  | {
      would: 'short';
    };
/** What a computer player would give for something, if anything. */
export type WouldGive =
  | {
      would: 'instead';
      deal: Deal;
    }
  | {
      would: 'nothing';
    };
/**
 * What the computer player in `negotiation` would say to `deal`, if the person put it on `blank`, or `null` where there is
 *  nobody to say. Nothing is said in the talks, so it costs no patience. `same` is the step of the rule set's own that
 *  putting it would take instead, if there is one (`sameIn`).
 */
export declare const wouldTake: (
  game: Game,
  negotiation: Negotiation,
  deal: Deal,
  blank: TableDeal,
  same?: IAction | null
) => Would | null;
/**
 * What the computer player in `negotiation` would give for `deal`, on which only the person gives anything (`giveFor`). It
 *  is only for when it's asked: put as it is, `deal` is a present, and taken as one. It is `null` where they can't ask that:
 *  what it raised has to be met or refused first. `same` is as for `wouldTake`.
 */
export declare const wouldGive: (
  game: Game,
  negotiation: Negotiation,
  deal: Deal,
  same?: IAction | null
) => WouldGive | null;
/**
 * What the computer player raised and the person hasn't answered, having gone to the table instead, or `null`. Nothing
 *  but the table's own deals can come after it.
 */
export declare const raisedIn: (
  negotiation: Negotiation,
  computer: Player
) => ProposeDeal | null;
/**
 * Puts the table in a rule set's meetings between a computer player and a person. `own` is the ids of its `Step` rules,
 *  which are kept for everything else.
 *
 * - The person may put a deal on the table whenever they could propose something, and in place of a yes or a no to most
 *   of what the computer player raises.
 * - The computer player agrees, or refuses and may then put back a deal it would take.
 * - What it raised stands, unanswered, until a deal settles it or the person answers it. Settled, the rule set hears it
 *   as accepted, and nothing but the deal is given.
 */
export declare const registerTable: (
  game: Game,
  prefix: string,
  own: string[],
  talks: TableTalks
) => void;
