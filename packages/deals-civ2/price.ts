import {
  Answer,
  Meeting,
  meetingOf,
  Talks,
} from '@civ-clone/civ2-diplomacy/lib/talks';
import {
  JoinWar,
  OfferPeace,
  ProposeAlliance,
  ShareMaps,
} from '@civ-clone/library-diplomacy/Proposals';
import AdvanceTerm from '@civ-clone/base-deal-term-advance/AdvanceTerm';
import AllianceTerm from '@civ-clone/base-deal-term-alliance/AllianceTerm';
import DemandTribute from '@civ-clone/library-diplomacy/Proposals/DemandTribute';
import Game from '@civ-clone/core-game/Game';
import { IProposal } from '@civ-clone/core-diplomacy/Negotiation/Proposal';
import MapsTerm from '@civ-clone/base-deal-term-maps/MapsTerm';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import PeaceTerm from '@civ-clone/base-deal-term-peace/PeaceTerm';
import Player from '@civ-clone/core-player/Player';
import TableDeal from '@civ-clone/deals/TableDeal';
import Term from '@civ-clone/core-deal/Term';
import UnitTerm from '@civ-clone/base-deal-term-unit/UnitTerm';
import WarTerm from '@civ-clone/base-deal-term-war/WarTerm';
import { proposals } from '@civ-clone/civ2-diplomacy/lib/proposals';
import { raisedIn } from '@civ-clone/deals/table';
import { worthOf } from '@civ-clone/deals/worth';

/**
 * What a computer player would do for something on the table that Civilization II's talks have an answer to:
 *
 * - `no`: it won't at any price;
 * - `yes`: it will for `gold`'s worth, which may be nothing, if the person also fights `against`, where that's a player.
 */
export type Price =
  | { answer: 'no' }
  | { answer: 'yes'; gold: number; against: Player | null };

const NO: Price = { answer: 'no' },
  FREE: Price = { answer: 'yes', gold: 0, against: null };

/**
 * Prices a computer player's side of a deal by asking Civilization II's talks for their answer to the same thing put
 *  on its own from the menu, so that the table is never a way round them. What the talks would ask for first, as the
 *  price of saying yes, is what it costs here.
 */
export const priced = (game: Game, talks: Talks) => {
  const put = proposals(game.rules),
    // A proposal of each kind for each point in a meeting: the talks keep their answer to it, with any chance drawn.
    asked = new WeakMap<
      Negotiation,
      { said: number; spent: number; prices: Map<string | Player, Price> }
    >(),
    priceOf = (meeting: Meeting, answer: Answer): Price => {
      if (!answer.accept) {
        return NO;
      }

      const { computer } = meeting.sides,
        asks = answer.asks.map((ask) => ask()),
        costs = asks
          .filter((ask): ask is DemandTribute => ask instanceof DemandTribute)
          .map((ask) => worthOf(game, ask.deal()!, computer).gains),
        // A war it asks for that it would call it all off without.
        war = asks.find(
          (ask, index): ask is JoinWar =>
            ask instanceof JoinWar && answer.off(index) !== null
        );

      return {
        answer: 'yes',
        // It asks for an advance first, then gold if it can't have that: either will do.
        gold: costs.length === 0 ? 0 : Math.min(...costs),
        against: war?.against() ?? null,
      };
    },
    ask = (
      negotiation: Negotiation,
      meeting: Meeting,
      about: string | Player,
      make: (person: Player) => IProposal
    ): Price => {
      const said = negotiation.interactions().length,
        spent = meeting.patienceBefore,
        kept = asked.get(negotiation),
        last = negotiation.lastInteraction();

      // What it said when it was asked what would do holds for the deal put next, or it could go back on its word.
      if (
        (kept?.said !== said || kept.spent !== spent) &&
        !(
          kept?.said === said - 1 &&
          last instanceof TableDeal &&
          last.by() === meeting.sides.person
        )
      ) {
        asked.set(negotiation, { said, spent, prices: new Map() });
      }

      const { prices } = asked.get(negotiation)!;

      if (!prices.has(about)) {
        prices.set(
          about,
          priceOf(
            meeting,
            talks.answerTo(negotiation, meeting, make(meeting.sides.person))
          )
        );
      }

      return prices.get(about)!;
    };

  /** The computer player's price for `term`, or `null` for one that the talks have no answer of their own to. */
  return (negotiation: Negotiation, term: Term): Price | null => {
    const meeting = meetingOf(negotiation);

    if (meeting === null) {
      return null;
    }

    const { computer } = meeting.sides,
      raised = raisedIn(negotiation, computer);

    // It proposed this treaty itself.
    if (
      term.isTreaty() &&
      raised
        ?.deal()!
        .terms()
        .some((one) => one.constructor === term.constructor)
    ) {
      return FREE;
    }

    if (term instanceof PeaceTerm) {
      return ask(negotiation, meeting, OfferPeace.name, (person) =>
        put.peace(person, negotiation)
      );
    }

    if (term instanceof AllianceTerm) {
      return ask(negotiation, meeting, ProposeAlliance.name, (person) =>
        put.alliance(person, negotiation)
      );
    }

    // It takes no unit it wouldn't take as a gift.
    if (term instanceof UnitTerm && term.to() === computer) {
      return ask(negotiation, meeting, term.unit().id(), (person) =>
        put.gift(term.unit(), person, negotiation)
      );
    }

    if (term.from() !== computer) {
      return null;
    }

    // Its talks trade no advance at all with some.
    if (term instanceof AdvanceTerm) {
      return talks.exchange(meeting, 0, false, meeting.patienceBefore).kind ===
        'refuse'
        ? NO
        : null;
    }

    if (term instanceof WarTerm) {
      return ask(negotiation, meeting, term.against(), (person) =>
        put.war(term.against(), person, negotiation)
      );
    }

    if (term instanceof MapsTerm) {
      return ask(negotiation, meeting, ShareMaps.name, (person) =>
        put.shareMaps(person, negotiation)
      );
    }

    return null;
  };
};

export default priced;
