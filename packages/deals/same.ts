import Deal from '@civ-clone/core-deal/Deal';
import OpenTerm from '@civ-clone/core-deal/OpenTerm';
import Term from '@civ-clone/core-deal/Term';

const amountOf = (term: Term): unknown =>
  (term as unknown as { amount?: () => unknown }).amount?.();

/** Whether two terms give exactly the same: the same thing, as much of it, and left as open. */
export const sameTerm = (term: Term, other: Term): boolean => {
  if (term instanceof OpenTerm || other instanceof OpenTerm) {
    return (
      term instanceof OpenTerm &&
      other instanceof OpenTerm &&
      term.from() === other.from() &&
      term.filledBy() === other.filledBy() &&
      term.kinds().length === other.kinds().length &&
      term.kinds().every((kind) => other.kinds().includes(kind))
    );
  }

  return term.isSameAs(other) && amountOf(term) === amountOf(other);
};

/** Whether two deals come to the same, whoever put each. */
export const sameDeal = (deal: Deal, other: Deal): boolean => {
  const terms = deal.terms(),
    others = other.terms();

  return (
    terms.length === others.length &&
    terms.every((term) => others.some((one) => sameTerm(term, one)))
  );
};
