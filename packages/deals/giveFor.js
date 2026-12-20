"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.giveFor = void 0;
const AdvanceTerm_1 = __importDefault(require("@civ-clone/base-deal-term-advance/AdvanceTerm"));
const Deal_1 = __importDefault(require("@civ-clone/core-deal/Deal"));
const GoldEachTurnTerm_1 = __importDefault(require("@civ-clone/base-deal-term-gold-each-turn/GoldEachTurnTerm"));
const GoldTerm_1 = __importDefault(require("@civ-clone/base-deal-term-gold/GoldTerm"));
const JointResearchTerm_1 = __importDefault(require("@civ-clone/base-deal-term-joint-research/JointResearchTerm"));
const MapsTerm_1 = __importDefault(require("@civ-clone/base-deal-term-maps/MapsTerm"));
const counter_1 = require("./counter");
const settle_1 = require("@civ-clone/core-deal/settle");
const terms_1 = require("@civ-clone/core-deal/terms");
const judge_1 = require("./judge");
const knows_1 = require("./knows");
const worth_1 = require("./worth");
/**
 * What `player` would give for `deal`, on which only the other gives anything: as much as they would agree to, or `null`
 *  if they'd give nothing for it, or don't want it. It is paid in gold if they have enough, and otherwise in advances, or
 *  their map, with gold for what is left. What runs is paid for each turn, as it comes.
 *
 * Someone with no embassy is only offered gold where there is enough of it for all that it would pay, as less would say
 *  how much they have.
 */
const giveFor = (game, deal, player) => {
    var _a, _b;
    const other = (0, worth_1.otherOn)(deal, player), asked = deal.terms(), isKnown = (0, knows_1.knowsOf)(game, other, player), make = (given) => new Deal_1.default(player, other, ...given, ...asked), answerTo = (given) => (0, judge_1.judge)(game, make(given), player).answer, takes = (given) => answerTo(given) === 'agreed', has = (kind) => asked.some((term) => term instanceof kind), 
    // `given` and as much of `kind` as they'd still agree to, out of the `most` they can give of it.
    withMost = (given, kind, most) => {
        const paying = (amount) => [
            ...given,
            new kind(player, other, amount),
        ];
        // Nobody is paid in what they give.
        if (has(kind) || most < 1 || !takes(paying(1))) {
            return given;
        }
        let least = 1, over = most + 1;
        while (over - least > 1) {
            const amount = Math.floor((least + over) / 2);
            if (takes(paying(amount))) {
                least = amount;
            }
            else {
                over = amount;
            }
        }
        // Any more isn't worth it to them, or else it's only what they have that is in the way.
        return !isKnown && answerTo(paying(least + 1)) !== 'short'
            ? given
            : paying(least < counter_1.ROUNDED_TO ? least : least - (least % counter_1.ROUNDED_TO));
    }, mostOf = (kind) => {
        var _a, _b;
        return (_b = (_a = (0, terms_1.choicesOf)(player, other, kind, game.rules)[0]) === null || _a === void 0 ? void 0 : _a.amount()) !== null && _b !== void 0 ? _b : 0;
    }, costOf = (given) => given.reduce((total, term) => total - (0, worth_1.termWorth)(game, term, player, make(given)), 0), gold = mostOf(GoldTerm_1.default), 
    // Whether gold alone is all that they'd give for it.
    isPaidBy = (given) => {
        const [paid] = given;
        return (paid instanceof GoldTerm_1.default &&
            answerTo([new GoldTerm_1.default(player, other, paid.amount() + counter_1.ROUNDED_TO)]) ===
                'short');
    };
    if (asked.some((term) => term.from() === player) || !takes([])) {
        return null;
    }
    // Research together is for both to put into.
    const [research] = asked.filter((term) => term instanceof JointResearchTerm_1.default), together = Math.min((_a = research === null || research === void 0 ? void 0 : research.amount()) !== null && _a !== void 0 ? _a : 0, mostOf(JointResearchTerm_1.default)), matched = together > 0 ? [new JointResearchTerm_1.default(player, other, together)] : [], start = takes(matched) ? matched : [], paid = withMost(start, GoldTerm_1.default, gold);
    let given = paid;
    if (start.length > 0 || !isPaidBy(paid)) {
        // The dearest to them that this is worth, and then what else it is.
        const dearest = [AdvanceTerm_1.default, MapsTerm_1.default]
            .flatMap((kind) => has(kind) && kind === MapsTerm_1.default
            ? []
            : (0, terms_1.choicesOf)(player, other, kind, game.rules))
            .map((term) => [term, 0 - (0, worth_1.termWorth)(game, term, player)])
            .filter(([, cost]) => cost > 0)
            .sort(([, a], [, b]) => b - a)
            .map(([term]) => term);
        let things = start;
        for (const term of dearest) {
            if (things.length - start.length < counter_1.PUT_TOGETHER &&
                takes([...things, term])) {
                things = [...things, term];
            }
        }
        const swapped = withMost(things, GoldTerm_1.default, gold);
        given = costOf(swapped) > costOf(paid) ? swapped : paid;
    }
    if (asked.some((term) => term.runs())) {
        const [now] = given.filter((term) => term instanceof GoldTerm_1.default);
        // No more than half of what they have is promised, as when they ask for it (`counterTo`).
        given = withMost(given, GoldEachTurnTerm_1.default, Math.floor((mostOf(GoldEachTurnTerm_1.default) - ((_b = now === null || now === void 0 ? void 0 : now.amount()) !== null && _b !== void 0 ? _b : 0)) / 2));
    }
    const made = make(given);
    return given.length > 0 &&
        takes(given) &&
        (0, settle_1.checkDeal)(made, game.rules) === null
        ? made
        : null;
};
exports.giveFor = giveFor;
exports.default = exports.giveFor;
//# sourceMappingURL=giveFor.js.map