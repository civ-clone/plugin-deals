"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MayTrade = void 0;
const Rule_1 = __importDefault(require("@civ-clone/core-rule/Rule"));
/**
 * Whether one computer player looks for a deal with another at the start of its turn. They do if some rule says so and
 *  none says not, so a rule set with nothing to say about it has no such trading.
 */
class MayTrade extends Rule_1.default {
}
exports.MayTrade = MayTrade;
exports.default = MayTrade;
//# sourceMappingURL=MayTrade.js.map