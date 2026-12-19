"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.knowsOf = void 0;
const embassy_1 = require("@civ-clone/base-diplomacy/lib/embassy");
/** Whether `player` may be told how much gold `other` has, and the like: they have an embassy there. */
const knowsOf = (game, player, other) => (0, embassy_1.hasEmbassy)({ interactionRegistry: game.interactions, ruleRegistry: game.rules }, player, other);
exports.knowsOf = knowsOf;
exports.default = exports.knowsOf;
//# sourceMappingURL=knows.js.map