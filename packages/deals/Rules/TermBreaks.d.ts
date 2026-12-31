import Player from '@civ-clone/core-player/Player';
import Rule from '@civ-clone/core-rule/Rule';
import Term from '@civ-clone/core-deal/Term';
/**
 * Whom `player` would break an agreement with by agreeing to `term`, such as an ally in a war it makes peace in. The table
 *  tells them so before they put it, or accept it. Nothing else comes of it here: ending the agreement is its own rules' to do.
 */
export declare class TermBreaks extends Rule<
  [term: Term, player: Player],
  Player[]
> {}
export default TermBreaks;
