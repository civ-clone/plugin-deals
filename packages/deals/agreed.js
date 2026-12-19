"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.agreedRules = exports.breakOffById = exports.agreedBy = exports.agreedFor = exports.BreakOffAgreement = void 0;
const rows_1 = require("./rows");
const Action_1 = __importDefault(require("@civ-clone/core-player/Rules/Action"));
const Agreement_1 = require("@civ-clone/core-agreement/Agreement");
const EachTurnTerm_1 = __importDefault(require("@civ-clone/base-deal-term-gold-each-turn/EachTurnTerm"));
const Effect_1 = __importDefault(require("@civ-clone/core-rule/Effect"));
const GoldEachTurnTerm_1 = __importDefault(require("@civ-clone/base-deal-term-gold-each-turn/GoldEachTurnTerm"));
const PlayerAction_1 = __importDefault(require("@civ-clone/core-player/PlayerAction"));
const agreeing_1 = require("@civ-clone/core-agreement/agreeing");
/**
 * A player's agreements can be broken off, offered as one action for all of them: which, whoever takes it says. Not
 *  mandatory, so computer players, who keep theirs, are never offered it.
 */
class BreakOffAgreement extends PlayerAction_1.default {
    constructor(player) {
        super(player, null);
    }
}
exports.BreakOffAgreement = BreakOffAgreement;
// What is put into joint research is gone, for both: nobody is paid it.
const goldIn = (terms, player) => terms.reduce((total, term) => !(term instanceof EachTurnTerm_1.default)
    ? total
    : term.from() === player
        ? total - term.amount()
        : term instanceof GoldEachTurnTerm_1.default
            ? total + term.amount()
            : total, 0);
/** What `player` is told of `agreement`, which is theirs: what is still given, or `terms` of it. */
const agreedFor = (agreement, player, terms = agreement.running()) => {
    const other = agreement.players().find((one) => one !== player);
    return {
        id: agreement.id(),
        gold: goldIn(terms, player),
        with: other.civilization().constructor.name,
        rows: (0, rows_1.rowsOfTerms)(terms, player).map((row) => ({
            ...row,
            left: agreement.left(row.from === 'other' ? other : player),
        })),
    };
};
exports.agreedFor = agreedFor;
/** `player`'s agreements still running, oldest first. */
const agreedBy = (game, player) => game
    .extension(Agreement_1.agreements)
    .getByPlayer(player)
    .map((agreement) => (0, exports.agreedFor)(agreement, player));
exports.agreedBy = agreedBy;
/** `player` breaks off their agreement with this `id`. Whether they had one. */
const breakOffById = (game, player, id) => {
    const agreement = game
        .extension(Agreement_1.agreements)
        .getByPlayer(player)
        .find((one) => one.id() === id);
    if (agreement === undefined) {
        return false;
    }
    (0, agreeing_1.breakOff)(game, agreement, player);
    return true;
};
exports.breakOffById = breakOffById;
/** The action that breaks one of a player's agreements off, for as long as they have any. */
const agreedRules = (game) => [
    new Action_1.default('deals:player/action/break-off-agreement', new Effect_1.default((player) => game.extension(Agreement_1.agreements).getByPlayer(player).length > 0
        ? [new BreakOffAgreement(player)]
        : [])),
];
exports.agreedRules = agreedRules;
exports.default = exports.agreedBy;
//# sourceMappingURL=agreed.js.map