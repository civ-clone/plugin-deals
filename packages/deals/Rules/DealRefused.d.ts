import Deal from '@civ-clone/core-deal/Deal';
import Player from '@civ-clone/core-player/Player';
import Rule from '@civ-clone/core-rule/Rule';
import Term from '@civ-clone/core-deal/Term';
/** Something a player won't agree to at any price: one of the deal's terms, or with `null` the deal as a whole. */
export type Refusal = {
  reason: string;
  term: Term | null;
  /** What the other player would have to add for them to agree after all, if that's all it is. A treaty is asked of both. */
  wants?: Term;
  /** As much of `term` as they would agree to, where it's only that there is too much of it. */
  atMost?: Term;
};
/** What a player won't agree to on a deal at any price, if anything. */
export declare class DealRefused extends Rule<
  [deal: Deal, player: Player],
  Refusal | null
> {}
export default DealRefused;
