import { breakOff, lengthOf } from '@civ-clone/core-agreement/agreeing';
import { Agreement, agreements } from '@civ-clone/core-agreement/Agreement';
import {
  Alphabet,
  CodeOfLaws,
  Currency,
  Paper,
  Writing,
} from '@civ-clone/civ4/science/Advances';
import {
  Arabian,
  Aztec,
  Roman,
} from '@civ-clone/civ4/civilizations/Civilizations';
import { LENGTH, MARGIN_FOR_ATTITUDE, register } from '../registerRules';
import { TURNS, WAR_SUCCESS } from '@civ-clone/civ4/diplomacy/lib/attitude';
import { goToWar } from '@civ-clone/civ4/diplomacy/lib/wars';
import { remembered, setRemembered } from '@civ-clone/base-attitude';
import AIClient from '@civ-clone/core-ai-client/AIClient';
import AdvanceTerm from '@civ-clone/base-deal-term-advance/AdvanceTerm';
import City from '@civ-clone/core-city/City';
import CityGrowth from '@civ-clone/core-city-growth/CityGrowth';
import Cost from '@civ-clone/core-science/Rules/Cost';
import Approaching from '@civ-clone/civ4/approaches/Rules/Approaching';
import Criterion from '@civ-clone/core-rule/Criterion';
import Requirements from '@civ-clone/core-science/Rules/Requirements';
import Client from '@civ-clone/core-client/Client';
import Contact from '@civ-clone/base-diplomacy-interaction-contact/Contact';
import Deal from '@civ-clone/core-deal/Deal';
import Effect from '@civ-clone/core-rule/Effect';
import Game from '@civ-clone/core-game/Game';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import GoldEachTurnTerm from '@civ-clone/base-deal-term-gold-each-turn/GoldEachTurnTerm';
import GoldTerm from '@civ-clone/base-deal-term-gold/GoldTerm';
import { IAction } from '@civ-clone/core-diplomacy/Negotiation/Action';
import JointResearchTerm from '@civ-clone/base-deal-term-joint-research/JointResearchTerm';
import MapsTerm from '@civ-clone/base-deal-term-maps/MapsTerm';
import OpenedTalks from '@civ-clone/base-diplomacy/OpenedTalks';
import PeaceTerm from '@civ-clone/base-deal-term-peace/PeaceTerm';
import Player from '@civ-clone/core-player/Player';
import PlayerResearch from '@civ-clone/core-science/PlayerResearch';
import PlayerTreasury from '@civ-clone/core-treasury/PlayerTreasury';
import PlayerWorld from '@civ-clone/core-player-world/PlayerWorld';
import Resolution from '@civ-clone/core-diplomacy/Proposal/Resolution';
import RightOfPassageTerm from '@civ-clone/base-deal-term-right-of-passage/RightOfPassageTerm';
import Term from '@civ-clone/core-deal/Term';
import TermAsked from '@civ-clone/deals/Rules/TermAsked';
import TermAvailable from '@civ-clone/core-deal/Rules/TermAvailable';
import { areEnemies } from '@civ-clone/civ4/diplomacy/lib/enemies';
import { dependenciesOf } from '@civ-clone/civ4/diplomacy/lib/dependencies';
import { expect } from 'chai';
import { haveOpenBorders } from '@civ-clone/civ4/diplomacy/lib/borders';
import { inRules } from '@civ-clone/core-deal/terms';
import { leaderTable } from '@civ-clone/civ4/civilizations/leaderTable';
import { marginWith, trustIn } from '@civ-clone/deals/worth';
import { mayOpenTalks } from '@civ-clone/base-diplomacy/lib/mayOpenTalks';
import registerAgreements from '@civ-clone/core-agreement/registerRules';
import registerApproaches from '@civ-clone/civ4/approaches/registerRules';
import registerCiv4 from '@civ-clone/civ4/diplomacy/registerRules';
import registerDeals from '@civ-clone/deals/registerRules';
import registerEachTurn from '@civ-clone/base-deal-term-gold-each-turn/registerRules';
import registerJointResearch from '@civ-clone/base-deal-term-joint-research/registerRules';
import registerRightOfPassage from '@civ-clone/base-deal-term-right-of-passage/registerRules';
import { checkDeal } from '@civ-clone/core-deal/settle';
import { counterTo } from '@civ-clone/deals/counter';
import { tableBetween } from '@civ-clone/deals/between';
import { refusalsOf } from '@civ-clone/deals/judge';
import { replyWith } from '@civ-clone/deals/reply';

/** A person and a leader at peace, who have met, and a third they both know. */
const setUp = ({ leader = 'Saladin', met = true, people = 1 } = {}) => {
  const game = new Game();

  (game as any).rng = Object.assign(() => 0.999, {
    calls: () => 0,
    restore: () => {},
    seed: () => 1,
  });

  registerAgreements(game);
  registerEachTurn(game);
  registerJointResearch(game);
  registerRightOfPassage(game);
  registerCiv4(game);
  registerApproaches(game);
  registerDeals(game);
  register(game);

  const [person, computer, third] = [Roman, Arabian, Aztec].map(
    (CivilizationType, index) => {
      const player = new Player(game.rules),
        treasury = new PlayerTreasury(
          player,
          Gold,
          game.cityBuilds,
          game.rules
        );

      treasury.set(1000);
      player.setCivilization(new CivilizationType());
      game.players.register(player);
      game.playerTreasuries.register(treasury);
      game.playerResearch.register(
        new PlayerResearch(player, game.advances, game.rules)
      );
      game.clients.register(new (index < people ? Client : AIClient)(player));
      game.playerWorlds.register(
        Object.assign(Object.create(PlayerWorld.prototype), {
          includes: () => false,
          player: () => player,
          register: () => {},
          tiles: () => [],
        })
      );

      const city = Object.assign(Object.create(City.prototype), {
        player: () => player,
        tile: () => null,
        tiles: () => ({ entries: () => [] }),
        destroyed: () => false,
      });

      game.cities.register(city);
      game.cityGrowth.register(
        Object.assign(Object.create(CityGrowth.prototype), {
          city: () => city,
          size: () => 4,
        })
      );

      return player;
    }
  );

  computer
    .civilization()
    .setLeader(
      new (leaderTable.find(({ entry }) => entry?.key === leader)!
        .leader as any)()
    );

  (met
    ? [
        [person, computer],
        [person, third],
        [computer, third],
      ]
    : []
  ).forEach(([one, other]) =>
    game.interactions.register(new Contact(one, other, game.rules))
  );

  return {
    computer,
    game,
    person,
    third,
    learn: (by: Player, ...advances: any[]) =>
      advances.forEach((advance) =>
        game.playerResearch.getByPlayer(by).addAdvance(advance)
      ),
    may: (from = person, to = computer): boolean =>
      mayOpenTalks(dependenciesOf(game), from, to),
    offered: (term: Term): boolean =>
      game.rules
        .process(
          TermAvailable,
          term,
          new Deal(term.from(), term.to(), term),
          null
        )
        .every((answer) => answer),
    /** Why the leader won't have a deal at any price, if it won't. */
    refused: (...terms: Term[]): string[] =>
      refusalsOf(game, new Deal(person, computer, ...terms), computer).map(
        ({ reason }) => reason
      ),
    /** Puts `terms` to the leader in an audience of their own, and gives the name of its answer. */
    put: async (...terms: Term[]): Promise<string> => {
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
    },
  };
};

describe('an audience under Civilization IV', (): void => {
  it('is with any leader they have met, and asked for by a person only', (): void => {
    const { may, person, computer, third } = setUp();

    expect(may()).equal(true);
    expect(may(computer, person)).equal(false);
    expect(may(computer, third)).equal(false);
    expect(setUp({ met: false }).may()).equal(false);
  });

  it('waits until a leader at war with them will hear of it', (): void => {
    const { computer, game, may, person } = setUp();

    expect(goToWar(person, computer, game)).equal(true);
    expect(may()).equal(false);

    setRemembered(game, computer, person, TURNS.war, 100);
    expect(may()).equal(true);
  });

  it('has what is given each turn run for 10 of them, and no joint research', (): void => {
    const { computer, game, person } = setUp();

    expect(
      lengthOf(
        game,
        new Deal(person, computer, new GoldEachTurnTerm(person, computer, 1))
      )
    )
      .equal(LENGTH)
      .equal(10);
    expect(
      lengthOf(
        game,
        new Deal(
          person,
          computer,
          new RightOfPassageTerm(person, computer),
          new RightOfPassageTerm(computer, person)
        )
      )
    ).greaterThan(1000);
    expect(inRules(JointResearchTerm, game.rules)).equal(false);
  });

  it('has on the table what either has learnt to trade', (): void => {
    const { computer, learn, offered, person } = setUp(),
      terms = [
        new AdvanceTerm(person, computer, CodeOfLaws),
        new GoldTerm(person, computer, 10),
        new MapsTerm(person, computer),
        new RightOfPassageTerm(person, computer),
      ];

    learn(person, CodeOfLaws);
    expect(terms.map(offered)).eql([false, false, false, false]);

    learn(computer, Alphabet);
    expect(offered(terms[0])).equal(true);
    learn(person, Currency);
    expect(offered(terms[1])).equal(true);
    learn(computer, Paper);
    expect(offered(terms[2])).equal(true);
    learn(person, Writing);
    expect(offered(terms[3])).equal(true);
  });

  it('has nothing to be asked for that can’t be traded yet', (): void => {
    const { computer, game, learn, person } = setUp(),
      asked = (...kinds: unknown[]): number[] =>
        kinds.map(
          (kind) =>
            game.rules.process(TermAsked, computer, person, kind as any).flat()
              .length
        ),
      kinds = [AdvanceTerm, GoldTerm, GoldEachTurnTerm, MapsTerm];

    learn(computer, CodeOfLaws);
    expect(asked(...kinds)).eql([0, 0, 0, 0]);

    learn(person, Alphabet);
    expect(asked(...kinds)).eql([1, 0, 0, 0]);
    learn(person, Currency);
    expect(asked(...kinds)).eql([1, 1, 1, 0]);
    learn(person, Paper);
    expect(asked(...kinds)).eql([1, 1, 1, 1]);
  });

  it('has gold to be asked for at war, as the price of peace', (): void => {
    const { computer, game, person } = setUp(),
      asked = (kind: unknown): number =>
        game.rules.process(TermAsked, computer, person, kind as any).flat()
          .length;

    goToWar(person, computer, game);
    expect([GoldTerm, GoldEachTurnTerm].map(asked)).eql([1, 0]);
  });

  it('opens borders with a leader who likes them well enough, for good', async (): Promise<void> => {
    const { computer, game, learn, person, put, refused } = setUp(),
      both = [
        new RightOfPassageTerm(person, computer),
        new RightOfPassageTerm(computer, person),
      ];

    learn(person, Writing);
    setRemembered(game, computer, person, 'CancelledOpenBorders', 1);
    expect(refused(...both)).eql(['hostile']);
    expect(await put(...both)).equal('Decline');
    setRemembered(game, computer, person, 'CancelledOpenBorders', 0);
    expect(await put(...both)).equal('Accept');
    expect(haveOpenBorders(person, computer, game)).equal(true);
  });

  it('gets an advance only once others have it, which everybody makes a note of', async (): Promise<void> => {
    const { computer, game, learn, person, put, refused, third } = setUp(),
      deal = [
        new AdvanceTerm(computer, person, CodeOfLaws),
        new GoldTerm(person, computer, 900),
      ];

    learn(computer, Alphabet, Currency, CodeOfLaws);
    expect(refused(...deal)).eql(['hostile']);

    learn(third, CodeOfLaws);
    expect(await put(...deal)).equal('Accept');
    expect(game.playerResearch.getByPlayer(person).completed(CodeOfLaws)).equal(
      true
    );
    expect([
      remembered(game, person, computer, 'TradedTechToUs'),
      remembered(game, computer, person, 'ReceivedTechFromAny'),
      remembered(game, third, person, 'ReceivedTechFromAny'),
      remembered(game, person, computer, 'ReceivedTechFromAny'),
    ]).eql([1, 1, 1, 0]);

    setRemembered(game, computer, person, 'ReceivedTechFromAny', 1000);
    learn(computer, Writing);
    learn(third, Writing);
    expect(
      refused(
        new AdvanceTerm(computer, person, Writing),
        new GoldTerm(person, computer, 90)
      )
    ).eql(['hostile']);
  });

  it('wants more the less it likes them', (): void => {
    const { computer, game, person } = setUp(),
      wants = (): number => marginWith(game, computer, person),
      before = wants();

    setRemembered(game, computer, person, 'DeclaredWar', 20);
    expect(wants()).greaterThan(before);
    expect(Object.values(MARGIN_FOR_ATTITUDE).sort()).eql([
      0, 0.05, 0.1, 0.25, 0.5,
    ]);
  });

  it('ends a war, for a price where the person has more to lose', async (): Promise<void> => {
    const { computer, game, learn, person, put } = setUp(),
      peace = [
        new PeaceTerm(person, computer),
        new PeaceTerm(computer, person),
      ];

    learn(person, Currency);
    goToWar(person, computer, game);
    setRemembered(game, computer, person, TURNS.war, 100);
    // The leader has beaten them again and again.
    setRemembered(game, computer, person, WAR_SUCCESS, 100);

    expect(await put(...peace)).not.equal('Accept');
    // What it asks is the same however little it thinks of them.
    expect(await put(...peace, new GoldTerm(person, computer, 980))).not.equal(
      'Accept'
    );
    expect(areEnemies(person, computer, game)).equal(true);
    expect(await put(...peace, new GoldTerm(person, computer, 1000))).equal(
      'Accept'
    );
    expect(areEnemies(person, computer, game)).equal(false);
  });

  it('can always be paid for with what they have, learnt to trade it or not', async (): Promise<void> => {
    const { computer, game, person, put } = setUp(),
      treasury = game.playerTreasuries.getByPlayerAndType(person, Gold),
      peace = [
        new PeaceTerm(person, computer),
        new PeaceTerm(computer, person),
      ];

    treasury.set(60);
    goToWar(person, computer, game);
    setRemembered(game, computer, person, TURNS.war, 100);
    setRemembered(game, computer, person, WAR_SUCCESS, 100);
    expect(await put(...peace)).not.equal('Accept');
    expect(await put(...peace, new GoldTerm(person, computer, 60))).equal(
      'Accept'
    );
    expect(areEnemies(person, computer, game)).equal(false);
    expect(treasury.value()).equal(0);
  });

  it('is paid for with what they know where they’ve no gold left', async (): Promise<void> => {
    const { computer, game, learn, person, put } = setUp(),
      peace = [
        new PeaceTerm(person, computer),
        new PeaceTerm(computer, person),
      ];

    game.rules.register(new Cost('test:cost', new Effect(() => 200)));
    learn(person, Alphabet, CodeOfLaws);
    game.playerTreasuries.getByPlayerAndType(person, Gold).set(0);
    goToWar(person, computer, game);
    setRemembered(game, computer, person, TURNS.war, 100);
    setRemembered(game, computer, person, WAR_SUCCESS, 100);
    expect(await put(...peace)).not.equal('Accept');
    expect(areEnemies(person, computer, game)).equal(true);
    expect(
      await put(
        ...peace,
        new AdvanceTerm(person, computer, Alphabet),
        new AdvanceTerm(person, computer, CodeOfLaws)
      )
    ).equal('Accept');
    expect(areEnemies(person, computer, game)).equal(false);
  });

  it('may still have the rest of a deal from a leader who won’t open borders', (): void => {
    const { computer, game, learn, person } = setUp(),
      borders = [
        new RightOfPassageTerm(person, computer),
        new RightOfPassageTerm(computer, person),
      ],
      rest = [
        new AdvanceTerm(person, computer, CodeOfLaws),
        new GoldTerm(computer, person, 10),
      ],
      counter = () =>
        counterTo(
          game,
          new Deal(person, computer, ...borders, ...rest),
          computer
        );

    game.rules.register(new Cost('test:cost', new Effect(() => 200)));
    learn(person, Alphabet, CodeOfLaws, Currency, Writing);
    setRemembered(game, computer, person, 'CancelledOpenBorders', 1);

    const kinds = counter()!
      .terms()
      .map((term) => term.constructor.name)
      .sort();

    expect(kinds).eql(['AdvanceTerm', 'GoldTerm']);
  });

  it('has borders for two people to open to each other, both ways', (): void => {
    const { computer, game, learn, person } = setUp({ people: 2 }),
      ours = new RightOfPassageTerm(person, computer),
      theirs = new RightOfPassageTerm(computer, person),
      valid = (...terms: Term[]): boolean =>
        checkDeal(new Deal(person, computer, ...terms), game.rules) === null,
      passages = (): number[] => {
        const table = tableBetween(
          game,
          person,
          computer.civilization().constructor.name
        )!;

        return [table.own, table.other].map(
          (rows) =>
            rows.filter(({ kind }) => kind === 'RightOfPassageTerm').length
        );
      };

    expect(passages()).eql([0, 0]);
    learn(person, Writing);
    expect(passages()).eql([1, 1]);
    expect([valid(ours), valid(theirs), valid(ours, theirs)]).eql([
      false,
      false,
      true,
    ]);
  });

  it('opens borders as readily whoever has more land, but never one way', async (): Promise<void> => {
    const { computer, game, learn, person, put, third } = setUp(),
      ours = new RightOfPassageTerm(person, computer),
      theirs = new RightOfPassageTerm(computer, person);

    learn(person, Writing);
    Array.from({ length: 7 }, () =>
      game.cities.register(
        Object.assign(Object.create(City.prototype), {
          destroyed: () => false,
          player: () => computer,
          tile: () => null,
          tiles: () => ({ entries: () => [] }),
        })
      )
    );
    expect(await put(theirs)).not.equal('Accept');
    expect(await put(ours)).not.equal('Accept');
    expect(await put(ours, theirs)).equal('Accept');

    const [agreement] = game.extension(agreements).getByPlayer(person);

    expect(agreement.left(person)).greaterThan(1000);
    breakOff(game, agreement, person);
    expect([computer, third].map((each) => trustIn(game, each, person))).eql(
      Array(2).fill(trustIn(game, person, third))
    );
  });

  it('counts how many advances they have had by their own level, and a deal’s own', (): void => {
    const { computer, game, learn, person, refused, third } = setUp(),
      known = [CodeOfLaws, Currency, Paper, Writing],
      asks = (had: number, count: number): boolean => {
        setRemembered(game, computer, person, 'ReceivedTechFromAny', had);

        return (
          refused(
            ...known
              .slice(0, count)
              .map((advance) => new AdvanceTerm(computer, person, advance)),
            new GoldTerm(person, computer, 90)
          ).length > 0
        );
      },
      most = Math.floor(
        leaderTable.find(({ entry }) => entry?.key === 'Saladin')!.entry!
          .noTechTradeThreshold! * 1.7
      );

    learn(computer, Alphabet, ...known);
    learn(third, ...known);
    expect([asks(most, 1), asks(most + 1, 1), asks(most, 2)]).eql([
      false,
      true,
      true,
    ]);
    expect([asks(most - 2, 3), asks(most - 2, 4)]).eql([false, true]);
    // A friend may have as many as they like.
    setRemembered(game, computer, person, 'GiveHelp', 100);
    expect(asks(most + 1, 1)).equal(false);
  });

  it('ends one that neither has the better of for nothing', async (): Promise<void> => {
    const { computer, game, person, put } = setUp();

    goToWar(person, computer, game);
    setRemembered(game, computer, person, TURNS.war, 100);
    expect(
      await put(
        new PeaceTerm(person, computer),
        new PeaceTerm(computer, person)
      )
    ).equal('Accept');
    expect(areEnemies(person, computer, game)).equal(false);
  });

  /** What the leader comes to the person with of `why`, if anything, where its luck has it come. */
  const comesWith = (
    { computer, game, person }: ReturnType<typeof setUp>,
    why: string,
    luck = 0
  ): Deal | null => {
    (game as any).rng = Object.assign(() => luck, game.rng);

    return (
      game.rules
        .process(Approaching, computer, person)
        .find((errand) => errand.why === why)
        ?.deal() ?? null
    );
  };

  it('is come to for a trade of advances, evened up in gold by whoever has the better of it', (): void => {
    const played = setUp(),
      { computer, game, learn, person, third } = played,
      // What the leader has to give is worth `worth`, and what the person has 200.
      costs = (worth: number): void => {
        game.rules.unregister(...game.rules.get(Cost));
        game.rules.register(
          new Cost(
            'test:cost',
            new Effect((advance) => (advance === Writing ? worth : 200))
          )
        );
      },
      lines = (deal: Deal | null): string[] | undefined =>
        deal
          ?.terms()
          .map(
            (term) =>
              `${term.from() === computer ? 'gives' : 'wants'} ${
                term instanceof AdvanceTerm
                  ? term.advance().name
                  : (term as GoldTerm).amount()
              }`
          );

    game.advances.register(Alphabet, CodeOfLaws, Currency, Writing);
    costs(200);
    learn(person, CodeOfLaws);
    learn(computer, Writing);
    learn(third, Writing);
    // Neither has learnt to trade them.
    expect(comesWith(played, 'TradeTech')).equal(null);
    learn(computer, Alphabet, Currency);
    learn(person, Alphabet, Currency);

    const even = comesWith(played, 'TradeTech');

    expect(even!.by() === computer).equal(true);
    // Others have what it gives, so it's worth less to them than what it gets, and it adds to it.
    expect(lines(even)).eql(['gives Writing', 'gives 66', 'wants CodeOfLaws']);

    costs(500);
    expect(lines(comesWith(played, 'TradeTech'))).eql([
      'gives Writing',
      'wants CodeOfLaws',
      'wants 100',
    ]);

    // What they owe each turn is still theirs to keep back, and the rest to pay with.
    const owed = new Agreement(
      person,
      third,
      [new GoldEachTurnTerm(person, third, 1)],
      10,
      game.turn.value()
    );

    game.extension(agreements).register(owed);
    expect(lines(comesWith(played, 'TradeTech'))?.at(-1)).equal('wants 100');
    game.extension(agreements).unregister(owed);

    // It asks for no more than they have, where it does well enough out of that.
    game.playerTreasuries.getByPlayerAndType(person, Gold).set(20);
    expect(lines(comesWith(played, 'TradeTech'))).eql([
      'gives Writing',
      'wants CodeOfLaws',
      'wants 20',
    ]);

    costs(2000);
    expect(comesWith(played, 'TradeTech')).equal(null);

    // Nor does it give more than half of what it has.
    costs(200);
    game.playerTreasuries.getByPlayerAndType(computer, Gold).set(80);
    expect(lines(comesWith(played, 'TradeTech'))).eql([
      'gives Writing',
      'gives 40',
      'wants CodeOfLaws',
    ]);

    // Nor is either given what they couldn't have learnt yet.
    const early = new Requirements(
      'test:requirements',
      new Criterion((advance) => advance === Writing),
      new Effect(() => false)
    );

    // It has too little gold to do without.
    game.rules.register(early);
    expect(comesWith(played, 'TradeTech')).equal(null);
    game.rules.unregister(early);

    // It asks for nothing of theirs in return for what it won't part with.
    setRemembered(game, computer, person, 'ReceivedTechFromAny', 1000);
    game.playerTreasuries.getByPlayerAndType(computer, Gold).set(1000);
    expect(lines(comesWith(played, 'TradeTech'))).eql([
      'gives 166',
      'wants CodeOfLaws',
    ]);

    // With too little to give for it, it doesn't come at all.
    game.playerTreasuries.getByPlayerAndType(computer, Gold).set(100);
    expect(comesWith(played, 'TradeTech')).equal(null);
  });

  it('is come to with a map for a map', (): void => {
    const played = setUp(),
      { computer, game, learn, person } = played,
      shows = (by: Player, ...tiles: unknown[]): void => {
        Object.assign(game.playerWorlds.getByPlayer(by), {
          includes: (tile: unknown) => tiles.includes(tile),
          tiles: () => tiles.map((tile) => ({ tile: () => tile })),
        });
      };
    const tiles = Array.from({ length: 100 }, () => ({})),
      few = tiles.slice(0, 10);

    shows(computer, ...few);
    shows(person, ...tiles);
    expect(comesWith(played, 'TradeMap')).equal(null);
    learn(computer, Paper);

    // It lets nobody see its own unless it's pleased with them.
    expect(comesWith(played, 'TradeMap')).equal(null);
    setRemembered(game, computer, person, 'AcceptedReligion', 5);

    const swap = comesWith(played, 'TradeMap');

    expect(
      swap!.terms().map((term) => [term.constructor, term.from() === computer])
    ).eql([
      [MapsTerm, true],
      [MapsTerm, false],
    ]);

    // It has far more on its own than they have on theirs.
    shows(person, ...few);
    shows(computer, ...tiles);
    expect(comesWith(played, 'TradeMap')).equal(null);
    // Nor is there anything to be had from a map it knows all of.
    shows(computer, ...few);
    expect(comesWith(played, 'TradeMap')).equal(null);
  });
});
