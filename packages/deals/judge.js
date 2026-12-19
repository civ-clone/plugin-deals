"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.judge = void 0;
const worth_1 = require("./worth");
const DealRefused_1 = __importDefault(require("./Rules/DealRefused"));
const OpenTerm_1 = __importDefault(require("@civ-clone/core-deal/OpenTerm"));
const refusalsOf = (game, deal, player) => [
    ...game.rules
        .process(DealRefused_1.default, deal, player)
        .filter((refusal) => refusal !== null),
    // An open term could turn out to be anything, and a kind nobody has valued would look as if it cost nothing.
    ...deal
        .terms()
        .filter((term) => term instanceof OpenTerm_1.default ||
        ((term.from() === player || term.isTreaty()) &&
            !(0, worth_1.isValued)(game, term, player)))
        .map((term) => ({ reason: 'unvalued', term })),
];
/**
 * What `player` makes of `deal`. They never agree to one that leaves them worse off, whatever they think of the other
 *  player: the margin they want can't be less than nothing. `least` is what they must come out ahead by besides, where
 *  the deal is in place of something they asked for, counting only what they get as it is made.
 */
const judge = (game, deal, player, least = 0) => {
    const refusals = refusalsOf(game, deal, player);
    if (deal.terms().length === 0) {
        refusals.push({ reason: 'empty', term: null });
    }
    if (refusals.length > 0) {
        return { answer: 'refused', refusals };
    }
    const { gains, losses, now } = (0, worth_1.worthOf)(game, deal, player), wanted = losses * (1 + (0, worth_1.marginWith)(game, player, (0, worth_1.otherOn)(deal, player))), 
    // What it asked for is met by what it is handed, not by a promise.
    by = Math.max(wanted - gains, least > 0 ? wanted + least - now : 0);
    return by > 0 ? { answer: 'short', by } : { answer: 'agreed' };
};
exports.judge = judge;
//# sourceMappingURL=judge.js.map