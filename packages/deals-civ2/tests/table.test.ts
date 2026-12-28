import registerEndsAtWar from '@civ-clone/base-agreement-ends-at-war/registerRules';
import Alliance from '@civ-clone/base-diplomacy-declaration-alliance/Alliance';
import EndTreatyTerm from '@civ-clone/base-deal-term-end-treaty/EndTreatyTerm';
import { agreements } from '@civ-clone/core-agreement/Agreement';
import {
  breakOff,
  endAgreement,
  makeAgreement,
} from '@civ-clone/core-agreement/agreeing';
import {
  MAPS_PATIENCE,
  PATIENCE,
  REPUTATION_FOR_BREAKING,
} from '../registerRules';
import HasEmbassy from '@civ-clone/base-diplomacy/Rules/HasEmbassy';
import ConductsDiplomacy from '@civ-clone/civ2-diplomacy/Rules/ConductsDiplomacy';
import OpenedTalks from '@civ-clone/base-diplomacy/OpenedTalks';
import { mayOpenTalks } from '@civ-clone/base-diplomacy/lib/mayOpenTalks';
import OpenTerm from '@civ-clone/core-deal/OpenTerm';
import { askedOn, putOn, rowsOf, tableOf } from '@civ-clone/deals/rows';
import { blankIn } from '@civ-clone/deals/reply';
import BuildCost from '@civ-clone/core-city-build/Rules/BuildCost';
import CeasefireTerm from '@civ-clone/base-deal-term-ceasefire/CeasefireTerm';
import Civilization from '@civ-clone/core-civilization/Civilization';
import Criterion from '@civ-clone/core-rule/Criterion';
import SenateIntervenes from '@civ-clone/base-government-senate/Rules/SenateIntervenes';
import UnitTerm from '@civ-clone/base-deal-term-unit/UnitTerm';
import WithdrawalTerm from '@civ-clone/base-deal-term-withdrawal/WithdrawalTerm';
import { checkDeal } from '@civ-clone/core-deal/settle';
import { declareWarQuietly } from '@civ-clone/civ2-diplomacy/lib/effects';
import {
  AGGRESSOR,
  CEASEFIRE_LINGERS,
  HOSTILE_INTENT,
  SNEAK_ATTACK,
  hasFlag,
  setFlag,
} from '@civ-clone/civ2-diplomacy/lib/flags';
import { hydrate } from '@civ-clone/core-save-game/hydrate';
import { mayTrade } from '@civ-clone/deals/trade';
import { registerClasses } from '@civ-clone/core-save-game/registerClasses';
import { save } from '@civ-clone/core-save-game/save';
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
import {
  DemandTribute,
  ProposeAlliance,
} from '@civ-clone/library-diplomacy/Proposals';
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
import TermAsked from '@civ-clone/deals/Rules/TermAsked';
import TermCarriedOut from '@civ-clone/core-deal/Rules/TermCarriedOut';
import TermChoices from '@civ-clone/core-deal/Rules/TermChoices';
import TermInRules from '@civ-clone/core-deal/Rules/TermInRules';
import TermValid from '@civ-clone/core-deal/Rules/TermValid';
import TermValue from '@civ-clone/core-deal/Rules/TermValue';
import { choosing, kindIs, termIs } from '@civ-clone/core-deal/criteria';
import WarTerm from '@civ-clone/base-deal-term-war/WarTerm';
import Terminate from '@civ-clone/core-diplomacy/Negotiation/Terminate';
import Barbarian from '@civ-clone/base-civilization-barbarian/Barbarian';
import MapsTerm from '@civ-clone/base-deal-term-maps/MapsTerm';
import { MapMaking } from '@civ-clone/base-science-advance-mapmaking/MapMaking';
import PlayerWorld from '@civ-clone/core-player-world/PlayerWorld';
import DealRefused from '@civ-clone/deals/Rules/DealRefused';
import { marginWith } from '@civ-clone/deals/worth';
import { priced } from '../price';
import { proposals } from '@civ-clone/civ2-diplomacy/lib/proposals';
import { atPeace, atWar } from '@civ-clone/civ2-diplomacy/lib/standing';
import { choicesOf } from '@civ-clone/core-deal/terms';
import { dependenciesOf } from '@civ-clone/civ2-diplomacy/lib/dependenciesOf';
import { registerVendetta } from '@civ-clone/civ2-diplomacy/lib/registerVendetta';
import { expect } from 'chai';
import makeContact from '@civ-clone/base-diplomacy-interaction-contact/makeContact';
import {
  OfferRefused,
  answerOffer,
  endTurn,
  makeOffer,
  startTurn,
} from '@civ-clone/base-diplomacy/lib/offers';
import {
  generateGenerator,
  generateWorld,
} from '@civ-clone/core-world/tests/lib/buildWorld';
import City from '@civ-clone/core-city/City';
import CityTerm from '@civ-clone/base-deal-term-city/CityTerm';
import CityGrowth from '@civ-clone/core-city-growth/CityGrowth';
import { register as registerCity } from '@civ-clone/base-deal-term-city/registerRules';
import { patience } from '@civ-clone/base-diplomacy/lib/patience';
import register from '../registerRules';
import { register as registerAgreements } from '@civ-clone/core-agreement/registerRules';
import { register as registerCiv2 } from '@civ-clone/civ2-diplomacy/registerRules';
import { register as registerDeals } from '@civ-clone/deals/registerRules';
import { register as registerEachTurn } from '@civ-clone/base-deal-term-gold-each-turn/registerRules';
import { register as registerJointResearch } from '@civ-clone/base-deal-term-joint-research/registerRules';
import { replyWith } from '@civ-clone/deals/reply';
import {
  signCeasefire,
  signPeace,
  formAlliance,
} from '@civ-clone/civ2-diplomacy/lib/effects';

class Bronze extends Advance {}
class Writing extends Advance {}
class Pottery extends Advance {}

const COST = 100;

const setUp = ({
  gold = [1000, 1000, 1000],
  known = [[], [], []],
  ranks = [4, 4, 4],
  feeling = 30,
  peace = true,
  strength = 0,
  met = true,
}: {
  gold?: number[];
  known?: (typeof Advance)[][];
  ranks?: number[];
  feeling?: number;
  peace?: boolean;
  strength?: number;
  /** Whether the person has met the third. */
  met?: boolean;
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
  registerCiv2(game);
  registerDeals(game);
  register(game);

  const players: Player[] = [];

  game.rules.register(
    new Cost(new Effect((): number => COST) as any),
    new MilitaryStrength(
      new Effect(() => ({ attack: strength, defence: 0 })) as any
    ),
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
      .filter((other) => met || one !== person || other !== third)
      .forEach((other) =>
        makeContact(game.interactions, one, other, game.rules, game.turn)
      )
  );

  if (peace) {
    signPeace(dependencies, computer, person);
  }

  if (computer !== undefined) {
    attitude(dependencies).set(computer, person, feeling, 'test');
  }

  if (third !== undefined) {
    thirdsOf.set(person, third);
  }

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

class Greek extends Civilization {}
class English extends Civilization {}
class Zulu extends Civilization {}

const thirdsOf = new WeakMap<Player, Player>(),
  thirdOf = (person: Player): Player => thirdsOf.get(person)!;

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

/** Talks in which the computer player raises something as its own would, without waiting for them to. */
const raise = async (
  set: ReturnType<typeof setUp>,
  make: (put: ReturnType<typeof proposals>, negotiation: Negotiation) => IAction
): Promise<Negotiation> => {
  const negotiation = await open(set, set.person, set.computer);

  await say(negotiation, make(proposals(set.game.rules), negotiation));

  return negotiation;
};

/** The person's answer to what stands, yes or no. */
const answerIn = (
  negotiation: Negotiation,
  Answer: typeof Accept | typeof Decline
): IAction => negotiation.nextSteps().find((step) => step instanceof Answer)!;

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
      'Accept TableDeal',
      'Decline TableDeal',
      'TableDeal',
    ]);
    await say(negotiation, answerIn(negotiation, Accept));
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
      'Accept TableDeal',
      'Decline TableDeal',
    ]);
    await say(negotiation, answerIn(negotiation, Decline));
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
    await say(negotiation, answerIn(negotiation, Accept));
    expect(atPeace(dependencies, computer, person)).equal(true);
    expect(atWar(dependencies, person, third)).equal(true);
  });

  it('wants no war of someone who is fighting it already', async (): Promise<void> => {
    const set = setUp({ peace: false, feeling: 10 }),
      { game, person, computer, third, dependencies } = set;

    declareWarQuietly(dependencies, person, third);

    const negotiation = await open(set, person, computer);

    await put(
      negotiation,
      game,
      person,
      computer,
      new GoldTerm(person, computer, 5),
      new PeaceTerm(person, computer),
      new PeaceTerm(computer, person)
    );
    expect(names([only(negotiation)])).eql(['Accept TableDeal']);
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

  it('isn’t warmed by its own price, however much that is', async (): Promise<void> => {
    const set = setUp({
        feeling: 30,
        gold: [9000, 500, 0],
        known: [[], [Bronze], []],
      }),
      { game, person, computer, dependencies } = set;

    game.rules.get(Cost).forEach((rule) => game.rules.unregister(rule));
    game.rules.register(new Cost(new Effect((): number => 2000) as any));

    const negotiation = await open(set, person, computer),
      before = attitude(dependencies).get(computer, person)!;

    await put(
      negotiation,
      game,
      person,
      computer,
      new GoldTerm(person, computer, 5),
      new AdvanceTerm(computer, person, Bronze)
    );
    await say(negotiation, only(negotiation));
    await say(negotiation, only(negotiation));
    expect(terms(negotiation.lastInteraction()!)[1]).match(/^GoldTerm \d{4} /);
    await say(
      negotiation,
      negotiation.nextSteps().find((step) => step instanceof Accept)!
    );
    expect(attitude(dependencies).get(computer, person)).equal(before);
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
        new GoldEachTurnTerm(person, computer, 10),
        new GoldEachTurnTerm(computer, person, 6)
      );
      answers.push(names([only(negotiation)])[0]);
    }

    expect(answers).eql(['Accept TableDeal', 'Decline TableDeal']);
  });
});

describe('what the table is no way round', (): void => {
  const replyTo = (
    { game, person, computer }: ReturnType<typeof setUp>,
    negotiation: Negotiation,
    ...on: Term[]
  ) =>
    replyWith(
      new Deal(person, computer, ...on),
      negotiation.nextSteps(),
      game.rules
    );

  it('is a Senate, unless the computer player asked for the war', async (): Promise<void> => {
    const set = setUp({ peace: true, feeling: 10 }),
      { game, person, computer, third, dependencies } = set;

    signPeace(dependencies, third, person);
    game.rules.register(
      new SenateIntervenes(
        new Criterion(
          (player: Player, other: Player | null, context: any): boolean =>
            context?.reason === 'break-treaty'
        ) as any,
        new Effect((): boolean => true) as any
      )
    );

    const negotiation = await open(set, person, computer),
      war = [
        new GoldTerm(person, computer, 5),
        new WarTerm(person, computer, third),
      ];

    expect((replyTo(set, negotiation, ...war) as any).reason).equal(
      'unavailable'
    );
    // What the computer player puts may hold one, as its talks may ask for one.
    expect(
      checkDeal(
        new Deal(computer, person, new WarTerm(person, computer, third)),
        game.rules,
        new TableDeal(
          computer,
          negotiation,
          {
            deal: new Deal(
              computer,
              person,
              new WarTerm(person, computer, third)
            ),
          },
          game.rules
        )
      )
    ).equal(null);
  });

  it('is what the other player has: it says only no, and minds being asked', async (): Promise<void> => {
    const set = setUp({ gold: [1000, 737, 0], known: [[], [], []] }),
      { game, person, computer, dependencies } = set,
      negotiation = await open(set, person, computer),
      spent = (): number => patience(dependencies, computer, person).spent(),
      before = spent();

    await put(
      negotiation,
      game,
      person,
      computer,
      new GoldTerm(person, computer, 900),
      new AdvanceTerm(computer, person, Bronze),
      new GoldEachTurnTerm(computer, person, 738)
    );
    expect(names([await say(negotiation, only(negotiation))])).eql([
      'Decline TableDeal',
    ]);
    // With nothing in its place, which would say what was wrong.
    expect(names(negotiation.nextSteps())).include('Terminate');
    expect(spent()).greaterThan(before);

    // Their own side is said at once, and costs nothing.
    const failure = replyTo(
      set,
      negotiation,
      new GoldTerm(person, computer, 1001),
      new AdvanceTerm(computer, person, Bronze)
    ) as any;

    expect([failure.reason, failure.term.from() === person]).eql([
      'invalid',
      true,
    ]);
    // And the same step can be put again.
    expect(
      (
        replyTo(
          set,
          negotiation,
          new GoldTerm(person, computer, 5),
          new AdvanceTerm(computer, person, Bronze)
        ) as any
      ).constructor.name
    ).equal('TableDeal');
  });

  it('is how much the other has, which putting peace on the deal doesn’t tell either', async (): Promise<void> => {
    const set = setUp({ feeling: 10, gold: [1000, 737, 0], peace: false }),
      { game, person, computer, dependencies } = set;

    registerEndsAtWar(game);

    const negotiation = await open(set, person, computer);

    declareWarQuietly(dependencies, computer, person);
    [300, 368, 369, 500, 737, 738].forEach((amount) =>
      expect(
        replyTo(
          set,
          negotiation,
          new PeaceTerm(person, computer),
          new PeaceTerm(computer, person),
          new GoldEachTurnTerm(person, computer, 1),
          new GoldTerm(computer, person, amount),
          new GoldEachTurnTerm(computer, person, amount)
        )
      ).instanceOf(TableDeal)
    );
    // Nor does something wrong with their own side that only the whole of it shows.
    [736, 737, 738, 739].forEach((amount) =>
      expect(
        (
          replyTo(
            set,
            negotiation,
            new GoldEachTurnTerm(person, computer, 300),
            new GoldTerm(computer, person, amount)
          ) as any
        ).reason
      ).equal('together')
    );
    // What is wrong with their own side still is.
    expect(
      replyTo(set, negotiation, new GoldEachTurnTerm(person, computer, 1))
    ).deep.include({ reason: 'together' });
  });

  it('is a cheaper end to an alliance, or a demand by asking', async (): Promise<void> => {
    const set = setUp({ gold: [1000, 1000, 0] }),
      { game, person, computer, dependencies } = set;

    formAlliance(dependencies, computer, person);

    const negotiation = await open(set, person, computer),
      ending = new EndTreatyTerm(person, computer, computer, Alliance as any);

    expect(
      replyTo(set, negotiation, ending, new GoldTerm(person, computer, 1))
    ).deep.include({ reason: 'unavailable' });

    const demand = proposals(game.rules).tribute(
        new Gold(100),
        person,
        negotiation,
        null as any
      ),
      asked = new GoldTerm(computer, person, 100);

    expect(demand.deal()!.terms()[0].isSameAs(asked)).equal(true);
    expect(
      replyWith(
        new Deal(person, computer, asked),
        [demand, ...negotiation.nextSteps()],
        game.rules
      )
    ).instanceOf(TableDeal);
  });

  it('is its talks’ refusal to trade advances with someone', async (): Promise<void> => {
    const answers = [];

    for (const attacked of [false, true]) {
      const set = setUp({ known: [[], [Bronze], []] }),
        { game, person, computer, dependencies } = set;

      if (attacked) {
        setFlag(dependencies, person, computer, SNEAK_ATTACK);
      }

      const negotiation = await open(set, person, computer);

      await put(
        negotiation,
        game,
        person,
        computer,
        new GoldTerm(person, computer, 900),
        new AdvanceTerm(computer, person, Bronze)
      );
      answers.push(names([only(negotiation)])[0]);
    }

    expect(answers).eql(['Accept TableDeal', 'Decline TableDeal']);
  });

  it('is hostility: it gives nothing at any price', async (): Promise<void> => {
    const set = setUp({ known: [[], [Bronze], []] }),
      { game, person, computer, dependencies } = set,
      negotiation = await open(set, person, computer);

    setFlag(dependencies, computer, person, HOSTILE_INTENT);
    await put(
      negotiation,
      game,
      person,
      computer,
      new GoldTerm(person, computer, 900),
      new AdvanceTerm(computer, person, Bronze)
    );
    expect(names([await say(negotiation, only(negotiation))])).eql([
      'Decline TableDeal',
    ]);
    expect(names(negotiation.nextSteps())).include('Terminate');
  });

  it('is a demand to withdraw, a ceasefire nobody offered, or its units', async (): Promise<void> => {
    const set = setUp(),
      { person, computer } = set,
      negotiation = await open(set, person, computer),
      check = (...on: Term[]) =>
        checkDeal(
          new Deal(person, computer, ...on),
          set.game.rules,
          blankIn(negotiation.nextSteps())
        )?.reason,
      unit = {
        id: () => 'unit',
        player: () => computer,
        destroyed: () => false,
      };

    expect([
      check(
        new GoldTerm(person, computer, 5),
        new WithdrawalTerm(computer, person)
      ),
      check(
        new CeasefireTerm(person, computer),
        new CeasefireTerm(computer, person)
      ),
      check(new UnitTerm(computer, person, unit as any)),
      check(new PeaceTerm(person, computer), new PeaceTerm(computer, person)),
    ]).eql(['unavailable', 'unavailable', 'unavailable', 'unavailable']);
  });

  it('is a ship with others aboard', async (): Promise<void> => {
    class Trireme {}

    const set = setUp(),
      { person, computer } = set,
      negotiation = await open(set, person, computer),
      ship = (hasCargo: boolean): any =>
        Object.assign(new Trireme(), {
          id: () => 'ship',
          player: () => person,
          destroyed: () => false,
          hasCargo: () => hasCargo,
          sourceClass: () => Trireme,
        }),
      put = (hasCargo: boolean): any =>
        replyTo(
          set,
          negotiation,
          new UnitTerm(person, computer, ship(hasCargo)),
          new GoldTerm(computer, person, 5)
        );

    expect(put(true).reason).equal('unavailable');
    expect(put(false)).instanceOf(TableDeal);
  });

  it('is a unit it wouldn’t take as a gift', async (): Promise<void> => {
    class Trireme {}

    const set = setUp(),
      { game, person, computer } = set,
      negotiation = await open(set, person, computer),
      unit = Object.assign(new Trireme(), {
        id: () => 'unit',
        player: () => person,
        destroyed: () => false,
        sourceClass: () => Trireme,
      });

    game.rules.register(
      new BuildCost(new Effect(() => ({ value: () => 40 })) as any)
    );
    await put(
      negotiation,
      game,
      person,
      computer,
      new UnitTerm(person, computer, unit as any),
      new GoldTerm(computer, person, 5)
    );
    // It has no city for it.
    expect(names([only(negotiation)])).eql(['Decline TableDeal']);
  });
});

describe('a promise', (): void => {
  it('isn’t thanked for before it is kept, and costs a name when it is broken', async (): Promise<void> => {
    const set = setUp(),
      { game, person, computer, dependencies } = set,
      negotiation = await open(set, person, computer),
      feeling = attitude(dependencies).get(computer, person)!;

    await put(
      negotiation,
      game,
      person,
      computer,
      new GoldEachTurnTerm(person, computer, 100)
    );
    expect(names([await say(negotiation, only(negotiation))])).eql([
      'Accept TableDeal',
    ]);
    expect(attitude(dependencies).get(computer, person)).equal(feeling);

    const [agreement] = game.extension(agreements).entries(),
      name = reputation(dependencies).get(person);

    breakOff(game, agreement, person);
    expect(reputation(dependencies).get(person)).equal(
      name + REPUTATION_FOR_BREAKING
    );

    // A war has its own cost.
    makeAgreement(
      game,
      new Deal(person, computer, new GoldEachTurnTerm(person, computer, 1))
    );
    endAgreement(game, game.extension(agreements).entries()[0], {
      brokenBy: person,
      reason: 'war',
    });
    expect(reputation(dependencies).get(person)).equal(
      name + REPUTATION_FOR_BREAKING
    );
  });
});

describe('who trades', (): void => {
  it('is computer players on speaking terms, and nobody else', (): void => {
    const trades = (
      change: (set: ReturnType<typeof setUp>) => void = () => {},
      other: 'person' | 'third' = 'third'
    ): boolean => {
      const set = setUp();

      signPeace(set.dependencies, set.computer, set.third);
      attitude(set.dependencies).set(set.computer, set.third, 30, 'test');
      attitude(set.dependencies).set(set.third, set.computer, 30, 'test');
      change(set);

      return mayTrade(set.game, set.computer, set[other]);
    };

    expect(trades()).equal(true);
    expect(
      trades(
        ({ dependencies, computer, person }) =>
          [
            [person, computer],
            [computer, person],
          ].forEach(([one, other]) =>
            attitude(dependencies).set(one, other, 0, 'test')
          ),
        'person'
      )
    ).equal(false);
    expect(trades(({ third }) => third.setCivilization(new Barbarian()))).equal(
      false
    );
    expect(
      trades(({ dependencies, computer, third }) =>
        attitude(dependencies).set(third, computer, 62, 'test')
      )
    ).equal(false);
    expect(
      trades(({ dependencies, computer, third }) =>
        setFlag(dependencies, third, computer, HOSTILE_INTENT)
      )
    ).equal(false);
    expect(
      trades(({ dependencies, computer, third }) =>
        declareWarQuietly(dependencies, computer, third)
      )
    ).equal(false);
    expect(
      trades(({ dependencies, computer, third }) =>
        registerVendetta(dependencies, third, computer)
      )
    ).equal(false);
  });
});

describe('what the computer player has raised', (): void => {
  it('a ceasefire, is settled by one, or by peace, and by nothing less', async (): Promise<void> => {
    const after = async (
      ...on: ((person: Player, computer: Player) => Term)[]
    ): Promise<string[]> => {
      const set = setUp({ peace: false, feeling: 10, ranks: [7, 1, 1] }),
        { game, person, computer } = set,
        negotiation = await raise(set, (make, talks) =>
          make.ceasefire(computer, talks)
        );

      await put(
        negotiation,
        game,
        person,
        computer,
        new GoldTerm(person, computer, 900),
        ...on.map((term) => term(person, computer))
      );
      expect(names([await say(negotiation, only(negotiation))])).eql([
        'Accept TableDeal',
      ]);

      return names(negotiation.nextSteps());
    };

    expect(
      await after(
        (person, computer) => new CeasefireTerm(person, computer),
        (person, computer) => new CeasefireTerm(computer, person)
      )
    ).eql(['deals.agreed']);
    expect(
      await after(
        (person, computer) => new PeaceTerm(person, computer),
        (person, computer) => new PeaceTerm(computer, person),
        (person, computer) => new WarTerm(person, computer, thirdOf(person))
      )
    ).eql(['deals.agreed']);
    expect(await after()).eql([
      'Accept OfferCeasefire',
      'Decline OfferCeasefire',
      'TableDeal',
    ]);
  });

  it('a demand, is settled by less only while it is warm', async (): Promise<void> => {
    const answers = [];

    for (const value of [20, 60]) {
      const set = setUp(),
        { game, person, computer } = set,
        negotiation = await raise(set, (make, talks) =>
          make.tribute(new Gold(100), computer, talks, null as any)
        );

      meetingOf(negotiation)!.live.value = value;
      await put(
        negotiation,
        game,
        person,
        computer,
        new GoldTerm(person, computer, 80)
      );
      answers.push(names([only(negotiation)])[0]);
    }

    expect(answers).eql(['Accept TableDeal', 'Decline TableDeal']);
  });

  it('a gift, is taken or not, and nothing is haggled over once it has lost patience', async (): Promise<void> => {
    const offers = async (
      make: Parameters<typeof raise>[1],
      change: (set: ReturnType<typeof setUp>) => void = () => {}
    ): Promise<boolean> => {
      const set = setUp(),
        negotiation = await raise(set, (one, talks) => {
          change(set);

          return make(one, talks);
        });

      return names(negotiation.nextSteps()).includes('TableDeal');
    };

    const demand: Parameters<typeof raise>[1] = (make, talks) =>
      make.tribute(new Gold(100), talks.players()[1], talks, null as any);

    expect(await offers(demand)).equal(true);
    expect(
      await offers((make, talks) =>
        make.gift(new Gold(5), talks.players()[1], talks)
      )
    ).equal(false);
    expect(
      await offers(demand, ({ dependencies, computer, person }) =>
        patience(dependencies, computer, person).spend(100)
      )
    ).equal(false);
  });

  it('a treaty its own Senate makes the person accept, isn’t haggled over', async (): Promise<void> => {
    const offers = async (forced: boolean): Promise<string[]> => {
      const set = setUp({ peace: false, feeling: 10 });

      game(set, forced);

      return names(
        (
          await raise(set, (make, talks) => make.ceasefire(set.computer, talks))
        ).nextSteps()
      );
    };

    const game = (set: ReturnType<typeof setUp>, forced: boolean): void =>
      set.game.rules.register(
        new SenateIntervenes(
          new Criterion(
            (player: Player, other: Player | null, context: any): boolean =>
              context?.reason === 'refuse-offer'
          ) as any,
          new Effect((): boolean => forced) as any
        )
      );

    expect(await offers(false)).include('TableDeal');
    expect(await offers(true)).eql(['Accept OfferCeasefire']);
  });

  it('a demand to withdraw, lets the person withdraw and not ask it to', async (): Promise<void> => {
    const set = setUp(),
      { game, person, computer } = set,
      negotiation = await raise(set, (make, talks) =>
        make.withdrawal(computer, talks)
      ),
      check = (term: Term) =>
        checkDeal(
          new Deal(person, computer, new GoldTerm(person, computer, 5), term),
          game.rules,
          blankIn(negotiation.nextSteps())
        )?.reason;

    expect([
      check(new WithdrawalTerm(person, computer)),
      check(new WithdrawalTerm(computer, person)),
    ]).eql([undefined, 'unavailable']);
  });
});

describe('what a deal on the table does besides', (): void => {
  it('peace during a ceasefire still carries it', async (): Promise<void> => {
    const lingers = [];

    for (const ceasefire of [false, true]) {
      const set = setUp({ peace: false, feeling: 10 }),
        { game, person, computer, dependencies } = set;

      if (ceasefire) {
        signCeasefire(dependencies, computer, person);
      }

      const negotiation = await open(set, person, computer);

      await put(
        negotiation,
        game,
        person,
        computer,
        new GoldTerm(person, computer, 5),
        new PeaceTerm(person, computer),
        new PeaceTerm(computer, person),
        new WarTerm(person, computer, thirdOf(person))
      );
      expect(names([await say(negotiation, only(negotiation))])).eql([
        'Accept TableDeal',
      ]);
      lingers.push(hasFlag(dependencies, computer, person, CEASEFIRE_LINGERS));
    }

    expect(lingers).eql([false, true]);
  });

  it('a war fought for it marks whom it was against, and only with someone both have met', async (): Promise<void> => {
    const set = setUp(),
      { game, person, computer, third, dependencies } = set,
      negotiation = await open(set, person, computer),
      stranger = new Player(game.rules);

    game.players.register(stranger);
    expect(
      checkDeal(
        new Deal(person, computer, new WarTerm(person, computer, stranger)),
        game.rules,
        blankIn(negotiation.nextSteps())
      )?.reason
    ).equal('unavailable');
    game.players.unregister(stranger);

    await put(
      negotiation,
      game,
      person,
      computer,
      new GoldTerm(person, computer, 5),
      new WarTerm(person, computer, third)
    );
    expect(hasFlag(dependencies, computer, third, AGGRESSOR)).equal(false);
    await say(negotiation, only(negotiation));
    expect(hasFlag(dependencies, computer, third, AGGRESSOR)).equal(true);
  });

  it('help against whoever threatens it is worth what it would pay for it', async (): Promise<void> => {
    const answers = [];

    for (const threatened of [true, false]) {
      const set = setUp({ strength: 10 }),
        { game, person, computer, third, dependencies } = set,
        negotiation = await open(set, person, computer),
        tile = {};

      declareWarQuietly(dependencies, computer, third);

      // Its one city on the same land as the other's army.
      Object.assign(game.landMasses, {
        entries: () => [{ tiles: () => [tile] }],
      });
      Object.assign(game.cities, {
        getByPlayer: (player: Player) =>
          player === computer ? [{ tile: () => tile }] : [],
      });
      Object.assign(game.units, {
        getByPlayer: (player: Player) =>
          threatened && player === third ? [{ tile: () => tile }] : [],
      });
      await put(
        negotiation,
        game,
        person,
        computer,
        new WarTerm(person, computer, third),
        new GoldTerm(computer, person, 100)
      );
      answers.push(names([only(negotiation)])[0]);
    }

    expect(answers).eql(['Accept TableDeal', 'Decline TableDeal']);
  });

  it('that help is worth half its gold at most from an ally, and little from anyone else', async (): Promise<void> => {
    const answer = async (
      ally: boolean,
      asked: number,
      // How many it is fighting, all joined on the one deal.
      enemies: number = 1
    ): Promise<string> => {
      const set = setUp({
          strength: 1000,
          gold: Array(2 + enemies).fill(1000),
          known: Array(2 + enemies).fill([]),
          ranks: Array(2 + enemies).fill(4),
        }),
        { game, person, computer, dependencies } = set,
        others = game.players.entries().slice(2),
        tile = {};

      if (ally) {
        formAlliance(dependencies, computer, person);
      }

      others.forEach((other) =>
        declareWarQuietly(dependencies, computer, other)
      );
      Object.assign(game.landMasses, {
        entries: () => [{ tiles: () => [tile] }],
      });
      Object.assign(game.cities, {
        getByPlayer: (player: Player) =>
          player === computer ? [{ tile: () => tile }] : [],
      });
      Object.assign(game.units, {
        getByPlayer: (player: Player) =>
          others.includes(player) ? [{ tile: () => tile }] : [],
      });

      const negotiation = await open(set, person, computer);

      await put(
        negotiation,
        game,
        person,
        computer,
        ...others.map((other) => new WarTerm(person, computer, other)),
        new GoldTerm(computer, person, asked)
      );

      return names([only(negotiation)])[0];
    };

    expect(await answer(true, 400)).equal('Accept TableDeal');
    expect(await answer(true, 501)).equal('Decline TableDeal');
    expect(await answer(false, 90)).equal('Accept TableDeal');
    expect(await answer(false, 126)).equal('Decline TableDeal');
    // No more for two of them.
    expect(await answer(true, 400, 2)).equal('Accept TableDeal');
    expect(await answer(true, 501, 2)).equal('Decline TableDeal');
    expect(await answer(false, 90, 3)).equal('Accept TableDeal');
    expect(await answer(false, 126, 3)).equal('Decline TableDeal');
  });

  it('an alliance for a war has both fight it, as from its menu', async (): Promise<void> => {
    const wars = [];

    for (const menu of [true, false]) {
      const set = setUp({ ranks: [3, 4, 5], feeling: 10 }),
        { game, person, computer, third, dependencies } = set,
        negotiation = await open(set, person, computer);

      if (menu) {
        await say(
          negotiation,
          negotiation
            .nextSteps()
            .find((step) => step instanceof ProposeAlliance)!
        );

        for (let i = 0; i < 4; i++) {
          const steps = negotiation.nextSteps();

          await say(
            negotiation,
            steps.find((step) => step instanceof Accept) ?? steps[0]
          );
        }
      } else {
        await put(
          negotiation,
          game,
          person,
          computer,
          new GoldTerm(person, computer, 5),
          new AllianceTerm(person, computer),
          new AllianceTerm(computer, person)
        );
        await say(negotiation, only(negotiation));
        await say(negotiation, only(negotiation));
        await say(
          negotiation,
          negotiation.nextSteps().find((step) => step instanceof Accept)!
        );
      }

      wars.push(
        [person, computer].map((one) => atWar(dependencies, one, third))
      );
    }

    expect(wars).eql([
      [true, true],
      [true, true],
    ]);
  });

  /** Asks for an alliance, for which it names the third as the enemy to fight together. */
  const askAlliance = async (
    set: ReturnType<typeof setUp>
  ): Promise<Negotiation> => {
    const { game, person, computer } = set,
      negotiation = await open(set, person, computer);

    await put(
      negotiation,
      game,
      person,
      computer,
      new GoldTerm(person, computer, 5),
      new AllianceTerm(person, computer),
      new AllianceTerm(computer, person)
    );

    return negotiation;
  };

  it('an enemy named for an alliance is nothing to it without the alliance', async (): Promise<void> => {
    const set = setUp({ ranks: [3, 4, 5], feeling: 10 }),
      { game, person, computer, third, dependencies } = set,
      negotiation = await askAlliance(set);

    await say(negotiation, only(negotiation));

    const back = (await say(negotiation, only(negotiation))) as TableDeal;

    expect(terms(back)).include('WarTerm asked');
    await say(negotiation, answerIn(negotiation, Decline));
    await put(
      negotiation,
      game,
      person,
      computer,
      new WarTerm(person, computer, third),
      new GoldTerm(person, computer, 5)
    );
    expect(names([await say(negotiation, only(negotiation))])).eql([
      'Accept TableDeal',
    ]);
    expect(
      [person, computer].map((one) => atWar(dependencies, one, third))
    ).eql([true, false]);
  });

  it('puts nothing back that the person couldn’t agree to', async (): Promise<void> => {
    const set = setUp({ ranks: [3, 4, 5], feeling: 10, met: false }),
      negotiation = await askAlliance(set);

    expect(names([await say(negotiation, only(negotiation))])).eql([
      'Decline TableDeal',
    ]);
    // Its enemy is no one they have met, so there's no deal of its own to answer.
    expect(
      negotiation
        .nextSteps()
        .some((step) => step instanceof TableDeal && step.by() === set.computer)
    ).equal(false);
  });

  it('its map costs the patience it does in its talks, and goes to nobody it would refuse', async (): Promise<void> => {
    const results = [];

    for (const feeling of [-10, 40]) {
      const set = setUp({ known: [[MapMaking], [MapMaking], []] }),
        { game, person, computer, dependencies } = set;

      [person, computer].forEach((player) =>
        game.playerWorlds.register(new PlayerWorld(player, game.world))
      );

      const negotiation = await open(set, person, computer),
        spent = () => patience(dependencies, computer, person).spent(),
        before = spent(),
        said: Player[][] = [];

      game.engine.on('civ2-diplomacy:maps-shared', (...to: Player[]) => {
        said.push(to);
      });
      meetingOf(negotiation)!.live.value = feeling;
      await put(
        negotiation,
        game,
        person,
        computer,
        new GoldTerm(person, computer, 900),
        new MapsTerm(computer, person)
      );
      results.push([
        names([await say(negotiation, only(negotiation))])[0],
        spent() - before,
      ]);
      // Said as its talks say it, so that the person is told.
      expect(said).eql(feeling < 0 ? [[person, computer]] : []);
    }

    expect(results).eql([
      ['Accept TableDeal', 1 + MAPS_PATIENCE],
      ['Decline TableDeal', 1],
    ]);
  });

  it('what it can’t give is only refused, though it would like the deal', async (): Promise<void> => {
    const set = setUp(),
      { game, person, computer } = set,
      negotiation = await open(set, person, computer);

    await put(
      negotiation,
      game,
      person,
      computer,
      new GoldTerm(person, computer, 900),
      new AdvanceTerm(computer, person, Bronze)
    );
    expect(names([only(negotiation)])).eql(['Decline TableDeal']);
  });

  it('it wants more of someone with a bad name', (): void => {
    const { game, person, computer, dependencies } = setUp(),
      margin = marginWith(game, computer, person);

    reputation(dependencies).adjust(person, 2, 'test');
    expect(marginWith(game, computer, person) - margin).closeTo(0.2, 1e-9);
  });

  it('it takes the cheapest of what its talks would ask for', async (): Promise<void> => {
    const set = setUp(),
      { game, person, computer, third } = set,
      negotiation = await open(set, person, computer),
      make = proposals(game.rules),
      asking = (...amounts: number[]) => ({
        accept: true,
        asks: amounts.map(
          (amount) => () =>
            make.tribute(new Gold(amount), computer, negotiation, null as any)
        ),
        off: () => null,
        onAccept: {},
        onDecline: {},
      }),
      price = (...amounts: number[]) =>
        priced(game, { answerTo: () => asking(...amounts) } as any)(
          negotiation,
          new WarTerm(computer, person, third)
        );

    expect(price(100, 40)).eql({ answer: 'yes', gold: 40, against: null });
    expect(price()).eql({ answer: 'yes', gold: 0, against: null });
  });

  it('holds to the price it gave when asked, for the deal put next alone', async (): Promise<void> => {
    const set = setUp(),
      { game, person, computer, third } = set,
      negotiation = await open(set, person, computer),
      make = proposals(game.rules);
    let gold = 0;

    const ask = priced(game, {
        answerTo: () => {
          const amount = (gold += 10);

          return {
            accept: true,
            asks: [
              () =>
                make.tribute(
                  new Gold(amount),
                  computer,
                  negotiation,
                  null as any
                ),
            ],
            off: () => null,
            onAccept: {},
            onDecline: {},
          };
        },
      } as any),
      price = () =>
        (ask(negotiation, new WarTerm(computer, person, third)) as any).gold;

    expect([price(), price()]).eql([10, 10]);
    negotiation.proceed(blankIn(negotiation.nextSteps())!);
    expect([price(), price()]).eql([10, 10]);
    negotiation.proceed(negotiation.nextSteps()[0]);
    expect(price()).equal(20);
  });

  it('says what would make a deal work, and keeps to it', async (): Promise<void> => {
    const ask = async (
      options: Parameters<typeof setUp>[0],
      ...put: { id: string; amount?: number }[]
    ) => {
      const set = setUp(options),
        { dependencies, game, person, computer } = set;

      game.advances.register(Bronze, Writing);
      [Greek, English, Zulu].forEach((Type, index) =>
        game.players.entries()[index].setCivilization(new Type())
      );

      const negotiation = await open(set, person, computer),
        choices = () =>
          negotiation
            .nextSteps()
            .map((step, index) => ({ id: String(index), step })),
        said = negotiation.interactions().length,
        spent = () => patience(dependencies, computer, person).spent(),
        before = spent(),
        reply = askedOn(game, person, choices(), put);

      expect([negotiation.interactions().length, spent()]).eql([said, before]);

      if ('would' in reply && reply.would === 'instead') {
        const answer = putOn(game, person, choices(), reply.put) as any;

        await say(
          negotiation,
          choices().find(({ id }) => id === answer.answer)!.step
        );
        expect(names([only(negotiation)])).eql(['Accept TableDeal']);
      }

      return reply;
    };

    expect(
      await ask(
        { known: [[], [Bronze], []] },
        { id: 'AdvanceTerm:other:Bronze' },
        { id: 'GoldTerm:own', amount: 10 }
      )
    ).eql({
      would: 'instead',
      put: [
        { id: 'AdvanceTerm:other:Bronze' },
        { id: 'GoldTerm:own', amount: 75 },
      ],
    });
    // With no embassy, that it hasn't the gold is said no differently from any other no.
    expect(
      await ask(
        { gold: [1000, 20, 0] },
        { id: 'GoldTerm:other', amount: 500 },
        { id: 'GoldTerm:own', amount: 600 }
      )
    ).eql({ would: 'never', ids: [] });
    expect(
      await ask(
        { gold: [1000, 20, 0] },
        { id: 'GoldEachTurnTerm:other', amount: 9 },
        { id: 'GoldTerm:own', amount: 600 }
      )
    ).eql({ would: 'never', ids: [] });
  });

  /** Talks with everything ready to be asked about, and asking and putting in them. */
  const asking = async (
    options: Parameters<typeof setUp>[0],
    before: (set: ReturnType<typeof setUp>) => void = () => {}
  ) => {
    const set = setUp(options),
      { game, person, computer } = set;

    game.advances.register(Bronze, Writing);
    [Greek, English, Zulu].forEach((Type, index) =>
      game.players.entries()[index].setCivilization(new Type())
    );
    before(set);

    const negotiation = await open(set, person, computer),
      choices = () =>
        negotiation
          .nextSteps()
          .map((step, index) => ({ id: String(index), step }));

    return {
      negotiation,
      set,
      ask: (...put: { id: string; amount?: number }[]) =>
        askedOn(game, person, choices(), put) as any,
      put: async (
        ...put: { id: string; amount?: number }[]
      ): Promise<string[]> => {
        const { answer } = putOn(game, person, choices(), put) as any;

        await say(negotiation, choices().find(({ id }) => id === answer)!.step);

        return names(negotiation.nextSteps());
      },
    };
  };

  it('is asked by the patience there is, so that asking first makes nothing cheaper', async (): Promise<void> => {
    const peace = { id: 'PeaceTerm:both' },
      answers = [];

    for (const gold of [1, 25, 50, 75, 100, 200]) {
      for (const asks of [false, true]) {
        const talks = await asking(
            {
              peace: false,
              gold: [500, 300, 500],
              known: [[Bronze], [], []],
              ranks: [4, 6, 2],
              feeling: 20,
            },
            ({ computer, dependencies, person }) =>
              patience(dependencies, computer, person).spend(1)
          ),
          deal = [peace, { id: 'GoldTerm:own', amount: gold }],
          would = asks ? talks.ask(...deal).would : null,
          [said] = await talks.put(...deal);

        answers.push(said);

        if (asks) {
          expect(said).equal(answers[answers.length - 2]);
          expect(said === 'Accept TableDeal').equal(would === 'agreed');
        }
      }
    }

    expect(new Set(answers).size).equal(2);
  });

  it('is answered by its talks for what is on their menu, as putting it is', async (): Promise<void> => {
    const peace = { id: 'PeaceTerm:both' },
      both = [{ id: 'MapsTerm:own' }, { id: 'MapsTerm:other' }],
      maps = await asking(
        { known: [[MapMaking], [MapMaking], []] },
        ({ computer, game, person }) =>
          [person, computer].forEach((player) =>
            game.playerWorlds.register(
              new PlayerWorld(player, game.world as any)
            )
          )
      );

    meetingOf(maps.negotiation)!.live.value = -10;
    setFlag(
      maps.set.dependencies,
      maps.set.computer,
      maps.set.person,
      HOSTILE_INTENT
    );
    expect(maps.ask(...both)).eql({ would: 'agreed' });
    expect(await maps.put(...both)).eql(['Accept ShareMaps']);

    // Peace alone, which it may want paying for.
    for (const spent of [0, 1]) {
      for (const feeling of [10, 20, 30]) {
        const talks = await asking(
            {
              peace: false,
              gold: [0, 300, 500],
              known: [[Bronze], [], []],
              ranks: [4, 6, 2],
              feeling,
            },
            ({ computer, dependencies, person }) =>
              patience(dependencies, computer, person).spend(spent)
          ),
          { would } = talks.ask(peace),
          [said] = await talks.put(peace);

        expect(
          would === 'agreed',
          `${would} then ${said}, ${spent} spent, feeling ${feeling}`
        ).equal(said === 'Accept OfferPeace' || said === 'JoinWar');
      }
    }
  });

  it('says that it would want something, where its talks would name it', async (): Promise<void> => {
    // Nothing but an advance to give for a peace.
    const poor = await asking(
        {
          peace: false,
          gold: [0, 300, 500],
          known: [[Bronze], [], []],
          ranks: [4, 6, 2],
          feeling: 20,
        },
        ({ computer, dependencies, person }) =>
          patience(dependencies, computer, person).spend(1)
      ),
      peace = { id: 'PeaceTerm:both' };

    expect(poor.ask(peace)).eql({ would: 'asks' });
    expect(await poor.put(peace)).eql(['DemandTribute']);

    // With nothing at all to ask them for, it asks for nothing.
    const broke = await asking(
      { peace: false, gold: [0, 300, 500], ranks: [4, 6, 2], feeling: 20 },
      ({ computer, dependencies, person }) =>
        patience(dependencies, computer, person).spend(1)
    );

    expect(broke.ask(peace)).eql({ would: 'agreed' });
    expect(await broke.put(peace)).not.eql(['DemandTribute']);

    // A war, which its talks price whatever it means to do to them.
    const war = await asking({ gold: [200, 300, 500] }),
      id = `WarTerm:other:${war.set.third.id()}`;

    setFlag(
      war.set.dependencies,
      war.set.computer,
      war.set.person,
      HOSTILE_INTENT
    );

    const { would } = war.ask({ id }),
      [said] = await war.put({ id });

    expect(would === 'asks', `${would} then ${said}`).equal(
      said === 'DemandTribute'
    );
    expect(would === 'agreed').equal(said === 'Accept JoinWar');
  });

  it('asks for peace, and whatever that takes, before giving anything to someone it is fighting', async (): Promise<void> => {
    const bronze = { id: 'AdvanceTerm:other:Bronze' },
      atWarWith = async (gold: number) => {
        const talks = await asking({
            known: [[], [Bronze, Writing], []],
            gold: [gold, 1000, 0],
            feeling: 10,
          }),
          { computer, dependencies, person } = talks.set;

        declareWarQuietly(dependencies, computer, person);

        return talks;
      },
      rich = await atWarWith(5000),
      reply = rich.ask(bronze);

    expect(reply.would).equal('instead');
    expect(reply.put.map(({ id }: { id: string }) => id)).include.members([
      'AdvanceTerm:other:Bronze',
      'PeaceTerm:both',
    ]);
    expect(await rich.put(...reply.put)).eql(['Accept TableDeal']);

    // It's the gold they haven't got, and not the peace, that is in the way.
    const poor = await atWarWith(0);

    expect(poor.ask(bronze)).eql({ would: 'short' });
    expect(poor.ask(bronze, { id: 'PeaceTerm:both' })).eql({ would: 'short' });

    // Nor is it gold where it would make no peace.
    const sworn = await atWarWith(5000);

    meetingOf(sworn.negotiation)!.live.value = 100;
    expect(sworn.ask({ id: 'PeaceTerm:both' }).would).equal('never');
    sworn.set.game.rules.register(
      new HasEmbassy(new Effect((): boolean => true))
    );
    expect(sworn.ask({ id: 'GoldTerm:other', amount: 10 })).eql({
      would: 'never',
      ids: [],
    });
  });

  it('doesn’t say whether it has the gold to someone with nothing to give for it', async (): Promise<void> => {
    const talks = await asking(
        { gold: [0, 737, 0] },
        ({ computer, game, person }) =>
          [person, computer].forEach((player) =>
            game.playerWorlds.register(
              new PlayerWorld(player, game.world as any)
            )
          )
      ),
      ask = (amount: number) => talks.ask({ id: 'GoldTerm:other', amount });

    expect(ask(737)).eql({ would: 'never', ids: [] });
    expect(ask(738)).eql(ask(737));

    // Nor by what else it names.
    const withMaps = (id: string, amount: number) =>
      talks.ask({ id, amount }, { id: 'MapsTerm:other' });

    expect(withMaps('GoldTerm:other', 737)).eql({
      would: 'never',
      ids: ['MapsTerm:other'],
    });
    ['GoldTerm:other', 'GoldEachTurnTerm:other'].forEach((id) =>
      expect(withMaps(id, 738)).eql(withMaps(id, 737))
    );
  });

  it('puts as many as it has in place of more, with its price, and says no to what it has none of', async (): Promise<void> => {
    // As another plugin's would be, such as a resource to lend.
    class HorsesTerm extends Term {
      private _amount: number;

      constructor(from: Player, to: Player, amount: number) {
        super(from, to);

        this._amount = amount;
        this.addKey('amount');
      }

      amount(): number {
        return this._amount;
      }
    }

    const horses = (amount: number) => ({ id: 'HorsesTerm:other', amount }),
      withHorses = (has: number, gold = [500, 300, 500]) =>
        asking({ gold, known: [[], [Writing], []] }, ({ computer, game }) => {
          game.classes.register(HorsesTerm as any);
          game.rules.register(
            new TermInRules(
              kindIs(HorsesTerm as any),
              new Effect((): boolean => true)
            ),
            new TermChoices(
              choosing(HorsesTerm as any),
              new Effect((from: Player, to: Player): Term[] =>
                from === computer && has > 0
                  ? [new HorsesTerm(from, to, has)]
                  : []
              )
            ),
            new TermAsked(
              choosing(HorsesTerm as any) as any,
              new Effect((from: Player, to: Player) => [
                { term: new HorsesTerm(from, to, 1), most: null },
              ])
            ),
            new TermCarriedOut(termIs(HorsesTerm as any), new Effect(() => {})),
            new TermValid(
              termIs(HorsesTerm as any),
              new Effect(
                (term: Term): boolean => (term as HorsesTerm).amount() <= has
              )
            ),
            new TermValue(
              termIs(HorsesTerm as any),
              new Effect(
                (term: Term, player: Player): number =>
                  (term as HorsesTerm).amount() *
                  (player === term.from() ? -20 : 20)
              )
            )
          );
        }),
      talks = await withHorses(2),
      exactly = talks.ask(horses(2)),
      more = talks.ask(horses(4));

    expect(exactly.would).equal('instead');
    expect(exactly.put).deep.include(horses(2));
    // The same as if they had asked for what there is.
    expect(more).eql(exactly);
    expect(talks.ask(...more.put)).eql({ would: 'agreed' });

    // With more than enough for it, it takes that for what there is.
    const offered = { id: 'GoldTerm:own', amount: 200 },
      lowered = talks.ask(horses(4), offered);

    expect(lowered.would).equal('instead');
    expect(lowered.put).deep.members([horses(2), offered]);

    // Put without asking, it's answered with that too.
    expect(await talks.put(horses(4), offered)).eql(['Decline TableDeal']);
    await say(talks.negotiation, talks.negotiation.nextSteps()[0]);

    const [back] = talks.negotiation.nextSteps() as TableDeal[];

    expect(
      back
        .deal()!
        .terms()
        .map((term) => (term as any).amount())
    ).members([2, 200]);

    const none = await withHorses(0);

    expect(none.ask(horses(4), offered)).eql({
      would: 'never',
      ids: ['HorsesTerm:other'],
    });

    // With something else there, that's what it answers for.
    const writing = { id: 'AdvanceTerm:other:Writing' },
      without = none.ask(horses(4), writing, offered);

    expect(without.would).equal('instead');
    expect(without.put).deep.include(writing);
    expect(
      without.put.some(({ id }: { id: string }) => id === 'HorsesTerm:other')
    ).equal(false);
    expect(none.ask(...without.put)).eql({ would: 'agreed' });

    // Someone who can't pay for any is told that, as they would be if they had asked for what there is.
    const poor = await withHorses(2, [0, 300, 500]);

    expect(poor.ask(horses(2))).eql({ would: 'short' });
    expect(poor.ask(horses(4))).eql({ would: 'short' });

    // How much gold it has isn't told the same way, nor by what it says of the rest.
    const fresh = await withHorses(2);

    expect(fresh.ask(horses(4), { id: 'GoldTerm:other', amount: 301 })).eql({
      would: 'never',
      ids: [],
    });
  });

  it('says what it would give for something, and gives it', async (): Promise<void> => {
    const bronze = { id: 'AdvanceTerm:own:Bronze' },
      talks = await asking({ known: [[Bronze], [], []], feeling: 30 }),
      said = talks.negotiation.interactions().length,
      reply = talks.ask(bronze);

    expect(talks.negotiation.interactions().length).equal(said);
    expect(reply.would).equal('instead');
    expect(reply.put.map(({ id }: { id: string }) => id)).members([
      'GoldTerm:other',
      'AdvanceTerm:own:Bronze',
    ]);
    expect(talks.ask(...reply.put)).eql({ would: 'agreed' });
    expect(await talks.put(...reply.put)).eql(['Accept TableDeal']);

    // Gold, which is on its own menu as a present.
    const paid = await asking({ known: [[], [Writing], []] }),
      given = paid.ask({ id: 'GoldTerm:own', amount: 400 });

    expect(given).eql({
      would: 'instead',
      put: [
        { id: 'AdvanceTerm:other:Writing' },
        { id: 'GoldTerm:own', amount: 400 },
      ],
    });
    expect(await paid.put(...given.put)).eql(['Accept TableDeal']);

    // Promised more than they have, it says how much it would count on, whether it has anything for that or not.
    for (const known of [[], [Writing]]) {
      const promised = await asking({
          known: [[], known, []],
          gold: [100, 1000, 0],
        }),
        counted = promised.ask({ id: 'GoldEachTurnTerm:own', amount: 90 }),
        { amount } = counted.put.find(
          ({ id }: { id: string }) => id === 'GoldEachTurnTerm:own'
        );

      expect(counted.would).equal('instead');
      expect(amount).within(1, 20);
      expect(await promised.put(...counted.put)).eql(['Accept TableDeal']);
    }

    // It only says what it would agree to put by them.
    const turned = await asking({ known: [[Bronze], [], []] }, ({ game }) =>
      game.rules.register(
        new DealRefused(
          new Effect((deal: Deal, player: Player) =>
            deal.by() !== player && deal.terms(player).length > 0
              ? { reason: 'test', term: deal.terms(player)[0] }
              : null
          )
        )
      )
    );

    expect(turned.ask(bronze)).eql({ would: 'nothing' });

    // With nothing for it, it would still take it.
    const broke = await asking({ known: [[Bronze], [], []], gold: [0, 0, 0] });

    expect(broke.ask(bronze)).eql({ would: 'nothing' });
    expect((await broke.put(bronze))[0]).match(/^Accept/);
  });

  it('answers before long, however much is asked for', async (): Promise<void> => {
    const many = (name: string) =>
        Array.from(
          { length: 40 },
          (_, index) =>
            ({ [name + index]: class extends Advance {} }[
              name + index
            ] as typeof Advance)
        ),
      theirs = many('T'),
      own = many('M'),
      talks = await asking(
        { gold: [0, 10, 0], known: [own, theirs, []], feeling: 60 },
        ({ game }) => {
          game.advances.register(...theirs, ...own);
          game.rules.register(new HasEmbassy(new Effect((): boolean => true)));
        }
      ),
      started = Date.now(),
      { would } = talks.ask(
        ...theirs.map(({ name }) => ({ id: `AdvanceTerm:other:${name}` }))
      );

    // It took 7 seconds when each was tried without each of the others. It takes about one, and more on a busy machine.
    expect(Date.now() - started).below(5000);
    expect(would).equal('instead');
  });
});

describe('what the person is told of the table', (): void => {
  // Everyone as a page names them.
  const named = (
    options: Parameters<typeof setUp>[0] = {}
  ): ReturnType<typeof setUp> => {
    const set = setUp(options);

    [Greek, English, Zulu].forEach((Type, index) =>
      set.game.players.entries()[index].setCivilization(new Type())
    );

    return set;
  };

  const choicesIn = (negotiation: Negotiation) =>
      negotiation
        .nextSteps()
        .map((step, index) => ({ id: `choice-${index}`, step })),
    ids = (rows: { id: string }[]): string[] => rows.map(({ id }) => id).sort();

  it('is what they could give, and what they may ask for, but not how much gold it has', async (): Promise<void> => {
    const set = named({
        gold: [500, 737, 0],
        known: [[Writing], [Bronze], []],
      }),
      { game, person, computer } = set,
      negotiation = await open(set, person, computer),
      choices = choicesIn(negotiation),
      table = tableOf(game, person, choices)!;

    expect(ids(table.own)).eql([
      'AdvanceTerm:own:Writing',
      'GoldEachTurnTerm:own',
      'GoldTerm:own',
      `WarTerm:own:${set.third.id()}`,
    ]);
    expect(table.own.find(({ kind }) => kind === 'GoldTerm')!.most).equal(500);
    // Not how much it has.
    expect(JSON.stringify(table)).not.match(/737/);
    expect(ids(table.other)).eql([
      'AdvanceTerm:other:Bronze',
      'GoldEachTurnTerm:other',
      'GoldTerm:other',
      'JointResearchTerm:other',
      'MapsTerm:other',
      `WarTerm:other:${set.third.id()}`,
    ]);
    expect(table.other.every(({ most }) => most === null)).equal(true);
    expect(ids(table.both)).eql(['AllianceTerm:both']);
    expect([table.start, table.standing]).eql([[], null]);
    // What's on the menu that no deal comes to, and nothing that one does.
    expect(
      table.others
        .map(
          (id) =>
            choices.find((choice) => choice.id === id)!.step.constructor.name
        )
        .filter((name) => ['JoinWar', 'ProposeAlliance'].includes(name))
    ).eql([]);
  });

  it('is a war on anyone they have met, whoever the other has met or is fighting, but with an embassy', async (): Promise<void> => {
    const wars = async (
      embassy: boolean,
      fighting: boolean
    ): Promise<string[]> => {
      const set = named(),
        { dependencies, game, person, computer, third } = set;

      if (embassy) {
        game.rules.register(new HasEmbassy(new Effect((): boolean => true)));
      }

      if (fighting) {
        declareWarQuietly(dependencies, computer, third);
      }

      const negotiation = await open(set, person, computer),
        choices = choicesIn(negotiation),
        id = `WarTerm:other:${third.id()}`;

      // Asked for what it is doing already, it only says no.
      if (!embassy) {
        expect(
          putOn(game, person, choices, [
            { id: 'GoldTerm:own', amount: 5 },
            { id },
          ])
        ).have.property('answer');
      }

      return ids(tableOf(game, person, choices)!.other).filter(
        (one) => one === id
      );
    };

    expect(await wars(false, false)).length(1);
    expect(await wars(false, true)).length(1);
    expect(await wars(true, false)).length(1);
    expect(await wars(true, true)).length(0);
  });

  it('is only the advances it has and they lack, with no embassy', async (): Promise<void> => {
    const set = named({ known: [[Writing], [Writing, Bronze], []] }),
      { game, person, computer } = set;

    // One either could learn next.
    game.advances.register(Bronze, Writing, Pottery);

    expect(
      ids(
        tableOf(game, person, choicesIn(await open(set, person, computer)))!
          .other
      ).filter((id) => id.startsWith('Advance'))
    ).eql(['AdvanceTerm:other:Bronze']);
  });

  it('is what else its menu has, a demand among them', async (): Promise<void> => {
    const set = named(),
      { game, person, computer } = set,
      choices = choicesIn(await open(set, person, computer)),
      { others } = tableOf(game, person, choices)!,
      said = choices
        .filter(({ id }) => others.includes(id))
        .map(({ step }) => step.constructor.name);

    expect(said).include('DemandTribute');
    expect(said).not.include('TableDeal');
    expect(said).not.include('Terminate');
  });

  it('has no row for something still to be picked', (): void => {
    const { game, person, computer } = named();

    expect(
      rowsOf(
        new Deal(
          computer,
          person,
          new GoldTerm(computer, person, 5),
          new OpenTerm(person, computer, AdvanceTerm, computer)
        ),
        person
      ).map(({ id }) => id)
    ).eql(['GoldTerm:other']);
    expect(game).not.equal(null);
  });

  it('with an embassy, is what it has', async (): Promise<void> => {
    const set = named({ gold: [500, 737, 0], known: [[], [Bronze], []] }),
      { game, person, computer } = set;

    game.rules.register(
      new HasEmbassy(
        new Effect(
          (player: Player, other: Player): boolean =>
            player === person && other === computer
        )
      )
    );

    const table = tableOf(
      game,
      person,
      choicesIn(await open(set, person, computer))
    )!;

    expect(table.other.find(({ kind }) => kind === 'GoldTerm')!.most).equal(
      737
    );
    expect(ids(table.other)).include('AdvanceTerm:other:Bronze');
  });

  it('puts what is chosen, and takes nothing a page makes up', async (): Promise<void> => {
    const set = named({ gold: [500, 737, 0], known: [[], [Bronze], []] }),
      { game, person, computer } = set,
      negotiation = await open(set, person, computer),
      choices = choicesIn(negotiation),
      putting = (put: unknown, by: Player = person) =>
        putOn(game, by, choices, put);

    expect(putting([{ id: 'GoldTerm:own', amount: 501 }])).eql({
      failure: 'invalid',
      id: 'GoldTerm:own',
    });
    [0, -5, 1.5, NaN, Infinity, 1e9, '5', null, undefined].forEach((amount) =>
      expect(putting([{ id: 'GoldTerm:other', amount }])).eql({
        failure: 'invalid',
        id: 'GoldTerm:other',
      })
    );
    // Nor one it hasn't got.
    expect(putting([{ id: 'AdvanceTerm:other:Writing' }])).eql({
      failure: 'gone',
      id: 'AdvanceTerm:other:Writing',
    });
    expect(
      putting([
        { id: 'GoldTerm:own', amount: 5 },
        { id: 'GoldTerm:own', amount: 6 },
      ])
    ).eql({ failure: 'repeated', id: 'GoldTerm:own' });
    expect(putting([])).eql({ failure: 'empty', id: null });
    [null, 'x', {}, [null]].forEach((put) =>
      expect((putting(put) as any).failure).equal('gone')
    );
    // Nor for anyone but the player asked.
    expect(putting([{ id: 'GoldTerm:own', amount: 5 }], computer)).eql({
      failure: 'gone',
      id: null,
    });

    // More than it has is put all the same, as the player can't know, and asked for with nothing given.
    const { answer } = putting([{ id: 'GoldTerm:other', amount: 900 }]) as {
        answer: string;
      },
      { step } = choices.find(({ id }) => id === answer)!;

    expect(terms(step)).eql(['GoldTerm 900 asked']);
    expect((step as TableDeal).manner()).equal('request');
  });

  it('starts with what was refused, then with what it puts back', async (): Promise<void> => {
    const set = named({ known: [[], [Bronze], []] }),
      { game, person, computer } = set,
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
    await say(negotiation, only(negotiation));

    const choices = choicesIn(negotiation),
      table = tableOf(game, person, choices)!;

    expect(table.start).eql([
      { id: 'AdvanceTerm:other:Bronze' },
      { id: 'GoldTerm:own', amount: 75 },
    ]);
    expect(
      [table.standing!.accept, table.standing!.decline].map((answer) =>
        names([choices.find(({ id }) => id === answer)!.step])
      )
    ).eql([['Accept TableDeal'], ['Decline TableDeal']]);
    // Put back unchanged, it's agreed to.
    expect(putOn(game, person, choices, table.start)).eql({
      answer: table.standing!.accept,
    });

    await say(negotiation, answerIn(negotiation, Decline));
    expect(tableOf(game, person, choicesIn(negotiation))!.start).eql([
      { id: 'GoldTerm:own', amount: 10 },
      { id: 'AdvanceTerm:other:Bronze' },
    ]);
  });

  it('starts afresh once a deal is agreed, whatever was refused before it', async (): Promise<void> => {
    const set = named({ known: [[], [Bronze], []] }),
      { game, person, computer } = set,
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
    await say(negotiation, only(negotiation));
    await say(negotiation, answerIn(negotiation, Accept));

    expect(tableOf(game, person, choicesIn(negotiation))!.start).eql([]);
  });

  it('at war, has what only peace would allow', async (): Promise<void> => {
    const set = named({ feeling: 10, gold: [500, 737, 0], peace: false }),
      { dependencies, game, person, computer } = set;

    registerEndsAtWar(game);

    const negotiation = await open(set, person, computer);

    declareWarQuietly(dependencies, computer, person);

    const choices = choicesIn(negotiation),
      table = tableOf(game, person, choices)!,
      gold = { id: 'GoldEachTurnTerm:own', amount: 2 };

    expect(ids(table.own)).include(gold.id);
    expect(ids(table.both)).include('PeaceTerm:both');
    expect(putOn(game, person, choices, [gold])).eql({
      failure: 'together',
      id: null,
    });
    expect(
      putOn(game, person, choices, [gold, { id: 'PeaceTerm:both' }])
    ).have.property('answer');
  });

  it('starts with a deal refused since they raised something, which can still be answered', async (): Promise<void> => {
    const set = named({
        feeling: 10,
        // Nothing to put a deal of its own back for.
        gold: [0, 0, 0],
        peace: false,
      }),
      { game, person, computer } = set,
      negotiation = await raise(set, (make, talks) =>
        make.ceasefire(computer, talks)
      ),
      ceasefire = [{ id: 'CeasefireTerm:both' }];

    expect(tableOf(game, person, choicesIn(negotiation))!.start).eql(ceasefire);
    await put(
      negotiation,
      game,
      person,
      computer,
      new MapsTerm(computer, person)
    );
    await say(negotiation, only(negotiation));

    const choices = choicesIn(negotiation),
      { standing, start } = tableOf(game, person, choices)!;

    expect(start).eql([{ id: 'MapsTerm:other' }]);
    expect(standing!.put).eql(ceasefire);
    expect(putOn(game, person, choices, standing!.put)).eql({
      answer: standing!.accept,
    });
  });

  it('is nothing once the deal has been put', async (): Promise<void> => {
    const set = named(),
      { game, person, computer } = set,
      negotiation = await open(set, person, computer),
      choices = choicesIn(negotiation);

    await put(
      negotiation,
      game,
      person,
      computer,
      new GoldTerm(person, computer, 5)
    );
    expect(tableOf(game, person, choices)).equal(null);
    expect(
      putOn(game, person, choices, [{ id: 'GoldTerm:own', amount: 6 }])
    ).eql({ failure: 'gone', id: null });
  });
});

describe('a saved game', (): void => {
  it('keeps what was put on the table', async (): Promise<void> => {
    const set = setUp({ known: [[], [], []] }),
      { game, person, computer } = set,
      negotiation = await open(set, person, computer),
      ready = (one: Game): Game => {
        registerClasses(one);
        one.classes.register(Greek, English, Zulu, Gold);
        // What a game's plugins bring, as everything said so far.
        one.classes.register(
          ...(new Set(
            game.interactions
              .entries()
              .flatMap((said) =>
                said instanceof Negotiation
                  ? [said, ...said.interactions()]
                  : [said]
              )
              .map((said) => said.constructor)
              .filter((Type) => Type !== TableDeal)
          ) as any)
        );
        one.engine.registerPlugins({ '@civ-clone/core-save-game': 'test' });

        return one;
      },
      loading = setUp({ gold: [], peace: false }).game;

    await put(
      negotiation,
      game,
      person,
      computer,
      new GoldTerm(person, computer, 7),
      new GoldEachTurnTerm(person, computer, 2)
    );
    await say(negotiation, only(negotiation));
    [Greek, English, Zulu].forEach((Type, index) =>
      game.players.entries()[index].setCivilization(new Type())
    );
    game.interactions.register(negotiation);

    const loaded = ready(loading);

    hydrate(JSON.parse(JSON.stringify(save(ready(game)))), loaded);

    const kept = loaded.interactions
      .entries()
      .filter((one): one is Negotiation => one instanceof Negotiation)
      .flatMap((one) => one.interactions())
      .find((one): one is TableDeal => one instanceof TableDeal)!;

    expect(terms(kept)).eql(['GoldTerm 7 given', 'GoldEachTurnTerm 2 given']);
    expect(loaded.extension(agreements).length).equal(1);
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

  // With its units near the person's city and more to demand, it demands a second advance once the first is met
  //  (civ-clone/web-renderer#2206).
  describe('an advance, over a barrel', (): void => {
    const besieged = async () => {
        const set = setUp({ known: [[Bronze, Writing, Pottery], [], []] }),
          { game, person, computer } = set,
          negotiation = new Negotiation(computer, person, game.rules);

        await say(negotiation, only(negotiation));

        const meeting = meetingOf(negotiation)!;

        meeting.aggressive = true;
        meeting.evaluation.unitsNearCities = true;
        meeting.evaluation.requestMode = 2;
        meeting.tribute = 0;
        meeting.warTarget = null;

        await untilAsked(negotiation);

        return { ...set, negotiation };
      },
      // Goes on to where the person has a choice, or the talks are over.
      untilAsked = async (negotiation: Negotiation): Promise<void> => {
        while (!negotiation.terminated()) {
          const steps = negotiation.nextSteps(),
            receives = steps.find(
              (step) =>
                step instanceof Accept && step.proposal() instanceof Initiate
            );

          if (steps.length > 1 && receives === undefined) {
            return;
          }

          await say(negotiation, receives ?? steps[0]);
        }
      },
      demanded = (negotiation: Negotiation): (typeof Advance)[] =>
        negotiation
          .interactions()
          .filter(
            (action): action is DemandTribute => action instanceof DemandTribute
          )
          .map((demand) => demand.tribute().constructor as typeof Advance),
      // What it demands after `terms` are given for the first, and what comes of giving that too.
      meeting = async (
        terms: (
          set: Awaited<ReturnType<typeof besieged>>,
          first: typeof Advance
        ) => Term[]
      ) => {
        const set = await besieged(),
          { dependencies, game, negotiation, person, computer } = set,
          [first] = demanded(negotiation);

        await put(negotiation, game, person, computer, ...terms(set, first));
        await untilAsked(negotiation);

        const demands = demanded(negotiation),
          asked = answerIn(negotiation, Accept) !== undefined;

        if (asked) {
          await say(negotiation, answerIn(negotiation, Accept));
          await untilAsked(negotiation);
        }

        return {
          demands: demands.length,
          asked,
          knowsSecond: demands.length > 1 && set.knows(computer, demands[1]),
          ended: atWar(dependencies, computer, person) ? 'war' : 'peace',
          paid: meetingOf(negotiation)!.paid,
          over: negotiation.terminated(),
        };
      },
      demandedTwice = {
        demands: 2,
        asked: true,
        knowsSecond: true,
        ended: 'peace',
        paid: true,
        over: false,
      };

    it('met by it with gold besides: the second is demanded, and given it is satisfied', async (): Promise<void> => {
      expect(
        await meeting(({ person, computer }, first) => [
          new AdvanceTerm(person, computer, first),
          new GoldTerm(person, computer, 1),
        ])
      ).eql(demandedTwice);
    });

    it('met by gold in its place: the second is demanded, and given it is satisfied', async (): Promise<void> => {
      expect(
        await meeting(({ person, computer }) => [
          new GoldTerm(person, computer, 900),
        ])
      ).eql(demandedTwice);
    });

    it('met by every advance there is: nothing is left to demand, and it is satisfied', async (): Promise<void> => {
      expect(
        await meeting(({ person, computer }) =>
          [Bronze, Writing, Pottery].map(
            (AdvanceType) => new AdvanceTerm(person, computer, AdvanceType)
          )
        )
      ).eql({
        ...demandedTwice,
        demands: 1,
        asked: false,
        knowsSecond: false,
      });
    });

    it('met by gold, and the second refused: it declares war', async (): Promise<void> => {
      const { dependencies, game, negotiation, person, computer } =
        await besieged();

      await put(
        negotiation,
        game,
        person,
        computer,
        new GoldTerm(person, computer, 900)
      );
      await untilAsked(negotiation);
      await say(negotiation, answerIn(negotiation, Decline));
      await untilAsked(negotiation);

      expect(demanded(negotiation)).length(2);
      expect(atWar(dependencies, computer, person)).true;
    });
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

describe('deals between two people under Civilization II', (): void => {
  // Sent on one's turn, and accepted on the other's.
  const trade = async (
    { dependencies, person, computer }: ReturnType<typeof setUp>,
    ...terms: Term[]
  ): Promise<string> => {
    const offer = makeOffer(dependencies, new Deal(person, computer, ...terms));

    if (offer instanceof OfferRefused) {
      return `${offer.reason} ${offer.failure?.reason}`;
    }

    endTurn(dependencies, person);
    await startTurn(dependencies, computer);

    return answerOffer(dependencies, offer, true);
  };

  it('hands over a unit, but not a ship with others aboard', async (): Promise<void> => {
    class Trireme {}

    const ship = (player: Player, hasCargo: boolean): any =>
        Object.assign(new Trireme(), {
          id: () => 'ship',
          player: () => player,
          destroyed: () => false,
          hasCargo: () => hasCargo,
          sourceClass: () => Trireme,
          tile: () => null,
        }),
      set = setUp(),
      { person, computer } = set;

    expect(
      await trade(set, new UnitTerm(person, computer, ship(person, true)))
    ).equal('deal unavailable');
    // Asked for, that isn't said until it's answered.
    expect(
      await trade(set, new UnitTerm(computer, person, ship(computer, true)))
    ).equal('lapsed');
  });

  it('hands over a city for gold, at once and each turn', async (): Promise<void> => {
    const set = setUp(),
      { game, person, computer, purse } = set;

    registerCity(game);

    const world = await generateWorld(
        generateGenerator(20, 20),
        game.rules,
        game.landMasses
      ),
      [kept, sold] = [1, 9].map((at) => {
        const city = new City(
          person,
          world.get(at, at),
          `City ${at}`,
          game.rules,
          game.workedTiles
        );

        game.cities.register(city);
        game.cityGrowth.register(new CityGrowth(city, game.rules));

        return city;
      });

    expect(
      await trade(
        set,
        new CityTerm(person, computer, sold),
        new GoldTerm(computer, person, 300),
        new GoldEachTurnTerm(computer, person, 5)
      )
    ).equal('accepted');
    expect([kept, sold].map((city) => city.player() === computer)).eql([
      false,
      true,
    ]);
    expect(purse().slice(0, 2)).eql([1300, 700]);
    expect(
      game.extension(agreements).getByPlayers(person, computer).length
    ).equal(1);
  });
});

describe('talks with a player Civilization II’s rules hold none with', (): void => {
  // As City states has it for a city state.
  const setUpOutside = (options: Parameters<typeof setUp>[0] = {}) => {
      const set = setUp(options);

      set.game.rules.register(
        new ConductsDiplomacy(
          new Criterion((one: Player, other: Player): boolean =>
            [one, other].includes(set.computer)
          ),
          new Effect((): boolean => false)
        )
      );

      return set;
    },
    openOutside = async ({
      game,
      person,
      computer,
    }: ReturnType<typeof setUp>): Promise<Negotiation> => {
      const negotiation = new OpenedTalks(person, computer, game.rules);

      expect(names([await say(negotiation, only(negotiation))])).eql([
        'Initiate',
      ]);
      expect(names([await say(negotiation, only(negotiation))])).eql([
        'Accept Initiate',
      ]);

      return negotiation;
    },
    put = async (
      negotiation: Negotiation,
      { game, person, computer }: ReturnType<typeof setUp>,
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

      return names([await say(negotiation, only(negotiation))])[0];
    };

  it('can be opened by a person in contact and not at war, and with nobody else', (): void => {
    const { dependencies, game, person, computer, third } = setUpOutside(),
      may = (one: Player, other: Player): boolean =>
        mayOpenTalks({ ruleRegistry: game.rules }, one, other);

    expect(may(person, computer)).equal(true);
    expect(may(computer, person)).equal(false);
    // Civilization II's own talks are for these.
    expect(may(person, third)).equal(false);

    declareWarQuietly(dependencies, person, computer);

    expect(may(person, computer)).equal(false);
  });

  it('trades on the table, and either side can leave', async (): Promise<void> => {
    const set = setUpOutside({ known: [[Bronze], [Writing], []] }),
      { person, computer, knows, purse } = set,
      negotiation = await openOutside(set);

    expect(meetingOf(negotiation)).equal(null);
    expect(names(negotiation.nextSteps())).eql(['Terminate', 'TableDeal']);

    expect(
      await put(
        negotiation,
        set,
        new GoldTerm(person, computer, 600),
        new AdvanceTerm(computer, person, Writing)
      )
    ).equal('Accept TableDeal');
    expect(knows(person, Writing)).equal(true);
    expect(purse().slice(0, 2)).eql([400, 1600]);

    expect(names(negotiation.nextSteps())).eql(['Terminate', 'TableDeal']);

    await say(negotiation, negotiation.nextSteps()[0]);

    expect(negotiation.terminated()).equal(true);
  });

  it('has no treaty, war or unit on the table', async (): Promise<void> => {
    class Trireme {}

    const set = setUpOutside(),
      { game, person, computer, third } = set,
      negotiation = await openOutside(set),
      blank = blankIn(negotiation.nextSteps())!,
      problem = (...terms: Term[]) =>
        checkDeal(new Deal(person, computer, ...terms), game.rules, blank);

    expect(problem(new GoldTerm(person, computer, 10))).equal(null);
    expect(
      problem(
        new AllianceTerm(person, computer),
        new AllianceTerm(computer, person)
      )
    ).not.equal(null);
    expect(
      problem(new PeaceTerm(person, computer), new PeaceTerm(computer, person))
    ).not.equal(null);
    expect(problem(new WarTerm(computer, person, third))).not.equal(null);
    expect(problem(new WarTerm(person, computer, third))).not.equal(null);
    expect(choicesOf(computer, person, WarTerm, game.rules)).eql([]);
    expect(
      problem(
        new UnitTerm(
          person,
          computer,
          Object.assign(new Trireme(), {
            id: () => 'ship',
            player: () => person,
            destroyed: () => false,
            sourceClass: () => Trireme,
            tile: () => null,
          }) as any
        )
      )
    ).not.equal(null);
    expect(game.rules.process(TermAsked, computer, person, WarTerm).flat()).eql(
      []
    );
  });

  it('has no peace on the table where there is none yet', async (): Promise<void> => {
    const set = setUpOutside({ peace: false }),
      { game, person, computer } = set,
      negotiation = await openOutside(set);

    expect(
      checkDeal(
        new Deal(
          person,
          computer,
          new PeaceTerm(person, computer),
          new PeaceTerm(computer, person)
        ),
        game.rules,
        blankIn(negotiation.nextSteps())!
      )
    ).not.equal(null);
  });

  it('can’t be opened before they have met, nor with barbarians', (): void => {
    const { game, person, computer, third } = setUpOutside({ met: false }),
      may = (other: Player): boolean =>
        mayOpenTalks({ ruleRegistry: game.rules }, person, other);

    game.rules.register(
      new ConductsDiplomacy(new Effect((): boolean => false))
    );

    expect(may(computer)).equal(true);
    expect(may(third)).equal(false);

    computer.setCivilization(new Barbarian());

    expect(may(computer)).equal(false);
  });

  it('hears so many deals before it has had enough, and receives nobody until it has rested', async (): Promise<void> => {
    const set = setUpOutside({
        // Too little for it to put anything back.
        gold: [1, 1000, 1000],
        known: [[], [Writing], []],
      }),
      { dependencies, game, person, computer } = set,
      negotiation = await openOutside(set);

    for (let deal = 0; deal < PATIENCE; deal++) {
      expect(names(negotiation.nextSteps())).eql(['Terminate', 'TableDeal']);
      expect(
        await put(
          negotiation,
          set,
          new GoldTerm(person, computer, 1),
          new AdvanceTerm(computer, person, Writing)
        )
      ).equal('Decline TableDeal');
    }

    expect(patience(dependencies, computer, person).spent()).equal(PATIENCE);

    const last = only(negotiation);

    expect(last).instanceOf(Terminate);
    expect(last.by()).equal(computer);
    await say(negotiation, last);

    const again = new OpenedTalks(person, computer, game.rules);

    await say(again, only(again));
    expect(names([await say(again, only(again))])).eql(['Decline Initiate']);
    expect(names([only(again)])).eql(['Terminate']);
  });
});
