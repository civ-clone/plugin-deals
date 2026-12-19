import { Aggressive, Friendly } from '@civ-clone/civ1-civilization/Traits';
import {
  CARRIES_ON,
  PATIENCE,
  SETTLES_FOR,
  WELCOMES_PEACE,
  register,
} from '../registerRules';
import { putOn, rowsOf, tableOf } from '@civ-clone/deals/rows';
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
import Vendetta from '@civ-clone/library-diplomacy/Declarations/Vendetta';
import { agreements } from '@civ-clone/core-agreement/Agreement';
import { atPeace } from '@civ-clone/civ1-diplomacy/lib/standing';
import { dependenciesOf } from '@civ-clone/civ1-diplomacy/registerRules';
import { expect } from 'chai';
import makeContact from '@civ-clone/base-diplomacy-interaction-contact/makeContact';
import { marginWith } from '@civ-clone/deals/worth';
import { mayOpenTalks } from '@civ-clone/base-diplomacy/lib/mayOpenTalks';
import { mayTrade } from '@civ-clone/deals/trade';
import { patience } from '@civ-clone/base-diplomacy/lib/patience';
import registerAgreements from '@civ-clone/core-agreement/registerRules';
import registerCiv1 from '@civ-clone/civ1-diplomacy/registerRules';
import registerDeals from '@civ-clone/deals/registerRules';
import registerEachTurn from '@civ-clone/base-deal-term-gold-each-turn/registerRules';
import { replyWith } from '@civ-clone/deals/reply';

class Bronze extends Advance {}
class Writing extends Advance {}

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
  deals = true,
}: {
  gold?: number[];
  known?: (typeof Advance)[][];
  embassy?: boolean;
  peace?: boolean;
  hostile?: boolean;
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
  game.turn.set(hostile ? 250 : 100);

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
      index === 0 ? new Client(player) : new AIClient(player)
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

  const [person, computer, third] = players,
    dependencies = dependenciesOf(game),
    sign = (one: Player, other: Player): Peace => {
      const treaty = new Peace(one, other, new Never(), game.rules);

      game.interactions.register(treaty);

      return treaty;
    };

  players.forEach((one, index) =>
    players
      .slice(index + 1)
      .forEach((other) =>
        makeContact(game.interactions, one, other, game.rules, game.turn)
      )
  );

  return {
    game,
    dependencies,
    person,
    computer,
    third,
    sign,
    treaty: peace ? sign(computer, person) : null,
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

describe('an audience under Civilization', (): void => {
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
    // With nothing of its own to put back.
    expect(names(negotiation.nextSteps()).sort()).eql([
      'TableDeal',
      'Terminate',
    ]);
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

    const set = setUp(),
      { game, treaty, person } = set,
      running = (): number => game.extension(agreements).length;

    expect(await put(await open(set), set, promise(set))).equal(
      'Accept TableDeal'
    );
    expect(running()).equal(1);
    treaty!.expire(person);
    expect(running()).equal(0);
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
