import { attitude, reputation } from '@civ-clone/civ2-diplomacy/lib/relations';
import { meetingOf } from '@civ-clone/civ2-diplomacy/lib/talks';
import AIClient from '@civ-clone/core-ai-client/AIClient';
import Accept from '@civ-clone/core-diplomacy/Proposal/Accept';
import Advance from '@civ-clone/core-science/Advance';
import AdvanceTerm from '@civ-clone/base-deal-term-advance/AdvanceTerm';
import AllianceTerm from '@civ-clone/base-deal-term-alliance/AllianceTerm';
import Client from '@civ-clone/core-client/Client';
import Cost from '@civ-clone/core-science/Rules/Cost';
import Deal from '@civ-clone/core-deal/Deal';
import { DemandTribute } from '@civ-clone/library-diplomacy/Proposals';
import Decline from '@civ-clone/core-diplomacy/Proposal/Decline';
import Dialogue from '@civ-clone/core-diplomacy/Negotiation/Dialogue';
import Effect from '@civ-clone/core-rule/Effect';
import Game from '@civ-clone/core-game/Game';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import GoldEachTurnTerm from '@civ-clone/base-deal-term-gold-each-turn/GoldEachTurnTerm';
import GoldTerm from '@civ-clone/base-deal-term-gold/GoldTerm';
import { IAction } from '@civ-clone/core-diplomacy/Negotiation/Action';
import Initiate from '@civ-clone/core-diplomacy/Negotiation/Initiate';
import MilitaryStrength from '@civ-clone/core-power/Rules/MilitaryStrength';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import PeaceTerm from '@civ-clone/base-deal-term-peace/PeaceTerm';
import Player from '@civ-clone/core-player/Player';
import PlayerResearch from '@civ-clone/core-science/PlayerResearch';
import PlayerTreasury from '@civ-clone/core-treasury/PlayerTreasury';
import Rank from '@civ-clone/core-power/Rules/Rank';
import Resolution from '@civ-clone/core-diplomacy/Proposal/Resolution';
import TableDeal from '@civ-clone/deals/TableDeal';
import Term from '@civ-clone/core-deal/Term';
import WarTerm from '@civ-clone/base-deal-term-war/WarTerm';
import Terminate from '@civ-clone/core-diplomacy/Negotiation/Terminate';
import { atPeace, atWar } from '@civ-clone/civ2-diplomacy/lib/standing';
import { choicesOf } from '@civ-clone/core-deal/terms';
import { dependenciesOf } from '@civ-clone/civ2-diplomacy/lib/dependenciesOf';
import { expect } from 'chai';
import makeContact from '@civ-clone/base-diplomacy-interaction-contact/makeContact';
import { patience } from '@civ-clone/base-diplomacy/lib/patience';
import register from '../registerRules';
import { register as registerAgreements } from '@civ-clone/core-agreement/registerRules';
import { register as registerCiv2 } from '@civ-clone/civ2-diplomacy/registerRules';
import { register as registerDeals } from '@civ-clone/deals/registerRules';
import { register as registerEachTurn } from '@civ-clone/base-deal-term-gold-each-turn/registerRules';
import { replyWith } from '@civ-clone/deals/reply';
import { signPeace } from '@civ-clone/civ2-diplomacy/lib/effects';

class Bronze extends Advance {}
class Writing extends Advance {}

const COST = 100;

const setUp = ({
  gold = [1000, 1000, 1000],
  known = [[], [], []],
  ranks = [4, 4, 4],
  feeling = 30,
  peace = true,
}: {
  gold?: number[];
  known?: (typeof Advance)[][];
  ranks?: number[];
  feeling?: number;
  peace?: boolean;
} = {}) => {
  const game = new Game();

  (game as any).rng = () => 0.5;
  registerAgreements(game);
  registerEachTurn(game);
  registerCiv2(game);
  registerDeals(game);
  register(game);

  const players: Player[] = [];

  game.rules.register(
    new Cost(new Effect((): number => COST) as any),
    new MilitaryStrength(new Effect(() => ({ attack: 0, defence: 0 })) as any),
    new Rank(new Effect((player: Player) => ranks[players.indexOf(player)]))
  );
  game.turn.set(100);

  gold.forEach((amount, index) => {
    const player = new Player(game.rules),
      treasury = new PlayerTreasury(player, Gold, game.cityBuilds, game.rules),
      research = new PlayerResearch(player, game.advances, game.rules);

    treasury.set(amount);
    players.push(player);
    game.players.register(player);
    game.playerTreasuries.register(treasury);
    game.playerResearch.register(research);
    game.clients.register(
      index === 0 ? new Client(player) : new AIClient(player)
    );
    known[index].forEach((AdvanceType) => research.addAdvance(AdvanceType));
  });

  const [person, computer, third] = players,
    dependencies = dependenciesOf(game);

  players.forEach((one, index) =>
    players
      .slice(index + 1)
      .forEach((other) =>
        makeContact(game.interactions, one, other, game.rules, game.turn)
      )
  );

  if (peace) {
    signPeace(dependencies, computer, person);
  }

  attitude(dependencies).set(computer, person, feeling, 'test');

  return {
    game,
    dependencies,
    person,
    computer,
    third,
    purse: () =>
      players.map((player) =>
        game.playerTreasuries.getByPlayerAndType(player, Gold).value()
      ),
    knows: (player: Player, AdvanceType: typeof Advance) =>
      game.playerResearch.getByPlayer(player).completed(AdvanceType),
  };
};

const names = (steps: IAction[]): string[] =>
  steps.map((step) =>
    step instanceof Dialogue
      ? step.key()
      : step instanceof Resolution
      ? `${step.constructor.name} ${step.proposal().constructor.name}`
      : step.constructor.name
  );

const say = async (
  negotiation: Negotiation,
  step: IAction
): Promise<IAction> => {
  negotiation.proceed(step);

  if (step instanceof Resolution) {
    await step.proposal().resolve(step);
  }

  return step;
};

const only = (negotiation: Negotiation): IAction => {
  const steps = negotiation.nextSteps();

  expect(names(steps)).length(1);

  return steps[0];
};

/** Opens talks from `by`, and goes through what is said to where the person can put something. */
const open = async (
  { game }: ReturnType<typeof setUp>,
  by: Player,
  to: Player,
  // Whether to stop at the first thing the computer player raises, or refuse all that to reach the menu.
  raised: boolean = false
): Promise<Negotiation> => {
  const negotiation = new Negotiation(by, to, game.rules);

  await say(negotiation, new Initiate(by, negotiation, game.rules));

  for (let i = 0; i < 20; i++) {
    const steps = negotiation.nextSteps();

    if (
      steps.some((step) => step instanceof TableDeal) &&
      (raised || steps.some((step) => step instanceof Terminate))
    ) {
      return negotiation;
    }

    if (steps.length === 0) {
      break;
    }

    await say(
      negotiation,
      (steps[0] instanceof Resolution && steps[0].proposal() instanceof Initiate
        ? steps.find((step) => step instanceof Accept)
        : steps.find((step) => step instanceof Decline)) ?? steps[0]
    );
  }

  throw new Error(
    `No table: ${names(negotiation.interactions())}, then ${names(
      negotiation.nextSteps()
    )}`
  );
};

const put = async (
  negotiation: Negotiation,
  game: Game,
  person: Player,
  computer: Player,
  ...terms: Term[]
): Promise<IAction> => {
  const step = replyWith(
    new Deal(person, computer, ...terms),
    negotiation.nextSteps(),
    game.rules
  );

  if (!('when' in step || 'by' in step)) {
    throw new Error(`Can't be put: ${(step as any).reason}`);
  }

  return say(negotiation, step as IAction);
};

const terms = (action: IAction): string[] =>
  (action as TableDeal)
    .deal()!
    .terms()
    .map(
      (term) =>
        `${term.constructor.name} ${(term as any).amount?.() ?? ''}`.trim() +
        (term.from() === action.by() ? ' given' : ' asked')
    );

describe('the table in Civilization II’s talks', (): void => {
  it('sells an advance for enough, and carries it out', async (): Promise<void> => {
    const set = setUp({ known: [[], [Bronze], []] }),
      { game, person, computer, purse, knows } = set,
      negotiation = await open(set, person, computer);

    await put(
      negotiation,
      game,
      person,
      computer,
      new GoldTerm(person, computer, 200),
      new AdvanceTerm(computer, person, Bronze)
    );

    const answer = only(negotiation);

    expect(names([answer])).eql(['Accept TableDeal']);
    await say(negotiation, answer);

    expect(purse().slice(0, 2)).eql([800, 1200]);
    expect(knows(person, Bronze)).equal(true);
    // And the talks go on.
    expect(names(negotiation.nextSteps())).include.members([
      'TableDeal',
      'Terminate',
    ]);
  });

  it('refuses too little, puts back what it would take, and gets it', async (): Promise<void> => {
    const set = setUp({ known: [[], [Bronze], []] }),
      { game, person, computer, purse } = set,
      negotiation = await open(set, person, computer);

    await put(
      negotiation,
      game,
      person,
      computer,
      new GoldTerm(person, computer, 10),
      new AdvanceTerm(computer, person, Bronze)
    );
    await say(negotiation, only(negotiation));

    const counter = only(negotiation);

    expect(counter.by()).equal(computer);
    expect(terms(counter)).eql(['AdvanceTerm given', 'GoldTerm 75 asked']);
    await say(negotiation, counter);

    const answers = negotiation.nextSteps();

    expect(names(answers)).eql([
      'Decline TableDeal',
      'Accept TableDeal',
      'TableDeal',
    ]);
    await say(negotiation, answers[1]);
    expect(purse().slice(0, 2)).eql([925, 1075]);
    expect(names(negotiation.nextSteps())).include('Terminate');
  });

  it('loses patience', async (): Promise<void> => {
    const set = setUp({ known: [[], [Bronze], []] }),
      { game, person, computer } = set,
      negotiation = await open(set, person, computer);

    let puts = 0;

    while (
      negotiation.nextSteps().some((step) => step instanceof TableDeal) &&
      puts < 20
    ) {
      await put(
        negotiation,
        game,
        person,
        computer,
        new GoldTerm(person, computer, 10 + puts++),
        new AdvanceTerm(computer, person, Bronze)
      );
      await say(negotiation, only(negotiation));
      await say(negotiation, only(negotiation));
    }

    expect(puts).within(2, 4);
    expect(names(negotiation.nextSteps())).eql([
      'Decline TableDeal',
      'Accept TableDeal',
    ]);
    await say(negotiation, negotiation.nextSteps()[0]);
    expect(
      patience(set.dependencies, computer, person).spent()
    ).greaterThanOrEqual(puts);
    // It ends them itself.
    expect(negotiation.nextSteps().map((step) => step.by())).eql([computer]);
  });

  it('puts what its own menu has as the menu does', async (): Promise<void> => {
    const set = setUp({ peace: false, feeling: 10 }),
      { game, person, computer } = set,
      negotiation = await open(set, person, computer),
      step = await put(
        negotiation,
        game,
        person,
        computer,
        new PeaceTerm(person, computer),
        new PeaceTerm(computer, person)
      );

    expect(step.constructor.name).equal('OfferPeace');
  });

  it('makes peace as part of a deal', async (): Promise<void> => {
    const set = setUp({ gold: [1000, 1000], peace: false, feeling: 10 }),
      { game, person, computer, dependencies, purse } = set,
      negotiation = await open(set, person, computer);

    await put(
      negotiation,
      game,
      person,
      computer,
      new GoldTerm(person, computer, 5),
      new PeaceTerm(person, computer),
      new PeaceTerm(computer, person)
    );
    expect(names([await say(negotiation, only(negotiation))])).eql([
      'Accept TableDeal',
    ]);
    expect(atPeace(dependencies, computer, person)).equal(true);
    expect(purse()).eql([995, 1005]);
    expect(meetingOf(negotiation)!.treatyMade).equal(true);
  });

  it('puts back a peace with the war its talks would ask for', async (): Promise<void> => {
    const set = setUp({ peace: false, feeling: 10 }),
      { game, person, computer, third, dependencies } = set,
      negotiation = await open(set, person, computer);

    await put(
      negotiation,
      game,
      person,
      computer,
      new GoldTerm(person, computer, 5),
      new PeaceTerm(person, computer),
      new PeaceTerm(computer, person)
    );
    await say(negotiation, only(negotiation));

    const counter = only(negotiation);

    expect(terms(counter)).include('WarTerm asked');
    await say(negotiation, counter);
    await say(negotiation, negotiation.nextSteps()[1]);
    expect(atPeace(dependencies, computer, person)).equal(true);
    expect(atWar(dependencies, person, third)).equal(true);
  });

  it('makes no peace at any price that its talks wouldn’t', async (): Promise<void> => {
    const set = setUp({ peace: false, feeling: 80 }),
      { game, person, computer, dependencies } = set,
      negotiation = await open(set, person, computer);

    await put(
      negotiation,
      game,
      person,
      computer,
      new GoldTerm(person, computer, 1000),
      new PeaceTerm(person, computer),
      new PeaceTerm(computer, person)
    );
    expect(names([only(negotiation)])).eql(['Decline TableDeal']);
    expect(atPeace(dependencies, computer, person)).equal(false);
  });

  it('offers no alliance before peace, and no war already being fought', async (): Promise<void> => {
    const set = setUp({ peace: false }),
      { game, person, computer, third } = set,
      negotiation = await open(set, person, computer),
      reply = (...on: Term[]) =>
        (
          replyWith(
            new Deal(person, computer, ...on),
            negotiation.nextSteps(),
            game.rules
          ) as any
        ).reason;

    expect(
      reply(
        new GoldTerm(person, computer, 5),
        new AllianceTerm(person, computer),
        new AllianceTerm(computer, person)
      )
    ).equal('unavailable');
    expect(
      choicesOf(person, computer, WarTerm, game.rules).map((term) =>
        (term as WarTerm).against()
      )
    ).eql([third]);
  });

  it('fights for hire at what its talks would charge', async (): Promise<void> => {
    const set = setUp({ feeling: 0 }),
      { game, person, computer, third, dependencies } = set,
      hire = async (gold: number): Promise<IAction> => {
        const negotiation = await open(set, person, computer);

        await put(
          negotiation,
          game,
          person,
          computer,
          new GoldTerm(person, computer, gold),
          new WarTerm(computer, person, third)
        );

        return say(negotiation, only(negotiation));
      };

    expect(names([await hire(5)])).eql(['Decline TableDeal']);
    expect(names([await hire(1000)])).eql(['Accept TableDeal']);
    expect(atWar(dependencies, computer, third)).equal(true);
  });

  it('warms to a gift, and not to a fair price', async (): Promise<void> => {
    const feelings = [];

    for (const gold of [66, 400]) {
      const set = setUp({ known: [[], [Bronze], []] }),
        { game, person, computer, dependencies } = set,
        negotiation = await open(set, person, computer),
        before = attitude(dependencies).get(computer, person)!;

      await put(
        negotiation,
        game,
        person,
        computer,
        new GoldTerm(person, computer, gold),
        new AdvanceTerm(computer, person, Bronze)
      );
      await say(negotiation, only(negotiation));
      feelings.push(attitude(dependencies).get(computer, person)! - before);
    }

    expect(feelings[0]).equal(0);
    expect(feelings[1]).lessThan(-10);
  });

  it('trusts promises less from someone with a bad name', async (): Promise<void> => {
    const answers = [];

    for (const bad of [0, 5]) {
      const set = setUp({ known: [[], [Bronze], []], feeling: 0 }),
        { game, person, computer, dependencies } = set;

      reputation(dependencies).adjust(person, bad, 'test');

      const negotiation = await open(set, person, computer);

      await put(
        negotiation,
        game,
        person,
        computer,
        new GoldEachTurnTerm(person, computer, 3),
        new AdvanceTerm(computer, person, Bronze)
      );
      answers.push(names([only(negotiation)])[0]);
    }

    expect(answers).eql(['Accept TableDeal', 'Decline TableDeal']);
  });
});

describe('what a computer player raises', (): void => {
  it('is met by a deal worth enough, and only the deal is given', async (): Promise<void> => {
    const set = setUp({
        gold: [1000, 1000],
        feeling: 60,
        ranks: [1, 7],
        known: [[Writing], []],
      }),
      { game, person, computer, purse, knows } = set,
      negotiation = await open(set, computer, person, true),
      raised = negotiation.lastInteraction() as DemandTribute;

    expect(raised.constructor.name).equal('DemandTribute');

    const before = purse();

    await put(
      negotiation,
      game,
      person,
      computer,
      new AdvanceTerm(person, computer, Writing),
      new GoldTerm(person, computer, 900)
    );
    expect(names([await say(negotiation, only(negotiation))])).eql([
      'Accept TableDeal',
    ]);
    expect(purse()[0]).equal(before[0] - 900);
    expect(knows(computer, Writing)).equal(true);
    expect(meetingOf(negotiation)!.paid).equal(true);
    expect(names(negotiation.nextSteps())).eql(['deals.agreed']);
    await say(negotiation, only(negotiation));
    await say(negotiation, only(negotiation));
    expect(names(negotiation.nextSteps())).not.include('DemandTribute');
  });

  it('stands while a deal in its place is refused', async (): Promise<void> => {
    const set = setUp({
        gold: [1000, 1000],
        feeling: 60,
        ranks: [1, 7],
        known: [[Writing], []],
      }),
      { game, person, computer } = set,
      negotiation = await open(set, computer, person, true),
      raised = negotiation.lastInteraction();

    await put(
      negotiation,
      game,
      person,
      computer,
      new GoldTerm(person, computer, 1)
    );
    expect(names([await say(negotiation, only(negotiation))])).eql([
      'Decline TableDeal',
    ]);

    // Its own idea first, if it has one, then what it raised.
    if (names(negotiation.nextSteps())[0] === 'TableDeal') {
      await say(negotiation, only(negotiation));
      await say(
        negotiation,
        negotiation
          .nextSteps()
          .find((step) => step.constructor.name === 'Decline')!
      );
    }

    const answers = negotiation.nextSteps();

    expect(
      answers
        .filter((step): step is Accept => step instanceof Resolution)
        .map((step) => step.proposal() === raised)
    ).eql([true, true]);
  });
});
