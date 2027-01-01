"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TradeRate = void 0;
const Rule_1 = __importDefault(require("@civ-clone/core-rule/Rule"));
/**
 * What a computer player takes another's offer to be worth, where that other came looking for the deal: 1.5 for half as much
 *  again as it is. They multiply, and with none it's what it is. It makes the computer players quicker to trade with each
 *  other, and nothing of what one makes of a person's deal.
 */
class TradeRate extends Rule_1.default {
}
exports.TradeRate = TradeRate;
exports.default = TradeRate;
//# sourceMappingURL=TradeRate.js.map