import { DealFailure } from '@civ-clone/core-deal/settle';
import Deal from '@civ-clone/core-deal/Deal';
import { IAction } from '@civ-clone/core-diplomacy/Negotiation/Action';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import TableDeal from './TableDeal';
/** The blank deal among a person's `steps`, if they may put one: what is on it can change until it is said. */
export declare const blankIn: (steps: IAction[]) => TableDeal | null;
/**
 * Why a person couldn't put `deal` on `blank`, or `null` if they could. Only what is wrong on their own side is said. What
 *  the other player can't give, or hasn't got, is put to them like any other deal, and they refuse it as they would one
 *  they didn't like: an answer here would tell the person what they have. The person is told which of their own advances
 *  the other already knows, as the choices themselves do.
 */
export declare const ownFailure: (
  deal: Deal,
  blank: TableDeal,
  ruleRegistry: RuleRegistry
) => DealFailure | null;
/** The step out of `steps` that the rule set itself offers and that comes to the same as `deal`, or `null`. */
export declare const sameIn: (deal: Deal, steps: IAction[]) => IAction | null;
/**
 * The step a person takes by putting `deal`, out of those they are offered, or why they can't. One that comes to the
 *  same as a step the rule set offers is that step, so its own talks answer it: agreeing to what the other put, or a
 *  proposal from its menu. Any other goes on the blank one.
 *
 * Asking for something is never the rule set's demand for it, which is a threat: that is only made by its own step.
 */
export declare const replyWith: (
  deal: Deal,
  steps: IAction[],
  ruleRegistry: RuleRegistry
) => IAction | DealFailure;
