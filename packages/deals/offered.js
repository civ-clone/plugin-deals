"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.offeredRules = void 0;
const AdvanceTerm_1 = __importDefault(require("@civ-clone/base-deal-term-advance/AdvanceTerm"));
const CityTerm_1 = __importDefault(require("@civ-clone/base-deal-term-city/CityTerm"));
const Criterion_1 = __importDefault(require("@civ-clone/core-rule/Criterion"));
const Effect_1 = __importDefault(require("@civ-clone/core-rule/Effect"));
const GoldEachTurnTerm_1 = __importDefault(require("@civ-clone/base-deal-term-gold-each-turn/GoldEachTurnTerm"));
const GoldTerm_1 = __importDefault(require("@civ-clone/base-deal-term-gold/GoldTerm"));
const JointResearchTerm_1 = __importDefault(require("@civ-clone/base-deal-term-joint-research/JointResearchTerm"));
const MapsTerm_1 = __importDefault(require("@civ-clone/base-deal-term-maps/MapsTerm"));
const TerritoryMapTerm_1 = __importDefault(require("@civ-clone/base-deal-term-maps/TerritoryMapTerm"));
const TermOffered_1 = __importDefault(require("@civ-clone/base-diplomacy/Rules/TermOffered"));
const UnitTerm_1 = __importDefault(require("@civ-clone/base-deal-term-unit/UnitTerm"));
const embassy_1 = require("@civ-clone/base-diplomacy/lib/embassy");
// What can change hands between two players outside a meeting. What is only said in a rule set's own talks, such as a
//  call to war or to withdraw, is left out: two people can say that, and then do it.
const kinds = [
    AdvanceTerm_1.default,
    CityTerm_1.default,
    GoldEachTurnTerm_1.default,
    GoldTerm_1.default,
    JointResearchTerm_1.default,
    MapsTerm_1.default,
    TerritoryMapTerm_1.default,
    UnitTerm_1.default,
];
// With others aboard, whose ship it would still be.
const isLaden = (term) => {
    var _a, _b;
    return term instanceof UnitTerm_1.default &&
        ((_b = (_a = term.unit()).hasCargo) === null || _b === void 0 ? void 0 : _b.call(_a)) === true;
};
/**
 * What one person may offer another, beside the peace their rule set has. Whether it can be given is the term's own rules'
 *  to say, as on the table, and a package with a kind of its own adds a rule for it.
 */
const offeredRules = (game) => [
    new TermOffered_1.default('deals:term/offered/traded', new Criterion_1.default((term) => kinds.some((kind) => term instanceof kind)), new Effect_1.default((term) => !isLaden(term))),
    // The most that can be put into it is the cheaper of the two's next advances, so trying amounts would tell whoever sends
    //  it what the other's costs. With an embassy they may know what the other has.
    new TermOffered_1.default('deals:term/offered/joint-research', new Criterion_1.default((term) => term instanceof JointResearchTerm_1.default), new Effect_1.default((term, deal, offer) => (0, embassy_1.hasEmbassy)({ interactionRegistry: game.interactions, ruleRegistry: game.rules }, offer.by(), offer.to()))),
];
exports.offeredRules = offeredRules;
exports.default = exports.offeredRules;
//# sourceMappingURL=offered.js.map