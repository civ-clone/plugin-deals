import {
  Put,
  PutFailure,
  Row,
  TableData,
  brokenBy,
  offersOf,
  perTurnOf,
  putOf,
  rowOf,
  rowsOf,
  termsPut,
} from './rows';
import {
  mayOffer,
  offersPutTo,
  standingOffer,
} from '@civ-clone/base-diplomacy/lib/offers';
import Deal from '@civ-clone/core-deal/Deal';
import Game from '@civ-clone/core-game/Game';
import Offer from '@civ-clone/base-diplomacy/Offer';
import PeaceTerm from '@civ-clone/base-deal-term-peace/PeaceTerm';
import Player from '@civ-clone/core-player/Player';
import Term from '@civ-clone/core-deal/Term';
import TermOffered from '@civ-clone/base-diplomacy/Rules/TermOffered';
import { checkSide } from '@civ-clone/core-deal/settle';

// Deals between two people, with no talks for the table to be in: one sends an offer, and the other answers it on their own
//  turn (base-diplomacy's `lib/offers`).

/** What is on an offer, as one of its two players is told of it. `ours`: whether they sent it. */
export type OfferedTold = { ours: boolean; rows: Row[] };

// The answers to an offer, as the table's window gives them.
export const ACCEPT = 'accept',
  DECLINE = 'decline';

const dependenciesOf = (game: Game) => ({
    interactionRegistry: game.interactions,
    ruleRegistry: game.rules,
  }),
  // The one who is called that, if `player` may send them an offer.
  otherNamed = (
    game: Game,
    player: Player,
    civilization: unknown
  ): Player | null =>
    game.players
      .entries()
      .find(
        (other) =>
          other !== player &&
          other.civilization()?.constructor.name === civilization &&
          mayOffer(dependenciesOf(game), player, other)
      ) ?? null,
  // Theirs, waiting on the player's answer.
  theirsTo = (game: Game, player: Player, other: Player): Offer | null =>
    offersPutTo(dependenciesOf(game), player).find(
      (offer) => offer.by() === other
    ) ?? null,
  asOffer = (game: Game, deal: Deal): Offer =>
    new Offer(deal, game.rules, game.turn),
  // Whether `term` can be on an offer that `player` sends, whoever gives it, which says nothing of what either has.
  mayBeOn = (
    game: Game,
    player: Player,
    other: Player,
    term: Term
  ): boolean => {
    const deal = new Deal(player, other, term),
      answers = game.rules.process(
        TermOffered,
        term,
        deal,
        asOffer(game, deal)
      );

    return answers.length > 0 && answers.every((answer) => answer);
  },
  couldPut = (game: Game, player: Player, other: Player) =>
    offersOf(game, player, other, {
      mayAsk: (term) => mayBeOn(game, player, other, term),
      putAs: (deal) => asOffer(game, deal),
      standing: theirsTo(game, player, other)?.deal() ?? null,
    });

/**
 * What `player`'s page is told of the table with the person called `civilization`, or `null` if they can't be sent an
 *  offer. With the id of an offer of theirs that's waiting on the player's answer, `answering`, it starts with that, and
 *  otherwise with what the player has sent them. There's none for an offer that no longer waits.
 *
 * It says nothing of how much gold the other has without an embassy. Which advances each has that the other lacks is there to
 *  see, as in talks, and a city that isn't there to give is one they haven't seen.
 */
export const tableBetween = (
  game: Game,
  player: Player,
  civilization: unknown,
  answering: unknown = null
): TableData | null => {
  const other = otherNamed(game, player, civilization);

  if (other === null) {
    return null;
  }

  const waiting = theirsTo(game, player, other);

  if (answering !== null && waiting?.id() !== answering) {
    return null;
  }

  const offers = couldPut(game, player, other),
    rows = [...offers.values()].map(({ row }) => row),
    theirs = answering === null ? null : waiting,
    ours = standingOffer(dependenciesOf(game), player, other),
    put = (offer: Offer | null): Put[] =>
      offer === null ? [] : putOf(offer.deal(), player, offers);

  return {
    own: rows.filter(({ from }) => from === 'own'),
    other: rows.filter(({ from }) => from === 'other'),
    both: rows.filter(({ from }) => from === 'both'),
    start: put(theirs ?? ours),
    standing:
      theirs === null
        ? null
        : { put: put(theirs), accept: ACCEPT, decline: DECLINE },
    perTurn: perTurnOf(game, player, other),
    others: [],
  };
};

const dealFrom = (
  game: Game,
  player: Player,
  other: Player,
  put: unknown
): Deal | PutFailure => {
  if (!Array.isArray(put)) {
    return { failure: 'gone', id: null };
  }

  const terms = termsPut(couldPut(game, player, other), put);

  if ('failure' in terms) {
    return terms;
  }

  // What was on their offer is there to keep, but may only be for them to send: it could never be agreed to on this one.
  const unfit = terms.find(
    (term) => term.from() === other && !mayBeOn(game, player, other, term)
  );

  return unfit === undefined
    ? new Deal(player, other, ...terms)
    : { failure: 'unavailable', id: rowOf(unfit, player).id };
};

/** The deal `player` is offering `other`, or `null` if what their page sent isn't one. */
export const dealPut = (
  game: Game,
  player: Player,
  other: Player,
  put: unknown
): Deal | null => {
  const deal = dealFrom(game, player, other, put);

  return deal instanceof Deal ? deal : null;
};

/**
 * Why `player` couldn't send or accept `put`, or `null` if they could, as far as they may know: that the other player can't
 *  give something isn't said. `accepting` is the id of the offer of theirs that it is, unchanged, which may have lapsed.
 */
export const failureOf = (
  game: Game,
  player: Player,
  civilization: unknown,
  put: unknown,
  accepting: unknown = null
): PutFailure | null => {
  const other = otherNamed(game, player, civilization);

  if (other === null) {
    return { failure: 'gone', id: null };
  }

  const theirs = accepting === null ? null : theirsTo(game, player, other);

  if (accepting !== null && theirs?.id() !== accepting) {
    return { failure: 'lapsed', id: null };
  }

  const deal = theirs?.deal() ?? dealFrom(game, player, other, put);

  if (!(deal instanceof Deal)) {
    return deal;
  }

  const failure = checkSide(
    deal,
    player,
    game.rules,
    theirs ?? asOffer(game, deal)
  );

  return failure === null
    ? null
    : {
        failure: failure.reason,
        id: failure.term === null ? null : rowOf(failure.term, player).id,
      };
};

/**
 * What `player` is told is on `offer`, or `null` for peace alone, which needs no table: unless it would break an agreement
 *  of theirs, which the table warns them of before they accept.
 */
export const toldOf = (
  game: Game,
  offer: Offer,
  player: Player
): OfferedTold | null => {
  const terms = offer.deal().terms();

  return terms.every((term) => term instanceof PeaceTerm) &&
    brokenBy(game, terms, player).length === 0
    ? null
    : { ours: offer.by() === player, rows: rowsOf(offer.deal(), player) };
};
