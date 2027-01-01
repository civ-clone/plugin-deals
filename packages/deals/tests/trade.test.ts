import Advance from '@civ-clone/core-science/Advance';
import AdvanceTerm from '@civ-clone/base-deal-term-advance/AdvanceTerm';
import Cost from '@civ-clone/core-science/Rules/Cost';
import Effect from '@civ-clone/core-rule/Effect';
import { EVERY, lookForDeals } from '../trade';
import Game from '@civ-clone/core-game/Game';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import MayTrade from '../Rules/MayTrade';
import Player from '@civ-clone/core-player/Player';
import PlayerResearch from '@civ-clone/core-science/PlayerResearch';
import PlayerTreasury from '@civ-clone/core-treasury/PlayerTreasury';
import Term from '@civ-clone/core-deal/Term';
import TermChoices from '@civ-clone/core-deal/Rules/TermChoices';
import TermCarriedOut from '@civ-clone/core-deal/Rules/TermCarriedOut';
import TermValue from '@civ-clone/core-deal/Rules/TermValue';
import TermInRules from '@civ-clone/core-deal/Rules/TermInRules';
import TurnStart from '@civ-clone/core-player/Rules/TurnStart';
import TradeRate from '../Rules/TradeRate';
import { agreements } from '@civ-clone/core-agreement/Agreement';
import { expect } from 'chai';
import { choosing, kindIs, termIs } from '@civ-clone/core-deal/criteria';
import { kindsIn } from '../kinds';
import GoldTerm from '@civ-clone/base-deal-term-gold/GoldTerm';
import GoldEachTurnTerm from '@civ-clone/base-deal-term-gold-each-turn/GoldEachTurnTerm';
import register from '../registerRules';
import { register as registerAdvance } from '@civ-clone/base-deal-term-advance/registerRules';
import { register as registerAgreements } from '@civ-clone/core-agreement/registerRules';
import { register as registerEachTurn } from '@civ-clone/base-deal-term-gold-each-turn/registerRules';
import JointResearchTerm from '@civ-clone/base-deal-term-joint-research/JointResearchTerm';
import { register as registerJointResearch } from '@civ-clone/base-deal-term-joint-research/registerRules';
import { register as registerGold } from '@civ-clone/base-deal-term-gold/registerRules';

class Pottery extends Advance {}
class Bronze extends Advance {}

const COST = 100;

const setUp = (
  gold: number[],
  known: (typeof Advance)[][],
  {
    cost = () => COST,
    trading = true,
  }: { cost?: (AdvanceType: typeof Advance) => number; trading?: boolean } = {}
) => {
  const game = new Game();

  registerAgreements(game);
  registerGold(game);
  registerEachTurn(game);
  registerJointResearch(game);
  registerAdvance(game);
  register(game);
  game.rules.register(
    new Cost(new Effect(cost) as any),
    ...[AdvanceTerm, GoldTerm].map(
      (kind) => new TermInRules(kindIs(kind), new Effect((): boolean => true))
    )
  );

  if (trading) {
    game.rules.register(new MayTrade(new Effect((): boolean => true)));
  }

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

  // The turn the first two look at each other.
  game.turn.set(EVERY - 1);

  return {
    game,
    players,
    purse: () =>
      players.map((player) =>
        game.playerTreasuries.getByPlayerAndType(player, Gold).value()
      ),
    knows: (player: Player, AdvanceType: typeof Advance): boolean =>
      game.playerResearch.getByPlayer(player).completed(AdvanceType),
  };
};

describe('computer players', (): void => {
  it('buy what another has at a price both think fair, as their turn starts', async (): Promise<void> => {
    const { game, players, purse, knows } = setUp([500, 0], [[], [Bronze]]);

    game.rules.process(TurnStart, players[0]);
    await new Promise((resolve) => setTimeout(resolve));

    expect(knows(players[0], Bronze)).equal(true);
    // 60 lost to its seller, and a tenth over, in 5s.
    expect(purse()).eql([430, 70]);
  });

  it('sell for less to one that comes looking, where the rules count its offer for more', async (): Promise<void> => {
    const { game, players, purse } = setUp([500, 0], [[], [Bronze]]),
      asked: Player[][] = [];

    game.rules.register(
      new TradeRate(
        new Effect((player: Player, by: Player): number => {
          asked.push([player, by]);

          return 2;
        })
      )
    );

    await lookForDeals(game, players[0]);

    // 66 is wanted, so 33 that count for twice that do, in 5s.
    expect(purse()).eql([465, 35]);
    expect(asked.map((pair) => pair.map((one) => players.indexOf(one)))).eql([
      [1, 0],
    ]);
  });

  it('pay before they can spend the gold on anything else', async (): Promise<void> => {
    const { game, players, purse } = setUp([500, 0], [[], [Bronze]]),
      looking = lookForDeals(game, players[0]);

    // At once, with nothing awaited.
    expect(purse()).eql([430, 70]);
    await looking;
  });

  it('pay first where they swap advances with gold on top', async (): Promise<void> => {
    const { game, players, purse } = setUp([200, 0], [[Pottery], [Bronze]], {
        cost: (AdvanceType) => (AdvanceType === Bronze ? 400 : 200),
      }),
      looking = lookForDeals(game, players[0]),
      paid = purse();

    expect((await looking)!.terms()).length(3);
    expect(paid).eql(purse());
    expect(paid[0]).lessThan(200);
  });

  it('ask for as much of something as they have a use for, not all there is', async (): Promise<void> => {
    const { game, players } = setUp([500, 0], [[], []]),
      [buyer, seller] = players;

    // Two are worth 50 each, any more only what they cost once it's counted that their lender may stop.
    class LoanTerm extends Term {
      private _amount: number;

      constructor(from: Player, to: Player, amount: number) {
        super(from, to);

        this._amount = amount;
        this.addKey('amount' as any);
      }

      amount(): number {
        return this._amount;
      }

      runs(): boolean {
        return true;
      }
    }

    game.classes.register(LoanTerm as any);
    game.rules.register(
      new TermInRules(kindIs(LoanTerm), new Effect((): boolean => true)),
      new TermChoices(
        choosing(LoanTerm),
        new Effect((from: Player, to: Player): Term[] =>
          from === seller ? [new LoanTerm(from, to, 6)] : []
        )
      ),
      new TermValue(
        termIs(LoanTerm),
        new Effect((term: Term, player: Player): number => {
          const amount = (term as LoanTerm).amount();

          return player === buyer
            ? Math.min(amount, 2) * 50 + Math.max(0, amount - 2) * 12.5
            : amount * -10;
        })
      )
    );

    const deal = await lookForDeals(game, buyer);

    // Paid for as it runs: 22 in all, over 30 turns.
    expect(
      deal!.terms().map((term) => [term.constructor, (term as any).amount()])
    ).eql([
      [GoldEachTurnTerm, 1],
      [LoanTerm, 2],
    ]);
  });

  it('don’t ask only for what nobody would sell', async (): Promise<void> => {
    const { game, players, knows } = setUp([500, 0], [[], [Bronze]]);

    // Three things dearer than the advance, each worth more to whoever has it.
    class DearTerm extends Term {
      isSameAs(other: Term): boolean {
        return other === this;
      }
    }

    game.classes.register(DearTerm as any);
    game.rules.register(
      new TermInRules(kindIs(DearTerm), new Effect((): boolean => true)),
      new TermChoices(
        choosing(DearTerm),
        new Effect((from: Player, to: Player): Term[] =>
          [0, 1, 2].map(() => new DearTerm(from, to))
        )
      ),
      new TermValue(
        termIs(DearTerm),
        new Effect((term: Term, player: Player): number =>
          player === term.to() ? 200 : -300
        )
      )
    );

    await lookForDeals(game, players[0]);
    expect(knows(players[0], Bronze)).equal(true);
  });

  it('put no treaty of a kind they don’t exchange', async (): Promise<void> => {
    const { game, players, knows } = setUp([500, 0], [[], [Bronze]]);

    // Worth more to each than the advance.
    class PactTerm extends Term {
      isTreaty(): boolean {
        return true;
      }

      isSameAs(other: Term): boolean {
        return other instanceof PactTerm && other.from() === this.from();
      }
    }

    game.classes.register(PactTerm as any);
    game.rules.register(
      new TermInRules(kindIs(PactTerm), new Effect((): boolean => true)),
      new TermChoices(
        choosing(PactTerm),
        new Effect((from: Player, to: Player): Term[] => [
          new PactTerm(from, to),
        ])
      ),
      new TermValue(termIs(PactTerm), new Effect((): number => 400)),
      new TermCarriedOut(termIs(PactTerm), new Effect((): void => {}))
    );

    const deal = await lookForDeals(game, players[0]);

    expect(deal?.terms().some((term) => term.isTreaty())).equal(false);
    expect(knows(players[0], Bronze)).equal(true);
  });

  it('swap advances when neither has gold', async (): Promise<void> => {
    const { game, players, knows } = setUp([0, 0], [[Pottery], [Bronze]]);

    expect(await lookForDeals(game, players[0])).not.equal(null);
    expect(knows(players[0], Bronze)).equal(true);
    expect(knows(players[1], Pottery)).equal(true);
  });

  it('offer an advance where they have the gold but can’t spare it', async (): Promise<void> => {
    // 70 is the price, as above, and more than half of 100.
    const { game, players, purse, knows } = setUp(
      [100, 0],
      [[Pottery], [Bronze]]
    );

    expect(await lookForDeals(game, players[0])).not.equal(null);
    expect(knows(players[0], Bronze)).equal(true);
    expect(knows(players[1], Pottery)).equal(true);
    expect(purse()).eql([100, 0]);
  });

  it('keep half of their gold', async (): Promise<void> => {
    const { game, players, purse } = setUp([100, 0], [[], [Bronze]]);

    expect(await lookForDeals(game, players[0])).equal(null);
    expect(purse()).eql([100, 0]);
    expect(game.extension(agreements).entries()).eql([]);
  });

  it('agree to research together, each putting in as much as both can see through', async (): Promise<void> => {
    const put = async (...gold: number[]) => {
      const { game, players, purse } = setUp(gold, [[], []]);

      game.advances.register(Pottery);

      const deal = await lookForDeals(game, players[0]);

      expect(purse()).eql(gold);

      return (
        deal
          ?.terms()
          .map((term) => [
            players.indexOf(term.from()),
            term.constructor,
            (term as JointResearchTerm).amount(),
          ]) ?? null
      );
    };

    expect(await put(500, 500)).eql([
      [0, JointResearchTerm, 3],
      [1, JointResearchTerm, 3],
    ]);
    // As much as the poorer has all the gold for, over 30 turns, whichever it is.
    expect(await put(500, 60)).eql([
      [0, JointResearchTerm, 2],
      [1, JointResearchTerm, 2],
    ]);
    expect(await put(89, 500)).eql([
      [0, JointResearchTerm, 2],
      [1, JointResearchTerm, 2],
    ]);
    // Or not at all.
    expect(await put(500, 29)).equal(null);
    expect(await put(0, 500)).equal(null);
  });

  it('look only on the turn it is for each two, and only where a rule lets them', async (): Promise<void> => {
    const { game, players } = setUp([500, 0], [[], [Bronze]]);

    for (let turn = EVERY; turn < EVERY * 2 - 1; turn++) {
      game.turn.set(turn);
      expect(await lookForDeals(game, players[0])).equal(null);
    }

    game.turn.set(EVERY * 2 - 1);
    expect(await lookForDeals(game, players[0])).not.equal(null);

    const untold = setUp([500, 0], [[], [Bronze]], { trading: false });

    expect(await lookForDeals(untold.game, untold.players[0])).equal(null);

    const forbidden = setUp([500, 0], [[], [Bronze]]);

    forbidden.game.rules.register(
      new MayTrade(new Effect((): boolean => false))
    );
    expect(await lookForDeals(forbidden.game, forbidden.players[0])).equal(
      null
    );
  });
});

describe('kindsIn', (): void => {
  it('has each kind the game’s rules allow, and no open term', (): void => {
    expect(kindsIn(setUp([], []).game)).eql([
      AdvanceTerm,
      GoldEachTurnTerm,
      GoldTerm,
      JointResearchTerm,
    ]);
  });
});
