import Deal from '@civ-clone/core-deal/Deal';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import Player from '@civ-clone/core-player/Player';
import ProposeDeal, {
  ProposeDealOptions,
} from '@civ-clone/core-diplomacy/Negotiation/ProposeDeal';
import { RuleRegistry } from '@civ-clone/core-rule/RuleRegistry';
/**
 * A deal put together on the table. One is offered to a person as a step of their meeting before they have put anything
 *  on it, so it starts with no deal, and is given theirs with `put` as they propose it.
 */
export declare class TableDeal extends ProposeDeal {
  private _put;
  private _putManner;
  constructor(
    by: Player,
    negotiation: Negotiation,
    options?: ProposeDealOptions & {
      deal?: Deal;
    },
    ruleRegistry?: RuleRegistry
  );
  deal(): Deal | null;
  manner(): NonNullable<ProposeDealOptions['manner']>;
  /** Puts `deal` on it, until it is said: after that it can't be changed. */
  put(deal: Deal, manner?: ProposeDealOptions['manner']): void;
}
export default TableDeal;
