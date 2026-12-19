import AdvanceTerm from '@civ-clone/base-deal-term-advance/AdvanceTerm';
import CityTerm from '@civ-clone/base-deal-term-city/CityTerm';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import GoldEachTurnTerm from '@civ-clone/base-deal-term-gold-each-turn/GoldEachTurnTerm';
import GoldTerm from '@civ-clone/base-deal-term-gold/GoldTerm';
import JointResearchTerm from '@civ-clone/base-deal-term-joint-research/JointResearchTerm';
import MapsTerm from '@civ-clone/base-deal-term-maps/MapsTerm';
import Term, { TermType } from '@civ-clone/core-deal/Term';
import TermOffered from '@civ-clone/base-diplomacy/Rules/TermOffered';
import Unit from '@civ-clone/core-unit/Unit';
import UnitTerm from '@civ-clone/base-deal-term-unit/UnitTerm';

// What can change hands between two players outside a meeting. What is only said in a rule set's own talks, such as a
//  call to war or to withdraw, is left out: two people can say that, and then do it.
const kinds = [
  AdvanceTerm,
  CityTerm,
  GoldEachTurnTerm,
  GoldTerm,
  JointResearchTerm,
  MapsTerm,
  UnitTerm,
] as unknown as TermType[];

// With others aboard, whose ship it would still be.
const isLaden = (term: Term): boolean =>
  term instanceof UnitTerm &&
  (term.unit() as Unit & { hasCargo?(): boolean }).hasCargo?.() === true;

/**
 * What one person may offer another, beside the peace their rule set has. Whether it can be given is the term's own rules'
 *  to say, as on the table, and a package with a kind of its own adds a rule for it.
 */
export const offeredRules = (): TermOffered[] => [
  new TermOffered(
    'deals:term/offered/traded',
    new Criterion((term: Term): boolean =>
      kinds.some((kind) => term instanceof kind)
    ),
    new Effect((term: Term): boolean => !isLaden(term))
  ),
];

export default offeredRules;
