"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TermAsked = void 0;
const Rule_1 = __importDefault(require("@civ-clone/core-rule/Rule"));
/**
 * What `to` may ask `from` for of one kind of term. What `to` sees of it, they're told, so anything it would give away that
 *  they shouldn't know, such as how much gold `from` has, is left out: it may then turn out not to be theirs to give. A
 *  kind that no rule answers for can't be asked for.
 */
class TermAsked extends Rule_1.default {
}
exports.TermAsked = TermAsked;
exports.default = TermAsked;
//# sourceMappingURL=TermAsked.js.map