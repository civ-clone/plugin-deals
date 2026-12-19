"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.priced = void 0;
const talks_1 = require("@civ-clone/civ2-diplomacy/lib/talks");
const Proposals_1 = require("@civ-clone/library-diplomacy/Proposals");
const AdvanceTerm_1 = __importDefault(require("@civ-clone/base-deal-term-advance/AdvanceTerm"));
const AllianceTerm_1 = __importDefault(require("@civ-clone/base-deal-term-alliance/AllianceTerm"));
const CeasefireTerm_1 = __importDefault(require("@civ-clone/base-deal-term-ceasefire/CeasefireTerm"));
const DemandTribute_1 = __importDefault(require("@civ-clone/library-diplomacy/Proposals/DemandTribute"));
const MapsTerm_1 = __importDefault(require("@civ-clone/base-deal-term-maps/MapsTerm"));
const PeaceTerm_1 = __importDefault(require("@civ-clone/base-deal-term-peace/PeaceTerm"));
const UnitTerm_1 = __importDefault(require("@civ-clone/base-deal-term-unit/UnitTerm"));
const WarTerm_1 = __importDefault(require("@civ-clone/base-deal-term-war/WarTerm"));
const WithdrawalTerm_1 = __importDefault(require("@civ-clone/base-deal-term-withdrawal/WithdrawalTerm"));
const proposals_1 = require("@civ-clone/civ2-diplomacy/lib/proposals");
const table_1 = require("@civ-clone/deals/table");
const worth_1 = require("@civ-clone/deals/worth");
const NO = { answer: 'no' }, FREE = { answer: 'yes', gold: 0, against: null };
/**
 * Prices a computer player's side of a deal by asking Civilization II's talks for their answer to the same thing put
 *  on its own from the menu, so that the table is never a way round them. What the talks would ask for first, as the
 *  price of saying yes, is what it costs here.
 */
const priced = (game, talks) => {
    const put = (0, proposals_1.proposals)(game.rules), 
    // A proposal of each kind for each point in a meeting: the talks keep their answer to it, with any chance drawn.
    asked = new WeakMap(), priceOf = (meeting, answer) => {
        var _a;
        if (!answer.accept) {
            return NO;
        }
        const { computer } = meeting.sides, asks = answer.asks.map((ask) => ask()), costs = asks
            .filter((ask) => ask instanceof DemandTribute_1.default)
            .map((ask) => (0, worth_1.worthOf)(game, ask.deal(), computer).gains), 
        // A war it asks for that it would call it all off without.
        war = asks.find((ask, index) => ask instanceof Proposals_1.JoinWar && answer.off(index) !== null);
        return {
            answer: 'yes',
            // It asks for an advance first, then gold if it can't have that: either will do.
            gold: costs.length === 0 ? 0 : Math.min(...costs),
            against: (_a = war === null || war === void 0 ? void 0 : war.against()) !== null && _a !== void 0 ? _a : null,
        };
    }, ask = (negotiation, meeting, about, make) => {
        var _a;
        const said = negotiation.interactions().length;
        if (((_a = asked.get(negotiation)) === null || _a === void 0 ? void 0 : _a.said) !== said) {
            asked.set(negotiation, { said, prices: new Map() });
        }
        const { prices } = asked.get(negotiation);
        if (!prices.has(about)) {
            prices.set(about, priceOf(meeting, talks.answerTo(negotiation, meeting, make(meeting.sides.person))));
        }
        return prices.get(about);
    };
    /** The computer player's price for `term`, or `null` for one that the talks have no answer of their own to. */
    return (negotiation, term) => {
        const meeting = (0, talks_1.meetingOf)(negotiation);
        if (meeting === null) {
            return null;
        }
        const { computer } = meeting.sides, raised = (0, table_1.raisedIn)(negotiation, computer);
        // It proposed this treaty itself.
        if (term.isTreaty() &&
            (raised === null || raised === void 0 ? void 0 : raised.deal().terms().some((one) => one.constructor === term.constructor))) {
            return FREE;
        }
        if (term instanceof PeaceTerm_1.default) {
            return ask(negotiation, meeting, Proposals_1.OfferPeace.name, (person) => put.peace(person, negotiation));
        }
        if (term instanceof AllianceTerm_1.default) {
            return ask(negotiation, meeting, Proposals_1.ProposeAlliance.name, (person) => put.alliance(person, negotiation));
        }
        // Nobody but a computer player raises a ceasefire.
        if (term instanceof CeasefireTerm_1.default) {
            return NO;
        }
        // It takes no unit it wouldn't take as a gift.
        if (term instanceof UnitTerm_1.default && term.to() === computer) {
            return ask(negotiation, meeting, term.unit().id(), (person) => put.gift(term.unit(), person, negotiation));
        }
        if (term.from() !== computer) {
            return null;
        }
        // Its talks trade no advance at all with some.
        if (term instanceof AdvanceTerm_1.default) {
            return talks.exchange(meeting, 0, false, meeting.patienceBefore).kind ===
                'refuse'
                ? NO
                : null;
        }
        if (term instanceof WarTerm_1.default) {
            return ask(negotiation, meeting, term.against(), (person) => put.war(term.against(), person, negotiation));
        }
        if (term instanceof WithdrawalTerm_1.default) {
            return ask(negotiation, meeting, Proposals_1.DemandWithdrawal.name, (person) => put.withdrawal(person, negotiation));
        }
        if (term instanceof MapsTerm_1.default) {
            return ask(negotiation, meeting, Proposals_1.ShareMaps.name, (person) => put.shareMaps(person, negotiation));
        }
        return null;
    };
};
exports.priced = priced;
exports.default = exports.priced;
//# sourceMappingURL=price.js.map