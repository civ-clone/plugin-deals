"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TermBreaks = void 0;
const Rule_1 = __importDefault(require("@civ-clone/core-rule/Rule"));
/**
 * Whom `player` would break an agreement with by agreeing to `term`, such as an ally in a war it makes peace in. The table
 *  tells them so before they put it, or accept it. Nothing else comes of it here: ending the agreement is its own rules' to do.
 */
class TermBreaks extends Rule_1.default {
}
exports.TermBreaks = TermBreaks;
exports.default = TermBreaks;
//# sourceMappingURL=TermBreaks.js.map