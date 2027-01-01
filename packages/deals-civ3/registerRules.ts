// Their rules are the ones this adds an audience to.
import '@civ-clone/civ3/diplomacy/registerRules';
import '@civ-clone/base-deal-term-embassy/registerRules';
import '@civ-clone/base-deal-term-alliance-against/registerRules';
import '@civ-clone/base-deal-term-contact/registerRules';
import '@civ-clone/base-deal-term-embargo/registerRules';
import '@civ-clone/base-deal-term-mutual-protection/registerRules';
import '@civ-clone/base-deal-term-resource/registerRules';
import '@civ-clone/base-deal-term-right-of-passage/registerRules';
import '@civ-clone/base-deal-term-unit/registerRules';
import '@civ-clone/civ3/resources/registerRules';
import '@civ-clone/deals/registerRules';
import {
  AttitudeLevel,
  attitudeLevel,
  attitudeOf,
  remember,
  remembers,
} from '@civ-clone/civ3/diplomacy/lib/attitude';
import {
  atPeace,
  atWar,
  haveMet,
} from '@civ-clone/civ3/diplomacy/lib/standing';
import AgreementLength from '@civ-clone/core-agreement/Rules/AgreementLength';
import { Contact } from '@civ-clone/civ3/diplomacy/Interactions';
import DemandTribute from '@civ-clone/library-diplomacy/Proposals/DemandTribute';
import Deal from '@civ-clone/core-deal/Deal';
import DealRefused, { Refusal } from '@civ-clone/deals/Rules/DealRefused';
import EmbassyTerm from '@civ-clone/base-deal-term-embassy/EmbassyTerm';
import AgainstTerm from '@civ-clone/base-deal-term-against/AgainstTerm';
import AllianceAgainstTerm from '@civ-clone/base-deal-term-alliance-against/AllianceAgainstTerm';
import TermValue from '@civ-clone/core-deal/Rules/TermValue';
import { agreements } from '@civ-clone/core-agreement/Agreement';
import { helpedAgainst } from '@civ-clone/civ3/diplomacy/lib/protection';
import { alliancesAgainst } from '@civ-clone/base-deal-term-alliance-against/allies';
import ContactTerm from '@civ-clone/base-deal-term-contact/ContactTerm';
import EmbargoTerm from '@civ-clone/base-deal-term-embargo/EmbargoTerm';
import { embargoesOn } from '@civ-clone/base-deal-term-embargo/embargoes';
import MutualProtectionTerm from '@civ-clone/base-deal-term-mutual-protection/MutualProtectionTerm';
import ResourceTerm, {
  Lendable,
} from '@civ-clone/base-deal-term-resource/ResourceTerm';
import { lentBy } from '@civ-clone/base-deal-term-resource/lending';
import networkOf from '@civ-clone/civ3/resources/lib/network';
import { valueTo, worthOf } from '@civ-clone/civ3/resources/lib/worth';
import RightOfPassageTerm from '@civ-clone/base-deal-term-right-of-passage/RightOfPassageTerm';
import { hasEmbassy } from '@civ-clone/base-diplomacy/lib/embassy';
import Effect from '@civ-clone/core-rule/Effect';
import Game from '@civ-clone/core-game/Game';
import JointResearchTerm from '@civ-clone/base-deal-term-joint-research/JointResearchTerm';
import { MEETING_STEP_RULE } from '@civ-clone/civ3/diplomacy/RuleIds';
import MapsTerm from '@civ-clone/base-deal-term-maps/MapsTerm';
import Peace from '@civ-clone/base-diplomacy-declaration-peace/Peace';
import {
  MapMaking,
  Nationalism,
  Navigation,
  Writing,
} from '@civ-clone/civ3/science/Advances';
import Player from '@civ-clone/core-player/Player';
import TerritoryMapTerm from '@civ-clone/base-deal-term-maps/TerritoryMapTerm';
import TradeRate from '@civ-clone/deals/Rules/TradeRate';
import TermCarriedOut from '@civ-clone/core-deal/Rules/TermCarriedOut';
import UnitTerm from '@civ-clone/base-deal-term-unit/UnitTerm';
import { Workers } from '@civ-clone/civ3/unit/Units';
import { capitalOf } from '@civ-clone/civ3/culture/lib/flips';
import { levelNumbers } from '@civ-clone/civ3/difficulty/level';
import { nationOf, setNation } from '@civ-clone/civ3/unit/lib/nationOf';
import Term, { TermType } from '@civ-clone/core-deal/Term';
import TermAsked, { Asked } from '@civ-clone/deals/Rules/TermAsked';
import Criterion from '@civ-clone/core-rule/Criterion';
import { choicesOf } from '@civ-clone/core-deal/terms';
import TermAvailable from '@civ-clone/core-deal/Rules/TermAvailable';
import TermInRules from '@civ-clone/core-deal/Rules/TermInRules';
import TermOffered from '@civ-clone/base-diplomacy/Rules/TermOffered';
import TermBreaks from '@civ-clone/deals/Rules/TermBreaks';
import PeaceTerm from '@civ-clone/base-deal-term-peace/PeaceTerm';
import { desertedBy } from '@civ-clone/civ3/diplomacy/lib/desertedBy';
import { defaultGame } from '@civ-clone/core-game/defaultGame';
import { dependenciesOf } from '@civ-clone/civ3/diplomacy/registerRules';
import isBarbarian from '@civ-clone/base-civilization-barbarian/isBarbarian';
import isHuman from '@civ-clone/civ3/difficulty/isHuman';
import { choosing, kindIs, termIs } from '@civ-clone/core-deal/criteria';
import registerLeaders from '@civ-clone/deals/leaders';
import { stance } from '@civ-clone/civ3/diplomacy/lib/stance';
import { withdrawOnPeace } from '@civ-clone/civ3/diplomacy/lib/withdraw';

const PREFIX = 'deals-civ3';

/** For how many turns anything given each turn runs. */
export const LENGTH = 20;

/** How much more than it gives a leader wants, for how it feels about whoever it deals with, as a part of it. */
export const MARGIN_FOR_ATTITUDE: Record<AttitudeLevel, number> = {
  gracious: 0,
  polite: 0,
  cautious: 0.05,
  annoyed: 0.15,
  furious: 0.4,
};

/** For each this much a leader is given at once over what it wanted, in gold's worth, it thinks 1 the better of them. */
export const GIFT_FOR_ONE = 10;

/** What help in a war is worth, in gold for each city of whoever gives it, and what joining one costs, for each of the enemy's. */
export const WAR_WORTH = 15;

/** The most of those cities that count towards either. */
export const WAR_CITIES = 12;

/**
 * What a leader wants for each source it can spare, as a part of what one could be worth to whoever borrows it. Low enough
 *  that two leaders of a few cities each can agree on it, as each wants a margin, and counts on less of what runs than
 *  it's told.
 */
export const LENT_FOR = 0.35;

/** What a leader would want for its last, which it won't lend at all. */
const PRICELESS = 100000;

/**
 * What it's worth to meet somebody, and what a leader wants for introducing them. Less than an embassy (`EMBASSY_WORTH`), or
 *  the many a leader could introduce would be all a computer player ever asked it for.
 */
export const CONTACT_WORTH = 25;

export const CONTACT_COST = 12;

/**
 * What it is worth to somebody at war that another stops trading with their enemy, and what it costs whoever does: 3 gold
 *  a turn, and 1. Far enough apart for two leaders to agree on what's paid.
 */
export const EMBARGO_WORTH = 3 * LENGTH;

export const EMBARGO_COST = LENGTH;

/**
 * What the citizen in a Worker is worth, on top of what it cost to build, to whoever is given one, and to whoever gives it up,
 *  one of whose cities it grew in. Far enough apart that few leaders sell theirs. Whoever has one for each of their cities
 *  has enough, and another is worth no more than it cost, so that nobody builds them to sell.
 */
export const WORKER_WORTH = 20;

export const WORKER_COST = 60;

/** What a demand met counts for, as in Civ3's own talks. */
const TRIBUTE = -1;

/**
 * Deals under Civilization III's rules: a person may talk to any leader they've met, embassy or not, and what a leader
 *  wants for a deal goes by how it feels about them.
 */
export const register = (game: Game): void => {
  const dependencies = dependenciesOf(game),
    knows = (player: Player, AdvanceType: typeof Navigation): boolean =>
      game.playerResearch.getBy('player', player)[0]?.completed(AdvanceType) ??
      false,
    eitherKnows = (term: Term, AdvanceType: typeof Navigation): boolean =>
      [term.from(), term.to()].some((player) => knows(player, AdvanceType)),
    isAvailable = (term: Term): boolean =>
      game.rules
        .process(
          TermAvailable,
          term,
          new Deal(term.to(), term.from(), term),
          null
        )
        .every((answer) => answer),
    // What help in a war is worth from `whose`, or what a war with them costs.
    warWith = (whose: Player): number =>
      WAR_WORTH * Math.min(WAR_CITIES, game.cities.getByPlayer(whose).length),
    // How many more a leader would lend, which keeps one for itself.
    canSpare = (player: Player, resource: Lendable): number =>
      Math.max(
        0,
        networkOf(game).supplied(player, resource) -
          lentBy(game, player, resource) -
          1
      ),
    isLast = (term: ResourceTerm): boolean =>
      term.amount() > canSpare(term.from(), term.resource()),
    haveEmbassy = (player: Player, other: Player): boolean =>
      hasEmbassy(
        { interactionRegistry: game.interactions, ruleRegistry: game.rules },
        player,
        other
      ),
    eitherHasEmbassy = (term: Term): boolean =>
      haveEmbassy(term.from(), term.to()) ||
      haveEmbassy(term.to(), term.from());

  registerLeaders(game, {
    dependencies,
    prefix: PREFIX,
    meetingStepRule: MEETING_STEP_RULE,
    atPeace: (player, other) => atPeace(dependencies, player, other),
    atWar: (player, other) => atWar(dependencies, player, other),
    haveMet: (player, other) => haveMet(dependencies, player, other),
    isHuman: (player) => isHuman(player, game.clients),
    margin: (player, other) =>
      MARGIN_FOR_ATTITUDE[attitudeLevel(attitudeOf(game, player, other))],
    mayAsk: () => true,
    // Whoever it fights beside, or was called on by, is worth as much to it as their help was.
    peaceCosts: (player, other) =>
      [
        ...alliancesAgainst(game, player, other).map(
          (agreement) => agreement.players().find((one) => one !== player)!
        ),
        ...helpedAgainst(game, player, other),
      ].reduce((total, friend) => total + warWith(friend), 0),
    stance: (computer, person) => stance(dependencies, computer, person),
    // Two civilizations meet in peace here, whoever breaks it.
    isFirstPeace: (peace) => {
      const [player, other] = peace.players(),
        between = game.interactions.getByPlayers(player, other);

      return (
        between.find((interaction) => interaction instanceof Peace) === peace &&
        between.some(
          (interaction) =>
            interaction instanceof Contact &&
            interaction.when() === peace.when()
        )
      );
    },
    onDealt: (computer, person, over, raised) => {
      // A demand met with something else is met all the same, and is no present.
      if (raised instanceof DemandTribute) {
        remember(game, computer, person, 'tribute', TRIBUTE);

        return;
      }

      if (over > 0) {
        remember(
          game,
          computer,
          person,
          'gifts',
          0 - Math.floor(over / GIFT_FOR_ONE)
        );
      }
    },
    withdrawOnPeace: (computer, person) =>
      withdrawOnPeace(dependencies, computer, person),
  });

  game.rules.register(
    new AgreementLength(
      `${PREFIX}:agreement/length`,
      new Effect((): number => LENGTH)
    ),
    // Everybody researches alone.
    new TermInRules(
      `${PREFIX}:term/in-rules/no-joint-research`,
      kindIs(JointResearchTerm),
      new Effect((): boolean => false)
    ),
    ...[
      AllianceAgainstTerm,
      ContactTerm,
      EmbargoTerm,
      EmbassyTerm,
      MutualProtectionTerm,
      RightOfPassageTerm,
      TerritoryMapTerm,
      UnitTerm,
    ].map(
      (kind) =>
        new TermInRules(
          `${PREFIX}:term/in-rules/${kind.name}`,
          kindIs(kind),
          new Effect((): boolean => true)
        )
    ),
    // The higher the level, the more the computer players make of what each other offers.
    new TradeRate(
      `${PREFIX}:trade-rate`,
      new Effect((player: Player, by: Player): number =>
        [player, by].some((one) => isHuman(one, game.clients))
          ? 1
          : levelNumbers(game.difficulty).computerTrade / 100
      )
    ),
    // Peace with an ally's enemy goes back on the alliance.
    new TermBreaks(
      `${PREFIX}:term/breaks/peace`,
      termIs(PeaceTerm) as any,
      new Effect((term: Term, player: Player): Player[] =>
        term.from() === player ? desertedBy(game, player, term.to()) : []
      )
    ),
    // As does a war on somebody the player has any other agreement with.
    new TermBreaks(
      `${PREFIX}:term/breaks/war`,
      termIs(AllianceAgainstTerm) as any,
      new Effect((term: Term, player: Player): Player[] => {
        const against = (term as AllianceAgainstTerm).against();

        return term.from() === player &&
          !atWar(dependencies, player, against) &&
          game
            .extension(agreements)
            .getByPlayer(player)
            .some((agreement) => agreement.players().includes(against))
          ? [against]
          : [];
      })
    ),
    // Two people may offer each other all a leader's table has: whether it can be agreed is for the rules below.
    new TermOffered(
      `${PREFIX}:term/offered/as-at-the-table`,
      new Criterion((term: Term): boolean =>
        [
          AgainstTerm,
          ContactTerm,
          EmbassyTerm,
          MutualProtectionTerm,
          ResourceTerm,
          RightOfPassageTerm,
        ].some((kind) => term instanceof kind)
      ),
      new Effect((): boolean => true)
    ),
    new TermAvailable(
      `${PREFIX}:term/available/embassy`,
      termIs(EmbassyTerm) as any,
      new Effect((term: Term): boolean => eitherKnows(term, Writing))
    ),
    // For which one of them has to have an embassy with the other.
    new TermAvailable(
      `${PREFIX}:term/available/right-of-passage`,
      termIs(RightOfPassageTerm) as any,
      new Effect(
        (term: Term): boolean =>
          eitherKnows(term, MapMaking) && eitherHasEmbassy(term)
      )
    ),
    // The same, between two at peace.
    new TermAvailable(
      `${PREFIX}:term/available/mutual-protection`,
      termIs(MutualProtectionTerm) as any,
      new Effect(
        (term: Term): boolean =>
          eitherKnows(term, Nationalism) &&
          eitherHasEmbassy(term) &&
          atPeace(dependencies, term.from(), term.to())
      )
    ),
    // Against somebody both have met. That a leader hasn't is only for those with an embassy with it to know: anybody else is
    //  refused.
    new TermAvailable(
      `${PREFIX}:term/available/against`,
      new Criterion(
        (term: Term): boolean => term instanceof AgainstTerm
      ) as any,
      new Effect((term: Term): boolean => {
        const against = (term as AgainstTerm).against();

        return (
          eitherKnows(
            term,
            term instanceof EmbargoTerm ? Nationalism : Writing
          ) &&
          eitherHasEmbassy(term) &&
          atPeace(dependencies, term.from(), term.to()) &&
          !isBarbarian(against) &&
          [
            [term.from(), term.to()],
            [term.to(), term.from()],
          ].every(
            ([player, other]) =>
              haveMet(dependencies, player, against) ||
              (!isHuman(player, game.clients) && !haveEmbassy(other, player))
          )
        );
      })
    ),
    // Help is worth something only in a war one is in, from somebody who isn't, and joining one costs the more the stronger
    //  whoever it's with is.
    new TermValue(
      `${PREFIX}:term/value/alliance`,
      termIs(AllianceAgainstTerm) as any,
      new Effect((term: Term, player: Player): number => {
        const against = (term as AllianceAgainstTerm).against();

        return player === term.to()
          ? atWar(dependencies, player, against) &&
            !atWar(dependencies, term.from(), against)
            ? warWith(term.from())
            : 0
          : player === term.from() && !atWar(dependencies, player, against)
          ? 0 - warWith(against)
          : 0;
      })
    ),
    new TermValue(
      `${PREFIX}:term/value/contact`,
      termIs(ContactTerm) as any,
      new Effect((term: Term, player: Player): number =>
        player === term.to()
          ? CONTACT_WORTH
          : player === term.from()
          ? 0 - CONTACT_COST
          : 0
      )
    ),
    // Only somebody at war gains by it, and only from somebody who isn't, nor has agreed to one already: they trade nothing
    //  with their enemy as it is, and give nothing up.
    new TermValue(
      `${PREFIX}:term/value/embargo`,
      termIs(EmbargoTerm) as any,
      new Effect((term: Term, player: Player): number => {
        const against = (term as EmbargoTerm).against();

        return atWar(dependencies, term.from(), against) ||
          embargoesOn(game, term.from(), against).length > 0
          ? 0
          : player === term.from()
          ? 0 - EMBARGO_COST
          : player === term.to() && atWar(dependencies, player, against)
          ? EMBARGO_WORTH
          : 0;
      })
    ),
    // A resource is worth 1 gold a turn for each citizen it makes happy, or each city that could build with it, however much
    //  of it there is. Its lender wants part of that for each, whether or not they have a use for it.
    new TermValue(
      `${PREFIX}:term/value/resource`,
      termIs(ResourceTerm) as any,
      new Effect((term: Term, player: Player): number => {
        const lent = term as ResourceTerm;

        return player === lent.to()
          ? worthOf(game, lent.to(), lent.resource()) * LENGTH
          : player !== lent.from()
          ? 0
          : isLast(lent)
          ? 0 - PRICELESS
          : 0 -
            Math.ceil(
              valueTo(game, lent.to(), lent.resource()) *
                LENGTH *
                LENT_FOR *
                lent.amount()
            );
      })
    ),
    // What the other has is theirs to put on the table, whoever has an embassy with whom.
    new TermAsked(
      `${PREFIX}:term/asked/resource`,
      choosing(ResourceTerm) as any,
      new Effect((from: Player, to: Player, kind: TermType): Asked[] =>
        choicesOf(from, to, kind, game.rules).map((term) => ({
          term,
          most: (term as ResourceTerm).amount(),
        }))
      )
    ),
    new DealRefused(
      `${PREFIX}:refused/last-resource`,
      new Effect((deal: Deal, player: Player): Refusal | null => {
        const term = deal
          .terms(player)
          .find(
            (term): term is ResourceTerm =>
              term instanceof ResourceTerm && isLast(term)
          );

        if (term === undefined || isHuman(player, game.clients)) {
          return null;
        }

        const most = canSpare(player, term.resource());

        return {
          reason: 'last',
          term,
          ...(most > 0
            ? {
                atMost: new ResourceTerm(
                  player,
                  term.to(),
                  term.resource(),
                  most
                ),
              }
            : {}),
        };
      })
    ),
    // Each is asked for as soon as it can be agreed, which the advances on the table tell a player anyway. Whom one of them
    //  has met and the other hasn't is there for both to see, as in the game, though an embargo on them says less.
    new TermAsked(
      `${PREFIX}:term/asked/once-agreed`,
      new Criterion(
        (from: Player, to: Player, kind: unknown): boolean =>
          kind === ContactTerm ||
          kind === EmbassyTerm ||
          kind === RightOfPassageTerm
      ) as any,
      new Effect((from: Player, to: Player, kind: TermType): Asked[] =>
        choicesOf(from, to, kind, game.rules)
          .filter(isAvailable)
          .map((term) => ({ term, most: null }))
      )
    ),
    // Whatever it's offered, it lets nobody it can't stand through its land, nor anybody known to have broken that off.
    new DealRefused(
      `${PREFIX}:refused/right-of-passage`,
      new Effect((deal: Deal, player: Player): Refusal | null => {
        const term = deal
          .terms(player)
          .find((term) => term instanceof RightOfPassageTerm);

        return term !== undefined &&
          !isHuman(player, game.clients) &&
          (attitudeLevel(attitudeOf(game, player, term.to())) === 'furious' ||
            ['broke-passage', 'broke-passage-with-another'].some((cause) =>
              remembers(game, player, term.to(), cause)
            ))
          ? { reason: 'hostile', term }
          : null;
      })
    ),
    // It fights only for one it likes, that has kept such a pact before, and isn't in a war that this would be a way into.
    new DealRefused(
      `${PREFIX}:refused/mutual-protection`,
      new Effect((deal: Deal, player: Player): Refusal | null => {
        const term = deal
          .terms(player)
          .find((term) => term instanceof MutualProtectionTerm);

        if (term === undefined || isHuman(player, game.clients)) {
          return null;
        }

        const other = term.to();

        return !['gracious', 'polite'].includes(
          attitudeLevel(attitudeOf(game, player, other))
        ) ||
          ['broke-protection', 'broke-protection-with-another'].some((cause) =>
            remembers(game, player, other, cause)
          ) ||
          game.players
            .entries()
            .some(
              (third) =>
                third !== player &&
                third !== other &&
                !isBarbarian(third) &&
                atWar(dependencies, other, third) &&
                !atWar(dependencies, player, third)
            )
          ? { reason: 'hostile', term }
          : null;
      })
    ),
    // It joins no war or embargo beside one it doesn't care for, nor one on anybody it likes as well or has any agreement
    //  with, or that it hasn't met, nor a war beside one known to have left another of the kind early.
    new DealRefused(
      `${PREFIX}:refused/against`,
      new Effect((deal: Deal, player: Player): Refusal | null => {
        const term = deal
          .terms(player)
          .find((term): term is AgainstTerm => term instanceof AgainstTerm);

        if (term === undefined || isHuman(player, game.clients)) {
          return null;
        }

        const [other, against] = [term.to(), term.against()],
          feeling = attitudeOf(game, player, other);

        return ['annoyed', 'furious'].includes(attitudeLevel(feeling)) ||
          (term instanceof AllianceAgainstTerm &&
            ['broke-alliance', 'broke-alliance-with-another'].some((cause) =>
              remembers(game, player, other, cause)
            )) ||
          !haveMet(dependencies, player, against) ||
          (!atWar(dependencies, player, against) &&
            (attitudeOf(game, player, against) <= feeling ||
              game
                .extension(agreements)
                .getByPlayer(player)
                .some((agreement) => agreement.players().includes(against))))
          ? { reason: 'hostile', term }
          : null;
      })
    ),
    // Of anybody's units only Workers can be given, and only from the capital, to somebody with one of their own for them
    //  to go to.
    new TermAvailable(
      `${PREFIX}:term/available/workers`,
      termIs(UnitTerm) as any,
      new Effect((term: Term): boolean => {
        const unit = (term as UnitTerm).unit();

        return (
          unit instanceof Workers &&
          !game.transports.hasUnit(unit) &&
          unit.tile() === capitalOf(term.from(), game)?.tile() &&
          capitalOf(term.to(), game) !== null
        );
      })
    ),
    new TermAsked(
      `${PREFIX}:term/asked/workers`,
      choosing(UnitTerm) as any,
      new Effect((from: Player, to: Player, kind: TermType): Asked[] =>
        choicesOf(from, to, kind, game.rules)
          .filter(isAvailable)
          .map((term) => ({ term, most: null }))
      )
    ),
    new TermValue(
      `${PREFIX}:term/value/workers`,
      termIs(UnitTerm) as any,
      new Effect(
        (term: Term, player: Player, deal: Deal | null = null): number => {
          if (player !== term.to()) {
            return player === term.from() ? 0 - WORKER_COST : 0;
          }

          const given = (deal?.terms() ?? []).filter(
              (other) => other instanceof UnitTerm && other.to() === player
            ),
            // Those before this one on the deal are counted as theirs by then.
            others =
              game.units
                .getByPlayer(player)
                .filter((unit) => unit instanceof Workers).length +
              Math.max(0, given.indexOf(term));

          return others < game.cities.getByPlayer(player).length
            ? WORKER_WORTH
            : 0;
        }
      )
    ),
    // They go to the other's capital, and are of the people they were, as if they had been captured. They are there before
    //  they change hands, or their new owner would see what's round the capital they left.
    new TermCarriedOut(
      `${PREFIX}:term/carried-out/workers`,
      termIs(UnitTerm) as any,
      new Effect((term: Term): void => {
        const unit = (term as UnitTerm).unit(),
          nation = nationOf(unit, game),
          left = unit.tile();

        unit.setTile(capitalOf(term.to(), game)!.tile());
        unit.transfer(term.to());
        setNation(unit, nation, game);
        unit.applyVisibility();
        // No move was made, so nothing else says that they aren't where they were.
        game.engine.emit('deals:unit-left', unit, left);
      })
    ),
    // Maps are traded once either of the two can sail the oceans.
    new TermAvailable(
      `${PREFIX}:term/available/maps`,
      new Criterion(
        (term: Term): boolean =>
          term instanceof MapsTerm || term instanceof TerritoryMapTerm
      ) as any,
      new Effect((term: Term): boolean => eitherKnows(term, Navigation))
    )
  );
};

// The plugin loader imports each package for this side effect.
register(defaultGame);

export default register;
