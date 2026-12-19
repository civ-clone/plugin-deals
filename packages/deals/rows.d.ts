import { DealFailureReason } from '@civ-clone/core-deal/settle';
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
/** One that can be put: with the most there is, where it's an amount and the player knows. */
export type RowOffered = Row & {
  most: number | null;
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
};
export type PutFailure = {
  failure: DealFailureReason | 'empty' | 'gone';
  id: string | null;
};
/** `term` as `player` is told of it. */
export declare const rowOf: (term: Term, player: Player) => Row;
/** `terms` as `player` is told of them: a treaty once, and nothing for what's still to be picked. */
export declare const rowsOfTerms: (terms: Term[], player: Player) => Row[];
/** What is on `deal` as `player` is told of it. */
export declare const rowsOf: (deal: Deal, player: Player) => Row[];
/**
 * What `player`'s page is told of the table, at a step with these `choices`, or `null` if there is none to open. It says
 *  nothing of what the other player has without an embassy, but for advances: `player` can't offer them one they know,
 *  as in a rule set's own talks, so one that isn't there to give is one they have.
 */
export declare const tableOf: (
  game: Game,
  player: Player,
  choices: Choice[]
) => TableData | null;
/**
 * Puts `put` on the table, at a step with these `choices`: the id of the choice to answer with, or why it can't be, as far
 *  as `player` may know. What a page sends is only ever taken as ids of what it could put, and whole amounts.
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
