import { countersigned } from './countersigned';
import { Refusal } from './Rules/DealRefused';
import { judge } from './judge';
import { marginWith, otherOn, termWorth, trustIn } from './worth';
import AdvanceTerm from '@civ-clone/base-deal-term-advance/AdvanceTerm';
import Deal from '@civ-clone/core-deal/Deal';
import Game from '@civ-clone/core-game/Game';
import GoldEachTurnTerm from '@civ-clone/base-deal-term-gold-each-turn/GoldEachTurnTerm';
import JointResearchTerm from '@civ-clone/base-deal-term-joint-research/JointResearchTerm';
import MapsTerm from '@civ-clone/base-deal-term-maps/MapsTerm';
import GoldTerm from '@civ-clone/base-deal-term-gold/GoldTerm';
import Player from '@civ-clone/core-player/Player';
import Term from '@civ-clone/core-deal/Term';
import { amountOf, withAmount } from './amounts';
import { checkDeal } from '@civ-clone/core-deal/settle';
import { choicesOf } from '@civ-clone/core-deal/terms';

/** What a price is rounded up to, where whoever pays it has that much. */
export const ROUNDED_TO = 5;

/** How many things may be asked for at once to make up for what gold can't. */
export const PUT_TOGETHER = 4;

/** Asked for more things than this, they don't look at going without each in turn until the dearest are off it. */
const LOOKED_AT = 8;

/** What `refusals` want added before there's anything to talk about. A treaty is put by both. */
export const wantedBy = (refusals: Refusal[]): Term[] =>
  refusals.flatMap(({ wants }) =>
    wants === undefined
      ? []
      : wants.isTreaty()
      ? [wants, countersigned(wants)]
      : [wants]
  );

const half = (amount: number): number => Math.floor(amount / 2);

const roundedUp = (amount: number): number =>
  Math.ceil(amount / ROUNDED_TO) * ROUNDED_TO;

/** `terms` with no gold but the difference, where both pay some. */
const netted = (terms: Term[], player: Player, other: Player): Term[] => {
  const gold = terms.filter(
      (term): term is GoldTerm => term instanceof GoldTerm
    ),
    paid = gold.reduce(
      (total, term) =>
        total + (term.from() === player ? term.amount() : 0 - term.amount()),
      0
    );

  return gold.every((term) => term.from() === gold[0].from())
    ? terms
    : [
        ...terms.filter((term) => !(term instanceof GoldTerm)),
        ...(paid > 0
          ? [new GoldTerm(player, other, paid)]
          : paid < 0
          ? [new GoldTerm(other, player, 0 - paid)]
          : []),
      ];
};

/**
 * The deal `player` would take in place of `deal`, which they won't as it is, or `null` if they have none to offer. What
 *  they won't agree to at any price comes off it, and what they won't agree without goes on. Then what they are short of
 *  is made up by what suits them least badly to ask for: as much from the other in research together, giving less gold, then more gold each turn where that was
 *  offered, then more gold, then an advance.
 *
 * It is always something the other player might say yes to: it gives them something, and it can be made as it stands.
 *  `least` is as for `judge`, and then it may give them nothing: what it stands in for didn't either.
 *
 * `further` is for one that a person is waiting on: where none of that is enough it puts several things together, and then
 *  gives less of what they asked for. Computer players looking for deals with each other don't go so far.
 */
export const counterTo = (
  game: Game,
  deal: Deal,
  player: Player,
  least: number = 0,
  further: boolean = false,
  // What they have already said they want on it.
  before: Term[] = [],
  // What the other's offer counts for (`TradeRate`).
  rate: number = 1
): Deal | null => {
  const other = otherOn(deal, player),
    first = judge(game, deal, player, least, rate);

  if (first.answer === 'agreed') {
    return null;
  }

  const refusals = first.answer === 'refused' ? first.refusals : [],
    wanted = wantedBy(refusals),
    unwanted = refusals
      .filter(
        ({ atMost, wants }) => wants === undefined && atMost === undefined
      )
      .map(({ term }) => term),
    lowered = new Map(
      refusals.flatMap(({ atMost, term }): [Term, Term][] =>
        atMost === undefined || term === null ? [] : [[term, atMost]]
      )
    ),
    // No more is put into research by one than by the other, where it was that much only to match them.
    together = [...lowered.values()].find(
      (term): term is JointResearchTerm => term instanceof JointResearchTerm
    ),
    matched = (term: Term): Term =>
      lowered.get(term) ??
      (together !== undefined &&
      term instanceof JointResearchTerm &&
      term.amount() > together.amount()
        ? new JointResearchTerm(term.from(), term.to(), together.amount())
        : term);

  if (
    unwanted.includes(null) ||
    // What they want on it is something they won't agree to either, so there's nothing that would do.
    unwanted.some((one) =>
      before.some(
        (term) =>
          term === one ||
          (one!.isTreaty() && term.constructor === one!.constructor)
      )
    )
  ) {
    return null;
  }

  const terms = [...deal.terms(), ...wanted]
      .filter(
        (term) =>
          !unwanted.some(
            (one) =>
              one === term ||
              // A treaty is on both lists, so both come off.
              (one!.isTreaty() && term.constructor === one!.constructor)
          )
      )
      .map(matched),
    // Nobody is asked for something for nothing, unless `player` had asked for it already.
    isFair = (made: Term[]): boolean =>
      least > 0 || made.some((term) => term.from() === player),
    // Put by `player`, so what they give comes first.
    make = (...made: Term[]): Deal => new Deal(player, other, ...made),
    // `made` as they would put it, or `null` where they wouldn't. Gold goes one way: both paying is the difference.
    offer = (made: Term[]): Deal | null => {
      const put = make(...netted(made, player, other));

      return isFair(put.terms()) &&
        judge(game, put, player, least, rate).answer === 'agreed' &&
        checkDeal(put, game.rules) === null
        ? put
        : null;
    };

  if (!isFair(terms)) {
    return null;
  }

  if (refusals.length > 0) {
    const left = offer(terms);

    if (left !== null) {
      return left;
    }
  }

  const made = judge(game, make(...terms), player, least, rate);

  // There was more they won't agree to, each of which comes off, or down, in turn, or more that they want for it.
  if (made.answer === 'refused' && refusals.length > 0) {
    return counterTo(
      game,
      make(...terms),
      player,
      least,
      further,
      [...before, ...wanted],
      rate
    );
  }

  if (made.answer !== 'short') {
    return null;
  }

  const { by } = made,
    without = (...taken: (Term | undefined)[]): Term[] =>
      terms.filter((term) => !taken.includes(term)),
    goldFrom = (from: Player): GoldTerm | undefined =>
      terms.find(
        (term): term is GoldTerm =>
          term instanceof GoldTerm && term.from() === from
      ),
    most = (
      kind: typeof GoldEachTurnTerm | typeof GoldTerm | typeof JointResearchTerm
    ): number => {
      const [all] = choicesOf(other, player, kind, game.rules) as (
        | GoldEachTurnTerm
        | GoldTerm
        | JointResearchTerm
      )[];

      return all?.amount() ?? 0;
    },
    // Each worked out only if the one before won't do.
    ways: (() => Term[] | null)[] = [
      // Research together is for both to put into.
      () => {
        const asked = terms.find(
            (term): term is JointResearchTerm =>
              term instanceof JointResearchTerm && term.from() === player
          ),
          amount = Math.min(asked?.amount() ?? 0, most(JointResearchTerm));

        return amount > 0 &&
          !terms.some(
            (term) => term instanceof JointResearchTerm && term.from() === other
          )
          ? [...terms, new JointResearchTerm(other, player, amount)]
          : null;
      },
      () => {
        const given = goldFrom(player);

        if (given === undefined || terms.length === 1) {
          return null;
        }

        // What isn't given needs no margin on it either.
        const less = by / ((1 + marginWith(game, player, other)) / rate),
          left = Math.floor((given.amount() - less) / ROUNDED_TO) * ROUNDED_TO;

        return left > 0
          ? [...without(given), new GoldTerm(player, other, left)]
          : null;
      },
      () => {
        const put = terms.find(
            (term): term is GoldEachTurnTerm =>
              term instanceof GoldEachTurnTerm && term.from() === other
          ),
          [each] = [new GoldEachTurnTerm(other, player, 1)].map((term) =>
            termWorth(game, term, player)
          );

        // Only where they offered to pay so: anyone with the gold behind a promise (`backingOf`) has it to pay now. And
        //  nothing is owed by someone never trusted to pay.
        if (
          put === undefined ||
          trustIn(game, player, other) === 0 ||
          !(each > 0)
        ) {
          return null;
        }

        const amount = put.amount() + Math.ceil(by / each),
          // What they have now is the most they may promise, and it would leave them nothing for anything else.
          limit = Math.floor(
            (most(GoldEachTurnTerm) - (goldFrom(other)?.amount() ?? 0)) / 2
          );

        return amount <= limit
          ? [...without(put), new GoldEachTurnTerm(other, player, amount)]
          : null;
      },
      // Gold now in place of gold each turn, which can't pay for what they would hand over now.
      () => {
        const promised = terms.filter(
            (term) => term instanceof GoldEachTurnTerm && term.from() === other
          ),
          left = without(...promised);

        if (
          promised.length === 0 ||
          left.some((term) => term.from() === player && term.runs())
        ) {
          return null;
        }

        const unpaid = judge(game, make(...left), player, least, rate),
          put = goldFrom(other),
          limit = most(GoldTerm);

        if (unpaid.answer !== 'short') {
          return left;
        }

        const exact = Math.ceil((put?.amount() ?? 0) + unpaid.by);

        return exact <= limit
          ? [
              ...left.filter((term) => term !== put),
              new GoldTerm(other, player, Math.min(roundedUp(exact), limit)),
            ]
          : null;
      },
      () => {
        const put = goldFrom(other),
          exact = Math.ceil((put?.amount() ?? 0) + by),
          limit = most(GoldTerm);

        return exact <= limit
          ? [
              ...without(put),
              new GoldTerm(other, player, Math.min(roundedUp(exact), limit)),
            ]
          : null;
      },
      () => {
        const [cheapest] = choicesOf(other, player, AdvanceTerm, game.rules)
          .filter((choice) => !terms.some((term) => term.isSameAs(choice)))
          .map((term): [Term, number] => [
            term,
            termWorth(game, term, player, make(...terms, term)),
          ])
          .filter(([, worth]) => worth >= by)
          .sort(([, a], [, b]) => a - b);

        return cheapest === undefined ? null : [...terms, cheapest[0]];
      },
    ];

  for (const way of ways) {
    const tried = way(),
      offered = tried === null ? null : offer(tried);

    if (offered !== null) {
      return offered;
    }
  }

  if (!further) {
    return null;
  }

  const given = terms.filter(
      (term) => term.from() === player && !term.isTreaty()
    ),
    [each] = [new GoldEachTurnTerm(other, player, 1)].map((term) =>
      termWorth(game, term, player)
    );

  // What is given each turn can be paid for each turn, though they hadn't thought of it.
  if (
    given.every((term) => term.runs()) &&
    !terms.some(
      (term) => term instanceof GoldEachTurnTerm && term.from() === other
    ) &&
    trustIn(game, player, other) > 0 &&
    each > 0
  ) {
    const amount = Math.ceil(by / each),
      paid =
        amount <= Math.floor(most(GoldEachTurnTerm) / 2)
          ? offer([...terms, new GoldEachTurnTerm(other, player, amount)])
          : null;

    if (paid !== null) {
      return paid;
    }
  }

  // All their gold alone isn't enough, nor any one advance: several things, with gold for what is left.
  const added: Term[] = [];
  let short = by;

  while (added.length < PUT_TOGETHER) {
    const left = [AdvanceTerm, MapsTerm]
        .flatMap((kind) => choicesOf(other, player, kind, game.rules))
        .filter(
          (choice) =>
            ![...terms, ...added].some((term) => term.isSameAs(choice))
        )
        .map((term): [Term, number] => [
          term,
          termWorth(game, term, player, make(...terms, ...added, term)),
        ])
        .filter(([, worth]) => worth > 0)
        .sort(([, a], [, b]) => a - b),
      next = left.find(([, worth]) => worth >= short) ?? left[left.length - 1];

    if (next === undefined) {
      break;
    }

    added.push(next[0]);

    const now = [...terms, ...added],
      answer = judge(game, make(...now), player, least, rate);

    if (answer.answer === 'agreed') {
      const enough = offer(now);

      if (enough !== null) {
        return enough;
      }
    }

    if (answer.answer !== 'short') {
      break;
    }

    short = answer.by;

    const put = goldFrom(other),
      exact = Math.ceil((put?.amount() ?? 0) + short),
      limit = most(GoldTerm),
      topped =
        exact <= limit
          ? offer([
              ...now.filter((term) => term !== put),
              new GoldTerm(other, player, Math.min(roundedUp(exact), limit)),
            ])
          : null;

    if (topped !== null) {
      return topped;
    }
  }

  // Nothing they have is enough for all of it, so as much of it as can be: without one thing, then without more.
  if (given.length < 2) {
    const [term] = given,
      amount =
        term === undefined || term instanceof GoldTerm ? null : amountOf(term);

    for (let some = half(amount ?? 0); some > 0; some = half(some)) {
      const less = make(...without(term), withAmount(term, some)),
        found =
          judge(game, less, player, least, rate).answer === 'agreed'
            ? offer(less.terms())
            : counterTo(game, less, player, least, false, [], rate);

      if (found !== null) {
        return found;
      }
    }

    return null;
  }

  const dearest = given
      .map((term): [Term, number] => [term, termWorth(game, term, player)])
      .sort(([, a], [, b]) => b - a)
      .map(([term]) => term),
    cheapest = dearest[dearest.length - 1],
    lookAt = (less: Deal, more: boolean = false): Deal | null =>
      judge(game, less, player, least, rate).answer === 'agreed'
        ? offer(less.terms())
        : counterTo(game, less, player, least, more, [], rate);

  // Looking at each of so many would take too long.
  if (dearest.length > LOOKED_AT) {
    const kept = Math.max(LOOKED_AT, half(dearest.length));

    return lookAt(
      make(...without(...dearest.slice(0, dearest.length - kept))),
      true
    );
  }

  for (const term of dearest) {
    const found = lookAt(make(...without(term)));

    if (found !== null) {
      return found;
    }
  }

  return (
    lookAt(make(...without(cheapest)), true) ??
    lookAt(
      make(...without(...dearest.filter((term) => term !== cheapest))),
      true
    )
  );
};

export default counterTo;
