"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.judge = exports.refusalsOf = void 0;
const worth_1 = require("./worth");
const DealRefused_1 = __importDefault(require("./Rules/DealRefused"));
const OpenTerm_1 = __importDefault(require("@civ-clone/core-deal/OpenTerm"));
/** Everything about `deal` `player` won't agree to at any price. */
const refusalsOf = (game, deal, player) => [
    ...game.rules
        .process(DealRefused_1.default, deal, player)
        .filter((refusal) => refusal !== null),
    // An open term could turn out to be anything, and a kind nobody has valued would look as if it cost nothing.
    ...deal
        .terms()
        .filter((term) => term instanceof OpenTerm_1.default ||
        ((term.from() === player || term.isTreaty()) &&
            !(0, worth_1.isValued)(game, term, player, deal)))
        .map((term) => ({ reason: 'unvalued', term })),
];
exports.refusalsOf = refusalsOf;
/**
 * What `player` makes of `deal`. They never agree to one that leaves them worse off, whatever they think of the other
 *  player: the margin they want can't be less than nothing. `least` is what they must come out ahead by besides, where
 *  the deal is in place of something they asked for, counting only what they get as it is made.
 *
 * What they get counts for `rate` times what it is (`TradeRate`), so above 1 they may agree to a deal that leaves them worse
 *  off. It is only for two computer players.
 *
 * What they hand over as it is made is only paid for by what they are handed. A promise pays for nothing but another: it
 *  can be broken once they have given what it was for.
 */
const judge = (game, deal, player, least = 0, rate = 1) => {
    const refusals = (0, exports.refusalsOf)(game, deal, player);
    if (deal.terms().length === 0) {
        refusals.push({ reason: 'empty', term: null });
    }
    if (refusals.length > 0) {
        return { answer: 'refused', refusals };
    }
    const { gains, losses, lostNow, now } = (0, worth_1.worthOf)(game, deal, player), margin = (1 + (0, worth_1.marginWith)(game, player, (0, worth_1.otherOn)(deal, player))) / rate, by = Math.max(losses * margin - gains, 
    // What it asked for is met by what it is handed too.
    (least > 0 ? losses * margin + least : lostNow * margin) - now);
    return by > 0 ? { answer: 'short', by } : { answer: 'agreed' };
};
exports.judge = judge;
//# sourceMappingURL=judge.js.map