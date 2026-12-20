"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.GoldCollected = void 0;
const Rule_1 = __importDefault(require("@civ-clone/core-rule/Rule"));
/**
 * Whether `player`'s treasury gets their cities' gold and pays for their upkeep, as their yields show it: not under a
 *  rule set's Anarchy that collects no taxes. Every rule must say it does.
 */
class GoldCollected extends Rule_1.default {
}
exports.GoldCollected = GoldCollected;
exports.default = GoldCollected;
//# sourceMappingURL=GoldCollected.js.map