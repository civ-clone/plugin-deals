import AdvanceTerm from '@civ-clone/base-deal-term-advance/AdvanceTerm';
import Advance from '@civ-clone/core-science/Advance';
import BuildCost from '@civ-clone/core-city-build/Rules/BuildCost';
import Cost from '@civ-clone/core-science/Rules/Cost';
import City from '@civ-clone/core-city/City';
import { citiesGiven } from './CityGiven';
import CityTerm from '@civ-clone/base-deal-term-city/CityTerm';
import { lengthOf } from '@civ-clone/core-agreement/agreeing';
import Deal from '@civ-clone/core-deal/Deal';
import EmbassyTerm from '@civ-clone/base-deal-term-embassy/EmbassyTerm';
import MutualProtectionTerm from '@civ-clone/base-deal-term-mutual-protection/MutualProtectionTerm';
import RightOfPassageTerm from '@civ-clone/base-deal-term-right-of-passage/RightOfPassageTerm';
import Effect from '@civ-clone/core-rule/Effect';
import Game from '@civ-clone/core-game/Game';
import GoldEachTurnTerm from '@civ-clone/base-deal-term-gold-each-turn/GoldEachTurnTerm';
import GoldTerm from '@civ-clone/base-deal-term-gold/GoldTerm';
import JointResearchTerm from '@civ-clone/base-deal-term-joint-research/JointResearchTerm';
import MapsTerm from '@civ-clone/base-deal-term-maps/MapsTerm';
import TerritoryMapTerm from '@civ-clone/base-deal-term-maps/TerritoryMapTerm';
import { territoryMapOf } from '@civ-clone/base-deal-term-maps/territoryMap';
import PlayerResearch from '@civ-clone/core-science/PlayerResearch';
import Player from '@civ-clone/core-player/Player';
import Term from '@civ-clone/core-deal/Term';
import TermValue from '@civ-clone/core-deal/Rules/TermValue';
import { shareBacked } from './promises';
import { trustIn } from './worth';
import UnitTerm from '@civ-clone/base-deal-term-unit/UnitTerm';
import { nextCost } from '@civ-clone/base-deal-term-joint-research/research';
import { termIs } from '@civ-clone/core-deal/criteria';

/**
 * What giving an advance away loses its giver, as a part of what it is worth to whoever gets it. They still know it, but
 *  the other player catches up. It is below 1, or two players with an advance each would never swap them.
 */
export const ADVANCE_GIVEN = 0.6;

/**
 * The least it loses them, as a part of what the next advance would cost them: whoever is far ahead doesn't give up one
 *  after another for something that is cheap only to a player who knows little.
 */
export const ADVANCE_KEPT = 0.3;

/** How much less an advance is worth once everyone else knows it. */
export const ADVANCE_COMMON = 0.5;

/** What a tile a player hasn't seen is worth to them, in gold. */
export const TILE_SEEN = 0.25;

/** What showing a map loses its giver, as a part of what it is worth to whoever sees it. */
export const MAPS_GIVEN = 0.5;

/** What a unit is worth to whoever loses it, as a part of what it cost: it has to be built again, and takes time to. */
export const UNIT_GIVEN = 1.5;

/**
 * What each of a city's people is worth to whoever is given it, in gold: less than the Settlers that would found one cost,
 *  so that nobody founds cities to sell.
 */
export const CITIZEN_WORTH = 20;

/** What each of its buildings is worth to them, as a part of what it cost: they didn't choose it, and have to keep it up. */
export const BUILDING_WORTH = 0.5;

/** What a city is worth to whoever loses it, as a part of what it is to whoever gets it. Computer players give none. */
export const CITY_GIVEN = 5;

/** What an embassy is worth to whoever is let have one, in gold, and what it is to whoever lets them. */
export const EMBASSY_WORTH = 30,
  EMBASSY_GIVEN = 10;

/** What a right of passage is worth to whoever is let through, in gold for each city its giver has: there's more to cross. */
export const PASSAGE_WORTH = 10;

/** The most of its giver's cities that count towards that, or a great empire would live by selling it. */
export const PASSAGE_CITIES = 12;

/** What it is to whoever lets them, as a part of that. Below 1, or no two would ever let each other through. */
export const PASSAGE_GIVEN = 0.6;

/** What a mutual protection pact is worth to whoever is protected, in gold for each city whoever protects them has. */
export const PROTECTION_WORTH = 10;

/** The most of those cities that count towards that. */
export const PROTECTION_CITIES = 12;

/** What it is to whoever may have to go to war for it, as a part of that. Below 1, or nobody would ever sign one. */
export const PROTECTION_GIVEN = 0.6;

/** `research` as it would be with `more` known too, to see what the next would cost: nothing is learnt. */
const knowing = (
  research: PlayerResearch,
  more: (typeof Advance)[]
): PlayerResearch =>
  more.length === 0
    ? research
    : Object.create(research, {
        complete: {
          value: () => [
            ...research.complete(),
            // Made without their constructors, which would use up ids that a saved game carries.
            ...more.map((AdvanceType) => Object.create(AdvanceType.prototype)),
          ],
        },
        completed: {
          value: (AdvanceType: typeof Advance) =>
            more.includes(AdvanceType) || research.completed(AdvanceType),
        },
      });

/**
 * What `AdvanceType` is worth to `player`: what it would cost them to research once they know `before`, less the more
 *  players know it, not counting whoever would give it to them.
 */
export const advanceWorth = (
  game: Game,
  AdvanceType: typeof Advance,
  player: Player,
  from: Player,
  before: (typeof Advance)[] = []
): number => {
  const [research] = game.playerResearch.getBy('player', player);

  if (research === undefined) {
    return 0;
  }

  const [cost] = game.rules.process(
      Cost,
      AdvanceType,
      knowing(research, before)
    ),
    others = game.playerResearch
      .entries()
      .filter(
        (other) =>
          other !== research &&
          other.player() !== from &&
          game.players.includes(other.player())
      ),
    known = others.filter((other) => other.completed(AdvanceType)).length;

  return Math.round(
    (cost ?? 0) *
      (1 - (others.length === 0 ? 0 : known / others.length) * ADVANCE_COMMON)
  );
};

/** What being shown `from`'s map is worth to `to`. */
export const mapsWorth = (game: Game, from: Player, to: Player): number => {
  const [shown] = game.playerWorlds.getBy('player', from),
    [known] = game.playerWorlds.getBy('player', to);

  return shown === undefined || known === undefined
    ? 0
    : Math.round(
        shown.tiles().filter((tile) => !known.includes(tile.tile())).length *
          TILE_SEEN
      );
};

/** What being shown only the map of `from`'s territory is worth to `to`. */
export const territoryMapWorth = (
  game: Game,
  from: Player,
  to: Player
): number => {
  const [known] = game.playerWorlds.getBy('player', to);

  return known === undefined
    ? 0
    : Math.round(
        territoryMapOf(game, from).filter((tile) => !known.includes(tile))
          .length * TILE_SEEN
      );
};

// What one of `Item` costs to build.
const costOf = (game: Game, Item: unknown): number =>
  game.rules
    .process(BuildCost, { item: () => Item } as any, null)[0]
    ?.value() ?? 0;

/** What `term`'s unit cost to build. */
export const unitWorth = (game: Game, term: UnitTerm): number =>
  costOf(game, term.unit().sourceClass());

/** What `city` is worth to whoever is given it: its people and what is built in it, whatever units come with it. */
export const cityWorth = (game: Game, city: City): number =>
  Math.round(
    CITIZEN_WORTH * (game.cityGrowth.getBy('city', city)[0]?.size() ?? 1) +
      BUILDING_WORTH *
        game.cityImprovements
          .getByCity(city)
          .reduce(
            (total, improvement) =>
              total + costOf(game, improvement.sourceClass()),
            0
          )
  );

const rule = <T extends Term>(
  name: string,
  kind: new (...args: any[]) => T,
  worth: (term: T, deal: Deal | null) => { given: number; got: number }
): TermValue =>
  new TermValue(
    `deals:term/value/${name}`,
    termIs(kind) as any,
    new Effect((term: Term, player: Player, deal: Deal | null): number => {
      const { given, got } = worth(term as T, deal);

      return player === term.to()
        ? got
        : player === term.from()
        ? // Not `-0`, which isn't the 0 a test or a page expects.
          0 - given
        : 0;
    })
  );

/** What each kind of term that any rule set may have is worth. Treaties that are made at once are for the rule set to say. */
export const valueRules = (game: Game): TermValue[] => [
  rule('gold', GoldTerm, (term) => ({
    given: term.amount(),
    got: term.amount(),
  })),
  rule('gold-each-turn', GoldEachTurnTerm, (term) => {
    const total =
      term.amount() * lengthOf(game, new Deal(term.from(), term.to(), term));

    return { given: total, got: total };
  }),
  // Whoever puts it in gets it back as research with the rest, as far as the other can be counted on to see it through.
  rule('joint-research', JointResearchTerm, (term, deal) => {
    const total =
        term.amount() * lengthOf(game, new Deal(term.from(), term.to(), term)),
      own = nextCost(game, term.from()),
      theirs = nextCost(game, term.to()),
      back =
        own === null
          ? 0
          : total *
            trustIn(game, term.from(), term.to()) *
            shareBacked(game, deal, term.to()),
      // The other catches up, by the part of an advance they get. To one who is ahead, that's as bad as losing as much
      //  of an advance of their own, as it is with an advance (`ADVANCE_KEPT`).
      caughtUp =
        theirs === null
          ? 0
          : total * ADVANCE_KEPT * Math.max(1, (own ?? 0) / theirs),
      // So does whoever puts it in, by their own part: to one who is ahead it's worth less, down to nothing, or they'd
      //  pay for it with gold each turn and get round that.
      behind =
        own === null || theirs === null ? 0 : Math.max(0, theirs / own - 1);

    return {
      given: Math.round(total - back + caughtUp),
      got:
        theirs === null
          ? 0
          : total *
            shareBacked(game, deal, term.from()) *
            Math.max(0, 1 - ADVANCE_KEPT * behind),
    };
  }),
  rule('advance', AdvanceTerm, (term, deal) => {
    // Each makes the next cost more to research, so one after another on a deal is worth as much as in deals of their own.
    const terms = deal?.terms(term.from()) ?? [],
      at = terms.indexOf(term),
      before = terms
        .slice(0, at === -1 ? terms.length : at)
        .filter((one): one is AdvanceTerm => one instanceof AdvanceTerm)
        .map((one) => one.advance()),
      worth = advanceWorth(
        game,
        term.advance(),
        term.to(),
        term.from(),
        before
      ),
      [own] = game.playerResearch.getBy('player', term.from()),
      [next] =
        own === undefined ? [] : game.rules.process(Cost, term.advance(), own);

    return {
      given: Math.round(
        Math.max(worth * ADVANCE_GIVEN, (next ?? 0) * ADVANCE_KEPT)
      ),
      got: worth,
    };
  }),
  rule('maps', MapsTerm, (term) => {
    const worth = mapsWorth(game, term.from(), term.to());

    return { given: Math.round(worth * MAPS_GIVEN), got: worth };
  }),
  // Nothing beside a map of all its giver knows, which shows that land too.
  rule('territory-map', TerritoryMapTerm, (term, deal) => {
    const worth =
      deal?.terms(term.from()).some((other) => other instanceof MapsTerm) ===
      true
        ? 0
        : territoryMapWorth(game, term.from(), term.to());

    return { given: Math.round(worth * MAPS_GIVEN), got: worth };
  }),
  rule('embassy', EmbassyTerm, () => ({
    given: EMBASSY_GIVEN,
    got: EMBASSY_WORTH,
  })),
  rule('right-of-passage', RightOfPassageTerm, (term) => {
    const worth =
      PASSAGE_WORTH *
      Math.min(PASSAGE_CITIES, game.cities.getByPlayer(term.from()).length);

    return {
      given: Math.round(worth * PASSAGE_GIVEN),
      got: worth,
    };
  }),
  // Each of the two has it to give.
  rule('mutual-protection', MutualProtectionTerm, (term) => {
    const worth =
      PROTECTION_WORTH *
      Math.min(PROTECTION_CITIES, game.cities.getByPlayer(term.from()).length);

    return {
      given: Math.round(worth * PROTECTION_GIVEN),
      got: worth,
    };
  }),
  rule('unit', UnitTerm, (term) => {
    const worth = unitWorth(game, term);

    return { given: Math.round(worth * UNIT_GIVEN), got: worth };
  }),
  // As far as its giver can be counted on not to come back for it: not at all, if it is one they gave away before.
  rule('city', CityTerm, (term) => {
    const worth = cityWorth(game, term.city());

    return {
      given: worth * CITY_GIVEN,
      got: game.extension(citiesGiven).has(term.from(), term.city())
        ? 0
        : Math.round(worth * trustIn(game, term.to(), term.from())),
    };
  }),
];

export default valueRules;
