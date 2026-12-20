"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.goldPerTurn = exports.goldIn = void 0;
const Agreement_1 = require("@civ-clone/core-agreement/Agreement");
const EachTurnTerm_1 = __importDefault(require("@civ-clone/base-deal-term-gold-each-turn/EachTurnTerm"));
const Gold_1 = __importDefault(require("@civ-clone/base-city-yield-gold/Gold"));
const GoldCollected_1 = __importDefault(require("./Rules/GoldCollected"));
const GoldEachTurnTerm_1 = __importDefault(require("@civ-clone/base-deal-term-gold-each-turn/GoldEachTurnTerm"));
/** What `terms` come to for `player`, in gold each turn: less than 0 where they pay. What goes into research is gone. */
const goldIn = (terms, player) => terms.reduce((total, term) => !(term instanceof EachTurnTerm_1.default)
    ? total
    : term.from() === player
        ? total - term.amount()
        : term instanceof GoldEachTurnTerm_1.default
            ? total + term.amount()
            : total, 0);
exports.goldIn = goldIn;
/**
 * The gold `player` gains each turn, as their treasury counts it: their cities', less what those cost to keep up, where
 *  it's collected (`GoldCollected`), and what their agreements give and take.
 */
const goldPerTurn = (game, player) => (game.rules.process(GoldCollected_1.default, player).every((collected) => collected)
    ? game.cities
        .getByPlayer(player)
        .flatMap((city) => city.yields())
        .filter((cityYield) => cityYield instanceof Gold_1.default)
        .reduce((total, cityYield) => total + cityYield.value(), 0)
    : 0) +
    game
        .extension(Agreement_1.agreements)
        .getByPlayer(player)
        .reduce((total, agreement) => total + (0, exports.goldIn)(agreement.running(), player), 0);
exports.goldPerTurn = goldPerTurn;
//# sourceMappingURL=gold.js.map