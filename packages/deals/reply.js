"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.replyWith = exports.sameIn = exports.ownFailure = exports.blankIn = void 0;
const settle_1 = require("@civ-clone/core-deal/settle");
const Accept_1 = __importDefault(require("@civ-clone/core-diplomacy/Proposal/Accept"));
const Deal_1 = __importDefault(require("@civ-clone/core-deal/Deal"));
const ProposeDeal_1 = __importDefault(require("@civ-clone/core-diplomacy/Negotiation/ProposeDeal"));
const TableDeal_1 = __importDefault(require("./TableDeal"));
const same_1 = require("./same");
const dealOf = (step) => {
    const proposal = step instanceof Accept_1.default ? step.proposal() : step;
    return proposal instanceof ProposeDeal_1.default ? proposal.deal() : null;
};
/** The blank deal among a person's `steps`, if they may put one: what is on it can change until it is said. */
const blankIn = (steps) => {
    var _a;
    return (_a = steps.find((step) => step instanceof TableDeal_1.default &&
        !step.negotiation().interactions().includes(step))) !== null && _a !== void 0 ? _a : null;
};
exports.blankIn = blankIn;
/**
 * Why a person couldn't put `deal` on `blank`, or `null` if they could. Only what is wrong on their own side is said. What
 *  the other player can't give, or hasn't got, is put to them like any other deal, and they refuse it as they would one
 *  they didn't like: an answer here would tell the person what they have. The person is told which of their own advances
 *  the other already knows, as the choices themselves do.
 */
const ownFailure = (deal, blank, ruleRegistry) => {
    const failure = (0, settle_1.checkDeal)(deal, ruleRegistry, blank), isOwn = ({ reason, term }) => (term === null || term === void 0 ? void 0 : term.from()) === deal.by() || ['repeated', 'treaty'].includes(reason), 
    // What is wrong with the other's side could hide something wrong with theirs, and whether it did would tell them of
    //  it. So anything else is looked for on their own side alone, where it's the same whatever the other has. The treaty
    //  stays, as what they give may need it.
    own = failure === null || isOwn(failure)
        ? failure
        : (0, settle_1.checkDeal)(new Deal_1.default(deal.by(), deal.other(), ...deal
            .terms()
            .filter((term) => term.isTreaty() || term.from() === deal.by())), ruleRegistry, blank);
    return own !== null && (own.term === null || isOwn(own)) ? own : null;
};
exports.ownFailure = ownFailure;
/** The step out of `steps` that the rule set itself offers and that comes to the same as `deal`, or `null`. */
const sameIn = (deal, steps) => {
    var _a;
    return (_a = steps.find((step) => {
        var _a, _b;
        const other = dealOf(step);
        return (other !== null &&
            ((_b = (_a = step).manner) === null || _b === void 0 ? void 0 : _b.call(_a)) !== 'demand' &&
            (0, same_1.sameDeal)(deal, other));
    })) !== null && _a !== void 0 ? _a : null;
};
exports.sameIn = sameIn;
/**
 * The step a person takes by putting `deal`, out of those they are offered, or why they can't. One that comes to the
 *  same as a step the rule set offers is that step, so its own talks answer it: agreeing to what the other put, or a
 *  proposal from its menu. Any other goes on the blank one.
 *
 * Asking for something is never the rule set's demand for it, which is a threat: that is only made by its own step.
 */
const replyWith = (deal, steps, ruleRegistry) => {
    const same = (0, exports.sameIn)(deal, steps);
    if (same !== null) {
        return same;
    }
    const blank = (0, exports.blankIn)(steps);
    if (blank === null) {
        throw new TypeError('There is no deal to put at this point.');
    }
    const failure = (0, exports.ownFailure)(deal, blank, ruleRegistry);
    if (failure !== null) {
        return failure;
    }
    // With nothing given for it, it's a request.
    blank.put(deal, deal.terms(deal.by()).length === 0 ? 'request' : 'offer');
    return blank;
};
exports.replyWith = replyWith;
//# sourceMappingURL=reply.js.map