"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.worthOf = exports.termWorth = exports.isValued = exports.tradeRate = exports.marginWith = exports.trustIn = exports.otherOn = void 0;
const DealMargin_1 = __importDefault(require("./Rules/DealMargin"));
const TermValue_1 = __importDefault(require("@civ-clone/core-deal/Rules/TermValue"));
const TrustIn_1 = __importDefault(require("./Rules/TrustIn"));
const promises_1 = require("./promises");
const TradeRate_1 = __importDefault(require("./Rules/TradeRate"));
const terms_1 = require("@civ-clone/core-deal/terms");
/** The player on `deal` who isn't `player`. */
const otherOn = (deal, player) => deal.players().find((one) => one !== player);
exports.otherOn = otherOn;
/** What part of a promise over time `player` expects `other` to keep. */
const trustIn = (game, player, other) => Math.min(1, Math.max(0, game.rules
    .process(TrustIn_1.default, player, other)
    .reduce((total, trust) => total * trust, 1)));
exports.trustIn = trustIn;
/** How much more than it gives `player` wants from a deal with `other`, as a part of what it gives. */
const marginWith = (game, player, other) => Math.max(0, game.rules
    .process(DealMargin_1.default, player, other)
    .reduce((total, margin) => total + margin, 0));
exports.marginWith = marginWith;
/** What `player` takes an offer of `by`'s to count for, where `by` came looking for the deal. */
const tradeRate = (game, player, by) => game.rules
    .process(TradeRate_1.default, player, by)
    .reduce((total, rate) => total * rate, 1);
exports.tradeRate = tradeRate;
/** Whether anything says what `term` is worth to `player`. */
const isValued = (game, term, player, deal = null) => game.rules.process(TermValue_1.default, term, player, deal).length > 0;
exports.isValued = isValued;
/**
 * What `term` is worth to `player` on `deal`, or alone. What they would get over time is worth less than its face, as it may stop. What they
 *  would give over time counts in full.
 */
const termWorth = (game, term, player, deal = null) => {
    const value = (0, terms_1.valueOf)(term, player, game.rules, deal);
    return value > 0 && term.runs() && term.from() !== player
        ? value * (0, exports.trustIn)(game, player, term.from())
        : value;
};
exports.termWorth = termWorth;
/**
 * What `player` would gain and lose by `deal`, in gold, and how much of each is handed over as it is made. Gold promised
 *  to them counts for no more than its giver has to back it (`backingOf`).
 */
const worthOf = (game, deal, player) => {
    const worths = deal
        .terms()
        .map((term) => [
        term,
        (0, exports.termWorth)(game, term, player, deal),
    ]), total = (some) => some.reduce((sum, [, worth]) => sum + worth, 0), got = worths.filter(([, worth]) => worth > 0), lost = worths.filter(([, worth]) => worth < 0), gold = got.filter(([term]) => (0, promises_1.isGoldPromised)(term)), now = total(got.filter(([term]) => !term.runs()));
    return {
        gains: now +
            total(got.filter(([term]) => term.runs() && !(0, promises_1.isGoldPromised)(term))) +
            (gold.length === 0
                ? 0
                : Math.min(total(gold), (0, promises_1.backingOf)(game, deal, (0, exports.otherOn)(deal, player)))),
        now,
        // Not `-0`, where there are none.
        losses: 0 - total(lost),
        lostNow: 0 - total(lost.filter(([term]) => !term.runs())),
    };
};
exports.worthOf = worthOf;
//# sourceMappingURL=worth.js.map