import Term from '@civ-clone/core-deal/Term';
/** What `term` is about, by key: all it has but its players and how much of it there is. */
export declare const aboutOf: (term: Term) => [string, unknown][];
/** How much of it `term` is for, or `null` where it isn't an amount of anything. */
export declare const amountOf: (term: Term) => number | null;
/** `term`, but for `amount`. Every kind that is for an amount is made with it last, after what it is about. */
export declare const withAmount: (term: Term, amount: number) => Term;
