import Advance from '@civ-clone/core-science/Advance';
import AdvanceTerm from '@civ-clone/base-deal-term-advance/AdvanceTerm';
import {
  BrokenAgreement,
  brokenAgreements,
} from '@civ-clone/core-agreement/BrokenAgreement';
import { agreements } from '@civ-clone/core-agreement/Agreement';
import Cost from '@civ-clone/core-science/Rules/Cost';
import Deal from '@civ-clone/core-deal/Deal';
import DealMargin from '../Rules/DealMargin';
import DealRefused from '../Rules/DealRefused';
import Effect from '@civ-clone/core-rule/Effect';
import Game from '@civ-clone/core-game/Game';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import GoldEachTurnTerm from '@civ-clone/base-deal-term-gold-each-turn/GoldEachTurnTerm';
import GoldTerm from '@civ-clone/base-deal-term-gold/GoldTerm';
import HasEmbassy from '@civ-clone/base-diplomacy/Rules/HasEmbassy';
import Player from '@civ-clone/core-player/Player';
import PlayerResearch from '@civ-clone/core-science/PlayerResearch';
import PlayerTreasury from '@civ-clone/core-treasury/PlayerTreasury';
import Term from '@civ-clone/core-deal/Term';
import Criterion from '@civ-clone/core-rule/Criterion';
import TermValue from '@civ-clone/core-deal/Rules/TermValue';
import TermInRules from '@civ-clone/core-deal/Rules/TermInRules';
import { carryOut } from '@civ-clone/core-deal/carryOut';
import { checkDeal } from '@civ-clone/core-deal/settle';
import { counterTo } from '../counter';
import { expect } from 'chai';
import { giveFor } from '../giveFor';
import { termWorth } from '../worth';
import BuildCost from '@civ-clone/core-city-build/Rules/BuildCost';
import MapsTerm from '@civ-clone/base-deal-term-maps/MapsTerm';
import UnitTerm from '@civ-clone/base-deal-term-unit/UnitTerm';
import PlayerWorld from '@civ-clone/core-player-world/PlayerWorld';
import { judge } from '../judge';
import register from '../registerRules';
import { register as registerAdvance } from '@civ-clone/base-deal-term-advance/registerRules';
import { register as registerAgreements } from '@civ-clone/core-agreement/registerRules';
import { register as registerEachTurn } from '@civ-clone/base-deal-term-gold-each-turn/registerRules';
import JointResearchTerm from '@civ-clone/base-deal-term-joint-research/JointResearchTerm';
import { register as registerJointResearch } from '@civ-clone/base-deal-term-joint-research/registerRules';
import { choicesOf } from '@civ-clone/core-deal/terms';
import { register as registerGold } from '@civ-clone/base-deal-term-gold/registerRules';

class Pottery extends Advance {}
class Bronze extends Advance {}
class Writing extends Advance {}

class StrangeTerm extends Term {}

const COST = 100;

class Alphabet extends Advance {}
class Currency extends Advance {}
class Masonry extends Advance {}
class Wheel extends Advance {}

const setUp = (
  gold: number[],
  known: (typeof Advance)[][] = [[], []],
  // Whether each advance costs more than the last, as in most rule sets.
  rises: boolean = false
) => {
  const game = new Game();

  registerAgreements(game);
  registerGold(game);
  registerEachTurn(game);
  registerJointResearch(game);
  registerAdvance(game);
  register(game);
  game.rules.register(
    new TermInRules(new Effect((): boolean => true)),
    new Cost(
      new Effect(
        (AdvanceType: typeof Advance, research: PlayerResearch): number =>
          rises ? COST * (research.complete().length + 1) : COST
      ) as any
    )
  );

  const players = gold.map((amount, index) => {
    const player = new Player(game.rules),
      treasury = new PlayerTreasury(player, Gold, game.cityBuilds, game.rules),
      research = new PlayerResearch(player, game.advances, game.rules);

    treasury.set(amount);
    game.players.register(player);
    game.playerTreasuries.register(treasury);
    game.playerResearch.register(research);
    known[index].forEach((AdvanceType) => research.addAdvance(AdvanceType));

    return player;
  });

  return {
    game,
    players,
    person: players[0],
    computer: players[1],
    gold: () =>
      players.map((player) =>
        game.playerTreasuries.getByPlayerAndType(player, Gold).value()
      ),
  };
};

const say = (deal: Deal | null): string[] | null =>
  deal === null
    ? null
    : deal
        .terms()
        .map(
          (term) =>
            `${term.from() === deal.by() ? 'computer' : 'person'}: ${
              term instanceof AdvanceTerm
                ? term.advance().name
                : term instanceof JointResearchTerm
                ? `${term.amount()} for research`
                : term instanceof GoldEachTurnTerm
                ? `${term.amount()} each turn`
                : (term as GoldTerm).amount()
            }`
        );

describe('judge', (): void => {
  it('takes a gift, and not a deal that gives it less than it gives up', (): void => {
    const { game, person, computer } = setUp([500, 500]),
      answer = (...terms: Term[]) =>
        judge(game, new Deal(person, computer, ...terms), computer).answer;

    expect(answer(new GoldTerm(person, computer, 5))).equal('agreed');
    expect(answer(new GoldTerm(computer, person, 5))).equal('short');
  });

  it('wants its margin on what it gives, and never less than it gives, however warm it is', (): void => {
    const { game, person, computer } = setUp([500, 500], [[], [Bronze]]),
      asks = (amount: number) =>
        judge(
          game,
          new Deal(
            person,
            computer,
            new GoldTerm(person, computer, amount),
            new AdvanceTerm(computer, person, Bronze)
          ),
          computer
        ).answer;

    // Giving Bronze away counts for 60 of its 100, and a tenth more is wanted.
    expect([asks(59), asks(65), asks(66)]).eql(['short', 'short', 'agreed']);

    game.rules.register(new DealMargin(new Effect((): number => -10)));
    expect([asks(59), asks(60)]).eql(['short', 'agreed']);
  });

  it('counts a promise over time for less than its face, and less again from a player who broke one', (): void => {
    const { game, person, computer } = setUp([5000, 5000]),
      asks = (each: number) =>
        judge(
          game,
          new Deal(
            person,
            computer,
            new GoldEachTurnTerm(person, computer, 10),
            new GoldEachTurnTerm(computer, person, each)
          ),
          computer
        ).answer;

    // 300 over 30 turns, at 0.8, against what it gives with a tenth over.
    expect([asks(7), asks(8)]).eql(['agreed', 'short']);

    game
      .extension(brokenAgreements)
      .register(new BrokenAgreement(person, computer, 'not-given', 1));
    expect([asks(3), asks(4)]).eql(['agreed', 'short']);
  });

  it('gives nothing now for a promise, however much is promised', (): void => {
    const { game, person, computer } = setUp([5000, 5000], [[], [Bronze]]),
      answer = (...terms: Term[]) =>
        judge(
          game,
          new Deal(
            person,
            computer,
            new GoldEachTurnTerm(person, computer, 100),
            ...terms
          ),
          computer
        ).answer,
      bronze = new AdvanceTerm(computer, person, Bronze);

    expect(answer(new GoldTerm(computer, person, 5))).equal('short');
    expect(answer(bronze)).equal('short');
    expect(answer(bronze, new GoldTerm(person, computer, 65))).equal('short');
    expect(answer(bronze, new GoldTerm(person, computer, 66))).equal('agreed');
    // Nor does what it is handed pay twice.
    expect(
      answer(
        bronze,
        new GoldTerm(person, computer, 66),
        new GoldEachTurnTerm(computer, person, 73)
      )
    ).equal('short');
  });

  it('counts a promise for no more than its giver has behind it, all they promised before taken off', async (): Promise<void> => {
    const { game, players, person, computer } = setUp(
        [210, 1000, 1000],
        [[], [], []]
      ),
      put = (other: Player, each: number, given: number): Deal =>
        new Deal(
          person,
          other,
          new GoldEachTurnTerm(person, other, each),
          new GoldEachTurnTerm(other, person, given)
        ),
      answer = (deal: Deal) => judge(game, deal, deal.other()).answer;

    // 30 turns of 30 would be 900, at 0.8: 210 is all there is.
    expect(answer(put(computer, 30, 6))).equal('agreed');
    expect(answer(put(computer, 30, 7))).equal('short');
    // Not for long enough to be a promise at all.
    expect(answer(put(computer, 200, 6))).equal('refused');
    expect(answer(put(players[2], 5, 3))).equal('agreed');

    await carryOut(put(computer, 30, 6), game.rules);

    // The same gold isn't behind a second promise, whatever is in hand.
    expect(answer(put(players[2], 5, 3))).equal('short');
  });

  it('counts on no gold that is paid on the same deal', (): void => {
    const { game, person, computer } = setUp([210, 1000]),
      answer = (paid: number) =>
        judge(
          game,
          new Deal(
            person,
            computer,
            new GoldTerm(person, computer, paid),
            new GoldEachTurnTerm(person, computer, 10),
            new GoldEachTurnTerm(computer, person, 5)
          ),
          computer
        ).answer;

    // 5 each turn costs it 165 with its margin. 10 and what is paid would cover it, were all of both there.
    expect(answer(40)).equal('agreed');
    game.playerTreasuries.getByPlayerAndType(person, Gold).set(190);
    expect(answer(60)).equal('agreed');
    game.playerTreasuries.getByPlayerAndType(person, Gold).set(150);
    expect(answer(60)).equal('short');
  });

  it('trusts less whoever broke their word to anyone', (): void => {
    const { game, players, person, computer } = setUp(
        [5000, 5000, 5000],
        [[], [], []]
      ),
      deal = new Deal(
        person,
        computer,
        new GoldEachTurnTerm(person, computer, 10),
        new GoldEachTurnTerm(computer, person, 7)
      );

    expect(judge(game, deal, computer).answer).equal('agreed');
    game
      .extension(brokenAgreements)
      .register(new BrokenAgreement(person, players[2], 'not-given', 1));
    expect(judge(game, deal, computer).answer).equal('short');
  });

  it('isn’t bought out of what it owes', async (): Promise<void> => {
    const { game, players, person, computer } = setUp(
        [5000, 100, 0],
        [[Bronze], [], []]
      ),
      pays = (amount: number) =>
        judge(
          game,
          new Deal(
            person,
            computer,
            new AdvanceTerm(person, computer, Bronze),
            new GoldTerm(computer, person, amount)
          ),
          computer
        ).answer;

    expect(pays(51)).equal('agreed');
    await carryOut(
      new Deal(
        computer,
        players[2],
        new GoldEachTurnTerm(computer, players[2], 10)
      ),
      game.rules
    );
    // Five turns of it are kept.
    expect([pays(50), pays(51)]).eql(['agreed', 'refused']);
  });

  it('isn’t met by a promise where it asked for something', (): void => {
    const { game, person, computer } = setUp([5000, 500]),
      promise = new Deal(
        person,
        computer,
        new GoldEachTurnTerm(person, computer, 50)
      );

    expect(judge(game, promise, computer).answer).equal('agreed');
    expect(judge(game, promise, computer, 100).answer).equal('short');
  });

  it('counts what it promises itself in full', (): void => {
    const { game, person, computer } = setUp([5000, 5000]),
      asks = (amount: number) =>
        judge(
          game,
          new Deal(
            person,
            computer,
            new GoldTerm(person, computer, amount),
            new GoldEachTurnTerm(computer, person, 10)
          ),
          computer
        ).answer;

    expect([asks(329), asks(330)]).eql(['short', 'agreed']);
  });

  it('refuses what nothing says the cost of, and an empty deal', (): void => {
    const { game, person, computer } = setUp([500, 500]);

    expect(
      judge(
        game,
        new Deal(
          person,
          computer,
          new GoldTerm(person, computer, 500),
          new StrangeTerm(computer, person)
        ),
        computer
      )
    ).deep.include({ answer: 'refused' });
    expect(judge(game, new Deal(person, computer), computer).answer).equal(
      'refused'
    );
  });

  it('won’t promise what it couldn’t go on paying', async (): Promise<void> => {
    const { game, person, computer } = setUp([5000, 100]),
      asks = (each: number) =>
        judge(
          game,
          new Deal(
            person,
            computer,
            new GoldTerm(person, computer, 5000),
            new GoldEachTurnTerm(computer, person, each)
          ),
          computer
        ).answer;

    expect([asks(20), asks(21)]).eql(['agreed', 'refused']);
    await carryOut(
      new Deal(person, computer, new GoldEachTurnTerm(computer, person, 15)),
      game.rules
    );
    expect(game.extension(agreements).length).equal(1);
    expect([asks(5), asks(6)]).eql(['agreed', 'refused']);
  });

  describe('joint research', (): void => {
    const together = (
      gold: number[],
      fromPerson: number,
      fromComputer: number
    ) => {
      const set = setUp(gold),
        { game, person, computer } = set;

      game.advances.register(Pottery, Bronze);

      return {
        ...set,
        deal: new Deal(
          person,
          computer,
          ...[fromPerson]
            .filter(Boolean)
            .map((amount) => new JointResearchTerm(person, computer, amount)),
          ...[fromComputer]
            .filter(Boolean)
            .map((amount) => new JointResearchTerm(computer, person, amount))
        ),
      };
    };

    it('is worth what the other puts in, less what it doubts it will get back of its own', (): void => {
      const { game, person, computer, deal } = together([500, 500], 3, 3),
        [theirs, own] = deal.terms();

      expect([
        termWorth(game, theirs, computer),
        termWorth(game, own, computer),
      ]).eql([72, -45]);
      expect(judge(game, deal, computer).answer).equal('agreed');

      // From someone who has broken an agreement, both are worse.
      game
        .extension(brokenAgreements)
        .register(new BrokenAgreement(person, computer, 'broken-off', 1));
      expect([
        termWorth(game, theirs, computer),
        termWorth(game, own, computer),
      ]).eql([36, -81]);
      expect(judge(game, deal, computer).answer).equal('short');
    });

    it('is worth nothing to one with nothing left to research', (): void => {
      const { game, computer, deal } = together([500, 500], 3, 3),
        [theirs, own] = deal.terms(),
        research = game.playerResearch.getByPlayer(computer);

      research.addAdvance(Pottery);
      research.addAdvance(Bronze);
      expect([
        termWorth(game, theirs, computer),
        termWorth(game, own, computer),
      ]).eql([0, -117]);
    });

    it('is something it won’t pay for alone, and asks the other to put as much into', (): void => {
      const { game, computer, deal } = together([500, 500], 0, 3),
        poor = together([2, 500], 0, 3);

      expect(judge(game, deal, computer).answer).equal('short');
      expect(say(counterTo(game, deal, computer))).eql([
        'computer: 3 for research',
        'person: 3 for research',
      ]);
      // Nothing that little gold is behind would be worth it.
      expect(counterTo(poor.game, poor.deal, poor.computer)).equal(null);
    });

    it('isn’t promised by one that couldn’t go on paying for it', (): void => {
      const answers = [89, 90].map((gold) => {
        const { game, computer, deal } = together([500, gold], 3, 3);

        return judge(game, deal, computer).answer;
      });

      expect(answers).eql(['refused', 'agreed']);

      // The other need not have quite all of it, but the less they have the less it's worth.
      expect(
        [72, 80].map((gold) => {
          const { game, computer, deal } = together([gold, 500], 3, 3);

          return judge(game, deal, computer).answer;
        })
      ).eql(['short', 'agreed']);
    });

    it('is kept enough for, whatever else it promises or pays for', async (): Promise<void> => {
      const answers = [119, 120].map((gold) => {
        const { game, person, computer } = together([500, gold], 3, 3);

        return judge(
          game,
          new Deal(
            person,
            computer,
            new JointResearchTerm(person, computer, 3),
            new GoldTerm(person, computer, 50),
            new JointResearchTerm(computer, person, 3),
            new GoldEachTurnTerm(computer, person, 1)
          ),
          computer
        ).answer;
      });

      expect(answers).eql(['refused', 'agreed']);

      const { game, person, computer, deal } = together([500, 100], 3, 3),
        pays = (gold: number) =>
          judge(
            game,
            new Deal(
              person,
              computer,
              new AdvanceTerm(person, computer, Pottery),
              new GoldTerm(computer, person, gold)
            ),
            computer
          ).answer;

      game.playerResearch.getByPlayer(person).addAdvance(Pottery);
      expect(pays(11)).equal('agreed');
      await carryOut(deal, game.rules);
      // Of its 100, 90 is for the research.
      expect([pays(10), pays(11)]).eql(['agreed', 'refused']);
    });

    it('is kept enough for where the other puts it in, and it pays them for that', async (): Promise<void> => {
      const paid = (gold: number) => {
        const set = together([500, gold], 3, 0),
          { person, computer } = set;

        return {
          ...set,
          deal: new Deal(
            person,
            computer,
            new JointResearchTerm(person, computer, 3),
            new GoldEachTurnTerm(computer, person, 2)
          ),
        };
      };

      expect(
        [59, 60].map((gold) => {
          const { game, computer, deal } = paid(gold);

          return judge(game, deal, computer).answer;
        })
      ).eql(['refused', 'agreed']);

      const { game, person, computer, deal } = paid(70),
        pays = (gold: number) =>
          judge(
            game,
            new Deal(
              person,
              computer,
              new AdvanceTerm(person, computer, Pottery),
              new GoldTerm(computer, person, gold)
            ),
            computer
          ).answer;

      game.playerResearch.getByPlayer(person).addAdvance(Pottery);
      await carryOut(deal, game.rules);
      expect([pays(10), pays(11)]).eql(['agreed', 'refused']);
    });

    it('is worth less from one who catches up by it, so gold each turn isn’t a way round that', (): void => {
      const learnt = [Pottery, Bronze, Writing, Alphabet, Currency],
        answers = [[], learnt].map((known) => {
          const { game, person, computer } = setUp(
            [5000, 5000],
            [[], known],
            true
          );

          game.advances.register(...learnt, Masonry);

          return judge(
            game,
            new Deal(
              person,
              computer,
              new JointResearchTerm(person, computer, 3),
              new GoldEachTurnTerm(computer, person, 2)
            ),
            computer
          ).answer;
        });

      expect(answers).eql(['agreed', 'short']);
    });

    it('costs no less than an advance would, to a player far ahead', (): void => {
      // What the person would have to pay for each, where what the computer knows makes its next cost six times as much.
      const learnt = [Pottery, Bronze, Writing, Alphabet, Currency],
        { game, person, computer } = setUp([5000, 5000], [[], learnt], true),
        price = (term: Term): number => 0 - termWorth(game, term, computer);

      game.advances.register(...learnt, Masonry);

      const [most] = choicesOf(
        computer,
        person,
        JointResearchTerm,
        game.rules
      ) as JointResearchTerm[];

      expect(most.amount()).equal(3);
      // 90 of an advance that costs 100, so nine tenths of its price, and what it doubts it would see again.
      expect([
        price(new AdvanceTerm(computer, person, Pottery)),
        price(most),
      ]).eql([180, 180]);
      expect(
        judge(
          game,
          new Deal(
            person,
            computer,
            most,
            new JointResearchTerm(person, computer, 3)
          ),
          computer
        ).answer
      ).equal('short');
    });
  });

  it('wants what it asked for, where the deal is in place of that', (): void => {
    const { game, person, computer } = setUp([500, 500]),
      instead = (amount: number) =>
        new Deal(person, computer, new GoldTerm(person, computer, amount));

    expect(
      [29, 30].map(
        (amount) => judge(game, instead(amount), computer, 30).answer
      )
    ).eql(['short', 'agreed']);
    expect(say(counterTo(game, instead(10), computer, 30))).eql(['person: 30']);
  });
});

describe('what things are worth', (): void => {
  it('is less for an advance the more know it, its giver aside', (): void => {
    const worth = (...known: (typeof Advance)[][]): number => {
      const { game, person, computer } = setUp(
        known.map(() => 0),
        known
      );

      return termWorth(
        game,
        new AdvanceTerm(computer, person, Writing),
        person
      );
    };

    expect(worth([], [Writing])).equal(100);
    expect(worth([], [Writing], [], [Writing])).equal(75);
    expect(worth([], [Writing], [Writing], [Writing])).equal(50);
  });

  it('is as much for advances together as one after another, as each makes the next cost more', async (): Promise<void> => {
    const learnt = [Pottery, Bronze, Writing],
      least = (game: Game, deal: Deal, player: Player): number => {
        const answer = judge(game, deal, player);

        return answer.answer === 'short' ? Math.round(answer.by) : 0;
      },
      priced = (together: boolean): Promise<number> => {
        const { game, person, computer } = setUp([0, 0], [[], learnt], true),
          sell = (...some: (typeof Advance)[]) =>
            new Deal(
              computer,
              person,
              ...some.map(
                (AdvanceType) => new AdvanceTerm(computer, person, AdvanceType)
              )
            );

        return together
          ? Promise.resolve(least(game, sell(...learnt), computer))
          : learnt.reduce(async (total, AdvanceType) => {
              const deal = sell(AdvanceType),
                price = (await total) + least(game, deal, computer);

              await carryOut(deal, game.rules);

              return price;
            }, Promise.resolve(0));
      };

    // 120 for the first, which is the least it parts with one for, then 120 and 180, and its margin.
    expect(await priced(true)).equal(462);
    expect(await priced(false)).equal(462);
  });

  it('is enough to whoever is far ahead that one advance doesn’t buy all they have', (): void => {
    const all = [Pottery, Bronze, Writing, Alphabet, Masonry, Currency],
      { game, person, computer } = setUp([0, 0], [[Wheel], all], true),
      swap = (count: number): Deal =>
        new Deal(
          person,
          computer,
          new AdvanceTerm(person, computer, Wheel),
          ...all
            .slice(0, count)
            .map(
              (AdvanceType) => new AdvanceTerm(computer, person, AdvanceType)
            )
        );

    expect(judge(game, swap(2), computer).answer).equal('agreed');
    expect(judge(game, swap(3), computer).answer).equal('short');
    expect(termWorth(game, swap(1).terms(computer)[0], computer)).equal(-210);
  });

  it('is more for a unit to whoever loses it, and a little for each tile a map shows', (): void => {
    const { game, person, computer } = setUp([0, 0]),
      tiles = Array.from({ length: 100 }, () => ({})),
      world = (player: Player, seen: object[]) =>
        Object.assign(Object.create(PlayerWorld.prototype), {
          player: () => player,
          tiles: () => seen.map((tile) => ({ tile: () => tile })),
          includes: (tile: object) => seen.includes(tile),
        }),
      worths = (term: Term) => [
        termWorth(game, term, term.from()),
        termWorth(game, term, term.to()),
      ];

    class Trireme {}

    game.rules.register(
      new BuildCost(new Effect(() => ({ value: () => 40 })) as any)
    );
    game.playerWorlds.register(
      world(computer, tiles),
      world(person, tiles.slice(0, 20))
    );

    expect(
      worths(
        new UnitTerm(computer, person, { sourceClass: () => Trireme } as any)
      )
    ).eql([-60, 40]);
    // 80 tiles they haven't seen.
    expect(worths(new MapsTerm(computer, person))).eql([-10, 20]);
    expect(worths(new MapsTerm(person, computer))).eql([0, 0]);
  });
});

describe('counterTo', (): void => {
  it('offers less gold for the same thing', (): void => {
    const { game, person, computer } = setUp([0, 500], [[Bronze], []]);

    expect(
      say(
        counterTo(
          game,
          new Deal(
            person,
            computer,
            new AdvanceTerm(person, computer, Bronze),
            new GoldTerm(computer, person, 300)
          ),
          computer
        )
      )
    ).eql(['computer: 90', 'person: Bronze']);
  });

  it('asks for gold, then an advance, as the other player has them', (): void => {
    const counter = (
      gold: number,
      known: (typeof Advance)[],
      eachTurn: number = 0
    ) => {
      const { game, person, computer } = setUp([gold, 500], [known, [Writing]]);

      return say(
        counterTo(
          game,
          new Deal(
            person,
            computer,
            new AdvanceTerm(computer, person, Writing),
            ...(eachTurn > 0
              ? [new GoldEachTurnTerm(person, computer, eachTurn)]
              : [])
          ),
          computer
        )
      );
    };

    expect(counter(500, [])).eql(['computer: Writing', 'person: 70']);
    expect(counter(40, [Pottery])).eql([
      'computer: Writing',
      'person: Pottery',
    ]);
    // In place of gold each turn, not besides it.
    expect(counter(500, [], 1)).eql(['computer: Writing', 'person: 70']);
    expect(counter(0, [Pottery], 1)).eql([
      'computer: Writing',
      'person: Pottery',
    ]);
    expect(counter(40, [])).equal(null);
    expect(counter(0, [Pottery])).eql(['computer: Writing', 'person: Pottery']);
    expect(counter(0, [])).equal(null);
  });

  it('asks for more gold each turn for what it gives each turn', (): void => {
    const { game, person, computer } = setUp([500, 500]);

    expect(
      say(
        counterTo(
          game,
          new Deal(
            person,
            computer,
            new GoldEachTurnTerm(computer, person, 2),
            new GoldEachTurnTerm(person, computer, 1)
          ),
          computer
        )
      )
    ).eql(['computer: 2 each turn', 'person: 3 each turn']);
  });

  it('has gold go one way only, and nothing to say where that leaves nothing', (): void => {
    const { game, person, computer } = setUp([500, 500], [[Bronze], []]),
      counter = (...terms: Term[]) =>
        say(counterTo(game, new Deal(person, computer, ...terms), computer));

    expect(
      counter(
        new AdvanceTerm(person, computer, Bronze),
        new GoldTerm(person, computer, 10),
        new GoldTerm(computer, person, 300)
      )
    ).eql(['computer: 90', 'person: Bronze']);
    expect(
      counter(
        new GoldTerm(person, computer, 10),
        new GoldTerm(computer, person, 100)
      )
    ).equal(null);
    expect(counter(new GoldTerm(computer, person, 100))).equal(null);
  });

  it('takes off what it finds it won’t agree to only once something else is off', (): void => {
    const { game, person, computer } = setUp(
        [500, 500],
        [[], [Bronze, Pottery, Writing]]
      ),
      has = (deal: Deal, AdvanceType: typeof Advance): Term | undefined =>
        deal
          .terms()
          .find(
            (one) => one instanceof AdvanceTerm && one.advance() === AdvanceType
          );

    // It says what is wrong one thing at a time.
    game.rules.register(
      new DealRefused(
        new Effect((deal: Deal) => {
          const term = has(deal, Bronze) ?? has(deal, Pottery);

          return term === undefined ? null : { reason: 'secret', term };
        })
      )
    );

    expect(
      say(
        counterTo(
          game,
          new Deal(
            person,
            computer,
            new GoldTerm(person, computer, 200),
            ...[Bronze, Pottery, Writing].map(
              (AdvanceType) => new AdvanceTerm(computer, person, AdvanceType)
            )
          ),
          computer
        )
      )
    ).eql(['computer: Writing', 'person: 200']);
  });

  it('takes off what it won’t agree to, and has nothing to say once nothing of its own is left', (): void => {
    const { game, person, computer } = setUp(
        [500, 500],
        [[], [Bronze, Writing]]
      ),
      wanted = (...terms: Term[]) =>
        say(counterTo(game, new Deal(person, computer, ...terms), computer));

    game.rules.register(
      new DealRefused(
        new Effect((deal: Deal) => {
          const term = deal
            .terms()
            .find(
              (one) => one instanceof AdvanceTerm && one.advance() === Bronze
            );

          return term === undefined ? null : { reason: 'secret', term };
        })
      )
    );

    expect(
      wanted(
        new GoldTerm(person, computer, 200),
        new AdvanceTerm(computer, person, Bronze),
        new AdvanceTerm(computer, person, Writing)
      )
    ).eql(['computer: Writing', 'person: 200']);
    expect(
      wanted(
        new GoldTerm(person, computer, 200),
        new AdvanceTerm(computer, person, Bronze)
      )
    ).equal(null);
    // Each of several, though a rule names only one at a time.
    expect(
      wanted(
        new GoldTerm(person, computer, 200),
        new AdvanceTerm(computer, person, Bronze),
        new AdvanceTerm(computer, person, Bronze),
        new AdvanceTerm(computer, person, Writing)
      )
    ).eql(['computer: Writing', 'person: 200']);
  });
});

describe('counterTo, for a person who is waiting on it', (): void => {
  const asked = (
    gold: number,
    known: (typeof Advance)[],
    ...wanted: (typeof Advance)[]
  ) => {
    const { game, person, computer } = setUp([gold, 500], [known, wanted]),
      deal = new Deal(
        person,
        computer,
        ...wanted.map(
          (AdvanceType) => new AdvanceTerm(computer, person, AdvanceType)
        )
      ),
      further = counterTo(game, deal, computer, 0, true);

    if (further !== null) {
      expect(judge(game, further, computer).answer).equal('agreed');
      expect(checkDeal(further, game.rules)).equal(null);
    }

    return [say(counterTo(game, deal, computer)), say(further)];
  };

  it('puts several things together where no one of them is enough', (): void => {
    const [plain, further] = asked(
      60,
      [Pottery, Masonry],
      Writing,
      Bronze,
      Alphabet
    );

    expect(plain).equal(null);
    expect(further!.slice(0, 3)).eql([
      'computer: Writing',
      'computer: Bronze',
      'computer: Alphabet',
    ]);
    expect(further!.slice(3)).include.members([
      'person: Pottery',
      'person: Masonry',
    ]);
  });

  it('gives less of what was asked for where nothing is enough for it all', (): void => {
    const [plain, further] = asked(70, [], Writing, Bronze);

    expect(plain).equal(null);
    expect(further).length(2);
    expect(further).include('person: 70');
  });

  it('gives less of one thing that there is an amount of', (): void => {
    const { game, person, computer } = setUp([100, 5000]),
      further = counterTo(
        game,
        new Deal(person, computer, new GoldEachTurnTerm(computer, person, 8)),
        computer,
        0,
        true
      );

    expect(say(further)).eql(['computer: 2 each turn', 'person: 70']);
    expect(judge(game, further!, computer).answer).equal('agreed');
  });

  it('has nothing to say to someone with nothing', (): void => {
    expect(asked(0, [], Writing, Bronze)).eql([null, null]);
  });

  it('puts as much into research as it could see through, and tells only an embassy so', (): void => {
    const { game, person, computer } = setUp([500, 80]),
      counter = () =>
        say(
          counterTo(
            game,
            new Deal(
              person,
              computer,
              new JointResearchTerm(person, computer, 3),
              new JointResearchTerm(computer, person, 3)
            ),
            computer
          )
        );

    game.advances.register(Pottery, Bronze);
    expect(counter()).equal(null);

    game.rules.register(new HasEmbassy(new Effect((): boolean => true)));
    expect(counter()).eql([
      'computer: 2 for research',
      'person: 2 for research',
    ]);
  });
});

describe('giveFor', (): void => {
  const setUpWith = (
      gold: number[],
      known: (typeof Advance)[][],
      embassy: boolean = true
    ) => {
      const set = setUp(gold, known);

      set.game.advances.register(...known.flat());

      if (embassy) {
        set.game.rules.register(
          new HasEmbassy(new Effect((): boolean => true))
        );
      }

      return set;
    },
    given = (
      { game, person, computer }: ReturnType<typeof setUp>,
      ...terms: Term[]
    ): string[] | null => {
      const made = giveFor(
        game,
        new Deal(person, computer, ...terms),
        computer
      );

      if (made !== null) {
        expect(judge(game, made, computer).answer).equal('agreed');
        expect(checkDeal(made, game.rules)).equal(null);
        // It keeps no more back than the rounding.
        expect(made.terms(person)).eql(terms);
      }

      return say(made);
    };

  it('pays gold for an advance, as much as it would agree to', (): void => {
    const set = setUpWith([0, 1000], [[Bronze], [Writing]]),
      { game, person, computer } = set,
      bronze = new AdvanceTerm(person, computer, Bronze),
      made = giveFor(game, new Deal(person, computer, bronze), computer)!,
      [gold] = made.terms(computer) as GoldTerm[],
      pays = (amount: number) =>
        judge(
          game,
          new Deal(
            computer,
            person,
            new GoldTerm(computer, person, amount),
            bronze
          ),
          computer
        ).answer;

    expect(given(set, bronze)).eql([
      `computer: ${gold.amount()}`,
      'person: Bronze',
    ]);
    expect([pays(gold.amount()), pays(gold.amount() + 5)]).eql([
      'agreed',
      'short',
    ]);
    // The same as it comes to if asked for all it has.
    expect(
      say(
        counterTo(
          game,
          new Deal(
            person,
            computer,
            bronze,
            new GoldTerm(computer, person, 1000)
          ),
          computer
        )
      )
    ).include(`computer: ${gold.amount()}`);
  });

  it('gives an advance where it hasn’t the gold', (): void => {
    const set = setUpWith([0, 10], [[Bronze, Pottery], [Writing]]),
      both = [Bronze, Pottery].map(
        (AdvanceType) => new AdvanceTerm(set.person, set.computer, AdvanceType)
      );

    expect(given(set, ...both)).include('computer: Writing');
  });

  it('gives an advance for gold, and never gold', (): void => {
    const set = setUpWith([500, 500], [[], [Writing]]);

    expect(given(set, new GoldTerm(set.person, set.computer, 300))).eql([
      'computer: Writing',
      'person: 300',
    ]);
    expect(given(set, new GoldTerm(set.person, set.computer, 5))).equal(null);
  });

  it('pays each turn for what runs, and nothing at once', (): void => {
    const set = setUpWith([500, 5000], [[], [Writing]]),
      { game, person, computer } = set;

    class Loan extends Term {
      runs(): boolean {
        return true;
      }
    }

    game.rules.register(
      new TermValue(
        new Criterion((term: Term): boolean => term instanceof Loan) as any,
        new Effect((term: Term, player: Player): number =>
          player === computer ? 200 : 0
        ) as any
      )
    );

    const made = giveFor(
      game,
      new Deal(person, computer, new Loan(person, computer)),
      computer
    )!;

    expect(made.terms(computer)).length(1);
    expect(made.terms(computer)[0]).instanceOf(GoldEachTurnTerm);
    // Nor is gold each turn paid for with more of it.
    expect(given(set, new GoldEachTurnTerm(person, computer, 5))).equal(null);
  });

  it('promises no more than half of its gold each turn, and gives no more than a few things', (): void => {
    const set = setUpWith([0, 60], [[], []]),
      { game, person, computer } = set;

    class Loan extends Term {
      runs(): boolean {
        return true;
      }
    }

    game.rules.register(
      new TermValue(
        new Criterion((term: Term): boolean => term instanceof Loan) as any,
        new Effect((term: Term, player: Player): number =>
          player === computer ? 1e5 : 0
        ) as any
      )
    );

    const [promised] = giveFor(
      game,
      new Deal(person, computer, new Loan(person, computer)),
      computer
    )!.terms(computer) as GoldEachTurnTerm[];

    expect(promised.amount()).within(1, 30);

    const many = setUpWith(
      [1e5, 0],
      [[], [Writing, Bronze, Pottery, Masonry, Currency, Alphabet]]
    );

    expect(given(many, new GoldTerm(many.person, many.computer, 50000))).length(
      5
    );
  });

  it('matches research, and says so', (): void => {
    const set = setUpWith([1000, 1000], [[], []]);

    set.game.advances.register(Pottery, Bronze);

    const made = given(set, new JointResearchTerm(set.person, set.computer, 3));

    expect(made).include('computer: 3 for research');
  });

  it('has nothing for what it has nothing to pay with', (): void => {
    const set = setUpWith([0, 0], [[Bronze], []]);

    expect(given(set, new AdvanceTerm(set.person, set.computer, Bronze))).equal(
      null
    );
  });

  it('says nothing of how little gold it has to someone with no embassy', (): void => {
    const offered = (gold: number, embassy: boolean) => {
      const set = setUpWith([0, gold], [[Bronze], []], embassy);

      return given(set, new AdvanceTerm(set.person, set.computer, Bronze));
    };

    expect([offered(37, false), offered(21, false), offered(0, false)]).eql([
      null,
      null,
      null,
    ]);
    expect(offered(37, true)).eql(['computer: 35', 'person: Bronze']);
    expect(offered(1000, false)).eql(offered(1000, true));
  });
});

describe('a computer player', (): void => {
  it('is never worse off, whatever a person puts to it and however often', async (): Promise<void> => {
    let seed = 7;

    const random = (n: number): number => {
      seed = (seed * 48271) % 2147483647;

      return seed % n;
    };

    let made = 0,
      countered = 0;

    for (let round = 0; round < 60; round++) {
      const { game, person, computer, gold } = setUp(
        [random(800), random(800)],
        [[Pottery, Bronze].slice(random(3)), [Writing, Bronze].slice(random(3))]
      );

      // What it has, and what it knows at what it counts for: what it is owed and owes at their face.
      let worth = 0;

      for (let step = 0; step < 25; step++) {
        const from = (): [Player, Player] =>
            random(2) === 0 ? [person, computer] : [computer, person],
          kinds = [
            () => new GoldTerm(...from(), 1 + random(300)),
            () => new GoldEachTurnTerm(...from(), 1 + random(12)),
            () =>
              new AdvanceTerm(...from(), [Pottery, Bronze, Writing][random(3)]),
          ],
          put = new Deal(
            person,
            computer,
            ...Array.from({ length: 1 + random(4) }, () => kinds[random(3)]())
          );

        if (checkDeal(put, game.rules) !== null) {
          continue;
        }

        const agreed = judge(game, put, computer).answer === 'agreed',
          settled = agreed ? put : counterTo(game, put, computer);

        if (settled === null) {
          continue;
        }

        expect(checkDeal(settled, game.rules)).equal(null);
        expect(judge(game, settled, computer).answer).equal('agreed');

        settled.terms().forEach((term) => {
          const face =
            term instanceof GoldEachTurnTerm
              ? term.amount() * 30
              : term instanceof GoldTerm
              ? term.amount()
              : 0;

          worth += term.to() === computer ? face : -face;

          if (term instanceof AdvanceTerm) {
            worth += term.to() === computer ? COST : -COST * 0.3;
          }
        });
        await carryOut(settled, game.rules);
        agreed ? made++ : countered++;
        expect(worth).least(0);
        expect(Math.min(...gold())).least(0);
      }
    }

    expect(made).above(50);
    expect(countered).above(50);
  });
});
