import {
  GIFT_FOR_ONE,
  LENGTH,
  MARGIN_FOR_ATTITUDE,
  register,
} from '../registerRules';
import {
  attitudeReasons,
  remember,
} from '@civ-clone/civ3/diplomacy/lib/attitude';
import { inRules } from '@civ-clone/core-deal/terms';
import AIClient from '@civ-clone/core-ai-client/AIClient';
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
import { Navigation } from '@civ-clone/civ3/science/Advances';
import OpenedTalks from '@civ-clone/base-diplomacy/OpenedTalks';
import Player from '@civ-clone/core-player/Player';
import PlayerResearch from '@civ-clone/core-science/PlayerResearch';
import PlayerTreasury from '@civ-clone/core-treasury/PlayerTreasury';
import Resolution from '@civ-clone/core-diplomacy/Proposal/Resolution';
import { Egyptian, Roman } from '@civ-clone/civ3/civilization/Civilizations';
import Term from '@civ-clone/core-deal/Term';
import TermAvailable from '@civ-clone/core-deal/Rules/TermAvailable';
import { expect } from 'chai';
import { lengthOf } from '@civ-clone/core-agreement/agreeing';
import { marginWith } from '@civ-clone/deals/worth';
import { mayOpenTalks } from '@civ-clone/base-diplomacy/lib/mayOpenTalks';
import registerAgreements from '@civ-clone/core-agreement/registerRules';
import registerCiv3 from '@civ-clone/civ3/diplomacy/registerRules';
import registerDeals from '@civ-clone/deals/registerRules';
import registerEachTurn from '@civ-clone/base-deal-term-gold-each-turn/registerRules';
import registerJointResearch from '@civ-clone/base-deal-term-joint-research/registerRules';
import { replyWith } from '@civ-clone/deals/reply';

const setUp = ({ met = true }: { met?: boolean } = {}) => {
  const game = new Game();

  registerAgreements(game);
  registerEachTurn(game);
  registerJointResearch(game);
  registerCiv3(game);
  registerDeals(game);
  register(game);

  const [person, computer] = [Client, AIClient].map((ClientType) => {
    const player = new Player(game.rules),
      treasury = new PlayerTreasury(player, Gold, game.cityBuilds, game.rules);

    treasury.set(1000);
    player.setCivilization(new (ClientType === Client ? Roman : Egyptian)());
    game.players.register(player);
    game.playerTreasuries.register(treasury);
    game.playerResearch.register(
      new PlayerResearch(player, game.advances, game.rules)
    );
    game.clients.register(new ClientType(player));

    return player;
  });

  if (met) {
    game.interactions.register(
      new Contact(person, computer, game.rules, game.turn)
    );
  }

  return { game, person, computer };
};

/** Puts `terms` to the leader in an audience, and gives the name of its answer. */
const put = async (
  { game, person, computer }: ReturnType<typeof setUp>,
  ...terms: Term[]
): Promise<string> => {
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
};

describe('an audience under Civilization III', (): void => {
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
    const { game, person, computer } = setUp(),
      maps = new MapsTerm(computer, person),
      tradable = (): boolean =>
        game.rules
          .process(TermAvailable, maps, new Deal(person, computer, maps), null)
          .every((answer) => answer),
      before = tradable();

    game.playerResearch.getByPlayer(computer).addAdvance(Navigation);

    expect([before, tradable()]).eql([false, true]);
  });

  it('has a leader want more of whoever it dislikes', (): void => {
    const { game, person, computer } = setUp(),
      margin = (): number => marginWith(game, computer, person),
      calm = margin();

    remember(game, computer, person, 'razed-our-city', 20);

    expect(margin() - calm).closeTo(
      MARGIN_FOR_ATTITUDE.furious - MARGIN_FOR_ATTITUDE.cautious,
      1e-9
    );
  });

  it('has a leader remember what it was given for nothing', async (): Promise<void> => {
    const set = setUp(),
      { game, person, computer } = set,
      gifts = (): number | undefined =>
        attitudeReasons(game, computer, person).find(
          ({ cause }) => cause === 'gifts'
        )?.value;

    expect(
      await put(
        set,
        new GoldTerm(person, computer, 50),
        new GoldTerm(computer, person, 40)
      )
    ).equal('Accept');
    expect(gifts()).equal(-1);
    expect(await put(set, new GoldTerm(person, computer, 30))).equal('Accept');
    expect(gifts()).equal(-1 - 30 / GIFT_FOR_ONE);
  });
});
