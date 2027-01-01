import { DealFailureReason } from '@civ-clone/core-deal/settle';
import DataObject from '@civ-clone/core-data-object/DataObject';
import Deal from '@civ-clone/core-deal/Deal';
import Game from '@civ-clone/core-game/Game';
import { IAction } from '@civ-clone/core-diplomacy/Negotiation/Action';
import Player from '@civ-clone/core-player/Player';
import Term from '@civ-clone/core-deal/Term';
/** A step the player may take, by the id their page answers with. */
export type Choice = {
  id: string;
  step: IAction;
};
/** Something on a deal, or that could be: plain data, for a page to word. */
export type Row = {
  id: string;
  kind: string;
  from: 'both' | 'other' | 'own';
  about: {
    [key: string]: string;
  };
  amount: number | null;
};
/** One that can be put: with the most there is, where it's an amount and the player knows, and the size of a city of theirs or, with an embassy, the other's. */
export type RowOffered = Row & {
  most: number | null;
  size?: number;
  breaks?: string[];
};
/** What is put: rows by their ids, with how much of those that are amounts. */
export type Put = {
  id: string;
  amount?: number;
};
export type TableData = {
  own: RowOffered[];
  other: RowOffered[];
  both: RowOffered[];
  start: Put[];
  standing: {
    put: Put[];
    accept: string | null;
    decline: string | null;
  } | null;
  others: string[];
  perTurn: {
    own: number;
    other: number | null;
  };
};
export type PutFailure = {
  failure: DealFailureReason | 'empty' | 'gone' | 'lapsed';
  id: string | null;
};
/**
 * What the other player says when asked what would make a deal work: it would do as it is, that they would want something for
 *  it that they only name once it's put, what to put in its place, that
 *  nothing the player has would make up the difference, or that they won't, with the rows that are in the way. Asked what
 *  they would give for what only the player gives, it may be that they'd take it, for `nothing`.
 */
export type WouldReply =
  | {
      would: 'agreed';
    }
  | {
      would: 'asks';
    }
  | {
      would: 'instead';
      put: Put[];
    }
  | {
      would: 'never';
      ids: string[];
    }
  | {
      would: 'nothing';
    }
  | {
      would: 'short';
    };
export declare const nameOf: (value: unknown) => string,
  keyOf: (value: unknown) => string;
/** Whom `player` would break an agreement with by any of `terms`, each once. */
export declare const brokenBy: (
  game: Game,
  terms: Term[],
  player: Player
) => Player[];
/** What `player`'s table says each gains a turn: `other`'s only with an embassy, as with their gold. */
export declare const perTurnOf: (
  game: Game,
  player: Player,
  other: Player
) => TableData['perTurn'];
/** `term` as `player` is told of it. */
export declare const rowOf: (term: Term, player: Player) => Row;
/** `terms` as `player` is told of them: a treaty once, and nothing for what's still to be picked. */
export declare const rowsOfTerms: (terms: Term[], player: Player) => Row[];
/** What is on `deal` as `player` is told of it. */
export declare const rowsOf: (deal: Deal, player: Player) => Row[];
/** Something that could be put, and the terms it is: a treaty is two. */
export type CouldPut = {
  row: RowOffered;
  terms: Term[];
};
/**
 * Everything `player` could put to `other`, by its row's id. Of the other player's, only what the rules say may be asked
 *  for (`TermAsked`). `putAs` is what a deal is put as, for the rules, and `standing` a deal of the other player's, anything on
 *  which can be put back to them. `mayAsk` leaves out what could never be given to what it's put as, whoever has it.
 */
export declare const offersOf: (
  game: Game,
  player: Player,
  other: Player,
  {
    mayAsk,
    putAs,
    standing,
  }: {
    mayAsk?: (term: Term) => boolean;
    putAs: (deal: Deal) => DataObject;
    standing: Deal | null;
  }
) => Map<string, CouldPut>;
/** `deal` as what a page puts, for whatever of it could be put. */
export declare const putOf: (
  deal: Deal,
  player: Player,
  offers: Map<string, CouldPut>
) => Put[];
/**
 * What the table starts with for `deal`, which was put to `player`: all of it that can be put. An open term, such as each
 *  side's advance in an exchange of knowledge, is put as whichever of what could fill it its receiver would most want, which
 *  the player can change. One that can be left empty, as help that needn't be given, is.
 */
export declare const startOf: (
  game: Game,
  deal: Deal,
  player: Player,
  offers: Map<string, CouldPut>
) => Put[];
/**
 * What `player`'s page is told of the table, at a step with these `choices`, or `null` if there is none to open. It says
 *  nothing of how much gold the other player has without an embassy. Which advances each has that the other lacks is there
 *  for all to see, as in a rule set's own talks.
 */
export declare const tableOf: (
  game: Game,
  player: Player,
  choices: Choice[]
) => TableData | null;
/**
 * The terms `put` is, out of what could be put, or why it isn't any. What a page sends is only ever taken as ids of what it
 *  could put, and whole amounts.
 */
export declare const termsPut: (
  offers: Map<string, CouldPut>,
  put: unknown[]
) => PutFailure | Term[];
/**
 * Puts `put` on the table, at a step with these `choices`: the id of the choice to answer with, or why it can't be, as far
 *  as `player` may know.
 */
export declare const putOn: (
  game: Game,
  player: Player,
  choices: Choice[],
  put: unknown
) =>
  | PutFailure
  | {
      answer: string;
    };
/**
 * What the other player would make of `put`, at a step with these `choices`, without its being said in the talks, or why it
 *  can't be put, as far as `player` may know. What it would take instead is only told where putting just that would be
 *  agreed to.
 *
 * Where only the player gives anything, they are asking what they would get for it.
 */
export declare const askedOn: (
  game: Game,
  player: Player,
  choices: Choice[],
  put: unknown
) => PutFailure | WouldReply;
