import Player from '@civ-clone/core-player/Player';
import Rule from '@civ-clone/core-rule/Rule';
import Term from '@civ-clone/core-deal/Term';
import { TermType } from '@civ-clone/core-deal/Term';
/**
 * What a player may ask for: a term, and the most of it there is to have where it's an amount and they know that, or
 *  `null`.
 */
export type Asked = {
  term: Term;
  most: number | null;
};
/**
 * What `to` may ask `from` for of one kind of term. What `to` sees of it, they're told, so anything it would give away that
 *  they shouldn't know, such as how much gold `from` has, is left out: it may then turn out not to be theirs to give. A
 *  kind that no rule answers for can't be asked for.
 */
export declare class TermAsked extends Rule<
  [from: Player, to: Player, kind: TermType],
  Asked[]
> {}
export default TermAsked;
