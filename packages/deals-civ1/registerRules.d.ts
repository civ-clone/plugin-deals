import '@civ-clone/civ1-diplomacy/registerRules';
import '@civ-clone/deals/registerRules';
import Game from '@civ-clone/core-game/Game';
export {
  CARRIES_ON,
  PATIENCE,
  PEACE_EVERY,
  SETTLES_FOR,
  WELCOMES_PEACE,
} from '@civ-clone/deals/leaders';
/** How much more an aggressive leader wants for what it gives, as a part of it. */
export declare const MARGIN_FOR_MOOD = 0.1;
/** Deals under Civilization's rules: a person needs an embassy to ask a leader for an audience. */
export declare const register: (game: Game) => void;
export default register;
