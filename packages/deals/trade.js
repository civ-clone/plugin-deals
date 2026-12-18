"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.lookForDeals = exports.dealBetween = exports.mayTrade = exports.KEPT = exports.ASKED_FOR = exports.EVERY = void 0;
const Deal_1 = __importDefault(require("@civ-clone/core-deal/Deal"));
const GoldEachTurnTerm_1 = __importDefault(require("@civ-clone/base-deal-term-gold-each-turn/GoldEachTurnTerm"));
const Gold_1 = __importDefault(require("@civ-clone/base-city-yield-gold/Gold"));
const GoldTerm_1 = __importDefault(require("@civ-clone/base-deal-term-gold/GoldTerm"));
const MayTrade_1 = __importDefault(require("./Rules/MayTrade"));
const carryOut_1 = require("@civ-clone/core-deal/carryOut");
const settle_1 = require("@civ-clone/core-deal/settle");
const terms_1 = require("@civ-clone/core-deal/terms");
const counter_1 = require("./counter");
const judge_1 = require("./judge");
const kinds_1 = require("./kinds");
const worth_1 = require("./worth");
/** How many turns go by between one computer player's looks at what another has. */
exports.EVERY = 10;
/** How many of the things it would most like a player asks another the price of. */
exports.ASKED_FOR = 3;
/** What part of its gold a player keeps back from a deal it went looking for. */
exports.KEPT = 0.5;
/** Whether a computer player may look for a deal with another. */
const mayTrade = (game, player, other) => {
    const answers = game.rules.process(MayTrade_1.default, player, other);
    return answers.length > 0 && answers.every((answer) => answer);
};
exports.mayTrade = mayTrade;
const goldOf = (game, player) => {
    var _a, _b;
    return (_b = (_a = game.playerTreasuries
        .getByPlayer(player)
        .find((treasury) => treasury.yield() === Gold_1.default)) === null || _a === void 0 ? void 0 : _a.value()) !== null && _b !== void 0 ? _b : 0;
}, 
// What it would most like, of all that `other` could give it. Gold is only ever the price.
wantedFrom = (game, player, other) => (0, kinds_1.kindsIn)(game)
    .filter((kind) => kind !== GoldTerm_1.default && kind !== GoldEachTurnTerm_1.default)
    .flatMap((kind) => (0, terms_1.choicesOf)(other, player, kind, game.rules))
    .filter((term) => !term.isTreaty())
    .map((term) => [term, (0, worth_1.termWorth)(game, term, player)])
    .filter(([, worth]) => worth > 0)
    .sort(([, worth], [, next]) => next - worth)
    .slice(0, exports.ASKED_FOR)
    .map(([term]) => term);
/**
 * The deal `player` finds with `other`, or `null`: it asks for what it would like most, `other` names its price
 *  (`counterTo`), and `player` takes the first it thinks worth it and can spare the gold for. Both come out ahead by what
 *  each thinks things worth, as with any deal a computer player agrees to.
 */
const dealBetween = (game, player, other) => {
    for (const term of wantedFrom(game, player, other)) {
        const deal = (0, counter_1.counterTo)(game, new Deal_1.default(player, other, term), other);
        if (deal !== null &&
            deal
                .terms(player)
                .filter((one) => one instanceof GoldTerm_1.default)
                .every((one) => one.amount() <= goldOf(game, player) * (1 - exports.KEPT)) &&
            (0, judge_1.judge)(game, deal, player).answer === 'agreed' &&
            (0, settle_1.checkDeal)(deal, game.rules) === null) {
            return deal;
        }
    }
    return null;
};
exports.dealBetween = dealBetween;
/**
 * `player`'s turn starts: it looks for a deal with the players whose turn it is to be asked, each pair every `EVERY`
 *  turns, until it has made one. Nothing is remembered and nothing drawn by chance, so a saved game goes on as it would
 *  have.
 */
const lookForDeals = async (game, player) => {
    const players = game.players.entries(), index = players.indexOf(player), due = players.filter((other, at) => other !== player && (game.turn.value() + index + at) % exports.EVERY === 0);
    for (const other of due) {
        const deal = (0, exports.mayTrade)(game, player, other)
            ? (0, exports.dealBetween)(game, player, other)
            : null;
        if (deal !== null) {
            await (0, carryOut_1.carryOut)(deal, game.rules);
            game.engine.emit('deals:traded', deal);
            return deal;
        }
    }
    return null;
};
exports.lookForDeals = lookForDeals;
exports.default = exports.lookForDeals;
//# sourceMappingURL=trade.js.map