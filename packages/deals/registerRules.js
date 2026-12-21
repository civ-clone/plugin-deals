"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.register = exports.MARGIN = exports.TRUST_LEFT = exports.TRUSTED = void 0;
// What they owe is paid before they look for another deal: its rule has to be there first.
require("@civ-clone/core-agreement/registerRules");
require("@civ-clone/base-agreement-ends-at-war/registerRules");
const CityGiven_1 = __importStar(require("./CityGiven"));
const CityTerm_1 = __importDefault(require("@civ-clone/base-deal-term-city/CityTerm"));
const Deal_1 = __importDefault(require("@civ-clone/core-deal/Deal"));
const DealMargin_1 = __importDefault(require("./Rules/DealMargin"));
const DealRefused_1 = __importDefault(require("./Rules/DealRefused"));
const Effect_1 = __importDefault(require("@civ-clone/core-rule/Effect"));
const Income_1 = __importDefault(require("@civ-clone/core-treasury/Rules/Income"));
const gold_1 = require("./gold");
const EachTurnTerm_1 = __importDefault(require("@civ-clone/base-deal-term-gold-each-turn/EachTurnTerm"));
const JointResearchTerm_1 = __importDefault(require("@civ-clone/base-deal-term-joint-research/JointResearchTerm"));
const GoldEachTurnTerm_1 = __importDefault(require("@civ-clone/base-deal-term-gold-each-turn/GoldEachTurnTerm"));
const GoldTerm_1 = __importDefault(require("@civ-clone/base-deal-term-gold/GoldTerm"));
const Low_1 = __importDefault(require("@civ-clone/core-rule/Priorities/Low"));
const TableDeal_1 = __importDefault(require("./TableDeal"));
const TermCarriedOut_1 = __importDefault(require("@civ-clone/core-deal/Rules/TermCarriedOut"));
const TermInRules_1 = __importDefault(require("@civ-clone/core-deal/Rules/TermInRules"));
const TurnStart_1 = __importDefault(require("@civ-clone/core-player/Rules/TurnStart"));
const TrustIn_1 = __importDefault(require("./Rules/TrustIn"));
const BrokenAgreement_1 = require("@civ-clone/core-agreement/BrokenAgreement");
const amounts_1 = require("./amounts");
const promises_1 = require("./promises");
const defaultGame_1 = require("@civ-clone/core-game/defaultGame");
const knows_1 = require("./knows");
const trade_1 = require("./trade");
const criteria_1 = require("@civ-clone/core-deal/criteria");
const worth_1 = require("./worth");
const agreed_1 = require("./agreed");
const asked_1 = __importDefault(require("./asked"));
const offered_1 = __importDefault(require("./offered"));
const values_1 = __importDefault(require("./values"));
/** What part of a promise over time a player expects to be kept by one who has broken none. */
exports.TRUSTED = 0.8;
/** What each agreement broken, with them or anyone else, leaves of that. */
exports.TRUST_LEFT = 0.5;
/** How much more than it gives a player wants, whoever it is dealing with. */
exports.MARGIN = 0.1;
// `deal` with the most of `term` that `keeps` holds for, or `undefined` if that's none of it.
const mostOf = (deal, term, keeps) => {
    let most = 0;
    // The more there is of it, the harder it is to keep.
    for (let over = (0, amounts_1.amountOf)(term); over - most > 1;) {
        const half = Math.floor((most + over) / 2), less = (0, amounts_1.withAmount)(term, half);
        if (keeps(new Deal_1.default(deal.by(), deal.other(), ...deal.terms().map((one) => (one === term ? less : one))))) {
            most = half;
        }
        else {
            over = half;
        }
    }
    return most > 0 ? (0, amounts_1.withAmount)(term, most) : undefined;
};
/** Deals between players in `game`: what their terms are worth, and what a computer player makes of one. */
const register = (game) => {
    game.classes.register(TableDeal_1.default, CityGiven_1.default);
    game.rules.register(...(0, values_1.default)(game), ...(0, asked_1.default)(game), ...(0, agreed_1.agreedRules)(game), ...(0, offered_1.default)(game), new TermInRules_1.default('deals:term/in-rules/gold-each-turn', (0, criteria_1.kindIs)(GoldEachTurnTerm_1.default), new Effect_1.default(() => true)), new TermInRules_1.default('deals:term/in-rules/joint-research', (0, criteria_1.kindIs)(JointResearchTerm_1.default), new Effect_1.default(() => true)), new TermInRules_1.default('deals:term/in-rules/city', (0, criteria_1.kindIs)(CityTerm_1.default), new Effect_1.default(() => true)), 
    // What agreements give and take, in what a treasury gains each turn.
    new Income_1.default('deals:treasury/income/agreements', new Effect_1.default((treasury) => (0, gold_1.agreementsIncome)(game, treasury))), 
    // So that one taken back isn't paid for again.
    new TermCarriedOut_1.default('deals:term/carried-out/city-given', (0, criteria_1.termIs)(CityTerm_1.default), new Effect_1.default((term) => {
        const given = game.extension(CityGiven_1.citiesGiven), city = term.city();
        if (!given.has(term.from(), city)) {
            given.register(new CityGiven_1.default(term.from(), city));
        }
    })), 
    // It can't say what a city is for to it, such as holding a pass or a harbour, so it never parts with one.
    new DealRefused_1.default('deals:refused/keeps-its-cities', new Effect_1.default((deal, player) => {
        const city = deal
            .terms(player)
            .find((term) => term instanceof CityTerm_1.default);
        return city === undefined
            ? null
            : { reason: 'keeps-its-cities', term: city };
    })), new TrustIn_1.default('deals:trust/broken-agreements', new Effect_1.default((player, other) => exports.TRUSTED *
        exports.TRUST_LEFT ** game.extension(BrokenAgreement_1.brokenAgreements).brokenBy(other).length)), new DealMargin_1.default('deals:margin/default', new Effect_1.default(() => exports.MARGIN)), 
    // Neither what it couldn't keep itself, on this deal or an earlier one, nor what it can see the other couldn't.
    new DealRefused_1.default('deals:refused/could-not-keep', new Effect_1.default((deal, player) => {
        const pays = (one) => [...deal.terms(one)]
            .reverse()
            .find((term) => term instanceof EachTurnTerm_1.default ||
            (one === player && term instanceof GoldTerm_1.default)), giver = [player, (0, worth_1.otherOn)(deal, player)].find((one) => pays(one) !== undefined &&
            !(0, promises_1.couldKeep)(game, deal, one, one === player));
        if (giver === undefined) {
            return null;
        }
        const term = pays(giver);
        return {
            // How much it has the gold for is only for someone with an embassy to hear.
            atMost: giver === player && !(0, knows_1.knowsOf)(game, (0, worth_1.otherOn)(deal, player), player)
                ? undefined
                : mostOf(deal, term, (less) => (0, promises_1.couldKeep)(game, less, giver, giver === player)),
            reason: 'could-not-keep',
            term,
        };
    })), 
    // After what it owes is paid (`core-agreement`), so a promise made now isn't owed until its next turn.
    new TurnStart_1.default('deals:player/turn-start/look-for-deals', new Low_1.default(), new Effect_1.default((player) => {
        (0, trade_1.lookForDeals)(game, player).catch((error) => console.error(error));
    })));
};
exports.register = register;
// The plugin loader imports each package for this side effect.
(0, exports.register)(defaultGame_1.defaultGame);
exports.default = exports.register;
//# sourceMappingURL=registerRules.js.map