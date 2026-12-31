// Their rules are the ones this adds an audience to.
import '@civ-clone/civ1-diplomacy/registerRules';
import '@civ-clone/deals/registerRules';
import {
  atPeace,
  atWar,
  haveMet,
  mood,
} from '@civ-clone/civ1-diplomacy/lib/standing';
import Game from '@civ-clone/core-game/Game';
import { MEETING_STEP_RULE } from '@civ-clone/civ1-diplomacy/RuleIds';
import { defaultGame } from '@civ-clone/core-game/defaultGame';
import { dependenciesOf } from '@civ-clone/civ1-diplomacy/registerRules';
import { hasEmbassy } from '@civ-clone/base-diplomacy/lib/embassy';
import isHuman from '@civ-clone/civ1-difficulty/isHuman';
import registerLeaders from '@civ-clone/deals/leaders';
import { stance } from '@civ-clone/civ1-diplomacy/lib/stance';
import { withdrawOnPeace } from '@civ-clone/civ1-diplomacy/lib/withdraw';

export {
  CARRIES_ON,
  PATIENCE,
  PEACE_EVERY,
  SETTLES_FOR,
  WELCOMES_PEACE,
} from '@civ-clone/deals/leaders';

/** How much more an aggressive leader wants for what it gives, as a part of it. */
export const MARGIN_FOR_MOOD = 0.1;

/** Deals under Civilization's rules: a person needs an embassy to ask a leader for an audience. */
export const register = (game: Game): void => {
  const dependencies = dependenciesOf(game);

  registerLeaders(game, {
    dependencies,
    prefix: 'deals-civ1',
    meetingStepRule: MEETING_STEP_RULE,
    atPeace: (player, other) => atPeace(dependencies, player, other),
    atWar: (player, other) => atWar(dependencies, player, other),
    haveMet: (player, other) => haveMet(dependencies, player, other),
    isHuman: (player) => isHuman(player, game.clients),
    margin: (player) =>
      Math.max(0, mood(dependencies, player)) * MARGIN_FOR_MOOD,
    mayAsk: (player, other) => hasEmbassy(dependencies, player, other),
    stance: (computer, person) => stance(dependencies, computer, person),
    withdrawOnPeace: (computer, person) =>
      withdrawOnPeace(dependencies, computer, person),
  });
};

// The plugin loader imports each package for this side effect.
register(defaultGame);

export default register;
