"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.withAmount = exports.amountOf = exports.aboutOf = void 0;
/** What `term` is about, by key: all it has but its players and how much of it there is. */
const aboutOf = (term) => term
    .keys()
    .filter((key) => !['amount', 'from', 'id', 'to'].includes(String(key)))
    .map((key) => [String(key), term[key]()]);
exports.aboutOf = aboutOf;
/** How much of it `term` is for, or `null` where it isn't an amount of anything. */
const amountOf = (term) => { var _a, _b, _c; return (_c = (_b = (_a = term).amount) === null || _b === void 0 ? void 0 : _b.call(_a)) !== null && _c !== void 0 ? _c : null; };
exports.amountOf = amountOf;
/** `term`, but for `amount`. Every kind that is for an amount is made with it last, after what it is about. */
const withAmount = (term, amount) => new term.constructor(term.from(), term.to(), ...(0, exports.aboutOf)(term).map(([, value]) => value), amount);
exports.withAmount = withAmount;
//# sourceMappingURL=amounts.js.map