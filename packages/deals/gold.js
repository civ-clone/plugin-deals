"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.agreementsIncome = exports.goldPerTurn = exports.goldIn = void 0;
const Agreement_1 = require("@civ-clone/core-agreement/Agreement");
const EachTurnTerm_1 = __importDefault(require("@civ-clone/base-deal-term-gold-each-turn/EachTurnTerm"));
const Gold_1 = __importDefault(require("@civ-clone/base-city-yield-gold/Gold"));
const GoldEachTurnTerm_1 = __importDefault(require("@civ-clone/base-deal-term-gold-each-turn/GoldEachTurnTerm"));
// Exactly Gold, as gold each turn is paid (`treasuryOf`).
const isGold = (Type) => Type === Gold_1.default;
/** What `terms` come to for `player`, in gold each turn: less than 0 where they pay. What goes into research is gone. */
const goldIn = (terms, player) => terms.reduce((total, term) => !(term instanceof EachTurnTerm_1.default)
    ? total
    : term.from() === player
        ? total - term.amount()
        : term instanceof GoldEachTurnTerm_1.default
            ? total + term.amount()
            : total, 0);
exports.goldIn = goldIn;
/** The gold `player` gains each turn, as their treasury counts it (`PlayerTreasury#perTurn`, by the rules' `Income`). */
const goldPerTurn = (game, player) => {
    var _a, _b;
    return (_b = (_a = game.playerTreasuries
        .getByPlayer(player)
        .find((treasury) => isGold(treasury.yield()))) === null || _a === void 0 ? void 0 : _a.perTurn()) !== null && _b !== void 0 ? _b : 0;
};
exports.goldPerTurn = goldPerTurn;
/** What their agreements give and take each turn, as one part of a Gold treasury's `Income`: none where it's nothing. */
const agreementsIncome = (game, treasury) => {
    const value = isGold(treasury.yield())
        ? game
            .extension(Agreement_1.agreements)
            .getByPlayer(treasury.player())
            .reduce((total, agreement) => total + (0, exports.goldIn)(agreement.running(), treasury.player()), 0)
        : 0;
    return value === 0 ? [] : [{ source: 'agreements', value }];
};
exports.agreementsIncome = agreementsIncome;
//# sourceMappingURL=gold.js.map