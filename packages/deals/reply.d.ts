import { DealFailure } from '@civ-clone/core-deal/settle';
import Deal from '@civ-clone/core-deal/Deal';
import { IAction } from '@civ-clone/core-diplomacy/Negotiation/Action';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import TableDeal from './TableDeal';
/** The blank deal among a person's `steps`, if they may put one: what is on it can change until it is said. */
export declare const blankIn: (steps: IAction[]) => TableDeal | null;
/**
 * The step a person takes by putting `deal`, out of those they are offered, or why they can't. One that comes to the
 *  same as a step the rule set offers is that step, so its own talks answer it: agreeing to what the other put, or a
 *  proposal from its menu. Any other goes on the blank one.
 *
 * Only what is wrong on the person's own side is said. What the other player can't give, or hasn't got, is put to them
 *  like any other deal, and they refuse it as they would one they didn't like: an answer here would tell the person
 *  what they have.
 */
export declare const replyWith: (
  deal: Deal,
  steps: IAction[],
  ruleRegistry: RuleRegistry
) => IAction | DealFailure;
