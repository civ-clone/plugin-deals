import { DealFailure, checkDeal } from '@civ-clone/core-deal/settle';
import Accept from '@civ-clone/core-diplomacy/Proposal/Accept';
import Deal from '@civ-clone/core-deal/Deal';
import { IAction } from '@civ-clone/core-diplomacy/Negotiation/Action';
import ProposeDeal from '@civ-clone/core-diplomacy/Negotiation/ProposeDeal';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import TableDeal from './TableDeal';
import { sameDeal } from './same';

const dealOf = (step: IAction): Deal | null => {
  const proposal = step instanceof Accept ? step.proposal() : step;

  return proposal instanceof ProposeDeal ? proposal.deal() : null;
};

/** The blank deal among a person's `steps`, if they may put one. */
export const blankIn = (steps: IAction[]): TableDeal | null =>
  steps.find(
    (step): step is TableDeal =>
      step instanceof TableDeal && step.deal() === null
  ) ?? null;

/**
 * The step a person takes by putting `deal`, out of those they are offered, or why they can't. One that comes to the
 *  same as a step the rule set offers is that step, so its own talks answer it: agreeing to what the other put, or a
 *  proposal from its menu. Any other goes on the blank one.
 */
export const replyWith = (
  deal: Deal,
  steps: IAction[],
  ruleRegistry: RuleRegistry
): IAction | DealFailure => {
  const same = steps.find((step) => {
    const other = dealOf(step);

    return other !== null && sameDeal(deal, other);
  });

  if (same !== undefined) {
    return same;
  }

  const blank = blankIn(steps);

  if (blank === null) {
    throw new TypeError('There is no deal to put at this point.');
  }

  const failure = checkDeal(deal, ruleRegistry, blank);

  if (failure !== null) {
    return failure;
  }

  blank.put(deal);

  return blank;
};
