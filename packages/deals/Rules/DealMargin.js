"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DealMargin = void 0;
const Rule_1 = __importDefault(require("@civ-clone/core-rule/Rule"));
/**
 * How much more than it gives a player wants from a deal with another, as a part of what it gives: 0.25 for a quarter
 *  more. Every rule's answer is added up, and less than nothing counts as nothing.
 */
class DealMargin extends Rule_1.default {
}
exports.DealMargin = DealMargin;
exports.default = DealMargin;
//# sourceMappingURL=DealMargin.js.map