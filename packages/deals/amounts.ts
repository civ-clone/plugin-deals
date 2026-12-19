import Term from '@civ-clone/core-deal/Term';

/** What `term` is about, by key: all it has but its players and how much of it there is. */
export const aboutOf = (term: Term): [string, unknown][] =>
  term
    .keys()
    .filter((key) => !['amount', 'from', 'id', 'to'].includes(String(key)))
    .map((key) => [String(key), (term as any)[key]()]);

/** How much of it `term` is for, or `null` where it isn't an amount of anything. */
export const amountOf = (term: Term): number | null =>
  (term as any).amount?.() ?? null;

/** `term`, but for `amount`. Every kind that is for an amount is made with it last, after what it is about. */
export const withAmount = (term: Term, amount: number): Term =>
  new (term.constructor as any)(
    term.from(),
    term.to(),
    ...aboutOf(term).map(([, value]) => value),
    amount
  );
