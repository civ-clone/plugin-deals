"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.couldKeep = exports.isGoldPromised = exports.backingOf = exports.TURNS_IN_HAND = void 0;
const Gold_1 = __importDefault(require("@civ-clone/base-city-yield-gold/Gold"));
const owed_1 = __importStar(require("@civ-clone/base-deal-term-gold-each-turn/owed"));
const GoldTerm_1 = __importDefault(require("@civ-clone/base-deal-term-gold/GoldTerm"));
const Agreement_1 = require("@civ-clone/core-agreement/Agreement");
/** How many turns of what it owes a computer player keeps in hand, as its income can't be counted on. */
exports.TURNS_IN_HAND = 5;
const goldOf = (game, player) => {
    var _a, _b;
    return (_b = (_a = game.playerTreasuries
        .getByPlayer(player)
        .find((treasury) => treasury.yield() === Gold_1.default)) === null || _a === void 0 ? void 0 : _a.value()) !== null && _b !== void 0 ? _b : 0;
}, paidOn = (deal, player) => deal
    .terms(player)
    .filter((term) => term instanceof GoldTerm_1.default)
    .reduce((total, term) => total + term.amount(), 0);
/**
 * The most that `player`'s promises of gold each turn on `deal` can be counted on for, all together: what they would have
 *  left once it was made, less all they have still to pay on what they owe already. So the same gold can't be promised
 *  to one player after another, and nobody is sold a fortune for a first payment.
 */
const backingOf = (game, deal, player) => Math.max(0, goldOf(game, player) -
    paidOn(deal, player) -
    game
        .extension(Agreement_1.agreements)
        .getByPlayer(player)
        .reduce((total, agreement) => total +
        (0, owed_1.eachTurn)(agreement.running(player)) * agreement.left(player), 0));
exports.backingOf = backingOf;
/** Whether `term` is gold each turn, which only its giver's gold stands behind. */
const isGoldPromised = (term) => (0, owed_1.eachTurn)([term]) > 0;
exports.isGoldPromised = isGoldPromised;
/**
 * Whether `player` could keep every promise it has made, and any on `deal`, for the next few turns if it agreed: so one
 *  that owes gold each turn isn't bought out of it. A deal on which it pays no gold changes nothing.
 */
const couldKeep = (game, deal, player) => {
    const promised = (0, owed_1.eachTurn)(deal.terms(player)), paid = paidOn(deal, player);
    if (promised + paid === 0) {
        return true;
    }
    return (goldOf(game, player) - paid >=
        ((0, owed_1.default)(game, player) + promised) * exports.TURNS_IN_HAND);
};
exports.couldKeep = couldKeep;
//# sourceMappingURL=promises.js.map