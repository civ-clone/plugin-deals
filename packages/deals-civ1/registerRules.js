"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.register = exports.MARGIN_FOR_MOOD = exports.PATIENCE = void 0;
// Their rules are the ones this adds an audience to.
require("@civ-clone/civ1-diplomacy/registerRules");
require("@civ-clone/deals/registerRules");
const standing_1 = require("@civ-clone/civ1-diplomacy/lib/standing");
const personMeeting_1 = require("@civ-clone/base-diplomacy/lib/personMeeting");
const criteria_1 = require("@civ-clone/core-deal/criteria");
const personLed_1 = require("@civ-clone/base-diplomacy/lib/personLed");
const Accept_1 = __importDefault(require("@civ-clone/core-diplomacy/Proposal/Accept"));
const Accepted_1 = __importDefault(require("@civ-clone/core-diplomacy/Rules/Proposal/Accepted"));
const AgreementEnds_1 = __importDefault(require("@civ-clone/core-agreement/Rules/AgreementEnds"));
const Criterion_1 = __importDefault(require("@civ-clone/core-rule/Criterion"));
const DealMargin_1 = __importDefault(require("@civ-clone/deals/Rules/DealMargin"));
const DealRefused_1 = __importDefault(require("@civ-clone/deals/Rules/DealRefused"));
const DealValid_1 = __importDefault(require("@civ-clone/core-deal/Rules/DealValid"));
const Effect_1 = __importDefault(require("@civ-clone/core-rule/Effect"));
const EndTreatyTerm_1 = __importDefault(require("@civ-clone/base-deal-term-end-treaty/EndTreatyTerm"));
const Expired_1 = __importDefault(require("@civ-clone/core-diplomacy/Rules/Declaration/Expired"));
const Interaction_1 = __importDefault(require("@civ-clone/core-diplomacy/Rules/Negotiation/Interaction"));
const OpenedTalks_1 = __importDefault(require("@civ-clone/base-diplomacy/OpenedTalks"));
const Initiate_1 = __importDefault(require("@civ-clone/core-diplomacy/Negotiation/Initiate"));
const MapsTerm_1 = __importDefault(require("@civ-clone/base-deal-term-maps/MapsTerm"));
const MayOpenTalks_1 = __importDefault(require("@civ-clone/base-diplomacy/Rules/MayOpenTalks"));
const MayTrade_1 = __importDefault(require("@civ-clone/deals/Rules/MayTrade"));
const Peace_1 = __importDefault(require("@civ-clone/base-diplomacy-declaration-peace/Peace"));
const PeaceTerm_1 = __importDefault(require("@civ-clone/base-deal-term-peace/PeaceTerm"));
const Resolution_1 = __importDefault(require("@civ-clone/core-diplomacy/Proposal/Resolution"));
const Step_1 = __importDefault(require("@civ-clone/core-diplomacy/Rules/Negotiation/Step"));
const TableDeal_1 = __importDefault(require("@civ-clone/deals/TableDeal"));
const TermAvailable_1 = __importDefault(require("@civ-clone/core-deal/Rules/TermAvailable"));
const TermInRules_1 = __importDefault(require("@civ-clone/core-deal/Rules/TermInRules"));
const TermValue_1 = __importDefault(require("@civ-clone/core-deal/Rules/TermValue"));
const Terminate_1 = __importDefault(require("@civ-clone/core-diplomacy/Negotiation/Terminate"));
const TurnStart_1 = __importDefault(require("@civ-clone/core-player/Rules/TurnStart"));
const defaultGame_1 = require("@civ-clone/core-game/defaultGame");
const registerRules_1 = require("@civ-clone/civ1-diplomacy/registerRules");
const endAtWar_1 = __importDefault(require("@civ-clone/base-agreement-ends-at-war/endAtWar"));
const embassy_1 = require("@civ-clone/base-diplomacy/lib/embassy");
const holds_1 = require("@civ-clone/library-diplomacy/lib/holds");
const isBarbarian_1 = __importDefault(require("@civ-clone/base-civilization-barbarian/isBarbarian"));
const isHuman_1 = __importDefault(require("@civ-clone/civ1-difficulty/isHuman"));
const patience_1 = require("@civ-clone/base-diplomacy/lib/patience");
const registerRules_2 = require("@civ-clone/base-deal-term-maps/registerRules");
const table_1 = require("@civ-clone/deals/table");
const stance_1 = require("@civ-clone/civ1-diplomacy/lib/stance");
const withdraw_1 = require("@civ-clone/civ1-diplomacy/lib/withdraw");
const PREFIX = 'deals-civ1', STEP = `${PREFIX}:negotiation/step/audience`;
/** How many deals a leader hears from a person before it has had enough of them. It gets over one of them each turn. */
exports.PATIENCE = 4;
/** How much more an aggressive leader wants for what it gives, as a part of it. */
exports.MARGIN_FOR_MOOD = 0.1;
/**
 * Deals under Civilization's rules, in which only computer players open talks: a person with an embassy may ask a leader
 *  for an audience, in which the table is all there is. Leaders still come to them as they always have.
 */
const register = (game) => {
    const dependencies = (0, registerRules_1.dependenciesOf)(game), { rules } = game, human = (player) => (0, isHuman_1.default)(player, game.clients), isAudience = (negotiation) => negotiation instanceof OpenedTalks_1.default, patienceOf = (computer, person) => (0, patience_1.patience)(dependencies, computer, person), isPatient = (negotiation) => {
        const { computer, person } = (0, personLed_1.sides)(negotiation);
        return patienceOf(computer, person).spent() < exports.PATIENCE;
    }, grudge = (player, other) => (0, holds_1.hasVendetta)(player, other, game.interactions), atWarWith = (player, other) => (0, standing_1.atWar)(dependencies, player, other);
    // The audience a deal is being judged in: peace is only worth something in one.
    let held = null;
    const stances = new WeakMap(), 
    // How the leader would come to a meeting of its own, as the audience began: without the chance in it, and without
    //  its government falling, as neither is the person's to bring about by asking.
    stanceOf = (negotiation) => {
        const known = stances.get(negotiation);
        if (known !== undefined) {
            return known;
        }
        const { computer, person } = (0, personLed_1.sides)(negotiation), worked = (0, stance_1.stance)(dependencies, computer, person);
        stances.set(negotiation, worked);
        return worked;
    }, heldWith = (player) => held !== null && (0, personLed_1.sides)(held).computer === player ? held : null, 
    // Where the person may put a deal, or leave.
    isOpen = (negotiation) => {
        const last = negotiation.lastInteraction();
        return (isAudience(negotiation) &&
            last instanceof Resolution_1.default &&
            (last.proposal() instanceof TableDeal_1.default ||
                (last instanceof Accept_1.default && last.proposal() instanceof Initiate_1.default)));
    }, steps = [
        ...(0, personMeeting_1.audience)(dependencies, {
            isHuman: human,
            answer: (proposal, negotiation) => isPatient(negotiation),
        }).map(([applies, next]) => [
            (negotiation) => isAudience(negotiation) && applies(negotiation),
            next,
        ]),
        ...[true, false].map((patient) => [
            (negotiation) => isOpen(negotiation) && isPatient(negotiation) === patient,
            (negotiation) => {
                const { computer, person } = (0, personLed_1.sides)(negotiation);
                return new Terminate_1.default(patient ? person : computer, negotiation, rules);
            },
        ]),
    ];
    if (rules.getById('base-deal-term-maps:valid') === null) {
        (0, registerRules_2.register)(game);
    }
    rules.register(new MayOpenTalks_1.default(`${PREFIX}:may-open-talks/embassy`, new Effect_1.default((player, other) => player !== other &&
        human(player) &&
        !human(other) &&
        !(0, isBarbarian_1.default)(other) &&
        (0, embassy_1.hasEmbassy)(dependencies, player, other))), ...steps.map(([applies, next], index) => new Step_1.default(`${STEP}/${index}`, new Criterion_1.default((negotiation) => applies(negotiation)), new Effect_1.default((negotiation) => next(negotiation)))), new Interaction_1.default(`${PREFIX}:negotiation/interaction/spend-patience`, new Criterion_1.default((interaction, negotiation) => isAudience(negotiation) &&
        interaction instanceof TableDeal_1.default &&
        interaction.by() === (0, personLed_1.sides)(negotiation).person), new Effect_1.default((interaction, negotiation) => {
        const { computer, person } = (0, personLed_1.sides)(negotiation);
        patienceOf(computer, person).spend(1);
    })), new TurnStart_1.default(`${PREFIX}:player/turn-start/patience`, new Criterion_1.default((player) => !human(player)), new Effect_1.default((player) => game.players
        .entries()
        .filter((other) => other !== player && patienceOf(player, other).spent() > 0)
        .forEach((other) => {
        patienceOf(player, other).spend(-1);
    }))), 
    // Its leaders never show their maps, which is no reason they shouldn't sell them.
    new TermInRules_1.default(`${PREFIX}:term/in-rules/maps`, (0, criteria_1.kindIs)(MapsTerm_1.default), new Effect_1.default(() => true)), new TermAvailable_1.default(`${PREFIX}:term/available/peace`, (0, criteria_1.termIs)(PeaceTerm_1.default), new Criterion_1.default((term, deal, putAs) => putAs instanceof TableDeal_1.default), new Effect_1.default((term) => !(0, standing_1.atPeace)(dependencies, term.from(), term.to()))), 
    // Asked for by a leader, in talks of its own.
    new TermAvailable_1.default(`${PREFIX}:term/available/end-treaty`, (0, criteria_1.termIs)(EndTreatyTerm_1.default), new Criterion_1.default((term, deal, putAs) => putAs instanceof TableDeal_1.default), new Effect_1.default(() => false)), 
    // One that means to fight wants what it would have demanded. Any other offers peace for nothing.
    new TermValue_1.default(`${PREFIX}:term/value/peace`, (0, criteria_1.termIs)(PeaceTerm_1.default), new Criterion_1.default((term, player) => heldWith(player) !== null), new Effect_1.default((term, player) => {
        const { hostile, tribute } = stanceOf(heldWith(player));
        return term.from() === player && hostile ? 0 - tribute : 0;
    })), new DealRefused_1.default(`${PREFIX}:refused/hostile`, new Effect_1.default((deal, player) => {
        const other = deal.players().find((one) => one !== player), meeting = heldWith(player), { hostile, sham } = meeting === null
            ? { hostile: false, sham: false }
            : stanceOf(meeting), gives = deal.terms(player).some((term) => !term.isTreaty()), ends = deal.terms().some((term) => term.isTreaty());
        // Nothing goes to someone it is fighting, or is about to, unless that stops with it. Nor to one it won't forgive.
        return gives &&
            (grudge(player, other) ||
                sham ||
                ((hostile || atWarWith(player, other)) && !ends))
            ? { reason: 'hostile', term: null }
            : null;
    })), new DealMargin_1.default(`${PREFIX}:margin/mood`, new Effect_1.default((player) => Math.max(0, (0, standing_1.mood)(dependencies, player)) * exports.MARGIN_FOR_MOOD)), 
    // Computer players trade while they're at peace and neither holds a grudge.
    new MayTrade_1.default(`${PREFIX}:may-trade`, new Effect_1.default((player, other) => ![player, other].some((one) => human(one) || (0, isBarbarian_1.default)(one)) &&
        (0, standing_1.haveMet)(dependencies, player, other) &&
        (0, standing_1.atPeace)(dependencies, player, other) &&
        !grudge(player, other) &&
        !grudge(other, player))), 
    // Here, two who have met and have no peace are at war, whether anyone declared it or not.
    new DealValid_1.default(`${PREFIX}:deal/valid/at-peace`, new Effect_1.default((deal) => !deal.terms().some((term) => term.runs()) ||
        deal.terms().some((term) => term.isTreaty()) ||
        !atWarWith(deal.by(), deal.other()))), new Expired_1.default(`${PREFIX}:declaration/expired/end-agreements`, new Criterion_1.default((declaration, by) => declaration instanceof Peace_1.default && by !== null), new Effect_1.default((declaration, by) => {
        const other = declaration.players().find((player) => player !== by);
        if (atWarWith(by, other)) {
            (0, endAtWar_1.default)(game, by, other);
        }
    })), new AgreementEnds_1.default(`${PREFIX}:agreement/ends/at-war`, new Effect_1.default((agreement) => {
        const [player, other] = agreement.players();
        return atWarWith(player, other)
            ? { brokenBy: null, reason: 'war' }
            : null;
    })), 
    // What a leader does besides, as at any peace it makes with a person.
    new Accepted_1.default(`${PREFIX}:proposal/accepted/withdraw`, new Criterion_1.default((proposal) => proposal instanceof TableDeal_1.default &&
        isAudience(proposal.negotiation())), new Effect_1.default((proposal) => {
        var _a, _b, _c;
        const deal = (_c = (_b = (_a = proposal).settled) === null || _b === void 0 ? void 0 : _b.call(_a)) !== null && _c !== void 0 ? _c : proposal.deal(), { computer, person } = (0, personLed_1.sides)(proposal.negotiation());
        if (deal === null || deal === void 0 ? void 0 : deal.terms().some((term) => term instanceof PeaceTerm_1.default)) {
            (0, withdraw_1.withdrawOnPeace)(dependencies, computer, person);
        }
    })));
    (0, table_1.registerTable)(game, PREFIX, steps.map((_, index) => `${STEP}/${index}`), {
        sides: (negotiation) => isAudience(negotiation) ? (0, personLed_1.sides)(negotiation) : null,
        isPatient,
        // Nothing is raised in an audience: all of it is the table's.
        isNegotiable: () => false,
        leastFor: () => 0,
        settles: () => false,
        during: (negotiation, run) => {
            const before = held;
            held = negotiation;
            try {
                return run();
            }
            finally {
                held = before;
            }
        },
    });
};
exports.register = register;
// The plugin loader imports each package for this side effect.
(0, exports.register)(defaultGame_1.defaultGame);
exports.default = exports.register;
//# sourceMappingURL=registerRules.js.map