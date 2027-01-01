"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.counterTo = exports.wantedBy = exports.PUT_TOGETHER = exports.ROUNDED_TO = void 0;
const countersigned_1 = require("./countersigned");
const judge_1 = require("./judge");
const worth_1 = require("./worth");
const AdvanceTerm_1 = __importDefault(require("@civ-clone/base-deal-term-advance/AdvanceTerm"));
const Deal_1 = __importDefault(require("@civ-clone/core-deal/Deal"));
const GoldEachTurnTerm_1 = __importDefault(require("@civ-clone/base-deal-term-gold-each-turn/GoldEachTurnTerm"));
const JointResearchTerm_1 = __importDefault(require("@civ-clone/base-deal-term-joint-research/JointResearchTerm"));
const MapsTerm_1 = __importDefault(require("@civ-clone/base-deal-term-maps/MapsTerm"));
const GoldTerm_1 = __importDefault(require("@civ-clone/base-deal-term-gold/GoldTerm"));
const amounts_1 = require("./amounts");
const settle_1 = require("@civ-clone/core-deal/settle");
const terms_1 = require("@civ-clone/core-deal/terms");
/** What a price is rounded up to, where whoever pays it has that much. */
exports.ROUNDED_TO = 5;
/** How many things may be asked for at once to make up for what gold can't. */
exports.PUT_TOGETHER = 4;
/** Asked for more things than this, they don't look at going without each in turn until the dearest are off it. */
const LOOKED_AT = 8;
/** What `refusals` want added before there's anything to talk about. A treaty is put by both. */
const wantedBy = (refusals) => refusals.flatMap(({ wants }) => wants === undefined
    ? []
    : wants.isTreaty()
        ? [wants, (0, countersigned_1.countersigned)(wants)]
        : [wants]);
exports.wantedBy = wantedBy;
const half = (amount) => Math.floor(amount / 2);
const roundedUp = (amount) => Math.ceil(amount / exports.ROUNDED_TO) * exports.ROUNDED_TO;
/** `terms` with no gold but the difference, where both pay some. */
const netted = (terms, player, other) => {
    const gold = terms.filter((term) => term instanceof GoldTerm_1.default), paid = gold.reduce((total, term) => total + (term.from() === player ? term.amount() : 0 - term.amount()), 0);
    return gold.every((term) => term.from() === gold[0].from())
        ? terms
        : [
            ...terms.filter((term) => !(term instanceof GoldTerm_1.default)),
            ...(paid > 0
                ? [new GoldTerm_1.default(player, other, paid)]
                : paid < 0
                    ? [new GoldTerm_1.default(other, player, 0 - paid)]
                    : []),
        ];
};
/**
 * The deal `player` would take in place of `deal`, which they won't as it is, or `null` if they have none to offer. What
 *  they won't agree to at any price comes off it, and what they won't agree without goes on. Then what they are short of
 *  is made up by what suits them least badly to ask for: as much from the other in research together, giving less gold, then more gold each turn where that was
 *  offered, then more gold, then an advance.
 *
 * It is always something the other player might say yes to: it gives them something, and it can be made as it stands.
 *  `least` is as for `judge`, and then it may give them nothing: what it stands in for didn't either.
 *
 * `further` is for one that a person is waiting on: where none of that is enough it puts several things together, and then
 *  gives less of what they asked for. Computer players looking for deals with each other don't go so far.
 */
const counterTo = (game, deal, player, least = 0, further = false, 
// What they have already said they want on it.
before = [], 
// What the other's offer counts for (`TradeRate`).
rate = 1) => {
    var _a, _b, _c;
    const other = (0, worth_1.otherOn)(deal, player), first = (0, judge_1.judge)(game, deal, player, least, rate);
    if (first.answer === 'agreed') {
        return null;
    }
    const refusals = first.answer === 'refused' ? first.refusals : [], wanted = (0, exports.wantedBy)(refusals), unwanted = refusals
        .filter(({ atMost, wants }) => wants === undefined && atMost === undefined)
        .map(({ term }) => term), lowered = new Map(refusals.flatMap(({ atMost, term }) => atMost === undefined || term === null ? [] : [[term, atMost]])), 
    // No more is put into research by one than by the other, where it was that much only to match them.
    together = [...lowered.values()].find((term) => term instanceof JointResearchTerm_1.default), matched = (term) => {
        var _a;
        return (_a = lowered.get(term)) !== null && _a !== void 0 ? _a : (together !== undefined &&
            term instanceof JointResearchTerm_1.default &&
            term.amount() > together.amount()
            ? new JointResearchTerm_1.default(term.from(), term.to(), together.amount())
            : term);
    };
    if (unwanted.includes(null) ||
        // What they want on it is something they won't agree to either, so there's nothing that would do.
        unwanted.some((one) => before.some((term) => term === one ||
            (one.isTreaty() && term.constructor === one.constructor)))) {
        return null;
    }
    const terms = [...deal.terms(), ...wanted]
        .filter((term) => !unwanted.some((one) => one === term ||
        // A treaty is on both lists, so both come off.
        (one.isTreaty() && term.constructor === one.constructor)))
        .map(matched), 
    // Nobody is asked for something for nothing, unless `player` had asked for it already.
    isFair = (made) => least > 0 || made.some((term) => term.from() === player), 
    // Put by `player`, so what they give comes first.
    make = (...made) => new Deal_1.default(player, other, ...made), 
    // `made` as they would put it, or `null` where they wouldn't. Gold goes one way: both paying is the difference.
    offer = (made) => {
        const put = make(...netted(made, player, other));
        return isFair(put.terms()) &&
            (0, judge_1.judge)(game, put, player, least, rate).answer === 'agreed' &&
            (0, settle_1.checkDeal)(put, game.rules) === null
            ? put
            : null;
    };
    if (!isFair(terms)) {
        return null;
    }
    if (refusals.length > 0) {
        const left = offer(terms);
        if (left !== null) {
            return left;
        }
    }
    const made = (0, judge_1.judge)(game, make(...terms), player, least, rate);
    // There was more they won't agree to, each of which comes off, or down, in turn, or more that they want for it.
    if (made.answer === 'refused' && refusals.length > 0) {
        return (0, exports.counterTo)(game, make(...terms), player, least, further, [...before, ...wanted], rate);
    }
    if (made.answer !== 'short') {
        return null;
    }
    const { by } = made, without = (...taken) => terms.filter((term) => !taken.includes(term)), goldFrom = (from) => terms.find((term) => term instanceof GoldTerm_1.default && term.from() === from), most = (kind) => {
        var _a;
        const [all] = (0, terms_1.choicesOf)(other, player, kind, game.rules);
        return (_a = all === null || all === void 0 ? void 0 : all.amount()) !== null && _a !== void 0 ? _a : 0;
    }, 
    // Each worked out only if the one before won't do.
    ways = [
        // Research together is for both to put into.
        () => {
            var _a;
            const asked = terms.find((term) => term instanceof JointResearchTerm_1.default && term.from() === player), amount = Math.min((_a = asked === null || asked === void 0 ? void 0 : asked.amount()) !== null && _a !== void 0 ? _a : 0, most(JointResearchTerm_1.default));
            return amount > 0 &&
                !terms.some((term) => term instanceof JointResearchTerm_1.default && term.from() === other)
                ? [...terms, new JointResearchTerm_1.default(other, player, amount)]
                : null;
        },
        () => {
            const given = goldFrom(player);
            if (given === undefined || terms.length === 1) {
                return null;
            }
            // What isn't given needs no margin on it either.
            const less = by / ((1 + (0, worth_1.marginWith)(game, player, other)) / rate), left = Math.floor((given.amount() - less) / exports.ROUNDED_TO) * exports.ROUNDED_TO;
            return left > 0
                ? [...without(given), new GoldTerm_1.default(player, other, left)]
                : null;
        },
        () => {
            var _a, _b;
            const put = terms.find((term) => term instanceof GoldEachTurnTerm_1.default && term.from() === other), [each] = [new GoldEachTurnTerm_1.default(other, player, 1)].map((term) => (0, worth_1.termWorth)(game, term, player));
            // Only where they offered to pay so: anyone with the gold behind a promise (`backingOf`) has it to pay now. And
            //  nothing is owed by someone never trusted to pay.
            if (put === undefined ||
                (0, worth_1.trustIn)(game, player, other) === 0 ||
                !(each > 0)) {
                return null;
            }
            const amount = put.amount() + Math.ceil(by / each), 
            // What they have now is the most they may promise, and it would leave them nothing for anything else.
            limit = Math.floor((most(GoldEachTurnTerm_1.default) - ((_b = (_a = goldFrom(other)) === null || _a === void 0 ? void 0 : _a.amount()) !== null && _b !== void 0 ? _b : 0)) / 2);
            return amount <= limit
                ? [...without(put), new GoldEachTurnTerm_1.default(other, player, amount)]
                : null;
        },
        // Gold now in place of gold each turn, which can't pay for what they would hand over now.
        () => {
            var _a;
            const promised = terms.filter((term) => term instanceof GoldEachTurnTerm_1.default && term.from() === other), left = without(...promised);
            if (promised.length === 0 ||
                left.some((term) => term.from() === player && term.runs())) {
                return null;
            }
            const unpaid = (0, judge_1.judge)(game, make(...left), player, least, rate), put = goldFrom(other), limit = most(GoldTerm_1.default);
            if (unpaid.answer !== 'short') {
                return left;
            }
            const exact = Math.ceil(((_a = put === null || put === void 0 ? void 0 : put.amount()) !== null && _a !== void 0 ? _a : 0) + unpaid.by);
            return exact <= limit
                ? [
                    ...left.filter((term) => term !== put),
                    new GoldTerm_1.default(other, player, Math.min(roundedUp(exact), limit)),
                ]
                : null;
        },
        () => {
            var _a;
            const put = goldFrom(other), exact = Math.ceil(((_a = put === null || put === void 0 ? void 0 : put.amount()) !== null && _a !== void 0 ? _a : 0) + by), limit = most(GoldTerm_1.default);
            return exact <= limit
                ? [
                    ...without(put),
                    new GoldTerm_1.default(other, player, Math.min(roundedUp(exact), limit)),
                ]
                : null;
        },
        () => {
            const [cheapest] = (0, terms_1.choicesOf)(other, player, AdvanceTerm_1.default, game.rules)
                .filter((choice) => !terms.some((term) => term.isSameAs(choice)))
                .map((term) => [
                term,
                (0, worth_1.termWorth)(game, term, player, make(...terms, term)),
            ])
                .filter(([, worth]) => worth >= by)
                .sort(([, a], [, b]) => a - b);
            return cheapest === undefined ? null : [...terms, cheapest[0]];
        },
    ];
    for (const way of ways) {
        const tried = way(), offered = tried === null ? null : offer(tried);
        if (offered !== null) {
            return offered;
        }
    }
    if (!further) {
        return null;
    }
    const given = terms.filter((term) => term.from() === player && !term.isTreaty()), [each] = [new GoldEachTurnTerm_1.default(other, player, 1)].map((term) => (0, worth_1.termWorth)(game, term, player));
    // What is given each turn can be paid for each turn, though they hadn't thought of it.
    if (given.every((term) => term.runs()) &&
        !terms.some((term) => term instanceof GoldEachTurnTerm_1.default && term.from() === other) &&
        (0, worth_1.trustIn)(game, player, other) > 0 &&
        each > 0) {
        const amount = Math.ceil(by / each), paid = amount <= Math.floor(most(GoldEachTurnTerm_1.default) / 2)
            ? offer([...terms, new GoldEachTurnTerm_1.default(other, player, amount)])
            : null;
        if (paid !== null) {
            return paid;
        }
    }
    // All their gold alone isn't enough, nor any one advance: several things, with gold for what is left.
    const added = [];
    let short = by;
    while (added.length < exports.PUT_TOGETHER) {
        const left = [AdvanceTerm_1.default, MapsTerm_1.default]
            .flatMap((kind) => (0, terms_1.choicesOf)(other, player, kind, game.rules))
            .filter((choice) => ![...terms, ...added].some((term) => term.isSameAs(choice)))
            .map((term) => [
            term,
            (0, worth_1.termWorth)(game, term, player, make(...terms, ...added, term)),
        ])
            .filter(([, worth]) => worth > 0)
            .sort(([, a], [, b]) => a - b), next = (_a = left.find(([, worth]) => worth >= short)) !== null && _a !== void 0 ? _a : left[left.length - 1];
        if (next === undefined) {
            break;
        }
        added.push(next[0]);
        const now = [...terms, ...added], answer = (0, judge_1.judge)(game, make(...now), player, least, rate);
        if (answer.answer === 'agreed') {
            const enough = offer(now);
            if (enough !== null) {
                return enough;
            }
        }
        if (answer.answer !== 'short') {
            break;
        }
        short = answer.by;
        const put = goldFrom(other), exact = Math.ceil(((_b = put === null || put === void 0 ? void 0 : put.amount()) !== null && _b !== void 0 ? _b : 0) + short), limit = most(GoldTerm_1.default), topped = exact <= limit
            ? offer([
                ...now.filter((term) => term !== put),
                new GoldTerm_1.default(other, player, Math.min(roundedUp(exact), limit)),
            ])
            : null;
        if (topped !== null) {
            return topped;
        }
    }
    // Nothing they have is enough for all of it, so as much of it as can be: without one thing, then without more.
    if (given.length < 2) {
        const [term] = given, amount = term === undefined || term instanceof GoldTerm_1.default ? null : (0, amounts_1.amountOf)(term);
        for (let some = half(amount !== null && amount !== void 0 ? amount : 0); some > 0; some = half(some)) {
            const less = make(...without(term), (0, amounts_1.withAmount)(term, some)), found = (0, judge_1.judge)(game, less, player, least, rate).answer === 'agreed'
                ? offer(less.terms())
                : (0, exports.counterTo)(game, less, player, least, false, [], rate);
            if (found !== null) {
                return found;
            }
        }
        return null;
    }
    const dearest = given
        .map((term) => [term, (0, worth_1.termWorth)(game, term, player)])
        .sort(([, a], [, b]) => b - a)
        .map(([term]) => term), cheapest = dearest[dearest.length - 1], lookAt = (less, more = false) => (0, judge_1.judge)(game, less, player, least, rate).answer === 'agreed'
        ? offer(less.terms())
        : (0, exports.counterTo)(game, less, player, least, more, [], rate);
    // Looking at each of so many would take too long.
    if (dearest.length > LOOKED_AT) {
        const kept = Math.max(LOOKED_AT, half(dearest.length));
        return lookAt(make(...without(...dearest.slice(0, dearest.length - kept))), true);
    }
    for (const term of dearest) {
        const found = lookAt(make(...without(term)));
        if (found !== null) {
            return found;
        }
    }
    return ((_c = lookAt(make(...without(cheapest)), true)) !== null && _c !== void 0 ? _c : lookAt(make(...without(...dearest.filter((term) => term !== cheapest))), true));
};
exports.counterTo = counterTo;
exports.default = exports.counterTo;
//# sourceMappingURL=counter.js.map