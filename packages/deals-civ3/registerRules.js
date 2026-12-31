"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.register = exports.GIFT_FOR_ONE = exports.MARGIN_FOR_ATTITUDE = exports.LENGTH = void 0;
// Their rules are the ones this adds an audience to.
require("@civ-clone/civ3/diplomacy/registerRules");
require("@civ-clone/deals/registerRules");
const attitude_1 = require("@civ-clone/civ3/diplomacy/lib/attitude");
const standing_1 = require("@civ-clone/civ3/diplomacy/lib/standing");
const Accepted_1 = __importDefault(require("@civ-clone/core-diplomacy/Rules/Proposal/Accepted"));
const AgreementLength_1 = __importDefault(require("@civ-clone/core-agreement/Rules/AgreementLength"));
const Criterion_1 = __importDefault(require("@civ-clone/core-rule/Criterion"));
const Effect_1 = __importDefault(require("@civ-clone/core-rule/Effect"));
const JointResearchTerm_1 = __importDefault(require("@civ-clone/base-deal-term-joint-research/JointResearchTerm"));
const RuleIds_1 = require("@civ-clone/civ3/diplomacy/RuleIds");
const MapsTerm_1 = __importDefault(require("@civ-clone/base-deal-term-maps/MapsTerm"));
const Advances_1 = require("@civ-clone/civ3/science/Advances");
const TableDeal_1 = __importDefault(require("@civ-clone/deals/TableDeal"));
const TermAvailable_1 = __importDefault(require("@civ-clone/core-deal/Rules/TermAvailable"));
const TermInRules_1 = __importDefault(require("@civ-clone/core-deal/Rules/TermInRules"));
const defaultGame_1 = require("@civ-clone/core-game/defaultGame");
const registerRules_1 = require("@civ-clone/civ3/diplomacy/registerRules");
const isHuman_1 = __importDefault(require("@civ-clone/civ3/difficulty/isHuman"));
const criteria_1 = require("@civ-clone/core-deal/criteria");
const leaders_1 = __importDefault(require("@civ-clone/deals/leaders"));
const stance_1 = require("@civ-clone/civ3/diplomacy/lib/stance");
const withdraw_1 = require("@civ-clone/civ3/diplomacy/lib/withdraw");
const worth_1 = require("@civ-clone/deals/worth");
const PREFIX = 'deals-civ3';
/** For how many turns anything given each turn runs. */
exports.LENGTH = 20;
/** How much more than it gives a leader wants, for how it feels about whoever it deals with, as a part of it. */
exports.MARGIN_FOR_ATTITUDE = {
    gracious: 0,
    polite: 0,
    cautious: 0.05,
    annoyed: 0.15,
    furious: 0.4,
};
/** Of how much more than it gave a leader has been given, in gold, it takes 1 off what it holds against the giver. */
exports.GIFT_FOR_ONE = 10;
/**
 * Deals under Civilization III's rules: a person may talk to any leader they've met, embassy or not, and what a leader
 *  wants for a deal goes by how it feels about them.
 */
const register = (game) => {
    const dependencies = (0, registerRules_1.dependenciesOf)(game), knows = (player, AdvanceType) => {
        var _a, _b;
        return (_b = (_a = game.playerResearch.getBy('player', player)[0]) === null || _a === void 0 ? void 0 : _a.completed(AdvanceType)) !== null && _b !== void 0 ? _b : false;
    };
    (0, leaders_1.default)(game, {
        dependencies,
        prefix: PREFIX,
        meetingStepRule: RuleIds_1.MEETING_STEP_RULE,
        atPeace: (player, other) => (0, standing_1.atPeace)(dependencies, player, other),
        atWar: (player, other) => (0, standing_1.atWar)(dependencies, player, other),
        haveMet: (player, other) => (0, standing_1.haveMet)(dependencies, player, other),
        isHuman: (player) => (0, isHuman_1.default)(player, game.clients),
        margin: (player, other) => exports.MARGIN_FOR_ATTITUDE[(0, attitude_1.attitudeLevel)((0, attitude_1.attitudeOf)(game, player, other))],
        mayAsk: () => true,
        stance: (computer, person) => (0, stance_1.stance)(dependencies, computer, person),
        withdrawOnPeace: (computer, person) => (0, withdraw_1.withdrawOnPeace)(dependencies, computer, person),
    });
    game.rules.register(new AgreementLength_1.default(`${PREFIX}:agreement/length`, new Effect_1.default(() => exports.LENGTH)), 
    // Everybody researches alone.
    new TermInRules_1.default(`${PREFIX}:term/in-rules/no-joint-research`, (0, criteria_1.kindIs)(JointResearchTerm_1.default), new Effect_1.default(() => false)), 
    // Maps are traded once either of the two can sail the oceans.
    new TermAvailable_1.default(`${PREFIX}:term/available/maps`, (0, criteria_1.termIs)(MapsTerm_1.default), new Effect_1.default((term) => [term.from(), term.to()].some((player) => knows(player, Advances_1.Navigation)))), 
    // It thinks the better of whoever gives it more than they get, for a while.
    new Accepted_1.default(`${PREFIX}:proposal/accepted/gifts-remembered`, new Criterion_1.default((proposal) => proposal instanceof TableDeal_1.default &&
        !(0, isHuman_1.default)(proposal.negotiation().players()[0], game.clients) !==
            !(0, isHuman_1.default)(proposal.negotiation().players()[1], game.clients)), new Effect_1.default((proposal) => {
        var _a, _b, _c;
        const deal = (_c = (_b = (_a = proposal).settled) === null || _b === void 0 ? void 0 : _b.call(_a)) !== null && _c !== void 0 ? _c : proposal.deal(), [person, computer] = [...proposal.negotiation().players()].sort((player) => ((0, isHuman_1.default)(player, game.clients) ? -1 : 1)), { gains, losses } = (0, worth_1.worthOf)(game, deal, computer);
        (0, attitude_1.remember)(game, computer, person, 'gifts', -Math.floor(Math.max(0, gains - losses) / exports.GIFT_FOR_ONE));
    })));
};
exports.register = register;
// The plugin loader imports each package for this side effect.
(0, exports.register)(defaultGame_1.defaultGame);
exports.default = exports.register;
//# sourceMappingURL=registerRules.js.map