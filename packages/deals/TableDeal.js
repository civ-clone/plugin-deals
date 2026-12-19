"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TableDeal = void 0;
const ProposeDeal_1 = __importDefault(require("@civ-clone/core-diplomacy/Negotiation/ProposeDeal"));
/**
 * A deal put together on the table. One is offered to a person as a step of their meeting before they have put anything
 *  on it, so it starts with no deal, and is given theirs with `put` as they propose it.
 */
class TableDeal extends ProposeDeal_1.default {
    constructor(by, negotiation, options = {}, ruleRegistry) {
        var _a;
        super((_a = options.deal) !== null && _a !== void 0 ? _a : null, by, negotiation, options, ruleRegistry);
        this._put = null;
        this._putManner = null;
    }
    deal() {
        var _a;
        return (_a = this._put) !== null && _a !== void 0 ? _a : super.deal();
    }
    manner() {
        var _a;
        return (_a = this._putManner) !== null && _a !== void 0 ? _a : super.manner();
    }
    /** Puts `deal` on it, until it is said: after that it can't be changed. */
    put(deal, manner = 'offer') {
        if (this.negotiation().interactions().includes(this)) {
            throw new TypeError('A deal can’t be changed once it has been put.');
        }
        if (deal.by() !== this.by() || !this.isBetween(...deal.players())) {
            throw new TypeError('A player puts a deal of their own, with the player they are meeting.');
        }
        this._put = deal;
        this._putManner = manner;
    }
}
exports.TableDeal = TableDeal;
exports.default = TableDeal;
//# sourceMappingURL=TableDeal.js.map