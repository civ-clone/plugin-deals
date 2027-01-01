import { countersigned } from './countersigned';
import AdvanceTerm from '@civ-clone/base-deal-term-advance/AdvanceTerm';
import CityTerm from '@civ-clone/base-deal-term-city/CityTerm';
import Deal from '@civ-clone/core-deal/Deal';
import Game from '@civ-clone/core-game/Game';
import GoldEachTurnTerm from '@civ-clone/base-deal-term-gold-each-turn/GoldEachTurnTerm';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import JointResearchTerm from '@civ-clone/base-deal-term-joint-research/JointResearchTerm';
import GoldTerm from '@civ-clone/base-deal-term-gold/GoldTerm';
import MayTrade from './Rules/MayTrade';
import Player from '@civ-clone/core-player/Player';
import EmbassyTerm from '@civ-clone/base-deal-term-embassy/EmbassyTerm';
import AgainstTerm from '@civ-clone/base-deal-term-against/AgainstTerm';
import MutualProtectionTerm from '@civ-clone/base-deal-term-mutual-protection/MutualProtectionTerm';
import RightOfPassageTerm from '@civ-clone/base-deal-term-right-of-passage/RightOfPassageTerm';
import { Term, TermType } from '@civ-clone/core-deal/Term';
import TermAvailable from '@civ-clone/core-deal/Rules/TermAvailable';
import { carryOut } from '@civ-clone/core-deal/carryOut';
import { amountOf, withAmount } from './amounts';
import { checkDeal } from '@civ-clone/core-deal/settle';
import { choicesOf } from '@civ-clone/core-deal/terms';
import { counterTo } from './counter';
import { judge, refusalsOf } from './judge';
import { kindsIn } from './kinds';
import { seenThrough } from './promises';
import { termWorth, tradeRate } from './worth';

/** How many turns go by between one computer player's looks at what another has. */
export const EVERY = 10;

/** How many of the things it would most like a player asks another the price of. */
export const ASKED_FOR = 3;

/** What part of its gold a player keeps back from a deal it went looking for. */
export const KEPT = 0.5;

/** Whether a computer player may look for a deal with another. */
export const mayTrade = (
  game: Game,
  player: Player,
  other: Player
): boolean => {
  const answers = game.rules.process(MayTrade, player, other);

  return answers.length > 0 && answers.every((answer) => answer);
};

/** What gold `player` has. */
export const goldOf = (game: Game, player: Player): number =>
  game.playerTreasuries
    .getByPlayer(player)
    .find((treasury) => treasury.yield() === Gold)
    ?.value() ?? 0;

// As much of `term` as is worth the most to `player` over what `other` wants for it: all there is of something can be
//  more than they have a use for, as with a resource they are short of.
const asMuchAsSuits = (
  game: Game,
  term: Term,
  player: Player,
  other: Player
): Term => {
  const most = term instanceof JointResearchTerm ? null : amountOf(term),
    gain = (one: Term): number =>
      termWorth(game, one, player) + termWorth(game, one, other);

  if (most === null) {
    return term;
  }

  let best = term,
    bestGain = gain(term);

  // The least of any that come to the same.
  for (let amount = most - 1; amount > 0; amount--) {
    const less = withAmount(term, amount),
      lessGain = gain(less);

    if (lessGain >= bestGain) {
      best = less;
      bestGain = lessGain;
    }
  }

  return best;
};

/** What two players let each other have, one for one, before either asks a price for it. */
const EXCHANGED = [
    EmbassyTerm,
    RightOfPassageTerm,
    MutualProtectionTerm,
    // An alliance, or an embargo.
    AgainstTerm,
  ],
  isExchanged = (term: Term): boolean =>
    EXCHANGED.some((kind) => term instanceof kind);

// What it would most like, of all that `other` could give it. Gold is only ever the price, and no computer player gives a
//  city.
const wantedFrom = (
  game: Game,
  player: Player,
  other: Player,
  rate: number
): Term[] =>
  kindsIn(game)
    .filter(
      (kind) =>
        kind !== GoldTerm && kind !== GoldEachTurnTerm && kind !== CityTerm
    )
    .flatMap((kind) => choicesOf(other, player, kind, game.rules))
    .filter((term) => !term.isTreaty() || isExchanged(term))
    // Nor what can't be agreed yet, which would only take the place of what could.
    .filter((term) =>
      game.rules
        .process(TermAvailable, term, new Deal(player, other, term), null)
        .every((answer) => answer)
    )
    // Nor a treaty `other` would sign at no price.
    .filter(
      (term) =>
        !term.isTreaty() ||
        refusalsOf(
          game,
          new Deal(player, other, term, countersigned(term)),
          other
        ).length === 0
    )
    .map((term) => asMuchAsSuits(game, term, player, other))
    .map((term): [Term, number] => [term, termWorth(game, term, player)])
    // Nor what its owner would want more for than it is worth, such as a unit.
    .filter(
      ([term, worth]) =>
        worth > 0 && worth * rate > 0 - termWorth(game, term, other)
    )
    .sort(([, worth], [, next]) => next - worth)
    .slice(0, ASKED_FOR)
    .map(([term]) => term);

/** Whether `player` would make `deal`, and can spare what gold they would give for it. */
const suits = (game: Game, deal: Deal, player: Player): boolean =>
  deal
    .terms(player)
    .filter((term): term is GoldTerm => term instanceof GoldTerm)
    .every((term) => term.amount() <= goldOf(game, player) * (1 - KEPT)) &&
  judge(game, deal, player).answer === 'agreed' &&
  checkDeal(deal, game.rules) === null;

// The advance `player` could give for `term` that `other` would find nearest to what it costs them, at least that much if
//  there is one.
const advanceFor = (
  game: Game,
  player: Player,
  other: Player,
  term: Term,
  rate: number
): Term | null => {
  const price = (0 - termWorth(game, term, other)) / rate,
    worths = choicesOf(player, other, AdvanceTerm, game.rules)
      .map((choice): [Term, number] => [choice, termWorth(game, choice, other)])
      .sort(([, a], [, b]) => a - b),
    [best] = worths.find(([, worth]) => worth > price) ??
      worths[worths.length - 1] ?? [null];

  return best;
};

/**
 * The deal `player` finds with `other`, or `null`: it asks for what it would like most, and `other` names its price
 *  (`counterTo`). Where that is more gold than `player` can spare, or than it is worth to them, it offers an advance
 *  instead, and `other` takes that or says what would even it up. What runs, such as a loan, it pays for each turn, and
 *  it asks for no more of it than it has a use for. Research together is put to them as it is, with as
 *  much from each. Both come out ahead by what each thinks things worth,
 *  as with any deal a computer player agrees to, but that `other` may count what `player` offers for more than it is
 *  (`TradeRate`).
 */
export const dealBetween = (
  game: Game,
  player: Player,
  other: Player
): Deal | null => {
  const rate = tradeRate(game, other, player),
    answerTo = (...terms: Term[]): Deal | null => {
      const put = new Deal(player, other, ...terms);

      return judge(game, put, other, 0, rate).answer === 'agreed'
        ? put
        : counterTo(game, put, other, 0, false, [], rate);
    };

  for (const term of wantedFrom(game, player, other, rate)) {
    if (term instanceof JointResearchTerm) {
      const [own] = choicesOf(player, other, JointResearchTerm, game.rules),
        amount = Math.min(
          term.amount(),
          (own as JointResearchTerm | undefined)?.amount() ?? 0,
          seenThrough(game, player, other),
          seenThrough(game, other, player)
        ),
        together =
          amount > 0
            ? answerTo(
                new JointResearchTerm(other, player, amount),
                new JointResearchTerm(player, other, amount)
              )
            : null;

      if (together !== null && suits(game, together, player)) {
        return together;
      }

      continue;
    }

    // What each would let the other have, they may simply exchange.
    const [back] = term.isTreaty()
        ? [countersigned(term)]
        : isExchanged(term)
        ? choicesOf(player, other, term.constructor as TermType, game.rules)
        : [],
      even = back === undefined ? null : answerTo(term, back),
      // What runs, and is worth more one way than the other, is evened up as it runs.
      exchanged =
        back === undefined ||
        !term.runs() ||
        (even !== null && suits(game, even, player))
          ? even
          : answerTo(term, back, new GoldEachTurnTerm(player, other, 1));

    if (exchanged !== null && suits(game, exchanged, player)) {
      return exchanged;
    }

    // Nor is there any having it from one of them alone.
    if (term.isTreaty()) {
      continue;
    }

    // Nobody pays at once for what the other may stop giving, so what runs is paid for as it does.
    const priced = term.runs()
      ? answerTo(term, new GoldEachTurnTerm(player, other, 1))
      : answerTo(term);

    if (priced !== null && suits(game, priced, player)) {
      return priced;
    }

    const advance = advanceFor(game, player, other, term, rate),
      swapped = advance === null ? null : answerTo(term, advance);

    if (swapped !== null && suits(game, swapped, player)) {
      return swapped;
    }
  }

  return null;
};

// The same deal put by whoever pays gold on it, gold first. What that player gives is handed over first, and only the
//  first of it before anything waits, so it is paid before the turn goes on and they spend it.
const paidFirst = (deal: Deal): Deal => {
  const gold = deal.terms().find((term) => term instanceof GoldTerm);

  return gold === undefined
    ? deal
    : new Deal(
        gold.from(),
        gold.to(),
        gold,
        ...deal.terms().filter((term) => term !== gold)
      );
};

/**
 * `player`'s turn starts: it looks for a deal with the players whose turn it is to be asked, each pair every `EVERY`
 *  turns, until it has made one. Nothing is remembered and nothing drawn by chance, so a saved game goes on as it would
 *  have.
 */
export const lookForDeals = async (
  game: Game,
  player: Player
): Promise<Deal | null> => {
  const players = game.players.entries(),
    index = players.indexOf(player),
    due = players.filter(
      (other, at) =>
        other !== player && (game.turn.value() + index + at) % EVERY === 0
    );

  for (const other of due) {
    const found = mayTrade(game, player, other)
        ? dealBetween(game, player, other)
        : null,
      deal = found === null ? null : paidFirst(found);

    if (deal !== null) {
      await carryOut(deal, game.rules);
      game.engine.emit('deals:traded', deal);

      return deal;
    }
  }

  return null;
};

export default lookForDeals;
