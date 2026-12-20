// What they owe is paid before they look for another deal: its rule has to be there first.
import '@civ-clone/core-agreement/registerRules';
import '@civ-clone/base-agreement-ends-at-war/registerRules';
import CityGiven, { citiesGiven } from './CityGiven';
import CityTerm from '@civ-clone/base-deal-term-city/CityTerm';
import Deal from '@civ-clone/core-deal/Deal';
import DealMargin from './Rules/DealMargin';
import DealRefused, { Refusal } from './Rules/DealRefused';
import Effect from '@civ-clone/core-rule/Effect';
import Income, { IncomePart } from '@civ-clone/core-treasury/Rules/Income';
import PlayerTreasury from '@civ-clone/core-treasury/PlayerTreasury';
import { agreementsIncome } from './gold';
import Game from '@civ-clone/core-game/Game';
import EachTurnTerm from '@civ-clone/base-deal-term-gold-each-turn/EachTurnTerm';
import JointResearchTerm from '@civ-clone/base-deal-term-joint-research/JointResearchTerm';
import GoldEachTurnTerm from '@civ-clone/base-deal-term-gold-each-turn/GoldEachTurnTerm';
import GoldTerm from '@civ-clone/base-deal-term-gold/GoldTerm';
import Low from '@civ-clone/core-rule/Priorities/Low';
import Player from '@civ-clone/core-player/Player';
import TableDeal from './TableDeal';
import Term from '@civ-clone/core-deal/Term';
import TermCarriedOut from '@civ-clone/core-deal/Rules/TermCarriedOut';
import TermInRules from '@civ-clone/core-deal/Rules/TermInRules';
import TurnStart from '@civ-clone/core-player/Rules/TurnStart';
import TrustIn from './Rules/TrustIn';
import { brokenAgreements } from '@civ-clone/core-agreement/BrokenAgreement';
import { amountOf, withAmount } from './amounts';
import { couldKeep } from './promises';
import { defaultGame } from '@civ-clone/core-game/defaultGame';
import { knowsOf } from './knows';
import { lookForDeals } from './trade';
import { kindIs, termIs } from '@civ-clone/core-deal/criteria';
import { otherOn } from './worth';
import { agreedRules } from './agreed';
import askedRules from './asked';
import offeredRules from './offered';
import valueRules from './values';

/** What part of a promise over time a player expects to be kept by one who has broken none. */
export const TRUSTED = 0.8;

/** What each agreement broken, with them or anyone else, leaves of that. */
export const TRUST_LEFT = 0.5;

/** How much more than it gives a player wants, whoever it is dealing with. */
export const MARGIN = 0.1;

// `deal` with the most of `term` that `keeps` holds for, or `undefined` if that's none of it.
const mostOf = (
  deal: Deal,
  term: Term,
  keeps: (deal: Deal) => boolean
): Term | undefined => {
  let most = 0;

  // The more there is of it, the harder it is to keep.
  for (let over = amountOf(term)!; over - most > 1; ) {
    const half = Math.floor((most + over) / 2),
      less = withAmount(term, half);

    if (
      keeps(
        new Deal(
          deal.by(),
          deal.other(),
          ...deal.terms().map((one) => (one === term ? less : one))
        )
      )
    ) {
      most = half;
    } else {
      over = half;
    }
  }

  return most > 0 ? withAmount(term, most) : undefined;
};

/** Deals between players in `game`: what their terms are worth, and what a computer player makes of one. */
export const register = (game: Game): void => {
  game.classes.register(TableDeal, CityGiven);

  game.rules.register(
    ...valueRules(game),
    ...askedRules(game),
    ...agreedRules(game),
    ...offeredRules(game),
    new TermInRules(
      'deals:term/in-rules/gold-each-turn',
      kindIs(GoldEachTurnTerm),
      new Effect((): boolean => true)
    ),
    new TermInRules(
      'deals:term/in-rules/joint-research',
      kindIs(JointResearchTerm),
      new Effect((): boolean => true)
    ),
    new TermInRules(
      'deals:term/in-rules/city',
      kindIs(CityTerm),
      new Effect((): boolean => true)
    ),
    // What agreements give and take, in what a treasury gains each turn.
    new Income(
      'deals:treasury/income/agreements',
      new Effect((treasury: PlayerTreasury): IncomePart[] =>
        agreementsIncome(game, treasury)
      )
    ),
    // So that one taken back isn't paid for again.
    new TermCarriedOut(
      'deals:term/carried-out/city-given',
      termIs(CityTerm),
      new Effect((term: Term): void => {
        const given = game.extension(citiesGiven),
          city = (term as CityTerm).city();

        if (!given.has(term.from(), city)) {
          given.register(new CityGiven(term.from(), city));
        }
      })
    ),
    // It can't say what a city is for to it, such as holding a pass or a harbour, so it never parts with one.
    new DealRefused(
      'deals:refused/keeps-its-cities',
      new Effect((deal: Deal, player: Player): Refusal | null => {
        const city = deal
          .terms(player)
          .find((term) => term instanceof CityTerm);

        return city === undefined
          ? null
          : { reason: 'keeps-its-cities', term: city };
      })
    ),
    new TrustIn(
      'deals:trust/broken-agreements',
      new Effect(
        (player: Player, other: Player): number =>
          TRUSTED *
          TRUST_LEFT ** game.extension(brokenAgreements).brokenBy(other).length
      )
    ),
    new DealMargin('deals:margin/default', new Effect((): number => MARGIN)),
    // Neither what it couldn't keep itself, on this deal or an earlier one, nor what it can see the other couldn't.
    new DealRefused(
      'deals:refused/could-not-keep',
      new Effect((deal: Deal, player: Player): Refusal | null => {
        const pays = (one: Player): Term | undefined =>
            [...deal.terms(one)]
              .reverse()
              .find(
                (term) =>
                  term instanceof EachTurnTerm ||
                  (one === player && term instanceof GoldTerm)
              ),
          giver = [player, otherOn(deal, player)].find(
            (one) =>
              pays(one) !== undefined &&
              !couldKeep(game, deal, one, one === player)
          );

        if (giver === undefined) {
          return null;
        }

        const term = pays(giver)!;

        return {
          // How much it has the gold for is only for someone with an embassy to hear.
          atMost:
            giver === player && !knowsOf(game, otherOn(deal, player), player)
              ? undefined
              : mostOf(deal, term, (less) =>
                  couldKeep(game, less, giver, giver === player)
                ),
          reason: 'could-not-keep',
          term,
        };
      })
    ),
    // After what it owes is paid (`core-agreement`), so a promise made now isn't owed until its next turn.
    new TurnStart(
      'deals:player/turn-start/look-for-deals',
      new Low(),
      new Effect((player: Player): void => {
        lookForDeals(game, player).catch((error) => console.error(error));
      })
    )
  );
};

// The plugin loader imports each package for this side effect.
register(defaultGame);

export default register;
