"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.replyWith = exports.blankIn = void 0;
const settle_1 = require("@civ-clone/core-deal/settle");
const Accept_1 = __importDefault(require("@civ-clone/core-diplomacy/Proposal/Accept"));
const ProposeDeal_1 = __importDefault(require("@civ-clone/core-diplomacy/Negotiation/ProposeDeal"));
const TableDeal_1 = __importDefault(require("./TableDeal"));
const same_1 = require("./same");
const dealOf = (step) => {
    const proposal = step instanceof Accept_1.default ? step.proposal() : step;
    return proposal instanceof ProposeDeal_1.default ? proposal.deal() : null;
};
/** The blank deal among a person's `steps`, if they may put one. */
const blankIn = (steps) => {
    var _a;
    return (_a = steps.find((step) => step instanceof TableDeal_1.default && step.deal() === null)) !== null && _a !== void 0 ? _a : null;
};
exports.blankIn = blankIn;
/**
 * The step a person takes by putting `deal`, out of those they are offered, or why they can't. One that comes to the
 *  same as a step the rule set offers is that step, so its own talks answer it: agreeing to what the other put, or a
 *  proposal from its menu. Any other goes on the blank one.
 */
const replyWith = (deal, steps, ruleRegistry) => {
    const same = steps.find((step) => {
        const other = dealOf(step);
        return other !== null && (0, same_1.sameDeal)(deal, other);
    });
    if (same !== undefined) {
        return same;
    }
    const blank = (0, exports.blankIn)(steps);
    if (blank === null) {
        throw new TypeError('There is no deal to put at this point.');
    }
    const failure = (0, settle_1.checkDeal)(deal, ruleRegistry, blank);
    if (failure !== null) {
        return failure;
    }
    blank.put(deal);
    return blank;
};
exports.replyWith = replyWith;
//# sourceMappingURL=reply.js.map