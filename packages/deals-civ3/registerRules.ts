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
import AgreementLength from '@civ-clone/core-agreement/Rules/AgreementLength';
import { Contact } from '@civ-clone/civ3/diplomacy/Interactions';
import DemandTribute from '@civ-clone/library-diplomacy/Proposals/DemandTribute';
import Effect from '@civ-clone/core-rule/Effect';
import Game from '@civ-clone/core-game/Game';
import JointResearchTerm from '@civ-clone/base-deal-term-joint-research/JointResearchTerm';
import { MEETING_STEP_RULE } from '@civ-clone/civ3/diplomacy/RuleIds';
import MapsTerm from '@civ-clone/base-deal-term-maps/MapsTerm';
import { Navigation } from '@civ-clone/civ3/science/Advances';
import Peace from '@civ-clone/base-diplomacy-declaration-peace/Peace';
import Player from '@civ-clone/core-player/Player';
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

/** For each this much a leader is given at once over what it wanted, in gold's worth, it thinks 1 the better of them. */
export const GIFT_FOR_ONE = 10;

/** What a demand met counts for, as in Civ3's own talks. */
const TRIBUTE = -1;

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
    // Two civilizations meet in peace here, whoever breaks it.
    isFirstPeace: (peace) => {
      const [player, other] = peace.players(),
        between = game.interactions.getByPlayers(player, other);

      return (
        between.find((interaction) => interaction instanceof Peace) === peace &&
        between.some(
          (interaction) =>
            interaction instanceof Contact &&
            interaction.when() === peace.when()
        )
      );
    },
    onDealt: (computer, person, over, raised) => {
      // A demand met with something else is met all the same, and is no present.
      if (raised instanceof DemandTribute) {
        remember(game, computer, person, 'tribute', TRIBUTE);

        return;
      }

      if (over > 0) {
        remember(
          game,
          computer,
          person,
          'gifts',
          0 - Math.floor(over / GIFT_FOR_ONE)
        );
      }
    },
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
    )
  );
};

// The plugin loader imports each package for this side effect.
register(defaultGame);

export default register;
