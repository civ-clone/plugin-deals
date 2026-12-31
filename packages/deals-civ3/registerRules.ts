// Their rules are the ones this adds an audience to.
import '@civ-clone/civ3/diplomacy/registerRules';
import '@civ-clone/deals/registerRules';
import {
  AttitudeLevel,
  attitudeLevel,
  attitudeOf,
  remember,
} from '@civ-clone/civ3/diplomacy/lib/attitude';
import {
  atPeace,
  atWar,
  haveMet,
} from '@civ-clone/civ3/diplomacy/lib/standing';
import Accepted from '@civ-clone/core-diplomacy/Rules/Proposal/Accepted';
import AgreementLength from '@civ-clone/core-agreement/Rules/AgreementLength';
import Criterion from '@civ-clone/core-rule/Criterion';
import Deal from '@civ-clone/core-deal/Deal';
import Effect from '@civ-clone/core-rule/Effect';
import Game from '@civ-clone/core-game/Game';
import JointResearchTerm from '@civ-clone/base-deal-term-joint-research/JointResearchTerm';
import { MEETING_STEP_RULE } from '@civ-clone/civ3/diplomacy/RuleIds';
import MapsTerm from '@civ-clone/base-deal-term-maps/MapsTerm';
import { Navigation } from '@civ-clone/civ3/science/Advances';
import Player from '@civ-clone/core-player/Player';
import Proposal from '@civ-clone/core-diplomacy/Negotiation/Proposal';
import TableDeal from '@civ-clone/deals/TableDeal';
import Term from '@civ-clone/core-deal/Term';
import TermAvailable from '@civ-clone/core-deal/Rules/TermAvailable';
import TermInRules from '@civ-clone/core-deal/Rules/TermInRules';
import { defaultGame } from '@civ-clone/core-game/defaultGame';
import { dependenciesOf } from '@civ-clone/civ3/diplomacy/registerRules';
import isHuman from '@civ-clone/civ3/difficulty/isHuman';
import { kindIs, termIs } from '@civ-clone/core-deal/criteria';
import registerLeaders from '@civ-clone/deals/leaders';
import { stance } from '@civ-clone/civ3/diplomacy/lib/stance';
import { withdrawOnPeace } from '@civ-clone/civ3/diplomacy/lib/withdraw';
import { worthOf } from '@civ-clone/deals/worth';

const PREFIX = 'deals-civ3';

/** For how many turns anything given each turn runs. */
export const LENGTH = 20;

/** How much more than it gives a leader wants, for how it feels about whoever it deals with, as a part of it. */
export const MARGIN_FOR_ATTITUDE: Record<AttitudeLevel, number> = {
  gracious: 0,
  polite: 0,
  cautious: 0.05,
  annoyed: 0.15,
  furious: 0.4,
};

/** Of how much more than it gave a leader has been given, in gold, it takes 1 off what it holds against the giver. */
export const GIFT_FOR_ONE = 10;

/**
 * Deals under Civilization III's rules: a person may talk to any leader they've met, embassy or not, and what a leader
 *  wants for a deal goes by how it feels about them.
 */
export const register = (game: Game): void => {
  const dependencies = dependenciesOf(game),
    knows = (player: Player, AdvanceType: typeof Navigation): boolean =>
      game.playerResearch.getBy('player', player)[0]?.completed(AdvanceType) ??
      false;

  registerLeaders(game, {
    dependencies,
    prefix: PREFIX,
    meetingStepRule: MEETING_STEP_RULE,
    atPeace: (player, other) => atPeace(dependencies, player, other),
    atWar: (player, other) => atWar(dependencies, player, other),
    haveMet: (player, other) => haveMet(dependencies, player, other),
    isHuman: (player) => isHuman(player, game.clients),
    margin: (player, other) =>
      MARGIN_FOR_ATTITUDE[attitudeLevel(attitudeOf(game, player, other))],
    mayAsk: () => true,
    stance: (computer, person) => stance(dependencies, computer, person),
    withdrawOnPeace: (computer, person) =>
      withdrawOnPeace(dependencies, computer, person),
  });

  game.rules.register(
    new AgreementLength(
      `${PREFIX}:agreement/length`,
      new Effect((): number => LENGTH)
    ),
    // Everybody researches alone.
    new TermInRules(
      `${PREFIX}:term/in-rules/no-joint-research`,
      kindIs(JointResearchTerm),
      new Effect((): boolean => false)
    ),
    // Maps are traded once either of the two can sail the oceans.
    new TermAvailable(
      `${PREFIX}:term/available/maps`,
      termIs(MapsTerm) as any,
      new Effect((term: Term): boolean =>
        [term.from(), term.to()].some((player) => knows(player, Navigation))
      )
    ),
    // It thinks the better of whoever gives it more than they get, for a while.
    new Accepted(
      `${PREFIX}:proposal/accepted/gifts-remembered`,
      new Criterion(
        (proposal: Proposal): boolean =>
          proposal instanceof TableDeal &&
          !isHuman(proposal.negotiation().players()[0], game.clients) !==
            !isHuman(proposal.negotiation().players()[1], game.clients)
      ) as any,
      new Effect((proposal: Proposal): void => {
        const deal: Deal =
            (proposal as any).settled?.() ?? (proposal as TableDeal).deal(),
          [person, computer] = [...proposal.negotiation().players()].sort(
            (player) => (isHuman(player, game.clients) ? -1 : 1)
          ),
          { gains, losses } = worthOf(game, deal, computer);

        remember(
          game,
          computer,
          person,
          'gifts',
          -Math.floor(Math.max(0, gains - losses) / GIFT_FOR_ONE)
        );
      })
    )
  );
};

// The plugin loader imports each package for this side effect.
register(defaultGame);

export default register;
