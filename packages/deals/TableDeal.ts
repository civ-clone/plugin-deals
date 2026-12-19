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
export class TableDeal extends ProposeDeal {
  private _put: Deal | null = null;
  private _putManner: ProposeDealOptions['manner'] | null = null;

  constructor(
    by: Player,
    negotiation: Negotiation,
    options: ProposeDealOptions & { deal?: Deal } = {},
    ruleRegistry?: RuleRegistry
  ) {
    super(options.deal ?? null, by, negotiation, options, ruleRegistry);
  }

  deal(): Deal | null {
    return this._put ?? super.deal();
  }

  manner(): NonNullable<ProposeDealOptions['manner']> {
    return this._putManner ?? super.manner();
  }

  /** Puts `deal` on it, until it is said: after that it can't be changed. */
  put(deal: Deal, manner: ProposeDealOptions['manner'] = 'offer'): void {
    if (this.negotiation().interactions().includes(this)) {
      throw new TypeError('A deal can’t be changed once it has been put.');
    }

    if (deal.by() !== this.by() || !this.isBetween(...deal.players())) {
      throw new TypeError(
        'A player puts a deal of their own, with the player they are meeting.'
      );
    }

    this._put = deal;
    this._putManner = manner;
  }
}

export default TableDeal;
