"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.lookForDeals = exports.dealBetween = exports.goldOf = exports.mayTrade = exports.KEPT = exports.ASKED_FOR = exports.EVERY = void 0;
const countersigned_1 = require("./countersigned");
const AdvanceTerm_1 = __importDefault(require("@civ-clone/base-deal-term-advance/AdvanceTerm"));
const CityTerm_1 = __importDefault(require("@civ-clone/base-deal-term-city/CityTerm"));
const Deal_1 = __importDefault(require("@civ-clone/core-deal/Deal"));
const GoldEachTurnTerm_1 = __importDefault(require("@civ-clone/base-deal-term-gold-each-turn/GoldEachTurnTerm"));
const Gold_1 = __importDefault(require("@civ-clone/base-city-yield-gold/Gold"));
const JointResearchTerm_1 = __importDefault(require("@civ-clone/base-deal-term-joint-research/JointResearchTerm"));
const GoldTerm_1 = __importDefault(require("@civ-clone/base-deal-term-gold/GoldTerm"));
const MayTrade_1 = __importDefault(require("./Rules/MayTrade"));
const EmbassyTerm_1 = __importDefault(require("@civ-clone/base-deal-term-embassy/EmbassyTerm"));
const AgainstTerm_1 = __importDefault(require("@civ-clone/base-deal-term-against/AgainstTerm"));
const MutualProtectionTerm_1 = __importDefault(require("@civ-clone/base-deal-term-mutual-protection/MutualProtectionTerm"));
const RightOfPassageTerm_1 = __importDefault(require("@civ-clone/base-deal-term-right-of-passage/RightOfPassageTerm"));
const TermAvailable_1 = __importDefault(require("@civ-clone/core-deal/Rules/TermAvailable"));
const carryOut_1 = require("@civ-clone/core-deal/carryOut");
const amounts_1 = require("./amounts");
const settle_1 = require("@civ-clone/core-deal/settle");
const terms_1 = require("@civ-clone/core-deal/terms");
const counter_1 = require("./counter");
const judge_1 = require("./judge");
const kinds_1 = require("./kinds");
const promises_1 = require("./promises");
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
/** What gold `player` has. */
const goldOf = (game, player) => {
    var _a, _b;
    return (_b = (_a = game.playerTreasuries
        .getByPlayer(player)
        .find((treasury) => treasury.yield() === Gold_1.default)) === null || _a === void 0 ? void 0 : _a.value()) !== null && _b !== void 0 ? _b : 0;
};
exports.goldOf = goldOf;
// As much of `term` as is worth the most to `player` over what `other` wants for it: all there is of something can be
//  more than they have a use for, as with a resource they are short of.
const asMuchAsSuits = (game, term, player, other) => {
    const most = term instanceof JointResearchTerm_1.default ? null : (0, amounts_1.amountOf)(term), gain = (one) => (0, worth_1.termWorth)(game, one, player) + (0, worth_1.termWorth)(game, one, other);
    if (most === null) {
        return term;
    }
    let best = term, bestGain = gain(term);
    // The least of any that come to the same.
    for (let amount = most - 1; amount > 0; amount--) {
        const less = (0, amounts_1.withAmount)(term, amount), lessGain = gain(less);
        if (lessGain >= bestGain) {
            best = less;
            bestGain = lessGain;
        }
    }
    return best;
};
/** What two players let each other have, one for one, before either asks a price for it. */
const EXCHANGED = [
    EmbassyTerm_1.default,
    RightOfPassageTerm_1.default,
    MutualProtectionTerm_1.default,
    // An alliance, or an embargo.
    AgainstTerm_1.default,
], isExchanged = (term) => EXCHANGED.some((kind) => term instanceof kind);
// What it would most like, of all that `other` could give it. Gold is only ever the price, and no computer player gives a
//  city.
const wantedFrom = (game, player, other, rate) => (0, kinds_1.kindsIn)(game)
    .filter((kind) => kind !== GoldTerm_1.default && kind !== GoldEachTurnTerm_1.default && kind !== CityTerm_1.default)
    .flatMap((kind) => (0, terms_1.choicesOf)(other, player, kind, game.rules))
    .filter((term) => !term.isTreaty() || isExchanged(term))
    // Nor what can't be agreed yet, which would only take the place of what could.
    .filter((term) => game.rules
    .process(TermAvailable_1.default, term, new Deal_1.default(player, other, term), null)
    .every((answer) => answer))
    // Nor a treaty `other` would sign at no price.
    .filter((term) => !term.isTreaty() ||
    (0, judge_1.refusalsOf)(game, new Deal_1.default(player, other, term, (0, countersigned_1.countersigned)(term)), other).length === 0)
    .map((term) => asMuchAsSuits(game, term, player, other))
    .map((term) => [term, (0, worth_1.termWorth)(game, term, player)])
    // Nor what its owner would want more for than it is worth, such as a unit.
    .filter(([term, worth]) => worth > 0 && worth * rate > 0 - (0, worth_1.termWorth)(game, term, other))
    .sort(([, worth], [, next]) => next - worth)
    .slice(0, exports.ASKED_FOR)
    .map(([term]) => term);
/** Whether `player` would make `deal`, and can spare what gold they would give for it. */
const suits = (game, deal, player) => deal
    .terms(player)
    .filter((term) => term instanceof GoldTerm_1.default)
    .every((term) => term.amount() <= (0, exports.goldOf)(game, player) * (1 - exports.KEPT)) &&
    (0, judge_1.judge)(game, deal, player).answer === 'agreed' &&
    (0, settle_1.checkDeal)(deal, game.rules) === null;
// The advance `player` could give for `term` that `other` would find nearest to what it costs them, at least that much if
//  there is one.
const advanceFor = (game, player, other, term, rate) => {
    var _a, _b;
    const price = (0 - (0, worth_1.termWorth)(game, term, other)) / rate, worths = (0, terms_1.choicesOf)(player, other, AdvanceTerm_1.default, game.rules)
        .map((choice) => [choice, (0, worth_1.termWorth)(game, choice, other)])
        .sort(([, a], [, b]) => a - b), [best] = (_b = (_a = worths.find(([, worth]) => worth > price)) !== null && _a !== void 0 ? _a : worths[worths.length - 1]) !== null && _b !== void 0 ? _b : [null];
    return best;
};
/**
 * The deal `player` finds with `other`, or `null`: it asks for what it would like most, and `other` names its price
 *  (`counterTo`). Where that is more gold than `player` can spare, or than it is worth to them, it offers an advance
 *  instead, and `other` takes that or says what would even it up. What runs, such as a loan, it pays for each turn, and
 *  it asks for no more of it than it has a use for. Research together is put to them as it is, with as
 *  much from each. Both come out ahead by what each thinks things worth,
 *  as with any deal a computer player agrees to, but that `other` may count what `player` offers for more than it is
 *  (`TradeRate`).
 */
const dealBetween = (game, player, other) => {
    var _a;
    const rate = (0, worth_1.tradeRate)(game, other, player), answerTo = (...terms) => {
        const put = new Deal_1.default(player, other, ...terms);
        return (0, judge_1.judge)(game, put, other, 0, rate).answer === 'agreed'
            ? put
            : (0, counter_1.counterTo)(game, put, other, 0, false, [], rate);
    };
    for (const term of wantedFrom(game, player, other, rate)) {
        if (term instanceof JointResearchTerm_1.default) {
            const [own] = (0, terms_1.choicesOf)(player, other, JointResearchTerm_1.default, game.rules), amount = Math.min(term.amount(), (_a = own === null || own === void 0 ? void 0 : own.amount()) !== null && _a !== void 0 ? _a : 0, (0, promises_1.seenThrough)(game, player, other), (0, promises_1.seenThrough)(game, other, player)), together = amount > 0
                ? answerTo(new JointResearchTerm_1.default(other, player, amount), new JointResearchTerm_1.default(player, other, amount))
                : null;
            if (together !== null && suits(game, together, player)) {
                return together;
            }
            continue;
        }
        // What each would let the other have, they may simply exchange.
        const [back] = term.isTreaty()
            ? [(0, countersigned_1.countersigned)(term)]
            : isExchanged(term)
                ? (0, terms_1.choicesOf)(player, other, term.constructor, game.rules)
                : [], even = back === undefined ? null : answerTo(term, back), 
        // What runs, and is worth more one way than the other, is evened up as it runs.
        exchanged = back === undefined ||
            !term.runs() ||
            (even !== null && suits(game, even, player))
            ? even
            : answerTo(term, back, new GoldEachTurnTerm_1.default(player, other, 1));
        if (exchanged !== null && suits(game, exchanged, player)) {
            return exchanged;
        }
        // Nor is there any having it from one of them alone.
        if (term.isTreaty()) {
            continue;
        }
        // Nobody pays at once for what the other may stop giving, so what runs is paid for as it does.
        const priced = term.runs()
            ? answerTo(term, new GoldEachTurnTerm_1.default(player, other, 1))
            : answerTo(term);
        if (priced !== null && suits(game, priced, player)) {
            return priced;
        }
        const advance = advanceFor(game, player, other, term, rate), swapped = advance === null ? null : answerTo(term, advance);
        if (swapped !== null && suits(game, swapped, player)) {
            return swapped;
        }
    }
    return null;
};
exports.dealBetween = dealBetween;
// The same deal put by whoever pays gold on it, gold first. What that player gives is handed over first, and only the
//  first of it before anything waits, so it is paid before the turn goes on and they spend it.
const paidFirst = (deal) => {
    const gold = deal.terms().find((term) => term instanceof GoldTerm_1.default);
    return gold === undefined
        ? deal
        : new Deal_1.default(gold.from(), gold.to(), gold, ...deal.terms().filter((term) => term !== gold));
};
/**
 * `player`'s turn starts: it looks for a deal with the players whose turn it is to be asked, each pair every `EVERY`
 *  turns, until it has made one. Nothing is remembered and nothing drawn by chance, so a saved game goes on as it would
 *  have.
 */
const lookForDeals = async (game, player) => {
    const players = game.players.entries(), index = players.indexOf(player), due = players.filter((other, at) => other !== player && (game.turn.value() + index + at) % exports.EVERY === 0);
    for (const other of due) {
        const found = (0, exports.mayTrade)(game, player, other)
            ? (0, exports.dealBetween)(game, player, other)
            : null, deal = found === null ? null : paidFirst(found);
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