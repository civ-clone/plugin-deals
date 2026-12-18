"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sameDeal = exports.sameTerm = void 0;
const OpenTerm_1 = __importDefault(require("@civ-clone/core-deal/OpenTerm"));
const amountOf = (term) => { var _a, _b; return (_b = (_a = term).amount) === null || _b === void 0 ? void 0 : _b.call(_a); };
/** Whether two terms give exactly the same: the same thing, as much of it, and left as open. */
const sameTerm = (term, other) => {
    if (term instanceof OpenTerm_1.default || other instanceof OpenTerm_1.default) {
        return (term instanceof OpenTerm_1.default &&
            other instanceof OpenTerm_1.default &&
            term.from() === other.from() &&
            term.filledBy() === other.filledBy() &&
            term.kinds().length === other.kinds().length &&
            term.kinds().every((kind) => other.kinds().includes(kind)));
    }
    return term.isSameAs(other) && amountOf(term) === amountOf(other);
};
exports.sameTerm = sameTerm;
/** Whether two deals come to the same, whoever put each. */
const sameDeal = (deal, other) => {
    const terms = deal.terms(), others = other.terms();
    return (terms.length === others.length &&
        terms.every((term) => others.some((one) => (0, exports.sameTerm)(term, one))));
};
exports.sameDeal = sameDeal;
//# sourceMappingURL=same.js.map