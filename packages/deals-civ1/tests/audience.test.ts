import { Aggressive, Friendly } from '@civ-clone/civ1-civilization/Traits';
import {
  CARRIES_ON,
  PATIENCE,
  PEACE_EVERY,
  SETTLES_FOR,
  WELCOMES_PEACE,
  register,
} from '../registerRules';
import {
  dealPut,
  failureOf,
  tableBetween,
  toldOf,
} from '@civ-clone/deals/between';
import { askedOn, putOn, rowsOf, tableOf } from '@civ-clone/deals/rows';
import AIClient from '@civ-clone/core-ai-client/AIClient';
import Accept from '@civ-clone/core-diplomacy/Proposal/Accept';
import Advance from '@civ-clone/core-science/Advance';
import AdvanceTerm from '@civ-clone/base-deal-term-advance/AdvanceTerm';
import Barbarian from '@civ-clone/base-civilization-barbarian/Barbarian';
import City from '@civ-clone/core-city/City';
import Civilization from '@civ-clone/core-civilization/Civilization';
import Client from '@civ-clone/core-client/Client';
import Cost from '@civ-clone/core-science/Rules/Cost';
import Deal from '@civ-clone/core-deal/Deal';
import Decline from '@civ-clone/core-diplomacy/Proposal/Decline';
import DemandTribute from '@civ-clone/library-diplomacy/Proposals/DemandTribute';
import Dialogue from '@civ-clone/core-diplomacy/Negotiation/Dialogue';
import Effect from '@civ-clone/core-rule/Effect';
import CancelTreaty from '@civ-clone/library-diplomacy/Proposals/CancelTreaty';
import EndTreatyTerm from '@civ-clone/base-deal-term-end-treaty/EndTreatyTerm';
import ExchangeKnowledge from '@civ-clone/library-diplomacy/Proposals/ExchangeKnowledge';
import Game from '@civ-clone/core-game/Game';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import GoldEachTurnTerm from '@civ-clone/base-deal-term-gold-each-turn/GoldEachTurnTerm';
import GoldTerm from '@civ-clone/base-deal-term-gold/GoldTerm';
import HasEmbassy from '@civ-clone/base-diplomacy/Rules/HasEmbassy';
import { IAction } from '@civ-clone/core-diplomacy/Negotiation/Action';
import Initiate from '@civ-clone/core-diplomacy/Negotiation/Initiate';
import Leader from '@civ-clone/core-civilization/Leader';
import MapsTerm from '@civ-clone/base-deal-term-maps/MapsTerm';
import MilitaryStrength from '@civ-clone/core-power/Rules/MilitaryStrength';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import Never from '@civ-clone/core-diplomacy/Expiries/Never';
import OfferPeace from '@civ-clone/library-diplomacy/Proposals/OfferPeace';
import OpenedTalks from '@civ-clone/base-diplomacy/OpenedTalks';
import Peace from '@civ-clone/base-diplomacy-declaration-peace/Peace';
import PeaceTerm from '@civ-clone/base-deal-term-peace/PeaceTerm';
import Player from '@civ-clone/core-player/Player';
import PlayerResearch from '@civ-clone/core-science/PlayerResearch';
import PlayerTreasury from '@civ-clone/core-treasury/PlayerTreasury';
import PlayerWorld from '@civ-clone/core-player-world/PlayerWorld';
import ProposeDeal from '@civ-clone/core-diplomacy/Negotiation/ProposeDeal';
import Rank from '@civ-clone/core-power/Rules/Rank';
import Resolution from '@civ-clone/core-diplomacy/Proposal/Resolution';
import TableDeal from '@civ-clone/deals/TableDeal';
import Term from '@civ-clone/core-deal/Term';
import Terminate from '@civ-clone/core-diplomacy/Negotiation/Terminate';
import TurnStart from '@civ-clone/core-player/Rules/TurnStart';
import Unit from '@civ-clone/core-unit/Unit';
import Vendetta from '@civ-clone/library-diplomacy/Declarations/Vendetta';
import { agreements } from '@civ-clone/core-agreement/Agreement';
import { atPeace } from '@civ-clone/civ1-diplomacy/lib/standing';
import { dependenciesOf } from '@civ-clone/civ1-diplomacy/registerRules';
import { expect } from 'chai';
import makeContact from '@civ-clone/base-diplomacy-interaction-contact/makeContact';
import { marginWith } from '@civ-clone/deals/worth';
import { mayOpenTalks } from '@civ-clone/base-diplomacy/lib/mayOpenTalks';
import { mayTrade } from '@civ-clone/deals/trade';
import { defaultGame } from '@civ-clone/core-game/defaultGame';
import {
  OfferRefused,
  answerOffer,
  endTurn,
  makeOffer,
  startTurn,
} from '@civ-clone/base-diplomacy/lib/offers';
import { agreedBy, breakOffById } from '@civ-clone/deals/agreed';
import Offer from '@civ-clone/base-diplomacy/Offer';
import PlayerGovernment from '@civ-clone/core-government/PlayerGovernment';
import { Republic } from '@civ-clone/library-government/Governments';
import UnitTerm from '@civ-clone/base-deal-term-unit/UnitTerm';
import JointResearchTerm from '@civ-clone/base-deal-term-joint-research/JointResearchTerm';
import { patience } from '@civ-clone/base-diplomacy/lib/patience';
import registerAgreements from '@civ-clone/core-agreement/registerRules';
import registerCiv1 from '@civ-clone/civ1-diplomacy/registerRules';
import registerDeals from '@civ-clone/deals/registerRules';
import registerEachTurn from '@civ-clone/base-deal-term-gold-each-turn/registerRules';
import registerJointResearch from '@civ-clone/base-deal-term-joint-research/registerRules';
import { replyWith } from '@civ-clone/deals/reply';

class Bronze extends Advance {}
class Writing extends Advance {}
class Pottery extends Advance {}

class Greek extends Civilization {}
class English extends Civilization {}
class Zulu extends Civilization {}

const COST = 100;

const setUp = ({
  gold = [1000, 1000, 1000],
  known = [[], [], []],
  embassy = true,
  peace = true,
  // The person leads the world and the others give them an ultimatum.
  hostile = false,
  // Which of them people play.
  people = [0],
  met = true,
  deals = true,
}: {
  gold?: number[];
  known?: (typeof Advance)[][];
  embassy?: boolean;
  peace?: boolean;
  hostile?: boolean;
  people?: number[];
  met?: boolean;
  deals?: boolean;
} = {}) => {
  const game = new Game();

  (game as any).rng = Object.assign(() => 0.5, {
    calls: () => 0,
    restore: () => {},
    seed: () => 1,
  });
  registerAgreements(game);
  registerEachTurn(game);
  registerJointResearch(game);
  registerCiv1(game);

  if (deals) {
    registerDeals(game);
    register(game);
  }

  const players: Player[] = [];

  game.rules.register(
    new Cost(new Effect((): number => COST) as any),
    new MilitaryStrength(new Effect(() => ({ attack: 0, defence: 0 })) as any),
    new Rank(
      new Effect((player: Player) =>
        hostile && players.indexOf(player) === 0 ? 7 : 4
      )
    ),
    new HasEmbassy(
      new Effect((player: Player): boolean => embassy && player === players[0])
    )
  );

  gold.forEach((amount, index) => {
    const player = new Player(game.rules),
      treasury = new PlayerTreasury(player, Gold, game.cityBuilds, game.rules),
      research = new PlayerResearch(player, game.advances, game.rules);

    treasury.set(amount);
    players.push(player);
    player.setCivilization(new [Greek, English, Zulu][index]());
    game.players.register(player);
    game.playerTreasuries.register(treasury);
    game.playerResearch.register(research);
    game.clients.register(
      people.includes(index) ? new Client(player) : new AIClient(player)
    );
    known[index].forEach((AdvanceType) => research.addAdvance(AdvanceType));
  });

  if (hostile) {
    players.forEach((player, index) =>
      Array.from({ length: index === 0 ? 5 : 2 }, () =>
        game.cities.register(
          Object.assign(Object.create(City.prototype), {
            player: () => player,
            tile: () => null,
            destroyed: () => false,
          })
        )
      )
    );
  }

  // A treaty is dated by the game's own turn.
  const at = (turn: number): void => {
      game.turn.set(turn);
      defaultGame.turn.set(turn);
    },
    [person, computer, third] = players,
    dependencies = dependenciesOf(game),
    sign = (one: Player, other: Player): Peace => {
      const treaty = new Peace(one, other, new Never(), game.rules);

      game.interactions.register(treaty);

      return treaty;
    };

  at(50);

  if (met) {
    players.forEach((one, index) =>
      players
        .slice(index + 1)
        .forEach((other) =>
          makeContact(game.interactions, one, other, game.rules, game.turn)
        )
    );
  }

  const treaty = peace ? sign(computer, person) : null;

  at(hostile ? 250 : 100);

  return {
    at,
    game,
    dependencies,
    person,
    computer,
    third,
    sign,
    treaty,
    purse: () =>
      players.map((player) =>
        game.playerTreasuries.getByPlayerAndType(player, Gold).value()
      ),
    knows: (player: Player, AdvanceType: typeof Advance) =>
      game.playerResearch.getByPlayer(player).completed(AdvanceType),
  };
};

type Set = ReturnType<typeof setUp>;

const nameOf = (step: IAction): string =>
    step instanceof Resolution
      ? `${step.constructor.name} ${step.proposal().constructor.name}`
      : step.constructor.name,
  names = (steps: IAction[]): string[] => steps.map(nameOf),
  say = async (negotiation: Negotiation, step: IAction): Promise<IAction> => {
    negotiation.proceed(step);

    if (step instanceof Resolution) {
      await step.proposal().resolve(step);
    }

    return step;
  },
  only = (negotiation: Negotiation): IAction => {
    const steps = negotiation.nextSteps();

    expect(names(steps)).length(1);

    return steps[0];
  },
  /** Asks for an audience and is received. */
  open = async ({ game, person, computer }: Set): Promise<Negotiation> => {
    const negotiation = new OpenedTalks(person, computer, game.rules);

    await say(negotiation, only(negotiation));
    expect(names([await say(negotiation, only(negotiation))])).eql([
      'Accept Initiate',
    ]);

    return negotiation;
  },
  /** Puts `terms`, and gives the leader's answer. */
  put = async (
    negotiation: Negotiation,
    { game, person, computer }: Set,
    ...terms: Term[]
  ): Promise<string> => {
    const step = replyWith(
      new Deal(person, computer, ...terms),
      negotiation.nextSteps(),
      game.rules
    );

    if ('reason' in step) {
      return step.reason;
    }

    await say(negotiation, step as IAction);

    return nameOf(await say(negotiation, only(negotiation)));
  },
  turnStarts = (game: Game, player: Player): void => {
    game.rules.process(TurnStart, player);
  };

/** A unit with a player and no more to it. */
const standIn = (player: Player): Unit =>
    Object.assign(Object.create(Unit.prototype), {
      player: () => player,
      tile: () => null,
      destroyed: () => false,
      hasTrait: () => false,
    }),
  treatyOf = ({ person, computer }: Set): Term[] => [
    new PeaceTerm(person, computer),
    new PeaceTerm(computer, person),
  ],
  breakPeace = ({ game, person, computer }: Set): void =>
    game.interactions.getByPlayers(person, computer).forEach((interaction) => {
      if (interaction instanceof Peace && interaction.active()) {
        interaction.expire(person);
      }
    });

describe('an audience under Civilization', (): void => {
  const turn = defaultGame.turn.value();

  after((): void => {
    defaultGame.turn.set(turn);
  });

  it('is for a person with an embassy, and no one else', (): void => {
    const may = (set: Set, from: Player, to: Player): boolean =>
        mayOpenTalks(
          {
            interactionRegistry: set.game.interactions,
            ruleRegistry: set.game.rules,
          } as any,
          from,
          to
        ),
      set = setUp();

    expect(may(set, set.person, set.computer)).true;
    expect(may(set, set.computer, set.person)).false;
    expect(may(set, set.computer, set.third)).false;
    expect(may(set, set.person, set.person)).false;

    const without = setUp({ embassy: false });

    expect(may(without, without.person, without.computer)).false;

    // Nor between two people, or with one they haven't met.
    const two = setUp({ people: [0, 1] }),
      strangers = setUp({ met: false, peace: false });

    expect(may(two, two.person, two.computer)).false;
    expect(may(two, two.person, two.third)).true;
    expect(may(strangers, strangers.person, strangers.computer)).false;

    set.computer.setCivilization(new Barbarian());
    expect(may(set, set.person, set.computer)).false;
  });

  it('has the table, and a way out', async (): Promise<void> => {
    const set = setUp({ known: [[Writing], [Bronze], []] }),
      negotiation = await open(set),
      steps = negotiation.nextSteps();

    expect(names(steps).sort()).eql(['TableDeal', 'Terminate']);

    const choices = steps.map((step, index) => ({ id: `${index}`, step })),
      table = tableOf(set.game, set.person, choices)!;

    expect(table.own.map(({ kind }) => kind)).include('AdvanceTerm');
    expect(table.other.map(({ id }) => id)).include('AdvanceTerm:other:Bronze');
    // It is already.
    expect(table.both).eql([]);
    expect(table.others).eql([]);

    await say(negotiation, steps.find((step) => step instanceof Terminate)!);
    expect(negotiation.terminated()).true;
  });

  it('sells an advance for enough, and carries it out', async (): Promise<void> => {
    const set = setUp({ known: [[], [Bronze], []] }),
      { person, computer, purse, knows } = set,
      negotiation = await open(set),
      buy = (amount: number): Promise<string> =>
        put(
          negotiation,
          set,
          new AdvanceTerm(computer, person, Bronze),
          new GoldTerm(person, computer, amount)
        );

    expect(await buy(100)).equal('Accept TableDeal');
    expect(knows(person, Bronze)).true;
    expect(purse()).eql([900, 1100, 1000]);
    expect(names(negotiation.nextSteps()).sort()).eql([
      'TableDeal',
      'Terminate',
    ]);
  });

  it('may have a deal put back', async (): Promise<void> => {
    const set = setUp({ known: [[], [Bronze], []] }),
      { person, computer, purse } = set,
      negotiation = await open(set);

    expect(
      await put(
        negotiation,
        set,
        new AdvanceTerm(computer, person, Bronze),
        new GoldTerm(person, computer, 5)
      )
    ).equal('Decline TableDeal');

    const back = (await say(negotiation, only(negotiation))) as TableDeal;

    expect(back.by()).equal(computer);

    const { [0]: asked } = rowsOf(back.deal()!, person).filter(
      ({ kind }) => kind === 'GoldTerm'
    );

    expect(asked.amount).greaterThan(5);
    await say(
      negotiation,
      negotiation.nextSteps().find((step) => step instanceof Accept)!
    );
    expect(purse()[0]).equal(1000 - asked.amount!);
  });

  it(`hears ${PATIENCE} deals, then ends it, and gets over one each turn`, async (): Promise<void> => {
    const set = setUp(),
      { game, dependencies, person, computer } = set,
      negotiation = await open(set),
      spent = (): number => patience(dependencies, computer, person).spent();

    for (let i = 1; i <= PATIENCE; i++) {
      expect(
        await put(negotiation, set, new GoldTerm(computer, person, 100))
      ).equal('Decline TableDeal');
      expect(spent()).equal(i);
    }

    const last = only(negotiation);

    expect(last).instanceOf(Terminate);
    expect(last.by()).equal(computer);
    await say(negotiation, last);

    // It won't receive them again yet.
    const again = new OpenedTalks(person, computer, game.rules);

    await say(again, only(again));
    expect(names([await say(again, only(again))])).eql(['Decline Initiate']);
    expect(only(again)).instanceOf(Terminate);

    turnStarts(game, person);
    expect(spent()).equal(PATIENCE);
    turnStarts(game, computer);
    expect(spent()).equal(PATIENCE - 1);
    await open(set);
  });

  it('makes peace for nothing with one who doesn’t mean to fight', async (): Promise<void> => {
    const set = setUp({ peace: false }),
      { dependencies, person, computer, purse } = set,
      negotiation = await open(set),
      both = [new PeaceTerm(person, computer), new PeaceTerm(computer, person)];

    expect(atPeace(dependencies, person, computer)).false;

    const { both: rows } = tableOf(
      set.game,
      person,
      negotiation.nextSteps().map((step, index) => ({ id: `${index}`, step }))
    )!;

    expect(rows.map(({ kind }) => kind)).eql(['PeaceTerm']);
    expect(await put(negotiation, set, ...both)).equal('Accept TableDeal');
    expect(atPeace(dependencies, person, computer)).true;
    expect(purse()).eql([1000, 1000, 1000]);
    // It can't be made twice.
    expect(await put(negotiation, set, ...both)).equal('unavailable');
  });

  it(`makes peace for nothing no more than once in ${PEACE_EVERY} turns`, async (): Promise<void> => {
    const set = setUp(),
      { at, dependencies, person, computer } = set,
      ask = async (...terms: Term[]): Promise<string> => {
        const negotiation = await open(set),
          said = await put(negotiation, set, ...treatyOf(set), ...terms);

        patience(dependencies, computer, person).reset();

        return said;
      };

    // An old peace, broken: it makes another.
    breakPeace(set);
    expect(await ask()).equal('Accept TableDeal');

    breakPeace(set);
    expect(await ask()).equal('Decline TableDeal');
    expect(await ask(new GoldTerm(person, computer, 1))).equal(
      'Decline TableDeal'
    );
    expect(atPeace(dependencies, person, computer)).false;

    at(100 + PEACE_EVERY - 1);
    expect(await ask()).equal('Decline TableDeal');
    at(100 + PEACE_EVERY);
    expect(await ask()).equal('Accept TableDeal');
  });

  it('sells peace again at once where it means to fight, as it is paid for', async (): Promise<void> => {
    const set = setUp({ hostile: true, peace: false }),
      buy = async (): Promise<string> =>
        put(
          await open(set),
          set,
          ...treatyOf(set),
          new GoldTerm(set.person, set.computer, 400)
        );

    expect(await buy()).equal('Accept TableDeal');
    breakPeace(set);
    expect(await buy()).equal('Accept TableDeal');
  });

  it('makes no peace with one it won’t forgive', async (): Promise<void> => {
    const set = setUp({ peace: false }),
      { game, person, computer } = set;

    game.interactions.register(
      new Vendetta(computer, person, new Never(), game.rules)
    );
    expect(
      await put(
        await open(set),
        set,
        ...treatyOf(set),
        new GoldTerm(person, computer, 900)
      )
    ).equal('Decline TableDeal');
  });

  it('sells nothing at peace while it means to fight, and does once it has been paid not to', async (): Promise<void> => {
    const sale = ({ person, computer }: Set): Term[] => [
        new AdvanceTerm(computer, person, Bronze),
        new GoldTerm(person, computer, 500),
      ],
      known = [[], [Bronze], []],
      means = setUp({ hostile: true, known });

    expect(await put(await open(means), means, ...sale(means))).equal(
      'Decline TableDeal'
    );

    const paid = setUp({ hostile: true, peace: false, known }),
      negotiation = await open(paid);

    expect(
      await put(
        negotiation,
        paid,
        ...treatyOf(paid),
        new GoldTerm(paid.person, paid.computer, 400)
      )
    ).equal('Accept TableDeal');
    expect(await put(negotiation, paid, ...sale(paid))).equal(
      'Accept TableDeal'
    );
  });

  it('sells nothing while it only keeps the peace for now', async (): Promise<void> => {
    const set = setUp({ hostile: true, known: [[], [Bronze], []] }),
      { game, person, computer } = set;

    // The weaker of the two, it waits to break it.
    (game.rules.get(MilitaryStrength) as MilitaryStrength[]).forEach((rule) =>
      rule.disable()
    );
    game.rules.register(
      new MilitaryStrength(new Effect(() => ({ attack: 1, defence: 1 })) as any)
    );
    [person, person, computer].forEach((player) =>
      game.units.register(standIn(player))
    );

    expect(
      await put(
        await open(set),
        set,
        new AdvanceTerm(computer, person, Bronze),
        new GoldTerm(person, computer, 500)
      )
    ).equal('Decline TableDeal');
  });

  it('withdraws its units from the person’s cities on Chieftain, as at any peace', async (): Promise<void> => {
    const set = setUp({ peace: false }),
      { game, person, computer } = set,
      tile = {
        map: () => ({ width: () => 9, height: () => 9 }),
        x: () => 1,
        y: () => 1,
      },
      lost: string[] = [],
      unitOf = (name: string, player: Player): void => {
        game.units.register(
          Object.assign(standIn(player), {
            tile: () => tile,
            destroy: () => lost.push(name),
          })
        );
      };

    (dependenciesOf(game).gameDifficultyRegistry as any).get = () => ({
      level: () => 0,
    });
    game.cities.register(
      Object.assign(Object.create(City.prototype), {
        player: () => person,
        tile: () => tile,
        destroyed: () => false,
      })
    );

    const negotiation = await open(set);

    unitOf('theirs', computer);
    unitOf('ours', person);
    expect(await put(negotiation, set, ...treatyOf(set))).equal(
      'Accept TableDeal'
    );
    expect(lost).eql(['theirs']);
  });

  it('has no treaty with another player to end on the table', async (): Promise<void> => {
    const set = setUp(),
      { game, person, computer, third, sign } = set;

    sign(person, third);
    sign(computer, third);

    const negotiation = await open(set),
      table = tableOf(
        game,
        person,
        negotiation.nextSteps().map((step, index) => ({ id: `${index}`, step }))
      )!;

    expect([...table.own, ...table.other].map(({ kind }) => kind)).not.include(
      'EndTreatyTerm'
    );
    expect(
      await put(
        negotiation,
        set,
        new EndTreatyTerm(person, computer, third, Peace),
        new GoldTerm(computer, person, 5)
      )
    ).equal('unavailable');
  });

  it('makes one who means to fight want its tribute for peace', async (): Promise<void> => {
    const set = setUp({ hostile: true, peace: false }),
      { dependencies, person, computer } = set,
      negotiation = await open(set),
      both = [new PeaceTerm(person, computer), new PeaceTerm(computer, person)];

    expect(await put(negotiation, set, ...both)).equal('Decline TableDeal');
    expect(atPeace(dependencies, person, computer)).false;

    const back = (await say(negotiation, only(negotiation))) as TableDeal,
      asked = rowsOf(back.deal()!, person).find(
        ({ kind }) => kind === 'GoldTerm'
      )!;

    expect(asked.from).equal('own');
    expect(asked.amount! % 5).equal(0);
    expect(asked.amount!).greaterThan(200);
    await say(
      negotiation,
      negotiation.nextSteps().find((step) => step instanceof Accept)!
    );
    expect(atPeace(dependencies, person, computer)).true;
  });

  it('gives nothing to anyone it is fighting, unless that ends with it', async (): Promise<void> => {
    const set = setUp({ peace: false, known: [[], [Bronze], []] }),
      { person, computer, knows } = set,
      negotiation = await open(set),
      sale = [
        new AdvanceTerm(computer, person, Bronze),
        new GoldTerm(person, computer, 500),
      ];

    expect(await put(negotiation, set, ...sale)).equal('Decline TableDeal');

    // It says so, by putting back the same with peace.
    const back = only(negotiation) as TableDeal;

    expect(rowsOf(back.deal()!, person).map(({ kind }) => kind)).eql([
      'AdvanceTerm',
      'GoldTerm',
      'PeaceTerm',
    ]);
    await say(negotiation, back);
    await say(
      negotiation,
      negotiation.nextSteps().find((step) => step instanceof Decline)!
    );
    expect(
      await put(
        negotiation,
        set,
        ...sale,
        new PeaceTerm(person, computer),
        new PeaceTerm(computer, person)
      )
    ).equal('Accept TableDeal');
    expect(knows(person, Bronze)).true;
  });

  it('says what would make a deal work, and keeps to it, for none of its patience', async (): Promise<void> => {
    for (const options of [
      { known: [[], [Bronze], []] },
      { known: [[], [Bronze], []], peace: false },
      { known: [[], [Bronze], []], peace: false, hostile: true },
      { known: [[Writing], [Bronze], []], gold: [0, 500, 0] },
    ]) {
      const set = setUp(options),
        { dependencies, game, person, computer, knows } = set,
        negotiation = await open(set),
        choices = () =>
          negotiation
            .nextSteps()
            .map((step, index) => ({ id: String(index), step })),
        said = negotiation.interactions().length,
        spent = () => patience(dependencies, computer, person).spent(),
        before = spent(),
        reply = askedOn(game, person, choices(), [
          { id: 'AdvanceTerm:other:Bronze' },
        ]);

      if (!('would' in reply) || reply.would !== 'instead') {
        throw new Error(JSON.stringify(reply));
      }

      expect([negotiation.interactions().length, spent()]).eql([said, before]);
      expect(reply.put.some(({ id }) => id === 'PeaceTerm:both')).equal(
        options.peace === false
      );
      expect(askedOn(game, person, choices(), reply.put)).eql({
        would: 'agreed',
      });

      const answer = putOn(game, person, choices(), reply.put) as any;

      await say(
        negotiation,
        choices().find(({ id }) => id === answer.answer)!.step
      );
      expect(nameOf(await say(negotiation, only(negotiation)))).equal(
        'Accept TableDeal'
      );
      expect(knows(person, Bronze)).true;
    }
  });

  it('says when nothing would make a deal work', async (): Promise<void> => {
    const ask = async (options: object, id: string, vendetta = false) => {
      const set = setUp({ known: [[], [Bronze], []], ...options }),
        { game, person, computer } = set;

      if (vendetta) {
        game.interactions.register(
          new Vendetta(computer, person, new Never(), game.rules)
        );
      }

      return askedOn(
        game,
        person,
        (await open(set))
          .nextSteps()
          .map((step, index) => ({ id: String(index), step })),
        [{ id }]
      );
    };

    expect(await ask({ gold: [0, 500, 0] }, 'AdvanceTerm:other:Bronze')).eql({
      would: 'short',
    });
    expect(await ask({}, 'AdvanceTerm:other:Bronze', true)).eql({
      would: 'never',
      ids: [],
    });
    expect(await ask({}, 'AdvanceTerm:other:Nonsense')).eql({
      failure: 'gone',
      id: 'AdvanceTerm:other:Nonsense',
    });
  });

  it('takes a present from anyone', async (): Promise<void> => {
    const set = setUp({ peace: false }),
      { person, computer, purse } = set;

    expect(
      await put(await open(set), set, new GoldTerm(person, computer, 50))
    ).equal('Accept TableDeal');
    expect(purse()).eql([950, 1050, 1000]);
  });

  it('gives nothing to one it won’t forgive', async (): Promise<void> => {
    const set = setUp({ known: [[], [Bronze], []] }),
      { game, person, computer } = set;

    game.interactions.register(
      new Vendetta(computer, person, new Never(), game.rules)
    );

    expect(
      await put(
        await open(set),
        set,
        new AdvanceTerm(computer, person, Bronze),
        new GoldTerm(person, computer, 500)
      )
    ).equal('Decline TableDeal');
  });

  it('has an aggressive leader want more, and a friendly one no less than any', (): void => {
    const set = setUp(),
      { game, computer, person } = set,
      margin = (TraitType: typeof Aggressive | null): number => {
        (game.traits as any).getByLeader = (): unknown[] =>
          TraitType === null ? [] : [Object.create(TraitType.prototype)];

        return marginWith(game, computer, person);
      };

    computer.civilization().setLeader(new Leader());

    expect(margin(Aggressive)).greaterThan(margin(null));
    expect(margin(Friendly)).equal(margin(null));
  });

  it('has promises only while there is peace, and breaks them off with it', async (): Promise<void> => {
    const atWar = setUp({ peace: false }),
      promise = ({ person, computer }: Set): Term =>
        new GoldEachTurnTerm(person, computer, 2);

    expect(await put(await open(atWar), atWar, promise(atWar))).equal(
      'together'
    );

    // With the peace it needs, though, it may be made at once.
    expect(
      await put(await open(atWar), atWar, promise(atWar), ...treatyOf(atWar))
    ).equal('Accept TableDeal');

    const set = setUp(),
      { game, treaty, person, computer } = set,
      running = (): number => game.extension(agreements).length;

    expect(await put(await open(set), set, promise(set))).equal(
      'Accept TableDeal'
    );
    expect(running()).equal(1);
    // Not with any other treaty between them.
    const grudge = new Vendetta(computer, person, new Never(), game.rules);

    game.interactions.register(grudge);
    grudge.expire(person);
    expect(running()).equal(1);
    treaty!.expire(person);
    expect(running()).equal(0);
  });

  it('breaks promises off at the next turn where the peace went some other way', async (): Promise<void> => {
    const set = setUp(),
      { game, treaty, person, computer } = set;

    await put(await open(set), set, new GoldEachTurnTerm(person, computer, 2));
    // Ended by nobody: no one to blame, and nothing said of it.
    treaty!.expire();
    turnStarts(game, person);
    turnStarts(game, computer);
    expect(game.extension(agreements).length).equal(0);
  });

  it('leaves what a promise needs when a peace ends that another has replaced', async (): Promise<void> => {
    const set = setUp(),
      { game, treaty, sign, person, computer } = set;

    await put(await open(set), set, new GoldEachTurnTerm(person, computer, 2));
    sign(person, computer);
    treaty!.expire(person);
    expect(game.extension(agreements).length).equal(1);
  });

  it('sells its map, which its leaders never show', async (): Promise<void> => {
    const set = setUp(),
      { game, person, computer } = set;

    [person, computer].forEach((player) =>
      game.playerWorlds.register(new PlayerWorld(player, game.world))
    );

    expect(
      await put(
        await open(set),
        set,
        new MapsTerm(computer, person),
        new GoldTerm(person, computer, 50)
      )
    ).equal('Accept TableDeal');
  });
});

describe('everything else under Civilization', (): void => {
  it('keeps the leader’s own meeting as it was, with the table besides', async (): Promise<void> => {
    const said = async (deals: boolean, personFirst: boolean, set: object) => {
      const { game, person, computer } = setUp({ deals, ...set }),
        negotiation = new Negotiation(
          ...((personFirst ? [person, computer] : [computer, person]) as [
            Player,
            Player
          ]),
          game.rules
        ),
        log: string[][] = [];

      for (let i = 0; i < 40 && !negotiation.terminated(); i++) {
        const steps = negotiation.nextSteps();

        log.push(names(steps));
        await say(negotiation, steps[0]);
      }

      return log;
    };

    for (const set of [
      { peace: false },
      { hostile: true },
      { known: [[Writing], [Bronze], []] },
    ]) {
      for (const personFirst of [false, true]) {
        const log = await said(true, personFirst, set),
          others = log.map((steps) =>
            steps.filter((step) => step !== 'TableDeal')
          );

        expect(log).length.greaterThan(2);
        expect(others).eql(await said(false, personFirst, set));
        // Last, so it's never taken for the safe answer. One a person's own unit starts has none.
        expect(
          log.some((steps) => steps.length > 1 && steps.at(-1) === 'TableDeal')
        ).equal(!personFirst);
        expect(log.some(([first]) => first === 'TableDeal')).false;
      }
    }
  });

  it('has computer players trade at peace, without a grudge', (): void => {
    const set = setUp(),
      { game, person, computer, third, sign } = set;

    expect(mayTrade(game, computer, third)).false;

    sign(computer, third);
    expect(mayTrade(game, computer, third)).true;
    expect(mayTrade(game, computer, person)).false;

    game.interactions.register(
      new Vendetta(third, computer, new Never(), game.rules)
    );
    expect(mayTrade(game, computer, third)).false;
    expect(mayTrade(game, third, computer)).false;

    const strangers = setUp({ met: false, peace: false });

    expect(mayTrade(strangers.game, strangers.computer, strangers.third)).false;
  });

  it('has no table where two people meet', async (): Promise<void> => {
    const { game, person, computer } = setUp({ people: [0, 1], peace: false }),
      negotiation = new Negotiation(person, computer, game.rules),
      seen: string[] = [];

    for (let i = 0; i < 40 && !negotiation.terminated(); i++) {
      const steps = negotiation.nextSteps();

      seen.push(...names(steps));
      await say(negotiation, steps[0]);
    }

    expect(seen).length.greaterThan(0).and.not.include('TableDeal');
  });

  it('refuses a deal it can’t make with a plain no', async (): Promise<void> => {
    const set = setUp(),
      { person, computer, game } = set,
      negotiation = await open(set),
      steps = negotiation
        .nextSteps()
        .map((step, index) => ({ id: `${index}`, step }));

    // More than the embassy says it has.
    expect(
      putOn(game, person, steps, [{ id: 'GoldTerm:other', amount: 5000 }])
    ).have.property('answer');
    expect(
      await put(negotiation, set, new GoldTerm(computer, person, 5000))
    ).equal('Decline TableDeal');
    expect(negotiation.nextSteps().some((step) => step instanceof Decline))
      .false;
  });
});

describe('a leader’s own meeting under Civilization', (): void => {
  /** The leader comes to the person, who turns down all it raises before `Raised`. */
  const raise = async (
      { game, person, computer }: Set,
      Raised: Function
    ): Promise<{ negotiation: Negotiation; raised: ProposeDeal }> => {
      const negotiation = new Negotiation(computer, person, game.rules);

      for (let i = 0; i < 20; i++) {
        const last = negotiation.lastInteraction();

        if (last instanceof Raised) {
          return { negotiation, raised: last as ProposeDeal };
        }

        await say(
          negotiation,
          negotiation
            .nextSteps()
            .find((step) =>
              last instanceof Initiate
                ? step instanceof Accept
                : !(step instanceof Accept)
            ) ?? negotiation.nextSteps()[0]
        );
      }

      throw new Error(`It never raised ${Raised.name}`);
    },
    /** What is said from here on, with the first answer each time, as far as anything the person may choose. */
    next = async (negotiation: Negotiation): Promise<string[]> => {
      const log: string[] = [];

      for (
        let steps = negotiation.nextSteps();
        steps.length === 1;
        steps = negotiation.nextSteps()
      ) {
        const step = await say(negotiation, steps[0]);

        log.push(step instanceof Dialogue ? step.key() : nameOf(step));

        if (negotiation.terminated()) {
          break;
        }
      }

      return log;
    };

  it('may be answered with something else than what it demands', async (): Promise<void> => {
    const set = setUp({
        hostile: true,
        peace: false,
        known: [[Writing], [], []],
      }),
      { person, computer, purse, knows } = set,
      { negotiation, raised } = await raise(set, DemandTribute),
      wants = ((raised as DemandTribute).tribute() as Gold).value();

    expect(wants).greaterThan(0);
    expect(names(negotiation.nextSteps())).eql([
      'Decline DemandTribute',
      'Accept DemandTribute',
      'TableDeal',
    ]);

    const least = Math.ceil(wants * SETTLES_FOR);

    // While it demands something, it isn't asked what it would give for it.
    expect(
      askedOn(
        set.game,
        person,
        negotiation
          .nextSteps()
          .map((step, index) => ({ id: String(index), step })),
        [{ id: 'GoldTerm:own', amount: least }]
      )
    ).eql({ would: 'agreed' });

    // Too little: the demand still stands, unanswered.
    expect(
      await put(negotiation, set, new GoldTerm(person, computer, least - 1))
    ).equal('Decline TableDeal');

    if (negotiation.nextSteps().length === 1) {
      // It says what it would take.
      await say(negotiation, only(negotiation));
      await say(
        negotiation,
        negotiation.nextSteps().find((step) => step instanceof Decline)!
      );
    }

    expect(names(negotiation.nextSteps()).sort()).eql([
      'Accept DemandTribute',
      'Decline DemandTribute',
      'TableDeal',
    ]);
    expect(purse()).eql([1000, 1000, 1000]);

    const gold = least - COST;

    expect(
      await put(
        negotiation,
        set,
        new AdvanceTerm(person, computer, Writing),
        new GoldTerm(person, computer, gold)
      )
    ).equal('Accept TableDeal');
    // Only what was agreed, not the tribute besides.
    expect(purse()).eql([1000 - gold, 1000 + gold, 1000]);
    expect(knows(computer, Writing)).true;

    // Calmed, as by its tribute, it goes on to offer peace.
    expect(await next(negotiation)).eql([
      CARRIES_ON,
      'Acknowledge Dialogue',
      'OfferPeace',
    ]);
  });

  it('may have its demand met and peace made in one', async (): Promise<void> => {
    const set = setUp({ hostile: true, peace: false }),
      { person, computer, purse, dependencies } = set,
      { negotiation, raised } = await raise(set, DemandTribute),
      wants = ((raised as DemandTribute).tribute() as Gold).value();

    expect(
      await put(
        negotiation,
        set,
        new PeaceTerm(person, computer),
        new PeaceTerm(computer, person),
        new GoldTerm(person, computer, wants)
      )
    ).equal('Accept TableDeal');
    expect(purse()).eql([1000 - wants, 1000 + wants, 1000]);
    expect(atPeace(dependencies, person, computer)).true;
    // With nothing left to offer, it hands over.
    expect(await next(negotiation)).eql([
      CARRIES_ON,
      'Acknowledge Dialogue',
      'handover',
    ]);
  });

  it('still goes to war where it gets nothing', async (): Promise<void> => {
    const set = setUp({ hostile: true, peace: false }),
      { person, computer } = set,
      { negotiation } = await raise(set, DemandTribute);

    expect(
      await put(negotiation, set, new GoldTerm(person, computer, 1))
    ).equal('Decline TableDeal');

    if (negotiation.nextSteps().length === 1) {
      await say(negotiation, only(negotiation));
      await say(
        negotiation,
        negotiation.nextSteps().find((step) => step instanceof Decline)!
      );
    }

    await say(
      negotiation,
      negotiation
        .nextSteps()
        .find((step) => nameOf(step) === 'Decline DemandTribute')!
    );
    expect(await next(negotiation)).eql([
      'declare-war.rejected',
      'Acknowledge Dialogue',
      'Terminate',
    ]);
  });

  it('starts the table with the exchange it offered, an advance from each side', async (): Promise<void> => {
    const set = setUp({ known: [[Writing, Pottery], [Bronze], []] }),
      { negotiation } = await raise(set, ExchangeKnowledge),
      choices = negotiation
        .nextSteps()
        .map((step, index) => ({ id: `${index}`, step })),
      { start } = tableOf(set.game, set.person, choices)!;

    expect(start.map(({ id }) => id).sort()).eql([
      'AdvanceTerm:other:Bronze',
      start.find(({ id }) => id.startsWith('AdvanceTerm:own:'))!.id,
    ]);
    expect(start.filter(({ id }) => id.startsWith('AdvanceTerm:own:'))).length(
      1
    );
  });

  it('may have the knowledge it offers to swap bought instead, and swaps none besides', async (): Promise<void> => {
    const set = setUp({ known: [[Writing], [Bronze], []] }),
      { person, computer, purse, knows } = set,
      { negotiation } = await raise(set, ExchangeKnowledge);

    expect(
      await put(
        negotiation,
        set,
        new AdvanceTerm(computer, person, Bronze),
        new GoldTerm(person, computer, 150)
      )
    ).equal('Accept TableDeal');
    expect(knows(person, Bronze)).true;
    expect(knows(computer, Writing)).false;
    expect(purse()).eql([850, 1150, 1000]);

    const [agreed, heard, ...rest] = await next(negotiation);

    expect([agreed, heard]).eql([CARRIES_ON, 'Acknowledge Dialogue']);
    expect(rest).length.greaterThan(0);
  });

  it('may have its peace haggled over, and keeps its word', async (): Promise<void> => {
    const set = setUp({ peace: false, known: [[Writing], [], []] }),
      { person, computer, purse, dependencies } = set,
      { negotiation } = await raise(set, OfferPeace);

    expect(
      await put(
        negotiation,
        set,
        new PeaceTerm(person, computer),
        new PeaceTerm(computer, person),
        new AdvanceTerm(person, computer, Writing),
        new GoldTerm(computer, person, 50)
      )
    ).equal('Accept TableDeal');
    expect(atPeace(dependencies, person, computer)).true;
    expect(purse()).eql([1050, 950, 1000]);
    expect(await next(negotiation)).eql([
      WELCOMES_PEACE,
      'Acknowledge Dialogue',
      'handover',
    ]);

    // Handed over, the person may go on, or leave.
    expect(names(negotiation.nextSteps())).include('TableDeal');
    expect(
      await put(negotiation, set, new GoldTerm(person, computer, 10))
    ).equal('Accept TableDeal');
    expect(names(negotiation.nextSteps()).sort()).eql([
      'TableDeal',
      'Terminate',
    ]);
  });

  it('may have the peace it offers haggled over, however lately they broke one', async (): Promise<void> => {
    const set = setUp({ peace: false }),
      { person, computer, sign } = set;

    sign(person, computer);
    breakPeace(set);

    const { negotiation } = await raise(set, OfferPeace);

    expect(
      await put(
        negotiation,
        set,
        ...treatyOf(set),
        new GoldTerm(person, computer, 5)
      )
    ).equal('Accept TableDeal');
  });

  it('doesn’t go to war over a demand made of it once it has sold peace', async (): Promise<void> => {
    const set = setUp({
        hostile: true,
        peace: false,
        known: [[Writing], [Bronze], []],
      }),
      { dependencies, person, computer } = set,
      { negotiation } = await raise(set, ExchangeKnowledge),
      take = (name: string): Promise<IAction> =>
        say(
          negotiation,
          negotiation.nextSteps().find((step) => nameOf(step) === name)!
        );

    await put(
      negotiation,
      set,
      ...treatyOf(set),
      new GoldTerm(person, computer, 400)
    );
    await take('Decline ExchangeKnowledge');
    await next(negotiation);
    await take('DemandTribute');

    expect((await next(negotiation)).join()).not.include('declare-war');
    expect(atPeace(dependencies, person, computer)).true;
  });

  it('may not have a call to break with another bargained over', async (): Promise<void> => {
    const set = setUp({ hostile: true, peace: false }),
      { person, third, sign } = set;

    sign(person, third);

    const { negotiation } = await raise(set, CancelTreaty);

    expect(names(negotiation.nextSteps()).sort()).eql([
      'Accept CancelTreaty',
      'Decline CancelTreaty',
    ]);
  });

  it('hears no more at its hand-over once it has had enough', async (): Promise<void> => {
    const set = setUp({ peace: false }),
      { dependencies, person, computer } = set,
      { negotiation } = await raise(set, OfferPeace);

    await say(
      negotiation,
      negotiation.nextSteps().find((step) => step instanceof Accept)!
    );
    patience(dependencies, computer, person).spend(PATIENCE);
    await next(negotiation);

    const steps = names(negotiation.nextSteps());

    expect(steps).include('Terminate').and.not.include('TableDeal');
  });

  it('hears only so many deals, in its meetings and the person’s together', async (): Promise<void> => {
    const set = setUp({ peace: false }),
      { dependencies, person, computer } = set,
      { negotiation } = await raise(set, OfferPeace);

    await put(negotiation, set, new GoldTerm(computer, person, 900));
    expect(patience(dependencies, computer, person).spent()).equal(1);
    patience(dependencies, computer, person).spend(PATIENCE - 1);

    const other = await raise(set, OfferPeace);

    expect(names(other.negotiation.nextSteps())).eql([
      'Accept OfferPeace',
      'Decline OfferPeace',
    ]);
  });

  it('fights over nothing, and demands nothing, once it has sold peace while it asked for something else', async (): Promise<void> => {
    const set = setUp({
        hostile: true,
        peace: false,
        known: [[Writing], [Bronze], []],
      }),
      { person, computer } = set,
      { negotiation } = await raise(set, ExchangeKnowledge);

    expect(
      await put(
        negotiation,
        set,
        new PeaceTerm(person, computer),
        new PeaceTerm(computer, person),
        new GoldTerm(person, computer, 400)
      )
    ).to.equal('Accept TableDeal');

    const said: string[] = [];

    await say(
      negotiation,
      negotiation
        .nextSteps()
        .find((step) => nameOf(step) === 'Decline ExchangeKnowledge')!
    );

    while (!negotiation.terminated()) {
      const [step] = negotiation.nextSteps();

      said.push(step instanceof Dialogue ? `${step.key()}` : nameOf(step));
      await say(negotiation, step);
    }

    expect(
      said.some((one) => /DemandTribute|declare-war/.test(one)),
      `${said}`
    ).false;
    expect(said.at(-1)).to.equal('Terminate');
  });
});

const others = (set: ReturnType<typeof setUp>) => {
  const dependencies = {
      interactionRegistry: set.game.interactions,
      ruleRegistry: set.game.rules,
      turn: set.game.turn,
    } as any,
    { person: ann, computer: bob } = set,
    offerDeal = (...terms: Term[]) =>
      makeOffer(dependencies, new Deal(ann, bob, ...terms)),
    // Sent on one's turn, and accepted on the other's.
    trade = async (...terms: Term[]): Promise<string> => {
      const offer = offerDeal(...terms);

      if (offer instanceof OfferRefused) {
        return `${offer.reason} ${offer.failure?.reason}`;
      }

      endTurn(dependencies, ann);
      await startTurn(dependencies, bob);

      return answerOffer(dependencies, offer, true);
    };

  return { ann, bob, dependencies, trade };
};

describe('deals between two people', (): void => {
  it('carries out what is given at once', async (): Promise<void> => {
    const set = setUp({ people: [0, 1], known: [[Bronze], [Writing], []] }),
      { ann, bob, trade } = others(set);

    expect(
      await trade(
        new GoldTerm(ann, bob, 100),
        new AdvanceTerm(bob, ann, Writing)
      )
    ).equal('accepted');
    expect(set.purse().slice(0, 2)).eql([900, 1100]);
    expect(set.knows(ann, Writing)).equal(true);
  });

  it('runs what goes on over time, until it is broken off', async (): Promise<void> => {
    const set = setUp({ people: [0, 1] }),
      { ann, bob, trade } = others(set);

    // What they can put into research is a part of what their next advance costs.
    set.game.advances.register(Bronze, Writing);
    expect(await trade(new GoldEachTurnTerm(ann, bob, 5))).equal('accepted');
    expect(agreedBy(set.game, bob).map(({ gold }) => gold)).eql([5]);
    expect(
      await trade(
        new JointResearchTerm(ann, bob, 2),
        new JointResearchTerm(bob, ann, 2)
      )
    ).equal('accepted');
    expect(agreedBy(set.game, ann).length).equal(2);
    set.game.rules.process(TurnStart, ann);
    expect(set.purse().slice(0, 2)).eql([993, 1005]);
    expect(breakOffById(set.game, bob, agreedBy(set.game, bob)[0].id)).equal(
      true
    );
    expect(agreedBy(set.game, ann).length).equal(1);
  });

  it('makes peace for a price, and shares maps', async (): Promise<void> => {
    const set = setUp({ people: [0, 1], peace: false }),
      { ann, bob, trade } = others(set);

    expect(
      await trade(
        new PeaceTerm(ann, bob),
        new PeaceTerm(bob, ann),
        new GoldTerm(ann, bob, 50)
      )
    ).equal('accepted');
    expect(atPeace(set.dependencies, ann, bob)).equal(true);
    set.game.playerWorlds.register(
      ...[ann, bob].map((one) => new PlayerWorld(one))
    );
    expect(await trade(new MapsTerm(ann, bob))).equal('accepted');
  });

  it('refuses what only talks have', async (): Promise<void> => {
    const set = setUp({ people: [0, 1] }),
      { ann, bob, trade } = others(set);

    expect(await trade(new EndTreatyTerm(ann, bob, set.third, Peace))).equal(
      'deal unavailable'
    );
  });

  it('says nothing of what the other has as one is sent', async (): Promise<void> => {
    const set = setUp({ people: [0, 1], gold: [100, 100, 100] }),
      { ann, bob, trade } = others(set);

    // More gold than they have, at once or each turn, and an advance they don't know.
    for (const asked of [
      new GoldTerm(bob, ann, 5000),
      new GoldEachTurnTerm(bob, ann, 5000),
      new AdvanceTerm(bob, ann, Writing),
    ]) {
      expect(await trade(asked)).equal('lapsed');
    }

    // What they can't give themselves is said.
    expect(await trade(new GoldTerm(ann, bob, 5000))).equal('deal invalid');
    expect(set.purse().slice(0, 2)).eql([100, 100]);
  });

  it('gives nothing at all once any of it can no longer be given', async (): Promise<void> => {
    const set = setUp({ people: [0, 1], known: [[Bronze], [], []] }),
      { ann, bob, dependencies } = others(set),
      offer = makeOffer(
        dependencies,
        new Deal(
          ann,
          bob,
          new AdvanceTerm(ann, bob, Bronze),
          new GoldEachTurnTerm(ann, bob, 5),
          new GoldTerm(ann, bob, 800)
        )
      ) as Offer;

    endTurn(dependencies, ann);
    set.game.playerTreasuries.getByPlayerAndType(ann, Gold).set(300);
    await startTurn(dependencies, bob);

    expect(await answerOffer(dependencies, offer, true)).equal('lapsed');
    expect(set.purse().slice(0, 2)).eql([300, 1000]);
    expect(set.knows(bob, Bronze)).equal(false);
    expect(agreedBy(set.game, ann)).eql([]);
  });

  it('leaves a Senate’s player to answer anything but peace alone', async (): Promise<void> => {
    for (const [alone, bound] of [
      [true, 1],
      [false, 0],
    ] as [boolean, number][]) {
      const set = setUp({ people: [0, 1], peace: false }),
        { ann, bob, dependencies } = others(set),
        government = new PlayerGovernment(
          bob,
          set.game.governments,
          set.game.rules
        );

      set.game.playerGovernments.register(government);
      government.set(new Republic());
      makeOffer(
        dependencies,
        new Deal(
          ann,
          bob,
          new PeaceTerm(ann, bob),
          new PeaceTerm(bob, ann),
          ...(alone ? [] : [new GoldTerm(bob, ann, 900)])
        )
      );
      endTurn(dependencies, ann);

      expect((await startTurn(dependencies, bob)).length).equal(bound);
      expect(set.purse()[1]).equal(1000);
    }
  });

  it('ends what goes on over time when one of them breaks the peace', async (): Promise<void> => {
    const set = setUp({ people: [0, 1] }),
      { ann, bob, trade } = others(set);

    expect(await trade(new GoldEachTurnTerm(ann, bob, 5))).equal('accepted');
    breakPeace(set);
    expect(agreedBy(set.game, ann)).eql([]);
  });

  it('has no units to give, as the rules have none', async (): Promise<void> => {
    const set = setUp({ people: [0, 1] }),
      { ann, bob, trade } = others(set);

    expect(await trade(new UnitTerm(ann, bob, standIn(ann)))).equal(
      'deal not-in-rules'
    );
  });

  it('has a table of its own, which doesn’t say how much gold the other has', async (): Promise<void> => {
    const set = setUp({
        people: [0, 1],
        known: [[Bronze], [Writing], []],
        peace: false,
        embassy: false,
      }),
      { game } = set,
      { ann, bob, dependencies } = others(set),
      kinds = (rows: { kind: string }[]): string[] => [
        ...new Set(rows.map(({ kind }) => kind)),
      ];

    // One that either could learn next.
    game.advances.register(Bronze, Writing, Pottery);

    const table = tableBetween(game, ann, 'English')!;

    expect(kinds(table.own)).include.members(['AdvanceTerm', 'GoldTerm']);
    expect(kinds(table.other)).include.members(['AdvanceTerm', 'GoldTerm']);
    // Only what they have that the player hasn't.
    expect(
      table.other
        .filter(({ kind }) => kind === 'AdvanceTerm')
        .map(({ id }) => id)
    ).eql(['AdvanceTerm:other:Writing']);
    expect(kinds(table.both)).eql(['PeaceTerm']);
    expect(
      [...table.own, ...table.other].filter(({ kind }) =>
        /War|EndTreaty|Withdrawal|Unit/.test(kind)
      )
    ).eql([]);
    // Without an embassy, how much they have isn't said.
    expect(table.other.find(({ kind }) => kind === 'GoldTerm')!.most).equal(
      null
    );
    expect([table.start, table.standing]).eql([[], null]);

    // Only with another person they've met.
    for (const name of ['Zulu', 'Greek', 'Nobody', null, { name: 'English' }]) {
      if (name !== 'Zulu') {
        expect(tableBetween(game, ann, name)).equal(null);
      }
    }

    const [gold, theirs] = [table.own, table.other].map(
        (rows) => rows.find(({ kind }) => kind === 'GoldTerm')!.id
      ),
      failure = (put: unknown) => failureOf(game, ann, 'English', put);

    expect(failure([{ id: gold, amount: 40 }])).equal(null);
    expect(failure([{ id: gold, amount: 5000 }])).eql({
      failure: 'invalid',
      id: gold,
    });
    // That they haven't so much is theirs to say.
    expect(failure([{ id: theirs, amount: 5000 }])).equal(null);
    expect(failure([])).eql({ failure: 'empty', id: null });
    expect(failure([{ id: 'WarTerm:own' }])).eql({
      failure: 'gone',
      id: 'WarTerm:own',
    });
    expect(failure('all of it')).eql({ failure: 'gone', id: null });
    expect(failureOf(game, ann, 'Nobody', [{ id: gold, amount: 1 }])).eql({
      failure: 'gone',
      id: null,
    });
    expect(dealPut(game, ann, bob, [{ id: 'nothing' }])).equal(null);

    // Sent, it's theirs to see from their side, and to change.
    const offer = makeOffer(
      dependencies,
      dealPut(game, ann, bob, [
        { id: gold, amount: 40 },
        { id: table.both[0].id },
      ])!
    ) as Offer;

    expect(tableBetween(game, ann, 'English')!.start).eql([
      { id: gold, amount: 40 },
      { id: table.both[0].id },
    ]);
    endTurn(dependencies, ann);
    expect(tableBetween(game, bob, 'Greek')!.standing).equal(null);
    await startTurn(dependencies, bob);

    const answered = tableBetween(game, bob, 'Greek', offer.id())!;

    // Only where it's the one being answered: a deal of their own can be started beside it.
    const beside = tableBetween(game, bob, 'Greek')!;

    expect([beside.start, beside.standing]).eql([[], null]);
    // One that no longer waits has no table, rather than another deal's.
    expect(tableBetween(game, bob, 'Greek', 'another')).equal(null);

    expect(answered.start).eql([
      { id: 'GoldTerm:other', amount: 40 },
      { id: 'PeaceTerm:both' },
    ]);
    expect(answered.standing).eql({
      put: answered.start,
      accept: 'accept',
      decline: 'decline',
    });
    expect(toldOf(offer, ann)!.ours).equal(true);
    expect(toldOf(offer, bob)).deep.include({ ours: false });
    expect(toldOf(offer, bob)!.rows.map(({ from }) => from)).eql([
      'other',
      'both',
    ]);

    // A treaty alone has no need of one.
    const peace = new Offer(
      new Deal(ann, bob, new PeaceTerm(ann, bob), new PeaceTerm(bob, ann)),
      game.rules,
      game.turn
    );

    expect(toldOf(peace, bob)).equal(null);
  });

  it('only offers joint research with an embassy, but has it accepted without one', async (): Promise<void> => {
    const research = (set: ReturnType<typeof setUp>): string[] => {
        const table = tableBetween(set.game, set.person, 'English')!;

        return [...table.own, ...table.other]
          .map(({ kind }) => kind)
          .filter((kind) => kind === 'JointResearchTerm');
      },
      without = setUp({ people: [0, 1], embassy: false }),
      set = setUp({ people: [0, 1] }),
      { ann, bob, dependencies } = others(set);

    without.game.advances.register(Bronze, Writing);
    set.game.advances.register(Bronze, Writing);
    expect(research(without)).eql([]);
    expect(research(set).length).equal(2);

    const offer = makeOffer(
        dependencies,
        new Deal(
          ann,
          bob,
          new JointResearchTerm(ann, bob, 2),
          new JointResearchTerm(bob, ann, 2)
        )
      ) as Offer,
      accepting = () => failureOf(set.game, bob, 'Greek', [], offer.id());

    endTurn(dependencies, ann);
    await startTurn(dependencies, bob);
    expect(accepting()).equal(null);

    // Theirs alone to send, as it's they who have the embassy: kept on one sent back, it could never be agreed to.
    const kept = [{ id: 'JointResearchTerm:other', amount: 2 }];

    expect(failureOf(set.game, bob, 'Greek', kept)).eql({
      failure: 'unavailable',
      id: 'JointResearchTerm:other',
    });
    expect(dealPut(set.game, bob, ann, kept)).equal(null);
    // Their window is still open a turn later, when it's over.
    endTurn(dependencies, bob);
    expect(accepting()).eql({ failure: 'lapsed', id: null });
    expect(failureOf(set.game, bob, 'Greek', [], 'another')).eql({
      failure: 'lapsed',
      id: null,
    });
  });
});
