import { countersigned } from './countersigned';
import { DealFailureReason, checkDeal } from '@civ-clone/core-deal/settle';
import { aboutOf, amountOf, withAmount } from './amounts';
import Accept from '@civ-clone/core-diplomacy/Proposal/Accept';
import DataObject from '@civ-clone/core-data-object/DataObject';
import Deal from '@civ-clone/core-deal/Deal';
import City from '@civ-clone/core-city/City';
import CityTerm from '@civ-clone/base-deal-term-city/CityTerm';
import Decline from '@civ-clone/core-diplomacy/Proposal/Decline';
import Game from '@civ-clone/core-game/Game';
import { IAction } from '@civ-clone/core-diplomacy/Negotiation/Action';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import OpenTerm from '@civ-clone/core-deal/OpenTerm';
import Player from '@civ-clone/core-player/Player';
import ProposeDeal from '@civ-clone/core-diplomacy/Negotiation/ProposeDeal';
import Resolution from '@civ-clone/core-diplomacy/Proposal/Resolution';
import TableDeal from './TableDeal';
import Term from '@civ-clone/core-deal/Term';
import TermAsked from './Rules/TermAsked';
import TermBreaks from './Rules/TermBreaks';
import Terminate from '@civ-clone/core-diplomacy/Negotiation/Terminate';
import Unit from '@civ-clone/core-unit/Unit';
import { blankIn, ownFailure, replyWith, sameIn } from './reply';
import { choicesOf } from '@civ-clone/core-deal/terms';
import { goldPerTurn } from './gold';
import { kindsIn } from './kinds';
import { worthOf } from './worth';
import { knowsOf } from './knows';
import { Would, wouldGive, wouldTake } from './table';

/** A step the player may take, by the id their page answers with. */
export type Choice = { id: string; step: IAction };

/** Something on a deal, or that could be: plain data, for a page to word. */
export type Row = {
  // The same for the same thing whenever it's asked, so a page can put one it was given before.
  id: string;
  kind: string;
  from: 'both' | 'other' | 'own';
  // What it is, by the term's own keys: `{ advance: 'Bronze' }`, all by class name. A city is by its name, with its
  //  founder's civilization, whose list of names that is on, as `cityFounder`.
  about: { [key: string]: string };
  // How much, where it's an amount.
  amount: number | null;
};

/** One that can be put: with the most there is, where it's an amount and the player knows, and the size of a city of theirs or, with an embassy, the other's. */
export type RowOffered = Row & {
  most: number | null;
  size?: number;
  // Whom the player would break an agreement with by it, by civilization, where there's anybody (`TermBreaks`).
  breaks?: string[];
};

/** What is put: rows by their ids, with how much of those that are amounts. */
export type Put = { id: string; amount?: number };

export type TableData = {
  own: RowOffered[];
  other: RowOffered[];
  both: RowOffered[];
  // What the table starts with on it.
  start: Put[];
  // A deal of the other player's that this one would be in place of, if there is one, and the answers to it.
  standing: {
    put: Put[];
    accept: string | null;
    decline: string | null;
  } | null;
  // What else could be said that no deal on the table would come to.
  others: string[];
  // The gold each gains a turn, as their treasury counts it (`goldPerTurn`): the other's only with an embassy.
  perTurn: { own: number; other: number | null };
};

export type PutFailure = {
  failure: DealFailureReason | 'empty' | 'gone' | 'lapsed';
  // The row it's about.
  id: string | null;
};

/**
 * What the other player says when asked what would make a deal work: it would do as it is, that they would want something for
 *  it that they only name once it's put, what to put in its place, that
 *  nothing the player has would make up the difference, or that they won't, with the rows that are in the way. Asked what
 *  they would give for what only the player gives, it may be that they'd take it, for `nothing`.
 */
export type WouldReply =
  | { would: 'agreed' }
  | { would: 'asks' }
  | { would: 'instead'; put: Put[] }
  | { would: 'never'; ids: string[] }
  | { would: 'nothing' }
  | { would: 'short' };

// The most gold that can be put, so that no sum of it goes wrong.
const MOST = 1e6;

export const nameOf = (value: unknown): string =>
    typeof value === 'function'
      ? value.name
      : value instanceof Player
      ? value.civilization().constructor.name
      : value instanceof Unit
      ? value.sourceClass().name
      : value instanceof City
      ? value.name()
      : String(value),
  // Which one of its kind it is, where there's more than one that reads the same.
  keyOf = (value: unknown): string =>
    typeof value === 'function'
      ? value.name
      : (value as { id?: () => string } | null)?.id?.() ?? String(value);

const sizeOf = (game: Game, city: City): number =>
  game.cityGrowth.getBy('city', city)[0]?.size() ?? 1;

/** Whom `player` would break an agreement with by any of `terms`, each once. */
export const brokenBy = (
  game: Game,
  terms: Term[],
  player: Player
): Player[] => [
  ...new Set(
    terms.flatMap((term) => game.rules.process(TermBreaks, term, player).flat())
  ),
];

const breaksOf = (
  game: Game,
  terms: Term[],
  player: Player
): Pick<RowOffered, 'breaks'> => {
  const names = brokenBy(game, terms, player).map(nameOf);

  return names.length === 0 ? {} : { breaks: names };
};

/** What `player`'s table says each gains a turn: `other`'s only with an embassy, as with their gold. */
export const perTurnOf = (
  game: Game,
  player: Player,
  other: Player
): TableData['perTurn'] => ({
  own: goldPerTurn(game, player),
  other: knowsOf(game, player, other) ? goldPerTurn(game, other) : null,
});

/** `term` as `player` is told of it. */
export const rowOf = (term: Term, player: Player): Row => {
  const from = term.isTreaty()
      ? 'both'
      : term.from() === player
      ? 'own'
      : 'other',
    about = aboutOf(term);

  return {
    id: [
      term.constructor.name,
      from,
      ...about.map(([, value]) => keyOf(value)),
    ].join(':'),
    kind: term.constructor.name,
    from,
    about: Object.fromEntries(
      about.flatMap(([key, value]) => [
        [key, nameOf(value)],
        ...(value instanceof City
          ? [[`${key}Founder`, nameOf(value.originalPlayer())]]
          : []),
      ])
    ),
    amount: amountOf(term),
  };
};

/** `terms` as `player` is told of them: a treaty once, and nothing for what's still to be picked. */
export const rowsOfTerms = (terms: Term[], player: Player): Row[] =>
  terms
    .filter(
      (term) =>
        !(term instanceof OpenTerm) &&
        (!term.isTreaty() || term.from() === player)
    )
    .map((term) => rowOf(term, player));

/** What is on `deal` as `player` is told of it. */
export const rowsOf = (deal: Deal, player: Player): Row[] =>
  rowsOfTerms(deal.terms(), player);

/** Something that could be put, and the terms it is: a treaty is two. */
export type CouldPut = { row: RowOffered; terms: Term[] };

/**
 * Everything `player` could put to `other`, by its row's id. Of the other player's, only what the rules say may be asked
 *  for (`TermAsked`). `putAs` is what a deal is put as, for the rules, and `standing` a deal of the other player's, anything on
 *  which can be put back to them. `mayAsk` leaves out what could never be given to what it's put as, whoever has it.
 */
export const offersOf = (
  game: Game,
  player: Player,
  other: Player,
  {
    mayAsk = () => true,
    putAs,
    standing,
  }: {
    mayAsk?: (term: Term) => boolean;
    putAs: (deal: Deal) => DataObject;
    standing: Deal | null;
  }
): Map<string, CouldPut> => {
  const offers = new Map<string, CouldPut>(),
    add = (terms: Term[], most: number | null): void => {
      const row = rowOf(terms[0], player);

      if (!offers.has(row.id)) {
        offers.set(row.id, {
          row: {
            ...row,
            most,
            // What they can see of the other's cities is only ever how they were, unless they have an embassy.
            ...(terms[0] instanceof CityTerm &&
            (terms[0].from() === player || knowsOf(game, player, other))
              ? { size: sizeOf(game, terms[0].city()) }
              : {}),
            ...breaksOf(game, terms, player),
          },
          terms,
        });
      }
    },
    // Why `term` can't be given, whatever else is on the deal. What only the rest of it decides, such as gold each turn
    //  between two at war, who may end it in the same deal, is for when it's put.
    reason = (term: Term): string | null => {
      const deal = new Deal(
          player,
          other,
          ...(term.isTreaty() ? [term, countersigned(term)] : [term])
        ),
        failure = checkDeal(deal, game.rules, putAs(deal));

      return failure === null || failure.term === null ? null : failure.reason;
    };

  kindsIn(game).forEach((kind) => {
    choicesOf(player, other, kind, game.rules)
      .filter((term) => reason(term) === null)
      .forEach((term) =>
        add(
          term.isTreaty() ? [term, countersigned(term)] : [term],
          amountOf(term)
        )
      );
    game.rules
      .process(TermAsked, other, player, kind)
      .flat()
      // A treaty is there already, from the player's own side. That the other can't give something isn't said: they
      //  refuse it.
      .filter(({ term }) => !term.isTreaty() && mayAsk(term))
      .forEach(({ term, most }) => add([term], most));
  });

  // What they have put themselves can be put back to them.
  standing
    ?.terms()
    .filter((term) => !(term instanceof OpenTerm) && !term.isTreaty())
    .forEach((term) => add([term], null));

  return offers;
};

/** `deal` as what a page puts, for whatever of it could be put. */
export const putOf = (
  deal: Deal,
  player: Player,
  offers: Map<string, CouldPut>
): Put[] =>
  rowsOf(deal, player)
    .filter(({ id }) => offers.has(id))
    .map(({ id, amount }) => (amount === null ? { id } : { id, amount }));

/**
 * What the table starts with for `deal`, which was put to `player`: all of it that can be put. An open term, such as each
 *  side's advance in an exchange of knowledge, is put as whichever of what could fill it its receiver would most want, which
 *  the player can change. One that can be left empty, as help that needn't be given, is.
 */
export const startOf = (
  game: Game,
  deal: Deal,
  player: Player,
  offers: Map<string, CouldPut>
): Put[] => {
  const closed = putOf(deal, player, offers),
    taken = new Set(closed.map(({ id }) => id)),
    picked = deal
      .terms()
      .filter(
        (term): term is OpenTerm => term instanceof OpenTerm && !term.optional()
      )
      .flatMap((open): Put[] => {
        const from = open.from() === player ? 'own' : 'other',
          worth = ({ terms }: CouldPut): number =>
            worthOf(game, new Deal(open.from(), open.to(), ...terms), open.to())
              .gains,
          [best] = [...offers.values()]
            .filter(
              ({ row, terms }) =>
                row.from === from &&
                terms.length === 1 &&
                open.kinds().some((kind) => terms[0] instanceof kind) &&
                !taken.has(row.id)
            )
            .sort((a, b) => worth(b) - worth(a));

        if (best === undefined) {
          return [];
        }

        taken.add(best.row.id);

        return [
          best.row.amount === null
            ? { id: best.row.id }
            : { id: best.row.id, amount: best.row.amount },
        ];
      });

  return [...closed, ...picked];
};

const dealOf = (step: IAction): Deal | null => {
    const proposal = step instanceof Resolution ? step.proposal() : step;

    return proposal instanceof ProposeDeal ? proposal.deal() : null;
  },
  isClosed = (deal: Deal | null): deal is Deal =>
    deal !== null && !deal.terms().some((term) => term instanceof OpenTerm),
  // The deal of the other player's that the steps answer.
  standingIn = (steps: IAction[]): ProposeDeal | null => {
    const answer = steps.find(
      (step): step is Resolution =>
        step instanceof Resolution && step.proposal() instanceof ProposeDeal
    );

    return (answer?.proposal() as ProposeDeal | undefined) ?? null;
  },
  // The table the player's steps have, if they have one: theirs, and not put yet.
  openIn = (
    choices: Choice[],
    player: Player
  ): {
    blank: TableDeal;
    negotiation: Negotiation;
    other: Player;
    steps: IAction[];
  } | null => {
    const steps = choices.map(({ step }) => step),
      blank = blankIn(steps);

    if (blank === null || blank.by() !== player) {
      return null;
    }

    const negotiation = blank.negotiation() as Negotiation,
      other = negotiation.players().find((one) => one !== player);

    return other === undefined || negotiation.terminated()
      ? null
      : { blank, negotiation, other, steps };
  };

/**
 * What `player`'s page is told of the table, at a step with these `choices`, or `null` if there is none to open. It says
 *  nothing of how much gold the other player has without an embassy. Which advances each has that the other lacks is there
 *  for all to see, as in a rule set's own talks.
 */
export const tableOf = (
  game: Game,
  player: Player,
  choices: Choice[]
): TableData | null => {
  const open = openIn(choices, player);

  if (open === null) {
    return null;
  }

  const { blank, negotiation, other, steps } = open,
    proposal = standingIn(steps),
    standing = proposal?.deal() ?? null,
    offers = offersOf(game, player, other, { putAs: () => blank, standing }),
    rows = [...offers.values()].map(({ row }) => row),
    idOf = (matches: (step: IAction) => boolean): string | null =>
      choices.find(({ step }) => matches(step))?.id ?? null,
    // The last deal the player put, if it was refused.
    refused = [...negotiation.interactions()]
      .reverse()
      .find(
        (action): action is TableDeal =>
          action instanceof TableDeal && action.by() === player
      ),
    said = negotiation.interactions(),
    // Unless one has been agreed to since, which is an end of it.
    wasRefused =
      refused !== undefined &&
      said.some(
        (action) => action instanceof Decline && action.proposal() === refused
      ) &&
      !said
        .slice(said.indexOf(refused))
        .some(
          (action) =>
            action instanceof Accept && action.proposal() instanceof TableDeal
        ),
    // Whichever was put last, so that a deal refused is there to be changed.
    start =
      wasRefused &&
      (!isClosed(standing) ||
        said.indexOf(refused as any) > said.indexOf(proposal as any))
        ? refused.deal()
        : standing,
    isOnTable = (deal: Deal | null): boolean =>
      isClosed(deal) &&
      deal.terms().every((term) => offers.has(rowOf(term, player).id));

  return {
    own: rows.filter(({ from }) => from === 'own'),
    other: rows.filter(({ from }) => from === 'other'),
    both: rows.filter(({ from }) => from === 'both'),
    start: start === null ? [] : startOf(game, start, player, offers),
    standing:
      proposal === null
        ? null
        : {
            put: isClosed(standing) ? putOf(standing, player, offers) : [],
            accept: idOf((step) => step instanceof Accept),
            decline: idOf((step) => step instanceof Decline),
          },
    others: choices
      .filter(
        ({ step }) =>
          step !== blank &&
          !(step instanceof Resolution) &&
          !(step instanceof Terminate) &&
          // A demand is a threat, which asking for the same on the table isn't.
          ((step as ProposeDeal).manner?.() === 'demand' ||
            !isOnTable(dealOf(step)))
      )
      .map(({ id }) => id),
    perTurn: perTurnOf(game, player, other),
  };
};

/**
 * The terms `put` is, out of what could be put, or why it isn't any. What a page sends is only ever taken as ids of what it
 *  could put, and whole amounts.
 */
export const termsPut = (
  offers: Map<string, CouldPut>,
  put: unknown[]
): PutFailure | Term[] => {
  if (put.length === 0) {
    return { failure: 'empty', id: null };
  }

  const terms: Term[] = [],
    seen = new Set<string>();

  for (const entry of put as Put[]) {
    const id = typeof entry?.id === 'string' ? entry.id : '',
      offer = offers.get(id);

    if (offer === undefined) {
      return { failure: 'gone', id };
    }

    if (seen.has(id)) {
      return { failure: 'repeated', id };
    }

    seen.add(id);

    if (offer.row.amount === null) {
      terms.push(...offer.terms);

      continue;
    }

    const { amount } = entry,
      [term] = offer.terms;

    if (!Number.isInteger(amount) || amount! < 1 || amount! > MOST) {
      return { failure: 'invalid', id };
    }

    terms.push(withAmount(term, amount!));
  }

  return terms;
};

/**
 * Puts `put` on the table, at a step with these `choices`: the id of the choice to answer with, or why it can't be, as far
 *  as `player` may know.
 */
export const putOn = (
  game: Game,
  player: Player,
  choices: Choice[],
  put: unknown
): PutFailure | { answer: string } => {
  const open = openIn(choices, player);

  if (open === null || !Array.isArray(put)) {
    return { failure: 'gone', id: null };
  }

  const { blank, other, steps } = open,
    terms = termsPut(
      offersOf(game, player, other, {
        putAs: () => blank,
        standing: standingIn(steps)?.deal() ?? null,
      }),
      put
    );

  if ('failure' in terms) {
    return terms;
  }

  const reply = replyWith(new Deal(player, other, ...terms), steps, game.rules);

  if ('reason' in reply) {
    return {
      failure: reply.reason,
      id: reply.term === null ? null : rowOf(reply.term, player).id,
    };
  }

  const answer = choices.find(({ step }) => step === reply);

  return answer === undefined
    ? { failure: 'gone', id: null }
    : { answer: answer.id };
};

/**
 * What the other player would make of `put`, at a step with these `choices`, without its being said in the talks, or why it
 *  can't be put, as far as `player` may know. What it would take instead is only told where putting just that would be
 *  agreed to.
 *
 * Where only the player gives anything, they are asking what they would get for it.
 */
export const askedOn = (
  game: Game,
  player: Player,
  choices: Choice[],
  put: unknown
): PutFailure | WouldReply => {
  const open = openIn(choices, player);

  if (open === null || !Array.isArray(put)) {
    return { failure: 'gone', id: null };
  }

  const { blank, negotiation, other, steps } = open,
    offers = offersOf(game, player, other, {
      putAs: () => blank,
      standing: standingIn(steps)?.deal() ?? null,
    }),
    terms = termsPut(offers, put);

  if ('failure' in terms) {
    return terms;
  }

  const deal = new Deal(player, other, ...terms),
    failure = ownFailure(deal, blank, game.rules);

  if (failure !== null) {
    return {
      failure: failure.reason,
      id: failure.term === null ? null : rowOf(failure.term, player).id,
    };
  }

  // As putting it would go: to the rule set's own talks, where it comes to the same as something on their menu.
  const askAbout = (asked: Deal): Would | null =>
      wouldTake(game, negotiation, asked, blank, sameIn(asked, steps)),
    // `made` as the player would put it, or `null` where it isn't all theirs to put, or wouldn't do put by them.
    putInstead = (made: Deal): Put[] | null => {
      const instead = putOf(made, player, offers),
        terms = termsPut(offers, instead);

      return 'failure' in terms ||
        terms.length !== made.terms().length ||
        askAbout(new Deal(player, other, ...terms))?.would !== 'agreed'
        ? null
        : instead;
    },
    isGiving = deal
      .terms()
      .every((term) => !term.isTreaty() && term.from() === player),
    would = askAbout(deal);

  // Short of it, they may only have promised more than they have.
  if (isGiving && (would?.would === 'agreed' || would?.would === 'short')) {
    const given = wouldGive(game, negotiation, deal, sameIn(deal, steps));

    if (given === null) {
      return would;
    }

    const instead = given.would === 'instead' ? putInstead(given.deal) : null;

    return instead === null
      ? would.would === 'agreed'
        ? { would: 'nothing' }
        : would
      : { would: 'instead', put: instead };
  }

  if (would === null) {
    return { failure: 'gone', id: null };
  }

  if (would.would === 'never') {
    return {
      would: 'never',
      ids: would.terms
        .map((term) => rowOf(term, player).id)
        .filter((id) => offers.has(id)),
    };
  }

  if (would.would !== 'instead') {
    return would;
  }

  const instead = putInstead(would.deal);

  return instead === null
    ? { would: 'never', ids: [] }
    : { would: 'instead', put: instead };
};
