import {
  GIFT_FOR_ONE,
  LENGTH,
  CONTACT_WORTH,
  EMBARGO_COST,
  EMBARGO_WORTH,
  MARGIN_FOR_ATTITUDE,
  WORKER_COST,
  WORKER_WORTH,
  register,
} from '../registerRules';
import {
  attitudeOf,
  attitudeReasons,
  remember,
} from '@civ-clone/civ3/diplomacy/lib/attitude';
import { inRules } from '@civ-clone/core-deal/terms';
import AidGiven from '@civ-clone/civ3/diplomacy/Records/AidGiven';
import AIClient from '@civ-clone/core-ai-client/AIClient';
import Accept from '@civ-clone/core-diplomacy/Proposal/Accept';
import City from '@civ-clone/core-city/City';
import DemandTribute from '@civ-clone/library-diplomacy/Proposals/DemandTribute';
import Effect from '@civ-clone/core-rule/Effect';
import Tile from '@civ-clone/core-world/Tile';
import Transferred from '@civ-clone/core-unit/Rules/Transferred';
import Initiate from '@civ-clone/core-diplomacy/Negotiation/Initiate';
import MilitaryStrength from '@civ-clone/core-power/Rules/MilitaryStrength';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import PeaceTerm from '@civ-clone/base-deal-term-peace/PeaceTerm';
import PlayerWorld from '@civ-clone/core-player-world/PlayerWorld';
import Rank from '@civ-clone/core-power/Rules/Rank';
import Unit from '@civ-clone/core-unit/Unit';
import { atPeace, haveMet } from '@civ-clone/civ3/diplomacy/lib/standing';
import { declareWar } from '@civ-clone/civ3/diplomacy/lib/declareWar';
import { defaultGame } from '@civ-clone/core-game/defaultGame';
import { dependenciesOf } from '@civ-clone/civ3/diplomacy/registerRules';
import { stance } from '@civ-clone/civ3/diplomacy/lib/stance';
import TableDeal from '@civ-clone/deals/TableDeal';
import Cost from '@civ-clone/core-science/Rules/Cost';
import { askedOn, putOn, tableOf } from '@civ-clone/deals/rows';
import { valueOf } from '@civ-clone/core-deal/terms';
import { judge, refusalsOf } from '@civ-clone/deals/judge';
import Embassy from '@civ-clone/base-unit-action-establish-embassy/Embassy';
import EmbassyTerm from '@civ-clone/base-deal-term-embassy/EmbassyTerm';
import AllianceAgainstTerm from '@civ-clone/base-deal-term-alliance-against/AllianceAgainstTerm';
import { areAlliedAgainst } from '@civ-clone/base-deal-term-alliance-against/allies';
import { atWar } from '@civ-clone/civ3/diplomacy/lib/standing';
import { termWorth } from '@civ-clone/deals/worth';
import Barbarian from '@civ-clone/base-civilization-barbarian/Barbarian';
import registerAllianceAgainst from '@civ-clone/base-deal-term-alliance-against/registerRules';
import MutualProtectionTerm from '@civ-clone/base-deal-term-mutual-protection/MutualProtectionTerm';
import ContactTerm from '@civ-clone/base-deal-term-contact/ContactTerm';
import { EMBASSY_WORTH, TILE_SEEN } from '@civ-clone/deals/values';
import TerritoryMapTerm from '@civ-clone/base-deal-term-maps/TerritoryMapTerm';
import UnitTerm from '@civ-clone/base-deal-term-unit/UnitTerm';
import registerUnitTerm from '@civ-clone/base-deal-term-unit/registerRules';
import { Deity, Regent } from '@civ-clone/civ3/difficulty/Difficulties';
import { Settlers, Workers } from '@civ-clone/civ3/unit/Units';
import { nationOf } from '@civ-clone/civ3/unit/lib/nationOf';
import { tileOwners } from '@civ-clone/core-territory/TileOwner';
import registerContactTerm from '@civ-clone/base-deal-term-contact/registerRules';
import registerEmbargo from '@civ-clone/base-deal-term-embargo/registerRules';
import EmbargoTerm from '@civ-clone/base-deal-term-embargo/EmbargoTerm';
import { isEmbargoed } from '@civ-clone/base-deal-term-embargo/embargoes';
import ResourceTerm from '@civ-clone/base-deal-term-resource/ResourceTerm';
import networkOf from '@civ-clone/civ3/resources/lib/network';
import { Dyes, Iron, Wine } from '@civ-clone/civ3/world/TerrainFeatures';
import {
  Airport,
  Palace,
} from '@civ-clone/civ3/city-improvement/CityImprovements';
import registerResourceTerm from '@civ-clone/base-deal-term-resource/registerRules';
import registerResources from '@civ-clone/civ3/resources/registerRules';
import RightOfPassageTerm from '@civ-clone/base-deal-term-right-of-passage/RightOfPassageTerm';
import TermAsked from '@civ-clone/deals/Rules/TermAsked';
import { Agreement, agreements } from '@civ-clone/core-agreement/Agreement';
import { checkDeal } from '@civ-clone/core-deal/settle';
import { carryOut } from '@civ-clone/core-deal/carryOut';
import { dealBetween } from '@civ-clone/deals/trade';
import { failureOf, tableBetween, toldOf } from '@civ-clone/deals/between';
import Offer from '@civ-clone/base-diplomacy/Offer';
import {
  answerOffer,
  endTurn,
  makeOffer,
  startTurn,
} from '@civ-clone/base-diplomacy/lib/offers';
import { hasEmbassy } from '@civ-clone/base-diplomacy/lib/embassy';
import { letsThrough } from '@civ-clone/base-deal-term-right-of-passage/letsThrough';
import registerEmbassy from '@civ-clone/base-deal-term-embassy/registerRules';
import DealRefused from '@civ-clone/deals/Rules/DealRefused';
import DealValid from '@civ-clone/core-deal/Rules/DealValid';
import Never from '@civ-clone/core-diplomacy/Expiries/Never';
import Vendetta from '@civ-clone/library-diplomacy/Declarations/Vendetta';
import registerMutualProtection from '@civ-clone/base-deal-term-mutual-protection/registerRules';
import { protects } from '@civ-clone/base-deal-term-mutual-protection/protectors';
import registerRightOfPassage from '@civ-clone/base-deal-term-right-of-passage/registerRules';
import Client from '@civ-clone/core-client/Client';
import Contact from '@civ-clone/base-diplomacy-interaction-contact/Contact';
import Deal from '@civ-clone/core-deal/Deal';
import Game from '@civ-clone/core-game/Game';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import GoldEachTurnTerm from '@civ-clone/base-deal-term-gold-each-turn/GoldEachTurnTerm';
import GoldTerm from '@civ-clone/base-deal-term-gold/GoldTerm';
import { IAction } from '@civ-clone/core-diplomacy/Negotiation/Action';
import JointResearchTerm from '@civ-clone/base-deal-term-joint-research/JointResearchTerm';
import MapsTerm from '@civ-clone/base-deal-term-maps/MapsTerm';
import {
  IronWorking,
  MapMaking,
  Nationalism,
  PrintingPress,
  Navigation,
  Writing,
} from '@civ-clone/civ3/science/Advances';
import OpenedTalks from '@civ-clone/base-diplomacy/OpenedTalks';
import Player from '@civ-clone/core-player/Player';
import PlayerResearch from '@civ-clone/core-science/PlayerResearch';
import PlayerTreasury from '@civ-clone/core-treasury/PlayerTreasury';
import Resolution from '@civ-clone/core-diplomacy/Proposal/Resolution';
import {
  Egyptian,
  Greek,
  Roman,
} from '@civ-clone/civ3/civilization/Civilizations';
import Term from '@civ-clone/core-deal/Term';
import TermAvailable from '@civ-clone/core-deal/Rules/TermAvailable';
import { expect } from 'chai';
import { lengthOf } from '@civ-clone/core-agreement/agreeing';
import { marginWith, tradeRate, worthOf } from '@civ-clone/deals/worth';
import { mayOpenTalks } from '@civ-clone/base-diplomacy/lib/mayOpenTalks';
import registerAgreements from '@civ-clone/core-agreement/registerRules';
import registerCiv3 from '@civ-clone/civ3/diplomacy/registerRules';
import registerDeals from '@civ-clone/deals/registerRules';
import registerEachTurn from '@civ-clone/base-deal-term-gold-each-turn/registerRules';
import registerJointResearch from '@civ-clone/base-deal-term-joint-research/registerRules';
import { replyWith } from '@civ-clone/deals/reply';

const setUp = ({
  met = true,
  // The person leads the world, and the leader gives them an ultimatum.
  hostile = false,
  // What each knows of the world.
  maps = [[], []],
  // Whether a person plays one of the two.
  people = true,
}: {
  met?: boolean;
  hostile?: boolean;
  maps?: object[][];
  people?: boolean;
} = {}) => {
  const game = new Game(),
    // A treaty is dated by the default game's turn where the rules don't pass one.
    at = (turn: number): void => {
      game.turn.set(turn);
      defaultGame.turn.set(turn);
    };

  (game as any).rng = Object.assign(() => 0.5, {
    calls: () => 0,
    restore: () => {},
    seed: () => 1,
  });

  registerAgreements(game);
  registerEachTurn(game);
  registerJointResearch(game);
  registerEmbassy(game);
  registerAllianceAgainst(game);
  registerContactTerm(game);
  registerEmbargo(game);
  registerMutualProtection(game);
  registerRightOfPassage(game);
  registerCiv3(game);
  registerDeals(game);
  register(game);

  const [person, computer] = [people ? Client : AIClient, AIClient].map(
    (ClientType, index) => {
      const player = new Player(game.rules),
        treasury = new PlayerTreasury(
          player,
          Gold,
          game.cityBuilds,
          game.rules
        );

      treasury.set(1000);
      player.setCivilization(new (index === 0 ? Roman : Egyptian)());
      game.players.register(player);
      game.playerTreasuries.register(treasury);
      game.playerResearch.register(
        new PlayerResearch(player, game.advances, game.rules)
      );
      game.clients.register(new ClientType(player));

      game.playerWorlds.register(
        Object.assign(Object.create(PlayerWorld.prototype), {
          includes: (tile: object) => maps[index].includes(tile),
          player: () => player,
          register: (...more: object[]) => maps[index].push(...more),
          tiles: () => maps[index].map((tile) => ({ tile: () => tile })),
        })
      );

      if (hostile) {
        Array.from({ length: index === 0 ? 5 : 2 }, () =>
          game.cities.register(
            Object.assign(Object.create(City.prototype), {
              player: () => player,
              tile: () => null,
              destroyed: () => false,
            })
          )
        );
      }

      return player;
    }
  );

  game.rules.register(
    new MilitaryStrength(new Effect(() => ({ attack: 0, defence: 0 })) as any),
    new Rank(
      new Effect((player: Player) => (hostile && player === person ? 7 : 4))
    )
  );
  at(50);

  if (met) {
    game.interactions.register(
      new Contact(person, computer, game.rules, game.turn)
    );
  }

  if (hostile) {
    at(250);
  }

  return { at, computer, dependencies: dependenciesOf(game), game, person };
};

type Set = ReturnType<typeof setUp>;

/** Talks with the leader, for one deal after another. */
const audience = async ({
    game,
    person,
    computer,
  }: Set): Promise<(...terms: Term[]) => Promise<string>> => {
    const negotiation = new OpenedTalks(person, computer, game.rules),
      say = async (step: IAction): Promise<IAction> => {
        negotiation.proceed(step);

        if (step instanceof Resolution) {
          await step.proposal().resolve(step);
        }

        return step;
      };

    await say(negotiation.nextSteps()[0]);
    await say(negotiation.nextSteps()[0]);

    return async (...terms) => {
      const step = replyWith(
        new Deal(person, computer, ...terms),
        negotiation.nextSteps(),
        game.rules
      );

      if ('reason' in step) {
        return step.reason;
      }

      await say(step as IAction);

      return (await say(negotiation.nextSteps()[0])).constructor.name;
    };
  },
  /** Puts `terms` to the leader in an audience of their own, and gives the name of its answer. */
  put = async (set: Set, ...terms: Term[]): Promise<string> =>
    (await audience(set))(...terms),
  peaceBetween = ({ person, computer }: Set): Term[] => [
    new PeaceTerm(person, computer),
    new PeaceTerm(computer, person),
  ],
  held = ({ game, person, computer }: Set, cause: string): number =>
    attitudeReasons(game, computer, person).find((one) => one.cause === cause)
      ?.value ?? 0;

describe('an audience under Civilization III', (): void => {
  const turn = defaultGame.turn.value();

  after((): void => {
    defaultGame.turn.set(turn);
  });

  it('is with any leader they have met, embassy or not', (): void => {
    const may = (met: boolean): boolean => {
      const { game, person, computer } = setUp({ met });

      return mayOpenTalks(
        {
          interactionRegistry: game.interactions,
          ruleRegistry: game.rules,
        } as any,
        person,
        computer
      );
    };

    expect([true, false].map(may)).eql([true, false]);
  });

  it('has what is given each turn run for 20 of them, and no joint research', (): void => {
    const { game, person, computer } = setUp();

    expect(
      lengthOf(
        game,
        new Deal(person, computer, new GoldEachTurnTerm(person, computer, 1))
      )
    )
      .equal(LENGTH)
      .equal(20);
    expect(inRules(JointResearchTerm, game.rules)).equal(false);
  });

  it('has maps traded once either can sail the oceans', (): void => {
    const tradableIn = ({ game, person, computer }: Set): boolean => {
      const maps = new MapsTerm(computer, person);

      return game.rules
        .process(TermAvailable, maps, new Deal(person, computer, maps), null)
        .every((answer) => answer);
    };

    const known = ['person', 'computer'].map((who) => {
      const other = setUp();

      other.game.playerResearch
        .getByPlayer(who === 'person' ? other.person : other.computer)
        .addAdvance(Navigation);

      return tradableIn(other);
    });

    expect([tradableIn(setUp()), ...known]).eql([false, true, true]);
  });

  it('has a leader want more of whoever it dislikes, and nothing more of whoever it likes', (): void => {
    const marginAt = (dislike: number): number => {
        const { game, person, computer } = setUp(),
          none = attitudeOf(game, computer, person);

        remember(game, computer, person, 'test', dislike - none);

        return marginWith(game, computer, person);
      },
      furious = marginAt(11);

    expect(
      [-11, -1, 0, 1].map((dislike) =>
        Number((furious - marginAt(dislike)).toFixed(9))
      )
    ).eql([
      MARGIN_FOR_ATTITUDE.furious,
      MARGIN_FOR_ATTITUDE.furious,
      0.35,
      0.25,
    ]);
    expect(MARGIN_FOR_ATTITUDE.annoyed).greaterThan(
      MARGIN_FOR_ATTITUDE.cautious
    );
    expect(MARGIN_FOR_ATTITUDE.furious).greaterThan(
      MARGIN_FOR_ATTITUDE.annoyed
    );
  });

  it('has a leader warmed by what it is handed over all it wanted', async (): Promise<void> => {
    const set = setUp(),
      { person, computer } = set;

    // Fair, with what it wants on top: no present.
    expect(
      await put(
        set,
        new GoldTerm(person, computer, 46),
        new GoldTerm(computer, person, 40)
      )
    ).equal('Accept');
    expect(held(set, 'gifts')).equal(0);

    expect(await put(set, new GoldTerm(person, computer, 30))).equal('Accept');
    expect(held(set, 'gifts')).equal(0 - 30 / GIFT_FOR_ONE);
  });

  it('weighs what it is given as it was before it had it', async (): Promise<void> => {
    const tiles = Array.from({ length: 400 }, () => ({})),
      sold = setUp({ maps: [[], tiles] }),
      given = setUp({ maps: [tiles, []] });

    [sold, given].forEach(({ game, computer }) =>
      game.playerResearch.getByPlayer(computer).addAdvance(Navigation)
    );

    const { gains } = worthOf(
      given.game,
      new Deal(
        given.person,
        given.computer,
        new MapsTerm(given.person, given.computer)
      ),
      given.computer
    );

    expect(gains).greaterThan(GIFT_FOR_ONE);
    expect(await put(given, new MapsTerm(given.person, given.computer))).equal(
      'Accept'
    );
    expect(held(given, 'gifts')).equal(
      0 - Math.min(10, Math.floor(gains / GIFT_FOR_ONE))
    );

    // Sold for little more than it wanted for it.
    const least = Math.ceil(
      worthOf(
        sold.game,
        new Deal(
          sold.person,
          sold.computer,
          new MapsTerm(sold.computer, sold.person)
        ),
        sold.computer
      ).losses *
        (1 + marginWith(sold.game, sold.computer, sold.person))
    );

    expect(least).greaterThan(GIFT_FOR_ONE);
    expect(
      await put(
        sold,
        new MapsTerm(sold.computer, sold.person),
        new GoldTerm(sold.person, sold.computer, least)
      )
    ).equal('Accept');
    expect(held(sold, 'gifts')).equal(0);
  });

  it('isn’t warmed by a promise, which can still be broken off', async (): Promise<void> => {
    const set = setUp(),
      { person, computer } = set;

    expect(await put(set, new GoldEachTurnTerm(person, computer, 40))).equal(
      'Accept'
    );
    expect(held(set, 'gifts')).equal(0);
  });

  it('is at war until one makes peace, and sells it if it means to fight', async (): Promise<void> => {
    const set = setUp({ hostile: true }),
      { dependencies, game, person, computer } = set,
      { tribute } = stance(dependencies, computer, person);

    expect(tribute).greaterThan(0);
    declareWar(dependencies, computer, person);

    // Nothing at all to one it's fighting.
    expect(
      await put(
        set,
        new GoldTerm(computer, person, 1),
        new GoldTerm(person, computer, 900)
      )
    ).equal('Decline');
    expect(await put(set, ...peaceBetween(set))).equal('Decline');
    expect(atPeace(dependencies, person, computer)).equal(false);

    const price = Math.ceil(tribute * (1 + marginWith(game, computer, person)));

    expect(
      await put(
        set,
        ...peaceBetween(set),
        new GoldTerm(person, computer, price)
      )
    ).equal('Accept');
    expect(atPeace(dependencies, person, computer)).equal(true);
    // Its price is no present.
    expect(held(set, 'gifts')).equal(0);
  });

  it('makes peace again soon after the one they met in, but not after one they made', async (): Promise<void> => {
    const set = setUp(),
      { at, dependencies, person, computer } = set;

    at(55);
    declareWar(dependencies, computer, person);
    // Nor does it sell anything to one it's fighting, though it doesn't mean to go on.
    expect(
      await put(
        set,
        new GoldTerm(computer, person, 1),
        new GoldTerm(person, computer, 900)
      )
    ).equal('Decline');
    expect(await put(set, ...peaceBetween(set))).equal('Accept');

    at(60);
    declareWar(dependencies, computer, person);
    expect(await put(set, ...peaceBetween(set))).equal('Decline');
  });

  it('doesn’t take what a leader asked for itself as a present', async (): Promise<void> => {
    const set = setUp({ hostile: true }),
      { dependencies, game, person, computer } = set;

    // Dearer than any price it would name, and all there is to pay it with.
    game.advances.register(Navigation);
    game.rules.register(new Cost(new Effect((): number => 5000) as any));
    game.playerResearch.getByPlayer(person).addAdvance(Navigation);
    game.playerTreasuries.getByPlayerAndType(person, Gold).set(1);
    declareWar(dependencies, computer, person);

    const negotiation = new OpenedTalks(person, computer, game.rules),
      say = async (step: IAction): Promise<IAction> => {
        negotiation.proceed(step);

        if (step instanceof Resolution) {
          await step.proposal().resolve(step);
        }

        return step;
      };

    await say(negotiation.nextSteps()[0]);
    await say(negotiation.nextSteps()[0]);
    await say(
      replyWith(
        new Deal(person, computer, ...peaceBetween(set)),
        negotiation.nextSteps(),
        game.rules
      ) as IAction
    );

    // It may turn what was put down before it names its own.
    let counter = await say(negotiation.nextSteps()[0]);

    if (!(counter instanceof TableDeal)) {
      counter = await say(
        negotiation
          .nextSteps()
          .find((step) => step instanceof TableDeal && step.by() === computer)!
      );
    }

    expect((counter as TableDeal).by()).equal(computer);
    expect(
      (counter as TableDeal)
        .deal()
        .terms(person)
        .map((term) => term.constructor.name)
    ).include('AdvanceTerm');
    await say(negotiation.nextSteps().find((step) => step instanceof Accept)!);

    expect(atPeace(dependencies, person, computer)).equal(true);
    expect(held(set, 'gifts')).equal(0);
  });

  it('counts only the peace two met in as that, whatever they make on the same turn', async (): Promise<void> => {
    const set = setUp(),
      { at, dependencies, person, computer } = set;

    declareWar(dependencies, computer, person);
    expect(await put(set, ...peaceBetween(set))).equal('Accept');

    at(52);
    declareWar(dependencies, computer, person);
    expect(await put(set, ...peaceBetween(set))).equal('Decline');
  });

  it('has a leader’s demand met with a deal, as if it had been paid', async (): Promise<void> => {
    const set = setUp({ hostile: true }),
      { game, person, computer } = set,
      negotiation = new Negotiation(computer, person, game.rules),
      say = async (step: IAction): Promise<void> => {
        negotiation.proceed(step);

        if (step instanceof Resolution) {
          await step.proposal().resolve(step);
        }
      };

    declareWar(set.dependencies, computer, person);

    for (
      let i = 0;
      i < 20 && !(negotiation.lastInteraction() instanceof DemandTribute);
      i++
    ) {
      const steps = negotiation.nextSteps(),
        last = negotiation.lastInteraction();

      await say(
        steps.find((step) =>
          last instanceof Initiate
            ? step instanceof Accept
            : !(step instanceof Accept)
        ) ?? steps[0]
      );
    }

    const demand = negotiation.lastInteraction() as DemandTribute,
      wants = (demand.tribute() as Gold).value();

    await say(
      replyWith(
        new Deal(person, computer, new GoldTerm(person, computer, wants - 1)),
        negotiation.nextSteps(),
        game.rules
      ) as IAction
    );
    expect(negotiation.nextSteps()[0].constructor.name).equal('Accept');
    await say(negotiation.nextSteps()[0]);

    expect([held(set, 'tribute'), held(set, 'gifts')]).eql([-1, 0]);
  });

  it('withdraws its units from the person’s cities on Chieftain, as at any peace', async (): Promise<void> => {
    const set = setUp(),
      { dependencies, game, person, computer } = set,
      tile = {
        map: () => ({ width: () => 9, height: () => 9 }),
        x: () => 1,
        y: () => 1,
      },
      lost: string[] = [];

    (game.difficulty as any).get = () => ({ level: () => 0 });
    game.cities.register(
      Object.assign(Object.create(City.prototype), {
        player: () => person,
        tile: () => tile,
        destroyed: () => false,
      })
    );
    declareWar(dependencies, computer, person);

    const say = await audience(set);

    game.units.register(
      Object.assign(Object.create(Unit.prototype), {
        player: () => computer,
        tile: () => tile,
        destroyed: () => false,
        hasTrait: () => false,
        destroy: () => lost.push('theirs'),
      })
    );
    expect(await say(...peaceBetween(set))).equal('Accept');
    expect(lost).eql(['theirs']);
  });

  it('has embassies let and exchanged once either can write', async (): Promise<void> => {
    const set = setUp(),
      { game, person, computer } = set,
      exchange = (): Promise<string> =>
        put(
          set,
          new EmbassyTerm(person, computer),
          new EmbassyTerm(computer, person)
        ),
      has = (player: Player, other: Player): boolean =>
        hasEmbassy({ interactionRegistry: game.interactions }, player, other);

    expect(await exchange()).equal('unavailable');
    game.playerResearch.getByPlayer(person).addAdvance(Writing);
    expect(await exchange()).equal('Accept');
    expect([has(person, computer), has(computer, person)]).eql([true, true]);
    expect(held(set, 'embassy')).equal(-2);
  });

  it('has rights of passage once either makes maps, with an embassy, and not from one who can’t stand them', async (): Promise<void> => {
    const set = setUp({ hostile: false }),
      { game, person, computer } = set,
      ask = (): Promise<string> =>
        put(
          set,
          new RightOfPassageTerm(computer, person),
          new GoldTerm(person, computer, 200)
        );

    // Theirs to give, so a person is only told no.
    const why = (): string | undefined =>
      checkDeal(
        new Deal(person, computer, new RightOfPassageTerm(computer, person)),
        game.rules
      )?.reason;

    expect(why()).equal('unavailable');
    game.playerResearch.getByPlayer(computer).addAdvance(MapMaking);
    expect([why(), await ask()]).eql(['unavailable', 'Decline']);

    // Whichever of them has it.
    [
      [person, computer],
      [computer, person],
    ].forEach(([has, of]) => {
      const embassy = new Embassy(has, of, game.rules, game.turn);

      game.interactions.register(embassy);
      expect(why()).equal(undefined);
      game.interactions.unregister(embassy);
    });
    game.interactions.register(
      new Embassy(computer, person, game.rules, game.turn)
    );
    remember(game, computer, person, 'test', 30);
    expect(await ask()).equal('Decline');
    remember(game, computer, person, 'test', -30);

    for (const broke of ['broke-passage', 'broke-passage-with-another']) {
      remember(game, computer, person, broke, 1);
      expect(
        judge(
          game,
          new Deal(
            person,
            computer,
            new RightOfPassageTerm(computer, person),
            new GoldTerm(person, computer, 200)
          ),
          computer
        ).answer
      ).not.equal('agreed');
      game.interactions
        .entries()
        .filter((entry) => (entry as any).cause?.() === broke)
        .forEach((entry) => game.interactions.unregister(entry));
    }

    expect(await ask()).equal('Accept');
    expect(letsThrough(game, computer, person)).equal(true);
    expect(letsThrough(game, person, computer)).equal(false);
    expect(game.extension(agreements).entries()[0].length()).equal(LENGTH);
    expect(held(set, 'right-of-passage')).equal(-5);
  });

  /** What the table says with the leader, whose steps are looked at anew each time. */
  const tableWith = async (set: Set) => {
    const { game, person, computer } = set,
      negotiation = new OpenedTalks(person, computer, game.rules),
      say = async (step: IAction): Promise<IAction> => {
        negotiation.proceed(step);

        if (step instanceof Resolution) {
          await step.proposal().resolve(step);
        }

        return step;
      },
      choices = () =>
        negotiation
          .nextSteps()
          .map((step, index) => ({ id: String(index), step }));

    await say(negotiation.nextSteps()[0]);
    await say(negotiation.nextSteps()[0]);

    return {
      shown: () => tableOf(game, person, choices())!,
      asks: () =>
        tableOf(game, person, choices())!
          .other.map(({ id }) => id)
          .filter((id) => /Embassy|Passage/.test(id)),
      ask: (...rows: { id: string; amount?: number }[]) =>
        askedOn(game, person, choices(), rows) as any,
      put: async (
        ...rows: { id: string; amount?: number }[]
      ): Promise<string> => {
        const { answer } = putOn(game, person, choices(), rows) as any;

        await say(choices().find(({ id }) => id === answer)!.step);

        return (await say(negotiation.nextSteps()[0])).constructor.name;
      },
    };
  };

  it('has a person ask for both at the table, once it can be agreed', async (): Promise<void> => {
    const set = setUp(),
      { game, person, computer } = set,
      learn = (player: Player, AdvanceType: typeof Writing): void => {
        game.playerResearch.getByPlayer(player).addAdvance(AdvanceType);
      },
      passage = 'RightOfPassageTerm:other',
      embassy = 'EmbassyTerm:other',
      table = await tableWith(set);

    // No passage without an embassy, nor for an embassy alone.
    learn(computer, Writing);
    expect(table.asks()).eql([embassy]);
    expect(table.ask({ id: embassy }).would).equal('instead');
    expect(table.ask({ id: embassy }, { id: 'EmbassyTerm:own' }).would).equal(
      'agreed'
    );
    expect(await table.put({ id: embassy }, { id: 'EmbassyTerm:own' })).equal(
      'Accept'
    );
    expect(table.asks()).eql([]);
    learn(computer, MapMaking);
    expect(table.asks()).eql([passage]);

    // One that knows of a passage broken off takes that alone off the table.
    remember(game, computer, person, 'broke-passage-with-another', 1);
    expect(table.ask({ id: passage }, { id: 'GoldTerm:own', amount: 200 })).eql(
      { would: 'never', ids: [passage] }
    );
  });

  it('puts a price on both, with an end to what a great empire asks', (): void => {
    const { game, person, computer } = setUp({ hostile: false }),
      built = (count: number): void => {
        for (let i = 0; i < count; i++) {
          game.cities.register(
            Object.assign(Object.create(City.prototype), {
              player: () => person,
              tile: () => null,
              destroyed: () => false,
            })
          );
        }
      },
      embassy = new EmbassyTerm(person, computer),
      passage = new RightOfPassageTerm(person, computer),
      given = (term: Term): number => valueOf(term, person, game.rules, null),
      got = (term: Term): number => valueOf(term, computer, game.rules, null);

    expect([given(embassy), got(embassy)]).eql([-10, 30]);
    expect([given(passage), got(passage)].map(Math.abs)).eql([0, 0]);
    built(5);
    expect([given(passage), got(passage)]).eql([-30, 50]);
    built(20);
    expect([given(passage), got(passage)]).eql([-72, 120]);
  });

  it('has computer players exchange both', async (): Promise<void> => {
    const { game, person, computer } = setUp({ people: false });

    [person, computer].forEach((player, index) => {
      game.playerResearch.getByPlayer(player).addAdvance(Writing);
      game.playerResearch.getByPlayer(player).addAdvance(MapMaking);
      Array.from({ length: 5 * (index + 1) }, () =>
        game.cities.register(
          Object.assign(Object.create(City.prototype), {
            player: () => player,
            tile: () => null,
            destroyed: () => false,
          })
        )
      );
    });

    const kinds = async (): Promise<string[]> => {
      const deal = dealBetween(game, person, computer)!;

      await carryOut(deal, game.rules);

      return deal.terms().map((term) => term.constructor.name);
    };

    expect(await kinds()).eql(['EmbassyTerm', 'EmbassyTerm']);
    // It gets the use of twice the land, and pays for that as it does.
    expect((await kinds()).sort()).eql([
      'GoldEachTurnTerm',
      'RightOfPassageTerm',
      'RightOfPassageTerm',
    ]);
    expect(dealBetween(game, person, computer)).equal(null);
  });

  it('has pacts of mutual protection once either knows Nationalism, at peace and with an embassy', async (): Promise<void> => {
    const set = setUp(),
      { game, person, computer } = set,
      dependencies = dependenciesOf(game),
      pact = (...more: Term[]): Deal =>
        new Deal(
          person,
          computer,
          new MutualProtectionTerm(person, computer),
          new MutualProtectionTerm(computer, person),
          ...more
        ),
      why = (...more: Term[]): string | undefined =>
        checkDeal(pact(...more), game.rules)?.reason,
      embassy = new Embassy(person, computer, game.rules, game.turn);

    expect(why()).equal('unavailable');
    game.playerResearch.getByPlayer(computer).addAdvance(Nationalism);
    expect(why()).equal('unavailable');
    game.interactions.register(embassy);
    expect(why()).equal(undefined);
    expect(why(new GoldEachTurnTerm(person, computer, 1))).equal(undefined);

    declareWar(dependencies, person, computer);
    expect(why()).equal('unavailable');
  });

  it('has a leader sign one with whoever it likes, that kept the last and is in no other war', async (): Promise<void> => {
    const set = setUp(),
      { game, person, computer } = set,
      dependencies = dependenciesOf(game),
      answer = (): string =>
        judge(
          game,
          new Deal(
            person,
            computer,
            new MutualProtectionTerm(person, computer),
            new MutualProtectionTerm(computer, person)
          ),
          computer
        ).answer,
      feel = (attitude: number): void =>
        remember(
          game,
          computer,
          person,
          'test',
          attitude - attitudeOf(game, computer, person)
        ),
      forget = (cause: string): void =>
        game.interactions
          .entries()
          .filter((entry) => (entry as any).cause?.() === cause)
          .forEach((entry) => game.interactions.unregister(entry));

    game.playerResearch.getByPlayer(person).addAdvance(Nationalism);
    game.interactions.register(
      new Embassy(person, computer, game.rules, game.turn)
    );
    feel(0);
    expect(answer()).equal('refused');
    feel(-1);
    expect(answer()).equal('agreed');

    // However well it likes them otherwise.
    feel(-30);

    for (const broke of ['broke-protection', 'broke-protection-with-another']) {
      remember(game, computer, person, broke, 1);
      expect(answer()).equal('refused');
      forget(broke);
    }

    // Everybody is at war with the barbarians.
    const barbarians = new Player(game.rules);

    barbarians.setCivilization(new Barbarian());
    game.players.register(barbarians);
    declareWar(dependencies, barbarians, person);
    feel(-1);
    expect(answer()).equal('agreed');

    // A war of the person's that it isn't in, and one that it is.
    const third = new Player(game.rules);

    third.setCivilization(new Egyptian());
    game.players.register(third);
    [person, computer].forEach((player) =>
      game.interactions.register(new Contact(player, third, game.rules))
    );
    declareWar(dependencies, third, person);
    feel(-1);
    expect(answer()).equal('refused');
    declareWar(dependencies, third, computer);
    feel(-1);
    expect(answer()).equal('agreed');
  });

  it('has nobody sign one with whoever they’ll never forgive, or are at war with', async (): Promise<void> => {
    const set = setUp(),
      { game, person, computer } = set,
      dependencies = dependenciesOf(game),
      pact = (): Deal =>
        new Deal(
          person,
          computer,
          new MutualProtectionTerm(person, computer),
          new MutualProtectionTerm(computer, person)
        ),
      // What the rules shared with the other games make of it, whatever this one's own do.
      hostile = (): boolean =>
        game.rules
          .get(DealRefused)
          .filter((rule) => rule.id() === 'deals-civ3:refused/hostile')
          .some((rule) => rule.process(pact(), computer) !== null),
      together = (): boolean =>
        game.rules.process(DealValid, pact(), null).every((answer) => answer);

    expect([hostile(), together()]).eql([false, true]);

    const vendetta = new Vendetta(computer, person, new Never(), game.rules);

    game.interactions.register(vendetta);
    expect([hostile(), together()]).eql([true, true]);
    vendetta.expire(computer);
    expect(hostile()).equal(false);

    declareWar(dependencies, person, computer);
    // No peace comes with it, though both sign it.
    expect([hostile(), together()]).eql([true, false]);
  });

  it('has a person sign one at the table, which binds both', async (): Promise<void> => {
    const set = setUp(),
      { game, person, computer } = set;

    game.playerResearch.getByPlayer(person).addAdvance(Nationalism);
    game.interactions.register(
      new Embassy(person, computer, game.rules, game.turn)
    );
    remember(game, computer, person, 'test', -5);

    const table = await tableWith(set);

    expect(await table.put({ id: 'MutualProtectionTerm:both' })).equal(
      'Accept'
    );
    expect(protects(game, person, computer)).equal(true);
    expect(protects(game, computer, person)).equal(true);
    expect(game.extension(agreements).entries()[0].length()).equal(LENGTH);
    expect(held(set, 'mutual-protection')).equal(-10);
  });

  it('has computer players sign them, the one with more behind it paid for that', async (): Promise<void> => {
    const { game, person, computer } = setUp({ people: false });

    game.playerResearch.getByPlayer(person).addAdvance(Nationalism);
    game.interactions.register(
      new Embassy(person, computer, game.rules, game.turn)
    );
    [person, computer].forEach((player, index) => {
      remember(
        game,
        player,
        player === person ? computer : person,
        'test',
        -20
      );
      Array.from({ length: 5 * (index + 1) }, () =>
        game.cities.register(
          Object.assign(Object.create(City.prototype), {
            player: () => player,
            tile: () => null,
            destroyed: () => false,
          })
        )
      );
    });

    const deal = dealBetween(game, person, computer)!;

    expect(
      deal
        .terms()
        .map((term) => term.constructor.name)
        .sort()
    ).eql(['GoldEachTurnTerm', 'MutualProtectionTerm', 'MutualProtectionTerm']);
    await carryOut(deal, game.rules);
    expect(protects(game, computer, person)).equal(true);
  });

  // The person and the computer have an embassy between them and Writing, and have both met the Greeks.
  const withThird = (people: boolean = true) => {
    const set = setUp({ people }),
      { game, person, computer } = set,
      dependencies = dependenciesOf(game),
      third = new Player(game.rules),
      cities = (player: Player, count: number): void =>
        Array.from({ length: count }).forEach(() =>
          game.cities.register(
            Object.assign(Object.create(City.prototype), {
              player: () => player,
              tile: () => null,
              destroyed: () => false,
            })
          )
        ),
      alliance = (theirs: Player = third): Deal =>
        new Deal(
          person,
          computer,
          new AllianceAgainstTerm(person, computer, third),
          new AllianceAgainstTerm(computer, person, theirs)
        );

    third.setCivilization(new Greek());
    game.players.register(third);
    [person, computer].forEach((player) =>
      game.interactions.register(new Contact(player, third, game.rules))
    );
    game.playerResearch.getByPlayer(person).addAdvance(Writing);
    game.interactions.register(
      new Embassy(person, computer, game.rules, game.turn)
    );

    return {
      ...set,
      alliance,
      cities,
      dependencies,
      third,
      feel: (player: Player, other: Player, attitude: number): void =>
        remember(
          game,
          player,
          other,
          'test',
          attitude - attitudeOf(game, player, other)
        ),
    };
  };

  it('has alliances against somebody both have met, with Writing and an embassy, at peace', async (): Promise<void> => {
    const { alliance, computer, dependencies, game, person, third } =
        withThird(),
      why = (): string | undefined => checkDeal(alliance(), game.rules)?.reason,
      stranger = new Player(game.rules);

    expect(why()).equal(undefined);

    stranger.setCivilization(new Greek());
    game.players.register(stranger);
    game.interactions.register(new Contact(person, stranger, game.rules));
    expect(
      checkDeal(
        new Deal(
          person,
          computer,
          new AllianceAgainstTerm(person, computer, stranger),
          new AllianceAgainstTerm(computer, person, stranger)
        ),
        game.rules
      )?.reason
    ).equal('unavailable');

    third.setCivilization(new Barbarian());
    expect(why()).equal('unavailable');
    third.setCivilization(new Greek());
    expect(why()).equal(undefined);

    const research = game.playerResearch.getByPlayer(person);

    game.playerResearch.unregister(research);
    expect(why()).equal('unavailable');
    game.playerResearch.register(research);

    const [embassy] = game.interactions
      .entries()
      .filter((interaction) => interaction instanceof Embassy);

    game.interactions.unregister(embassy);
    expect(why()).equal('unavailable');
    game.interactions.register(embassy);

    declareWar(dependencies, computer, person);
    expect(why()).equal('unavailable');
  });

  it('has a leader fight beside one it likes better than the enemy, and that hasn’t left such a war', async (): Promise<void> => {
    const { alliance, computer, dependencies, feel, game, person, third } =
        withThird(),
      answer = (): string => judge(game, alliance(), computer).answer;

    feel(computer, person, 0);
    feel(computer, third, 1);
    expect(answer()).equal('agreed');
    feel(computer, third, 5);
    feel(computer, person, 1);
    expect(answer()).equal('refused');
    feel(computer, third, 0);
    feel(computer, person, 0);
    expect(answer()).equal('refused');

    // One it's fighting already it needn't like less.
    declareWar(dependencies, third, computer);
    feel(computer, third, 0);
    feel(computer, person, 0);
    expect(answer()).equal('agreed');

    ['broke-alliance', 'broke-alliance-with-another'].forEach((cause) => {
      const before = game.interactions.entries();

      remember(game, computer, person, cause, 2);
      feel(computer, person, -20);
      expect(answer()).equal('refused');
      game.interactions.unregister(
        ...game.interactions
          .entries()
          .filter((entry) => !before.includes(entry))
      );
    });

    // What a person signs is theirs to say.
    feel(person, computer, 20);
    expect(
      refusalsOf(game, alliance(), person).filter(
        ({ reason }) => reason === 'hostile'
      )
    ).eql([]);
  });

  it('shows whom a leader hasn’t met only to those with an embassy with it', async (): Promise<void> => {
    for (const mine of [false, true]) {
      const { alliance, computer, feel, game, person } = withThird(),
        stranger = new Player(game.rules),
        against = new Deal(
          person,
          computer,
          new AllianceAgainstTerm(person, computer, stranger),
          new AllianceAgainstTerm(computer, person, stranger)
        );

      expect(checkDeal(alliance(), game.rules)).equal(null);

      if (!mine) {
        game.interactions.unregister(
          ...game.interactions
            .entries()
            .filter((interaction) => interaction instanceof Embassy)
        );
        game.interactions.register(
          new Embassy(computer, person, game.rules, game.turn)
        );
      }

      stranger.setCivilization(new Greek());
      game.players.register(stranger);
      game.interactions.register(new Contact(person, stranger, game.rules));
      expect(checkDeal(against, game.rules)?.reason).equal(
        mine ? 'unavailable' : undefined
      );
      feel(computer, person, -5);
      feel(computer, stranger, 5);
      expect(judge(game, against, computer).answer).equal('refused');
      game.interactions.register(new Contact(computer, stranger, game.rules));
      feel(computer, stranger, 5);
      expect(judge(game, against, computer).answer).equal('agreed');
    }
  });

  it('has a leader fight nobody it has any agreement with', async (): Promise<void> => {
    const { alliance, computer, feel, game, person, third } = withThird();

    feel(computer, third, 5);
    feel(computer, person, -5);
    expect(judge(game, alliance(), computer).answer).equal('agreed');
    game
      .extension(agreements)
      .register(
        new Agreement(
          third,
          computer,
          [new GoldEachTurnTerm(third, computer, 5)],
          20,
          1
        )
      );
    feel(computer, third, 5);
    expect(judge(game, alliance(), computer).answer).equal('refused');
  });

  it('warns a person whom a peace would break an alliance with', async (): Promise<void> => {
    const set = withThird(),
      { computer, dependencies, game, person, third } = set,
      warned = async (): Promise<string[] | undefined> =>
        (await tableWith(set))
          .shown()
          .both.find(({ kind }) => kind === 'PeaceTerm')?.breaks;

    declareWar(dependencies, computer, person);
    expect(await warned()).equal(undefined);

    // The leader's own promises are its to weigh, and nothing to tell of.
    game
      .extension(agreements)
      .register(
        ...[person, computer].map(
          (one, index) =>
            new Agreement(
              third,
              one,
              [
                new AllianceAgainstTerm(third, one, [computer, person][index]),
                new AllianceAgainstTerm(one, third, [computer, person][index]),
              ],
              20,
              1
            )
        )
      );
    expect(await warned()).eql(['Greek']);
  });

  it('has a leader ask to be paid for leaving a war it promised to fight', async (): Promise<void> => {
    // By nobody, by an alliance, and by a pact it was called on for.
    for (const [promise, gold, isAgreed] of [
      ['none', 0, true],
      ['alliance', 0, false],
      ['alliance', 59, false],
      ['alliance', 80, true],
      ['pact', 59, false],
      ['pact', 80, true],
    ] as [string, number, boolean][]) {
      const set = withThird(),
        { cities, computer, dependencies, feel, game, person, third } = set;

      cities(third, 4);
      declareWar(dependencies, computer, person);

      if (promise === 'alliance') {
        game
          .extension(agreements)
          .register(
            new Agreement(
              third,
              computer,
              [
                new AllianceAgainstTerm(third, computer, person),
                new AllianceAgainstTerm(computer, third, person),
              ],
              20,
              1
            )
          );
      } else if (promise === 'pact') {
        game.interactions.register(
          new AidGiven(computer, third, person, game.rules, game.turn)
        );
      }

      feel(computer, person, 0);
      game.playerTreasuries.getByPlayer(person)[0]?.add(1000);

      expect(
        (await (
          await tableWith(set)
        ).put(
          { id: 'PeaceTerm:both' },
          ...(gold > 0 ? [{ id: 'GoldTerm:own', amount: gold }] : [])
        )) === 'Accept'
      ).equal(isAgreed);
      expect(atPeace(dependencies, computer, person)).equal(isAgreed);
    }
  });

  it('has a leader fight nobody it has a pact with', async (): Promise<void> => {
    const { alliance, computer, feel, game, person, third } = withThird();

    await carryOut(
      new Deal(
        third,
        computer,
        new MutualProtectionTerm(third, computer),
        new MutualProtectionTerm(computer, third)
      ),
      game.rules
    );
    feel(computer, third, 5);
    feel(computer, person, -5);
    expect(judge(game, alliance(), computer).answer).equal('refused');
  });

  it('has a leader fight nobody it’s in another war beside', async (): Promise<void> => {
    const { alliance, computer, feel, game, person, third } = withThird(),
      enemy = new Player(game.rules);

    enemy.setCivilization(new Greek());
    game.players.register(enemy);
    [computer, third].forEach((player) =>
      game.interactions.register(new Contact(player, enemy, game.rules))
    );
    await carryOut(
      new Deal(
        third,
        computer,
        new AllianceAgainstTerm(third, computer, enemy),
        new AllianceAgainstTerm(computer, third, enemy)
      ),
      game.rules
    );
    feel(computer, third, 5);
    feel(computer, person, -5);
    expect(judge(game, alliance(), computer).answer).equal('refused');
  });

  it('has a leader ask to be paid for a war by how big it is, and pay for help by who gives it', async (): Promise<void> => {
    const {
      alliance,
      cities,
      computer,
      dependencies,
      feel,
      game,
      person,
      third,
    } = withThird();

    cities(third, 2);
    cities(person, 20);
    feel(computer, person, -5);
    feel(computer, third, 5);
    expect(judge(game, alliance(), computer)).include({
      answer: 'short',
      // With what it wants over it.
      by: 33,
    });
    declareWar(dependencies, third, computer);
    feel(computer, person, -5);
    // 180 for 12 of them, less what it doesn't count on of anything that runs.
    expect(termWorth(game, alliance().terms(person)[0], computer)).equal(144);
    expect(judge(game, alliance(), computer).answer).equal('agreed');

    // Nor is help from one who is fighting them anyway.
    declareWar(dependencies, person, third);
    expect(termWorth(game, alliance().terms(person)[0], computer)).equal(0);
  });

  it('has a person sign one at the table, which names whom it’s against', async (): Promise<void> => {
    const set = withThird(),
      { computer, dependencies, feel, game, person, third } = set;

    feel(computer, person, -5);
    feel(computer, third, 5);

    const table = await tableWith(set),
      id = `AllianceAgainstTerm:both:${third.id()}`;

    expect(await table.put({ id })).equal('Accept');
    expect(areAlliedAgainst(game, person, computer, third)).equal(true);
    [person, computer].forEach((player) =>
      expect(atWar(dependencies, player, third)).equal(true)
    );
  });

  it('has a computer player at war bring in another, for gold as it fights', async (): Promise<void> => {
    const { cities, computer, dependencies, feel, game, person, third } =
      withThird(false);

    cities(person, 8);
    cities(computer, 8);
    cities(third, 3);
    declareWar(dependencies, third, person);
    feel(computer, person, -5);
    feel(person, computer, -5);
    feel(computer, third, 5);

    const deal = dealBetween(game, person, computer)!;

    expect(
      deal
        .terms()
        .map((term) => term.constructor.name)
        .sort()
    ).eql(['AllianceAgainstTerm', 'AllianceAgainstTerm', 'GoldEachTurnTerm']);
    await carryOut(deal, game.rules);
    expect(atWar(dependencies, computer, third)).equal(true);
  });

  it('has a computer player that finds nobody to help with its wars trade for something else', async (): Promise<void> => {
    const { cities, computer, dependencies, feel, game, person, third } =
        withThird(false),
      enemies = [third, new Player(game.rules), new Player(game.rules)];

    enemies.slice(1).forEach((enemy) => {
      enemy.setCivilization(new Greek());
      game.players.register(enemy);
      [person, computer].forEach((player) =>
        game.interactions.register(new Contact(player, enemy, game.rules))
      );
    });
    cities(person, 8);
    cities(computer, 8);
    enemies.forEach((enemy) => {
      declareWar(dependencies, enemy, person);
      feel(computer, enemy, -9);
    });
    game.playerResearch.getByPlayer(person).addAdvance(MapMaking);
    feel(computer, person, -5);
    feel(person, computer, -5);

    expect(
      dealBetween(game, person, computer)
        ?.terms()
        .map((term) => term.constructor.name)
    ).include('RightOfPassageTerm');
  });

  const embargo = (one: Player, two: Player, against: Player): Deal =>
    new Deal(
      one,
      two,
      new EmbargoTerm(one, two, against),
      new EmbargoTerm(two, one, against)
    );

  it('has embargoes with Nationalism, and none on a barbarian', async (): Promise<void> => {
    const { computer, game, person, third } = withThird(),
      why = (): string | undefined =>
        checkDeal(embargo(person, computer, third), game.rules)?.reason;

    expect(why()).equal('unavailable');
    game.playerResearch.getByPlayer(computer).addAdvance(Nationalism);
    expect(why()).equal(undefined);
    third.setCivilization(new Barbarian());
    expect(why()).equal('unavailable');
  });

  it('has a leader join an embargo on one it likes less, for gold unless it’s at war with them', async (): Promise<void> => {
    const { computer, dependencies, feel, game, person, third } = withThird(),
      deal = embargo(person, computer, third),
      worth = (term: Term, player: Player): number =>
        valueOf(term, player, game.rules);

    game.playerResearch.getByPlayer(person).addAdvance(Nationalism);
    feel(computer, person, -5);
    feel(computer, third, 5);
    expect(judge(game, deal, computer).answer).equal('short');
    expect(deal.terms().map((term) => worth(term, computer))).eql([
      0,
      -EMBARGO_COST,
    ]);

    // Who left an alliance is only kept out of the next one of those.
    remember(game, computer, person, 'broke-alliance-with-another', 2);
    feel(computer, person, -5);
    expect(judge(game, deal, computer).answer).equal('short');

    feel(computer, third, -5);
    expect(judge(game, deal, computer).answer).equal('refused');
    feel(computer, third, 5);
    feel(computer, person, 3);
    expect(judge(game, deal, computer).answer).equal('refused');
    feel(computer, person, -5);

    // Somebody who gives something up by it.
    declareWar(dependencies, third, computer);
    expect(deal.terms().map((term) => worth(term, computer))).eql([
      EMBARGO_WORTH,
      0,
    ]);
    expect(judge(game, deal, computer).answer).equal('agreed');

    // Who is in one already, or at war with them.
    const fourth = new Player(game.rules);

    fourth.setCivilization(new Greek());
    game.players.register(fourth);
    await carryOut(embargo(person, fourth, third), game.rules);
    expect(worth(deal.terms()[0], computer)).equal(0);
    expect(worth(deal.terms()[0], person)).equal(0);
    game
      .extension(agreements)
      .entries()
      .forEach((agreement) => game.extension(agreements).unregister(agreement));
    expect(worth(deal.terms()[0], computer)).equal(EMBARGO_WORTH);
    declareWar(dependencies, third, person);
    expect(worth(deal.terms()[0], computer)).equal(0);
  });

  it('has a computer player at war pay another to join one', async (): Promise<void> => {
    const { computer, dependencies, feel, game, person, third } =
        withThird(false),
      kinds = (): string[] =>
        dealBetween(game, person, computer)
          ?.terms()
          .map((term) => term.constructor.name)
          .sort() ?? [];

    [person, computer].forEach((player) =>
      game.playerResearch.getByPlayer(player).addAdvance(Nationalism)
    );
    feel(computer, person, -5);
    feel(person, computer, -5);
    feel(computer, third, 5);
    expect(kinds()).not.include('EmbargoTerm');

    declareWar(dependencies, third, person);
    expect(kinds()).eql(['EmbargoTerm', 'EmbargoTerm', 'GoldEachTurnTerm']);
    await carryOut(dealBetween(game, person, computer)!, game.rules);
    expect(isEmbargoed(game, third, computer)).equal(true);
  });

  it('has a leader sell communications with whom it has met, with Printing Press', async (): Promise<void> => {
    const set = setUp({ people: true }),
      { game, person, computer } = set,
      [third, hidden] = [new Player(game.rules), new Player(game.rules)],
      dependencies = dependenciesOf(game),
      asked = (): number =>
        game.rules
          .process(TermAsked, computer, person, ContactTerm as any)
          .flat().length;

    [third, hidden].forEach((player) => {
      player.setCivilization(new Greek());
      game.players.register(player);
    });
    game.interactions.register(new Contact(computer, third, game.rules));

    const term = new ContactTerm(computer, person, third),
      deal = new Deal(computer, person, term);

    expect(asked()).equal(0);
    expect(checkDeal(deal, game.rules)?.reason).equal('unavailable');
    game.playerResearch.getByPlayer(person).addAdvance(PrintingPress);
    expect(checkDeal(deal, game.rules)).equal(null);
    // One it hasn't met either isn't named.
    expect(asked()).equal(1);
    expect(valueOf(term, person, game.rules)).equal(25);
    expect(CONTACT_WORTH).below(EMBASSY_WORTH);
    expect(judge(game, deal, computer)).include({ answer: 'short' });

    const table = await tableWith(set);

    expect(
      await table.put(
        { id: `ContactTerm:other:${third.id()}`, amount: null } as any,
        { id: 'GoldTerm:own', amount: 100 }
      )
    ).equal('Accept');
    expect(haveMet(dependencies, person, third)).equal(true);
    expect(atPeace(dependencies, person, third)).equal(true);
  });

  it('has computer players trade it only once they can, and other things till then', async (): Promise<void> => {
    const { game, person, computer } = setUp({ people: false }),
      research = game.playerResearch.getByPlayer(person),
      purse = game.playerTreasuries.getByPlayerAndType(person, Gold),
      terms = (): string[] =>
        dealBetween(game, person, computer)
          ?.terms()
          .map((term) => term.constructor.name)
          .sort() ?? [];

    Array.from({ length: 5 }).forEach(() => {
      const third = new Player(game.rules);

      third.setCivilization(new Greek());
      game.players.register(third);
      game.interactions.register(new Contact(computer, third, game.rules));
    });
    research.addAdvance(Writing);
    expect(terms()).eql(['EmbassyTerm', 'EmbassyTerm']);
    // Nor do those it can't pay for.
    research.addAdvance(PrintingPress);
    purse.set(0);
    expect(terms()).eql(['EmbassyTerm', 'EmbassyTerm']);

    purse.set(1000);
    await carryOut(dealBetween(game, person, computer)!, game.rules);
    expect(terms()).eql(['ContactTerm', 'GoldTerm']);
  });

  // The computer has a capital joined to the person's by Airports, with Wine three times and Iron once by it. Theirs makes
  //  one citizen happy with each kind of luxury.
  const withResources = (people: boolean = true) => {
    const set = setUp({ people }),
      { game, person, computer } = set,
      sources = new Map<Player, [typeof Wine, number][]>([
        [
          computer,
          [
            [Wine, 3],
            [Iron, 1],
          ],
        ],
        [person, [[Dyes, 2]]],
      ]),
      tileOf = (name: string): any => ({ getNeighbours: () => [], name });

    registerResources(game);
    registerResourceTerm(game);
    [person, computer].forEach((player) => {
      const tile = tileOf('capital'),
        terrain = {},
        city = Object.assign(Object.create(City.prototype), {
          player: () => player,
          tile: () => tile,
          tiles: () => ({ entries: () => [tile] }),
          destroyed: () => false,
        });

      tile.terrain = () => terrain;
      game.cities.register(city);
      game.cityImprovements.register(
        new Palace(city, game.rules),
        new Airport(city, game.rules)
      );
      sources
        .get(player)!
        .forEach(([Resource, count]) =>
          Array.from({ length: count }).forEach(() =>
            game.terrainFeatures.register(new Resource(terrain as any))
          )
        );
      game.playerResearch.getByPlayer(player).addAdvance(IronWorking);
    });

    return {
      ...set,
      // More cities of theirs, joined to the first.
      grow: (player: Player, count: number = 5): void => {
        const [city] = game.cities.getByPlayer(player);

        Array.from({ length: count }).forEach(() => {
          const tile = { ...city.tile() },
            other = Object.assign(Object.create(City.prototype), city, {
              tile: () => tile,
            });

          game.cities.register(other);
          game.cityImprovements.register(new Airport(other, game.rules));
        });
      },
      lent: (Resource: typeof Wine, amount: number = 1): ResourceTerm =>
        new ResourceTerm(computer, person, Resource, amount),
    };
  };

  it('has a resource worth what it does for whoever borrows it, and lent for part of that', (): void => {
    const { computer, game, grow, lent, person } = withResources();

    expect(valueOf(lent(Wine), person, game.rules)).equal(LENGTH);
    expect(termWorth(game, lent(Wine), computer)).equal(-7);
    expect(termWorth(game, lent(Wine, 2), computer)).equal(-14);
    expect(
      judge(game, new Deal(computer, person, lent(Wine)), computer)
    ).include({ answer: 'short' });

    grow(person);
    expect(valueOf(lent(Wine), person, game.rules)).equal(6 * LENGTH);
    expect(termWorth(game, lent(Wine), computer)).equal(-42);
  });

  it('has a leader keep its last of anything, and say how many it could spare', (): void => {
    const { computer, game, lent, person } = withResources(),
      refusals = (term: ResourceTerm): [string, number | null][] =>
        refusalsOf(game, new Deal(computer, person, term), term.from()).map(
          ({ atMost, reason }) => [
            reason,
            (atMost as ResourceTerm | undefined)?.amount() ?? null,
          ]
        );

    expect(refusals(lent(Wine, 2))).eql([]);
    expect(refusals(lent(Wine, 3))).eql([['last', 2]]);
    expect(
      game.rules
        .process(TermAsked, computer, person, ResourceTerm as any)
        .flat()
        .map(({ most }) => most)
        .sort()
    ).eql([1, 3]);
    expect(refusals(lent(Iron))).eql([['last', null]]);

    // One that it lends already isn't its to spare.
    game
      .extension(agreements)
      .register(new Agreement(computer, person, [lent(Wine)], LENGTH, 1));
    expect(refusals(lent(Wine))).eql([]);
    expect(refusals(lent(Wine, 2))).eql([['last', 1]]);
    // Nor any cheaper for somebody who has one, and no use for another.
    expect(valueOf(lent(Wine), person, game.rules)).equal(0);
    expect(valueOf(lent(Wine), computer, game.rules)).equal(-7);

    // A person may lend theirs.
    expect(refusals(new ResourceTerm(person, computer, Dyes, 2))).eql([]);
  });

  it('has a person ask a leader for one, by how many it has', async (): Promise<void> => {
    const set = withResources(),
      { game, computer, person } = set,
      table = await tableWith(set),
      wine = `ResourceTerm:other:Wine`;

    expect(
      await table.put(
        { id: wine, amount: 1 },
        { id: 'ResourceTerm:own:Dyes', amount: 1 }
      )
    ).equal('Accept');
    expect(
      networkOf(game).sources(game.cities.getByPlayer(person)[0], Wine)
    ).equal(1);
    expect(
      networkOf(game).sources(game.cities.getByPlayer(computer)[0], Dyes)
    ).equal(1);
  });

  it('has two people offer each other all that a leader’s table has', (): void => {
    const { computer: friend, game, person } = withResources(),
      dependencies = dependenciesOf(game),
      third = new Player(game.rules);

    third.setCivilization(new Greek());
    game.players.register(third);
    [person, friend].forEach((player) =>
      game.interactions.register(new Contact(player, third, game.rules))
    );
    game.interactions.register(
      new Embassy(person, friend, game.rules),
      new Embassy(friend, person, game.rules)
    );
    // The friend has met somebody that the person hasn't.
    const fourth = new Player(game.rules);

    fourth.setCivilization(new Roman());
    game.players.register(fourth);
    game.interactions.register(new Contact(friend, fourth, game.rules));
    [Writing, MapMaking, Nationalism, PrintingPress].forEach((AdvanceType) =>
      game.playerResearch.getByPlayer(person).addAdvance(AdvanceType)
    );

    const { both, other, own } = tableBetween(game, person, 'Egyptian')!,
      kinds = (rows: { kind: string }[]): string[] => [
        ...new Set(rows.map(({ kind }) => kind)),
      ],
      pact = both.find(({ kind }) => kind === 'MutualProtectionTerm')!,
      wine = other.find(({ kind }) => kind === 'ResourceTerm')!;

    expect(atPeace(dependencies, person, friend)).equal(true);
    expect(kinds(both)).include.members([
      'AllianceAgainstTerm',
      'EmbargoTerm',
      'MutualProtectionTerm',
    ]);
    expect(kinds(own)).include.members(['ResourceTerm', 'RightOfPassageTerm']);
    expect(kinds(other)).include.members([
      'ContactTerm',
      'ResourceTerm',
      'RightOfPassageTerm',
    ]);
    expect(
      failureOf(game, person, 'Egyptian', [
        { id: pact.id },
        { id: wine.id, amount: 1 },
      ])
    ).equal(null);
  });

  it('has an alliance or a peace offered between two people say all that comes of it', async (): Promise<void> => {
    const {
        computer: ann,
        dependencies,
        game,
        person: bob,
        third,
      } = withThird(),
      offers = dependencies as unknown as Parameters<typeof makeOffer>[0],
      send = async (deal: Deal): Promise<Offer> => {
        const offer = makeOffer(offers, deal) as Offer;

        endTurn(offers, ann);
        await startTurn(offers, bob);

        return offer;
      },
      // What the one it was sent to is told of it, and warned of on the table it opens.
      told = (offer: Offer) =>
        toldOf(game, offer, bob)?.rows.map(({ about, kind }) => ({
          about,
          kind,
        })),
      warned = (offer: Offer) =>
        tableBetween(game, bob, 'Egyptian', offer.id())!
          .both.filter(({ breaks }) => breaks !== undefined)
          .map(({ breaks, kind }) => [kind, breaks]),
      signed = (Kind: any, ...against: Player[]): Deal =>
        new Deal(
          ann,
          bob,
          new Kind(ann, bob, ...against),
          new Kind(bob, ann, ...against)
        );

    // An alliance alone names whom it's against, and what they had with them that it ends.
    declareWar(dependencies, ann, third);
    game
      .extension(agreements)
      .register(
        new Agreement(
          bob,
          third,
          [new RightOfPassageTerm(bob, third)],
          LENGTH,
          1
        )
      );

    const alliance = await send(signed(AllianceAgainstTerm, third));

    expect(told(alliance)).eql([
      { about: { against: 'Greek' }, kind: 'AllianceAgainstTerm' },
    ]);
    expect(warned(alliance)).eql([['AllianceAgainstTerm', ['Greek']]]);
    expect(await answerOffer(offers, alliance, true)).equal('accepted');
    expect(atWar(dependencies, bob, third)).equal(true);

    // Peace alone needs no table, until it breaks something.
    declareWar(dependencies, ann, bob);
    game
      .extension(agreements)
      .getByPlayer(bob)
      .forEach((agreement) => game.extension(agreements).unregister(agreement));

    const peace = await send(signed(PeaceTerm));

    expect(toldOf(game, peace, bob)).equal(null);
    game
      .extension(agreements)
      .register(
        new Agreement(
          third,
          bob,
          [
            new AllianceAgainstTerm(third, bob, ann),
            new AllianceAgainstTerm(bob, third, ann),
          ],
          LENGTH,
          1
        )
      );
    expect(told(peace)?.map(({ kind }) => kind)).eql(['PeaceTerm']);
    expect(warned(peace)).eql([['PeaceTerm', ['Greek']]]);
    expect(await answerOffer(offers, peace, true)).equal('accepted');
    expect(areAlliedAgainst(game, bob, third, ann)).equal(false);
  });

  it('has computer players lend each other what they can spare', (): void => {
    const { computer, game, grow, person } = withResources(false);

    grow(person);

    const deal = dealBetween(game, person, computer)!;

    expect(
      deal
        .terms(computer)
        .map((term) => [
          (term as ResourceTerm).resource?.().name,
          (term as ResourceTerm).amount?.(),
        ])
    ).eql([['Wine', 1]]);
  });

  // Each has a capital, and what `of` makes there or elsewhere for them.
  const withWorkers = (people: boolean = true) => {
    const set = withResources(people),
      { game, person, computer } = set,
      looked: [Player, Tile][] = [],
      place = (Type: typeof Workers, player: Player, tile?: any): Unit => {
        const unit = new Type(
          null,
          player,
          tile ?? game.cities.getByPlayer(player)[0].tile(),
          game.rules
        );

        // Nothing of the world is here to be seen, but who would have looked from where is.
        unit.applyVisibility = () => looked.push([unit.player(), unit.tile()]);
        game.units.register(unit);

        return unit;
      };

    registerUnitTerm(game);

    return {
      ...set,
      looked,
      place,
      asked: (from: Player, to: Player): Unit[] =>
        game.rules
          .process(TermAsked, from, to, UnitTerm as any)
          .flat()
          .map(({ term }) => (term as UnitTerm).unit()),
    };
  };

  it('has Workers given from one capital to the other, and nobody else', async (): Promise<void> => {
    const { asked, computer, game, person, place } = withWorkers(),
      workers = place(Workers, computer),
      settlers = place(Settlers as any, computer),
      away = place(Workers, computer, {
        getNeighbours: () => [],
      }),
      mayGive = (unit: Unit): string | undefined =>
        checkDeal(
          new Deal(person, computer, new UnitTerm(computer, person, unit)),
          game.rules
        )?.reason;

    expect([workers, settlers, away].map(mayGive)).eql([
      undefined,
      'unavailable',
      'unavailable',
    ]);
    expect(asked(computer, person).map((unit) => unit === workers)).eql([true]);

    await carryOut(
      new Deal(person, computer, new UnitTerm(computer, person, workers)),
      game.rules
    );

    expect([
      workers.player() === person,
      workers.tile() === game.cities.getByPlayer(person)[0].tile(),
      nationOf(workers, game) === computer,
    ]).eql([true, true, true]);

    // Given back, they are among their own.
    await carryOut(
      new Deal(person, computer, new UnitTerm(person, computer, workers)),
      game.rules
    );
    expect([
      workers.player() === computer,
      nationOf(workers, game) === computer,
    ]).eql([true, true]);
  });

  it('shows whoever is given Workers only what is round their own capital', async (): Promise<void> => {
    const { computer, game, looked, person, place } = withWorkers(),
      workers = place(Workers, computer),
      [home, left] = [person, computer].map((player) =>
        game.cities.getByPlayer(player)[0].tile()
      ),
      gone: unknown[] = [];

    // As whoever changes sides looks about them, in every rule set.
    game.rules.register(
      new Transferred(
        new Effect((unit: Unit): void => unit.applyVisibility())
      ) as any
    );
    game.engine.on('deals:unit-left', (unit: Unit, from: Tile) =>
      gone.push([unit === workers, from === left])
    );

    await carryOut(
      new Deal(person, computer, new UnitTerm(computer, person, workers)),
      game.rules
    );

    expect(looked.length > 0).equal(true);
    expect(
      looked.every(([player, tile]) => player === person && tile === home)
    ).equal(true);
    expect(gone).eql([[true, true]]);
  });

  it('has Workers worth no more than they cost to whoever has enough', (): void => {
    const { computer, game, person, place } = withWorkers(),
      terms = [0, 1].map(
        () => new UnitTerm(computer, person, place(Workers, computer))
      ),
      worth = (): number[] =>
        terms.map((term) =>
          termWorth(game, term, person, new Deal(person, computer, ...terms))
        );

    // One for their only city.
    expect(worth()).eql([WORKER_WORTH, 0]);
    place(Workers, person);
    expect(worth()).eql([0, 0]);
  });

  it('has nobody given Workers who has no capital', (): void => {
    const { asked, computer, game, person, place } = withWorkers();

    place(Workers, computer);
    game.cityImprovements
      .entries()
      .filter(
        (improvement) =>
          improvement instanceof Palace &&
          improvement.city().player() === person
      )
      .forEach((palace) => game.cityImprovements.unregister(palace));

    expect(asked(computer, person).length).equal(0);
  });

  it('has Workers worth more to whoever gives them up than to whoever gets them', (): void => {
    const { computer, game, person, place } = withWorkers(),
      term = new UnitTerm(computer, person, place(Workers, computer));

    // What they cost to build isn't known here.
    expect(
      [person, computer].map((player) => termWorth(game, term, player))
    ).eql([WORKER_WORTH, 0 - WORKER_COST]);
  });

  it('has a map of a territory given with Navigation, and worth nothing beside one of the world', (): void => {
    const maps: any[][] = [[], []],
      { computer, game, person } = setUp({ maps }),
      land = Array.from({ length: 8 }, (_, index) => ({ name: index })),
      // A city as far as the registry that lists it by its player is concerned.
      city = Object.assign(Object.create(City.prototype), {
        player: () => computer,
      }),
      territory = new TerritoryMapTerm(computer, person),
      check = (): string | undefined =>
        checkDeal(new Deal(person, computer, territory), game.rules)?.reason,
      worth = (...terms: Term[]): number =>
        termWorth(
          game,
          territory,
          person,
          new Deal(person, computer, territory, ...terms)
        );

    // Whoever holds it has seen it.
    maps[1].push(...land);
    game.cities.register(city);
    land.forEach((tile) => game.extension(tileOwners).claim(tile as any, city));

    expect(check()).equal('unavailable');
    game.playerResearch.getByPlayer(person).addAdvance(Navigation);
    expect(check()).equal(undefined);
    expect(
      checkDeal(
        new Deal(person, computer, new TerritoryMapTerm(person, computer)),
        game.rules
      )?.reason
    ).equal('invalid');

    expect(worth()).equal(8 * TILE_SEEN);
    expect(worth(new MapsTerm(computer, person))).equal(0);
    maps[0].push(...land);
    expect(worth()).equal(0);
  });

  it('has the computer players trade more with each other the higher the level', (): void => {
    const sold = (people: boolean, level: any): [boolean, boolean] => {
      const { computer, game, person } = setUp({ people });

      game.difficulty.set(level);

      const deal = new Deal(
        person,
        computer,
        new GoldTerm(person, computer, 70),
        new GoldTerm(computer, person, 100)
      );

      return [
        judge(game, deal, computer, 0, tradeRate(game, computer, person))
          .answer === 'agreed',
        judge(game, deal, computer).answer === 'agreed',
      ];
    };

    expect([sold(false, Deity), sold(false, Regent), sold(true, Deity)]).eql([
      [true, false],
      [false, false],
      [false, false],
    ]);
  });
});
