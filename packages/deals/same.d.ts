import Deal from '@civ-clone/core-deal/Deal';
import Term from '@civ-clone/core-deal/Term';
/** Whether two terms give exactly the same: the same thing, as much of it, and left as open. */
export declare const sameTerm: (term: Term, other: Term) => boolean;
/** Whether two deals come to the same, whoever put each. */
export declare const sameDeal: (deal: Deal, other: Deal) => boolean;
