"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.register = exports.MARGIN_FOR_MOOD = exports.WELCOMES_PEACE = exports.SETTLES_FOR = exports.PEACE_EVERY = exports.PATIENCE = exports.CARRIES_ON = void 0;
// Their rules are the ones this adds an audience to.
require("@civ-clone/civ1-diplomacy/registerRules");
require("@civ-clone/deals/registerRules");
const standing_1 = require("@civ-clone/civ1-diplomacy/lib/standing");
const RuleIds_1 = require("@civ-clone/civ1-diplomacy/RuleIds");
const defaultGame_1 = require("@civ-clone/core-game/defaultGame");
const registerRules_1 = require("@civ-clone/civ1-diplomacy/registerRules");
const embassy_1 = require("@civ-clone/base-diplomacy/lib/embassy");
const isHuman_1 = __importDefault(require("@civ-clone/civ1-difficulty/isHuman"));
const leaders_1 = __importDefault(require("@civ-clone/deals/leaders"));
const stance_1 = require("@civ-clone/civ1-diplomacy/lib/stance");
const withdraw_1 = require("@civ-clone/civ1-diplomacy/lib/withdraw");
var leaders_2 = require("@civ-clone/deals/leaders");
Object.defineProperty(exports, "CARRIES_ON", { enumerable: true, get: function () { return leaders_2.CARRIES_ON; } });
Object.defineProperty(exports, "PATIENCE", { enumerable: true, get: function () { return leaders_2.PATIENCE; } });
Object.defineProperty(exports, "PEACE_EVERY", { enumerable: true, get: function () { return leaders_2.PEACE_EVERY; } });
Object.defineProperty(exports, "SETTLES_FOR", { enumerable: true, get: function () { return leaders_2.SETTLES_FOR; } });
Object.defineProperty(exports, "WELCOMES_PEACE", { enumerable: true, get: function () { return leaders_2.WELCOMES_PEACE; } });
/** How much more an aggressive leader wants for what it gives, as a part of it. */
exports.MARGIN_FOR_MOOD = 0.1;
/** Deals under Civilization's rules: a person needs an embassy to ask a leader for an audience. */
const register = (game) => {
    const dependencies = (0, registerRules_1.dependenciesOf)(game);
    (0, leaders_1.default)(game, {
        dependencies,
        prefix: 'deals-civ1',
        meetingStepRule: RuleIds_1.MEETING_STEP_RULE,
        atPeace: (player, other) => (0, standing_1.atPeace)(dependencies, player, other),
        atWar: (player, other) => (0, standing_1.atWar)(dependencies, player, other),
        haveMet: (player, other) => (0, standing_1.haveMet)(dependencies, player, other),
        isHuman: (player) => (0, isHuman_1.default)(player, game.clients),
        margin: (player) => Math.max(0, (0, standing_1.mood)(dependencies, player)) * exports.MARGIN_FOR_MOOD,
        mayAsk: (player, other) => (0, embassy_1.hasEmbassy)(dependencies, player, other),
        stance: (computer, person) => (0, stance_1.stance)(dependencies, computer, person),
        withdrawOnPeace: (computer, person) => (0, withdraw_1.withdrawOnPeace)(dependencies, computer, person),
    });
};
exports.register = register;
// The plugin loader imports each package for this side effect.
(0, exports.register)(defaultGame_1.defaultGame);
exports.default = exports.register;
//# sourceMappingURL=registerRules.js.map