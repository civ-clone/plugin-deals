import AdvanceTerm from '@civ-clone/base-deal-term-advance/AdvanceTerm';
import Deal from '@civ-clone/core-deal/Deal';
import Game from '@civ-clone/core-game/Game';
import GoldEachTurnTerm from '@civ-clone/base-deal-term-gold-each-turn/GoldEachTurnTerm';
import GoldTerm from '@civ-clone/base-deal-term-gold/GoldTerm';
import JointResearchTerm from '@civ-clone/base-deal-term-joint-research/JointResearchTerm';
import MapsTerm from '@civ-clone/base-deal-term-maps/MapsTerm';
import Player from '@civ-clone/core-player/Player';
import Term from '@civ-clone/core-deal/Term';
import { PUT_TOGETHER, ROUNDED_TO } from './counter';
import { checkDeal } from '@civ-clone/core-deal/settle';
import { choicesOf } from '@civ-clone/core-deal/terms';
import { judge } from './judge';
import { knowsOf } from './knows';
import { otherOn, termWorth } from './worth';

type AmountType = typeof GoldEachTurnTerm | typeof GoldTerm;

/**
 * What `player` would give for `deal`, on which only the other gives anything: as much as they would agree to, or `null`
 *  if they'd give nothing for it, or don't want it. It is paid in gold if they have enough, and otherwise in advances, or
 *  their map, with gold for what is left. What runs is paid for each turn, as it comes.
 *
 * Someone with no embassy is only offered gold where there is enough of it for all that it would pay, as less would say
 *  how much they have.
 */
export const giveFor = (
  game: Game,
  deal: Deal,
  player: Player
): Deal | null => {
  const other = otherOn(deal, player),
    asked = deal.terms(),
    isKnown = knowsOf(game, other, player),
    make = (given: Term[]): Deal => new Deal(player, other, ...given, ...asked),
    answerTo = (given: Term[]): string =>
      judge(game, make(given), player).answer,
    takes = (given: Term[]): boolean => answerTo(given) === 'agreed',
    has = (kind: unknown): boolean =>
      asked.some((term) => term instanceof (kind as any)),
    // `given` and as much of `kind` as they'd still agree to, out of the `most` they can give of it.
    withMost = (given: Term[], kind: AmountType, most: number): Term[] => {
      const paying = (amount: number): Term[] => [
        ...given,
        new kind(player, other, amount),
      ];

      // Nobody is paid in what they give.
      if (has(kind) || most < 1 || !takes(paying(1))) {
        return given;
      }

      let least = 1,
        over = most + 1;

      while (over - least > 1) {
        const amount = Math.floor((least + over) / 2);

        if (takes(paying(amount))) {
          least = amount;
        } else {
          over = amount;
        }
      }

      // Any more isn't worth it to them, or else it's only what they have that is in the way.
      return !isKnown && answerTo(paying(least + 1)) !== 'short'
        ? given
        : paying(least < ROUNDED_TO ? least : least - (least % ROUNDED_TO));
    },
    mostOf = (kind: AmountType | typeof JointResearchTerm): number =>
      (
        choicesOf(player, other, kind, game.rules)[0] as GoldTerm | undefined
      )?.amount() ?? 0,
    costOf = (given: Term[]): number =>
      given.reduce(
        (total, term) => total - termWorth(game, term, player, make(given)),
        0
      ),
    gold = mostOf(GoldTerm),
    // Whether gold alone is all that they'd give for it.
    isPaidBy = (given: Term[]): boolean => {
      const [paid] = given;

      return (
        paid instanceof GoldTerm &&
        answerTo([new GoldTerm(player, other, paid.amount() + ROUNDED_TO)]) ===
          'short'
      );
    };

  if (asked.some((term) => term.from() === player) || !takes([])) {
    return null;
  }

  // Research together is for both to put into.
  const [research] = asked.filter(
      (term): term is JointResearchTerm => term instanceof JointResearchTerm
    ),
    together = Math.min(research?.amount() ?? 0, mostOf(JointResearchTerm)),
    matched: Term[] =
      together > 0 ? [new JointResearchTerm(player, other, together)] : [],
    start = takes(matched) ? matched : [],
    paid = withMost(start, GoldTerm, gold);

  let given = paid;

  if (start.length > 0 || !isPaidBy(paid)) {
    // The dearest to them that this is worth, and then what else it is.
    const dearest = [AdvanceTerm, MapsTerm]
      .flatMap((kind) =>
        has(kind) && kind === MapsTerm
          ? []
          : choicesOf(player, other, kind, game.rules)
      )
      .map((term): [Term, number] => [term, 0 - termWorth(game, term, player)])
      .filter(([, cost]) => cost > 0)
      .sort(([, a], [, b]) => b - a)
      .map(([term]) => term);

    let things = start;

    for (const term of dearest) {
      if (
        things.length - start.length < PUT_TOGETHER &&
        takes([...things, term])
      ) {
        things = [...things, term];
      }
    }

    const swapped = withMost(things, GoldTerm, gold);

    given = costOf(swapped) > costOf(paid) ? swapped : paid;
  }

  if (asked.some((term) => term.runs())) {
    const [now] = given.filter(
      (term): term is GoldTerm => term instanceof GoldTerm
    );

    // No more than half of what they have is promised, as when they ask for it (`counterTo`).
    given = withMost(
      given,
      GoldEachTurnTerm,
      Math.floor((mostOf(GoldEachTurnTerm) - (now?.amount() ?? 0)) / 2)
    );
  }

  const made = make(given);

  return given.length > 0 &&
    takes(given) &&
    checkDeal(made, game.rules) === null
    ? made
    : null;
};

export default giveFor;
