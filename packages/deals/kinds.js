"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.kindsIn = void 0;
const Term_1 = require("@civ-clone/core-deal/Term");
const OpenTerm_1 = __importDefault(require("@civ-clone/core-deal/OpenTerm"));
const terms_1 = require("@civ-clone/core-deal/terms");
/**
 * Every kind of term that `game` has, whichever package brings it: they are all registered to be saved. In the order of
 *  their names, as packages may load in any order.
 */
const kindsIn = (game) => game.classes
    .names()
    .sort()
    .map((name) => game.classes.get(name))
    .filter((kind) => kind !== OpenTerm_1.default &&
    kind.prototype instanceof Term_1.Term &&
    (0, terms_1.inRules)(kind, game.rules));
exports.kindsIn = kindsIn;
exports.default = exports.kindsIn;
//# sourceMappingURL=kinds.js.map