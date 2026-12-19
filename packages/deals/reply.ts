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

/** The blank deal among a person's `steps`, if they may put one: what is on it can change until it is said. */
export const blankIn = (steps: IAction[]): TableDeal | null =>
  steps.find(
    (step): step is TableDeal =>
      step instanceof TableDeal &&
      !step.negotiation().interactions().includes(step)
  ) ?? null;

/**
 * Why a person couldn't put `deal` on `blank`, or `null` if they could. Only what is wrong on their own side is said. What
 *  the other player can't give, or hasn't got, is put to them like any other deal, and they refuse it as they would one
 *  they didn't like: an answer here would tell the person what they have. The person is told which of their own advances
 *  the other already knows, as the choices themselves do.
 */
export const ownFailure = (
  deal: Deal,
  blank: TableDeal,
  ruleRegistry: RuleRegistry
): DealFailure | null => {
  const failure = checkDeal(deal, ruleRegistry, blank),
    isOwn = ({ reason, term }: DealFailure): boolean =>
      term?.from() === deal.by() || ['repeated', 'treaty'].includes(reason),
    // What is wrong with the other's side could hide something wrong with theirs, and whether it did would tell them of
    //  it. So anything else is looked for on their own side alone, where it's the same whatever the other has. The treaty
    //  stays, as what they give may need it.
    own =
      failure === null || isOwn(failure)
        ? failure
        : checkDeal(
            new Deal(
              deal.by(),
              deal.other(),
              ...deal
                .terms()
                .filter((term) => term.isTreaty() || term.from() === deal.by())
            ),
            ruleRegistry,
            blank
          );

  return own !== null && (own.term === null || isOwn(own)) ? own : null;
};

/** The step out of `steps` that the rule set itself offers and that comes to the same as `deal`, or `null`. */
export const sameIn = (deal: Deal, steps: IAction[]): IAction | null =>
  steps.find((step) => {
    const other = dealOf(step);

    return (
      other !== null &&
      (step as ProposeDeal).manner?.() !== 'demand' &&
      sameDeal(deal, other)
    );
  }) ?? null;

/**
 * The step a person takes by putting `deal`, out of those they are offered, or why they can't. One that comes to the
 *  same as a step the rule set offers is that step, so its own talks answer it: agreeing to what the other put, or a
 *  proposal from its menu. Any other goes on the blank one.
 *
 * Asking for something is never the rule set's demand for it, which is a threat: that is only made by its own step.
 */
export const replyWith = (
  deal: Deal,
  steps: IAction[],
  ruleRegistry: RuleRegistry
): IAction | DealFailure => {
  const same = sameIn(deal, steps);

  if (same !== null) {
    return same;
  }

  const blank = blankIn(steps);

  if (blank === null) {
    throw new TypeError('There is no deal to put at this point.');
  }

  const failure = ownFailure(deal, blank, ruleRegistry);

  if (failure !== null) {
    return failure;
  }

  // With nothing given for it, it's a request.
  blank.put(deal, deal.terms(deal.by()).length === 0 ? 'request' : 'offer');

  return blank;
};
