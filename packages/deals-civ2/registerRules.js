"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.register = exports.TRADES_UP_TO = exports.COLD = exports.REPUTATION_FOR_BREAKING = exports.HELP_FOR_HIRE = exports.MAPS_PATIENCE = exports.SETTLES_FOR = exports.PATIENCE = exports.TRUST_FOR_REPUTATION = exports.MARGIN_FOR_REPUTATION = exports.MARGIN_FOR_ATTITUDE = void 0;
// Their rules are the ones this puts the table beside.
require("@civ-clone/civ2-diplomacy/registerRules");
require("@civ-clone/deals/registerRules");
const flags_1 = require("@civ-clone/civ2-diplomacy/lib/flags");
const Proposals_1 = require("@civ-clone/library-diplomacy/Proposals");
const talks_1 = require("@civ-clone/civ2-diplomacy/lib/talks");
const talks_2 = require("@civ-clone/civ2-diplomacy/lib/rules/talks");
const standing_1 = require("@civ-clone/civ2-diplomacy/lib/standing");
const relations_1 = require("@civ-clone/civ2-diplomacy/lib/relations");
const personMeeting_1 = require("@civ-clone/base-diplomacy/lib/personMeeting");
const conductsDiplomacy_1 = require("@civ-clone/civ2-diplomacy/lib/conductsDiplomacy");
const criteria_1 = require("@civ-clone/core-deal/criteria");
const table_1 = require("@civ-clone/deals/table");
const Accept_1 = __importDefault(require("@civ-clone/core-diplomacy/Proposal/Accept"));
const Accepted_1 = __importDefault(require("@civ-clone/core-diplomacy/Rules/Proposal/Accepted"));
const AgreementEnded_1 = __importDefault(require("@civ-clone/core-agreement/Rules/AgreementEnded"));
const AllianceTerm_1 = __importDefault(require("@civ-clone/base-deal-term-alliance/AllianceTerm"));
const BeforeCarriedOut_1 = __importDefault(require("@civ-clone/core-diplomacy/Rules/Proposal/BeforeCarriedOut"));
const CeasefireTerm_1 = __importDefault(require("@civ-clone/base-deal-term-ceasefire/CeasefireTerm"));
const Criterion_1 = __importDefault(require("@civ-clone/core-rule/Criterion"));
const DealMargin_1 = __importDefault(require("@civ-clone/deals/Rules/DealMargin"));
const DealRefused_1 = __importDefault(require("@civ-clone/deals/Rules/DealRefused"));
const EndTreatyTerm_1 = __importDefault(require("@civ-clone/base-deal-term-end-treaty/EndTreatyTerm"));
const Effect_1 = __importDefault(require("@civ-clone/core-rule/Effect"));
const GoldTerm_1 = __importDefault(require("@civ-clone/base-deal-term-gold/GoldTerm"));
const Initiate_1 = __importDefault(require("@civ-clone/core-diplomacy/Negotiation/Initiate"));
const Interaction_1 = __importDefault(require("@civ-clone/core-diplomacy/Rules/Negotiation/Interaction"));
const MapsTerm_1 = __importDefault(require("@civ-clone/base-deal-term-maps/MapsTerm"));
const MayOpenTalks_1 = __importDefault(require("@civ-clone/base-diplomacy/Rules/MayOpenTalks"));
const MayTrade_1 = __importDefault(require("@civ-clone/deals/Rules/MayTrade"));
const embassy_1 = require("@civ-clone/base-diplomacy/lib/embassy");
const isBarbarian_1 = __importDefault(require("@civ-clone/base-civilization-barbarian/isBarbarian"));
const OpenedTalks_1 = __importDefault(require("@civ-clone/base-diplomacy/OpenedTalks"));
const PeaceTerm_1 = __importDefault(require("@civ-clone/base-deal-term-peace/PeaceTerm"));
const Resolution_1 = __importDefault(require("@civ-clone/core-diplomacy/Proposal/Resolution"));
const Step_1 = __importDefault(require("@civ-clone/core-diplomacy/Rules/Negotiation/Step"));
const Terminate_1 = __importDefault(require("@civ-clone/core-diplomacy/Negotiation/Terminate"));
const settle_1 = require("@civ-clone/core-deal/settle");
const TableDeal_1 = __importDefault(require("@civ-clone/deals/TableDeal"));
const TermAvailable_1 = __importDefault(require("@civ-clone/core-deal/Rules/TermAvailable"));
const TermAsked_1 = __importDefault(require("@civ-clone/deals/Rules/TermAsked"));
const TermChoices_1 = __importDefault(require("@civ-clone/core-deal/Rules/TermChoices"));
const TermValue_1 = __importDefault(require("@civ-clone/core-deal/Rules/TermValue"));
const TrustIn_1 = __importDefault(require("@civ-clone/deals/Rules/TrustIn"));
const UnitTerm_1 = __importDefault(require("@civ-clone/base-deal-term-unit/UnitTerm"));
const WarTerm_1 = __importDefault(require("@civ-clone/base-deal-term-war/WarTerm"));
const WithdrawalTerm_1 = __importDefault(require("@civ-clone/base-deal-term-withdrawal/WithdrawalTerm"));
const defaultGame_1 = require("@civ-clone/core-game/defaultGame");
const dependenciesOf_1 = require("@civ-clone/civ2-diplomacy/lib/dependenciesOf");
const formulas_1 = require("@civ-clone/civ2-diplomacy/lib/formulas");
const trade_1 = require("@civ-clone/deals/trade");
const effects_1 = require("@civ-clone/civ2-diplomacy/lib/effects");
const patience_1 = require("@civ-clone/base-diplomacy/lib/patience");
const terms_1 = require("@civ-clone/core-deal/terms");
const price_1 = __importDefault(require("./price"));
const senate_1 = require("@civ-clone/civ2-diplomacy/lib/senate");
const worth_1 = require("@civ-clone/deals/worth");
const PREFIX = 'deals-civ2', TALKS = 'civ2-diplomacy:negotiation/step', STEP = `${PREFIX}:negotiation/step`;
/** How much more a player wants for each band colder its attitude is than the warmest, as a part of what it gives. */
exports.MARGIN_FOR_ATTITUDE = 0.05;
/** The same for each point of the other's reputation it holds against them. */
exports.MARGIN_FOR_REPUTATION = 0.1;
/** How much less of a promise it counts on for each of those points. */
exports.TRUST_FOR_REPUTATION = 0.1;
/** How many deals one its talks leave out hears before it has had enough, for now: as many as under Civilization. */
exports.PATIENCE = 4;
/** What part of what it demanded a computer player that isn't cold settles for. */
exports.SETTLES_FOR = 0.75;
/** The patience showing its map costs a computer player, as its talks have it. */
exports.MAPS_PATIENCE = 2;
/** What help in a war is worth from a player it has no alliance with, as a part of what an ally's is. */
exports.HELP_FOR_HIRE = 0.25;
/** What breaking an agreement costs a player's reputation, where a war that broke it hasn't already. */
exports.REPUTATION_FOR_BREAKING = 1;
/** The attitude above which it settles for no less than it demanded. */
exports.COLD = 50;
/** The coldest attitude either of two computer players may have of the other for them to trade. */
exports.TRADES_UP_TO = 61;
/**
 * Deals under Civilization II's rules: the table in a meeting between a computer player and a person, beside its talks,
 *  and what its computer players make of what only those rules have.
 */
const register = (game) => {
    const dependencies = (0, dependenciesOf_1.dependenciesOf)(game), talks = (0, talks_1.talks)({ dependencies, random: game.rng }), priceOf = (0, price_1.default)(game, talks), { rules } = game;
    // Those Civilization II's rules hold no talks with (`ConductsDiplomacy`), as a city state: a person opens talks with
    //  them for the table alone, and there are no treaties, wars or units on it.
    const talksWith = (one, other) => (0, conductsDiplomacy_1.conductsDiplomacy)(dependencies, one, other), outsideSides = (negotiation) => {
        const [person, computer] = negotiation.players();
        return negotiation instanceof OpenedTalks_1.default &&
            (0, standing_1.human)(dependencies, person) &&
            !(0, standing_1.human)(dependencies, computer) &&
            !talksWith(person, computer)
            ? { computer, person }
            : null;
    }, tableSides = (negotiation) => { var _a; return (_a = (0, talks_1.sidesOf)(dependencies, negotiation)) !== null && _a !== void 0 ? _a : outsideSides(negotiation); }, hears = (negotiation) => {
        const { computer, person } = outsideSides(negotiation);
        return (0, patience_1.patience)(dependencies, computer, person).spent() < exports.PATIENCE;
    }, 
    // Where the person may put a deal, or leave.
    isOpen = (negotiation) => {
        const last = negotiation.lastInteraction();
        return (outsideSides(negotiation) !== null &&
            last instanceof Resolution_1.default &&
            (last.proposal() instanceof TableDeal_1.default ||
                (last instanceof Accept_1.default && last.proposal() instanceof Initiate_1.default)));
    }, steps = [
        ...(0, personMeeting_1.audience)(dependencies, {
            isHuman: (player) => (0, standing_1.human)(dependencies, player),
            answer: (_, negotiation) => hears(negotiation),
        }).map(([applies, next]) => [
            (negotiation) => outsideSides(negotiation) !== null && applies(negotiation),
            next,
        ]),
        [
            isOpen,
            (negotiation) => {
                const { computer, person } = outsideSides(negotiation);
                return new Terminate_1.default(hears(negotiation) ? person : computer, negotiation, rules);
            },
        ],
    ];
    // The meeting a deal is being judged in. A treaty or a war is only worth something in one.
    let held = null;
    const during = (negotiation, run, asked = false) => {
        const before = held, meeting = (0, talks_1.meetingOf)(negotiation), patienceBefore = meeting === null || meeting === void 0 ? void 0 : meeting.patienceBefore;
        // The talks answer a proposal by the patience spent before it was made, which they note as it is: one only asked
        //  about hasn't been.
        try {
            held = negotiation;
            if (asked && meeting !== null) {
                meeting.patienceBefore = (0, patience_1.patience)(dependencies, meeting.sides.computer, meeting.sides.person).spent();
            }
            return run();
        }
        finally {
            held = before;
            if (asked && meeting !== null) {
                meeting.patienceBefore = patienceBefore;
            }
        }
    }, heldWith = (player) => {
        const meeting = held === null ? null : (0, talks_1.meetingOf)(held);
        return (meeting === null || meeting === void 0 ? void 0 : meeting.sides.computer) === player ? meeting : null;
    }, feelingOf = (player, other) => {
        var _a, _b, _c;
        return (_c = (_b = (_a = heldWith(player)) === null || _a === void 0 ? void 0 : _a.live.value) !== null && _b !== void 0 ? _b : (0, relations_1.attitude)(dependencies).get(player, other)) !== null && _c !== void 0 ? _c : 0;
    }, heldAgainst = (player, other) => Math.max(0, (0, relations_1.effectiveReputation)(dependencies, other, player)), 
    // What the talks answer about a term of either side's.
    only = (...kinds) => new Criterion_1.default((term) => kinds.some((kind) => term instanceof kind)), onTheTable = new Criterion_1.default((term, deal, putAs) => putAs instanceof TableDeal_1.default), raisedOn = (putAs) => {
        const negotiation = putAs.negotiation(), sides = tableSides(negotiation);
        return sides === null ? null : (0, table_1.raisedIn)(negotiation, sides.computer);
    }, isComputer = (player, putAs) => {
        var _a;
        return ((_a = tableSides(putAs.negotiation())) === null || _a === void 0 ? void 0 : _a.computer) === player;
    }, available = (name, kind, may) => new TermAvailable_1.default(`${PREFIX}:term/available/${name}`, (0, criteria_1.termIs)(kind), onTheTable, new Effect_1.default((term, deal, putAs) => may(term, putAs))), goodwill = new WeakMap(), 
    // Whom a computer player last named as the enemy they would fight together for an alliance.
    enemies = new WeakMap(), meetingFor = (proposal) => (0, talks_1.meetingOf)(proposal.negotiation()), tableDeal = new Criterion_1.default((proposal) => proposal instanceof TableDeal_1.default && meetingFor(proposal) !== null);
    rules.register(new MayOpenTalks_1.default(`${PREFIX}:may-open-talks/outside-talks`, 
    // It says nothing of anyone else, whose talks aren't these.
    new Criterion_1.default((player, other) => player !== other &&
        (0, standing_1.human)(dependencies, player) &&
        !(0, standing_1.human)(dependencies, other) &&
        !(0, isBarbarian_1.default)(other) &&
        !talksWith(player, other)), new Effect_1.default((player, other) => (0, standing_1.inContact)(dependencies, player, other) &&
        !(0, standing_1.atWar)(dependencies, player, other))), ...steps.map(([applies, next], index) => new Step_1.default(`${STEP}/${index}`, new Criterion_1.default((negotiation) => applies(negotiation)), new Effect_1.default((negotiation) => next(negotiation)))), 
    // The talks spend it in a meeting of theirs, and it comes back as theirs does.
    new Interaction_1.default(`${PREFIX}:negotiation/interaction/spend-patience`, new Criterion_1.default((interaction, negotiation) => {
        var _a;
        return interaction instanceof TableDeal_1.default &&
            interaction.by() === ((_a = outsideSides(negotiation)) === null || _a === void 0 ? void 0 : _a.person);
    }), new Effect_1.default((_, negotiation) => {
        const { computer, person } = outsideSides(negotiation);
        (0, patience_1.patience)(dependencies, computer, person).spend(1);
    })), 
    // What may be put down, as the talks' menu has it (`proposalAvailableRules`). These are the table's alone.
    available('peace', PeaceTerm_1.default, (term) => talksWith(term.from(), term.to()) &&
        !(0, standing_1.atPeace)(dependencies, term.from(), term.to())), available('alliance', AllianceTerm_1.default, (term) => talksWith(term.from(), term.to()) &&
        (0, standing_1.atPeace)(dependencies, term.from(), term.to()) &&
        !(0, standing_1.allied)(dependencies, term.from(), term.to())), available('ceasefire', CeasefireTerm_1.default, (term, putAs) => raisedOn(putAs) instanceof Proposals_1.OfferCeasefire), available('war', WarTerm_1.default, (term, putAs) => {
        var _a;
        return talksWith(term.from(), term.to()) &&
            (0, standing_1.inContact)(dependencies, term.from(), term.against()) &&
            !(0, standing_1.atWar)(dependencies, term.from(), term.against()) &&
            // A person's Senate keeps a war of their own idea off the table. One the computer player asks for is as it is in
            //  its talks, where a person may always say yes.
            (isComputer(term.from(), putAs) ||
                isComputer(putAs.by(), putAs) ||
                ((_a = raisedOn(putAs)) === null || _a === void 0 ? void 0 : _a.deal().terms().some((one) => one.isSameAs(term))) === true ||
                !(0, senate_1.senateBlocks)(dependencies, term.from(), term.against(), 'break-treaty'));
    }), 
    // Asked of it, that is a demand, which its talks answer for themselves: it isn't part of a bargain.
    available('withdrawal', WithdrawalTerm_1.default, (term, putAs) => {
        var _a;
        return !isComputer(term.from(), putAs) &&
            ((_a = raisedOn(putAs)) === null || _a === void 0 ? void 0 : _a.deal().terms().some((one) => one instanceof WithdrawalTerm_1.default)) === true;
    }), 
    // Ending their own alliance is a notice, which costs what its talks have it cost.
    available('end-treaty', EndTreatyTerm_1.default, () => false), 
    // It never gives its units away. Nothing is handed over with others aboard, whose ships they would still be on.
    available('unit', UnitTerm_1.default, (term, putAs) => {
        var _a, _b;
        // The talks say which units a computer player would take, and one they leave out isn't asked.
        return talksWith(term.from(), term.to()) &&
            !isComputer(term.from(), putAs) &&
            ((_b = (_a = term.unit()).hasCargo) === null || _b === void 0 ? void 0 : _b.call(_a)) !== true;
    }), new TermChoices_1.default(`${PREFIX}:term/choices/war`, (0, criteria_1.choosing)(WarTerm_1.default), new Effect_1.default((from, to) => game.players
        .entries()
        .filter((player) => player !== from &&
        player !== to &&
        talksWith(from, to) &&
        (0, standing_1.inContact)(dependencies, from, player) &&
        // Only whoever might fight them need have met them: that the other player hasn't is theirs to know.
        ((0, standing_1.human)(dependencies, from) ||
            (0, standing_1.inContact)(dependencies, to, player)) &&
        !(0, standing_1.atWar)(dependencies, from, player))
        .map((player) => new WarTerm_1.default(from, to, player)))), 
    // A war is asked for as the talks' menu has it: against anyone else the player has met. Only with an embassy do they
    //  know whom the other hasn't, or is fighting already.
    new TermAsked_1.default(`${PREFIX}:term/asked/war`, new Criterion_1.default((from, to, kind) => kind === WarTerm_1.default), new Effect_1.default((from, to) => ((0, embassy_1.hasEmbassy)(dependencies, to, from)
        ? (0, terms_1.choicesOf)(from, to, WarTerm_1.default, rules)
        : game.players
            .entries()
            .filter((player) => player !== from &&
            player !== to &&
            talksWith(from, to) &&
            (0, standing_1.inContact)(dependencies, to, player))
            .map((player) => new WarTerm_1.default(from, to, player))).map((term) => ({ term, most: null })))), 
    // What it would ask for a treaty, a war or a withdrawal is what that costs it.
    new TermValue_1.default(`${PREFIX}:term/value/talks`, only(AllianceTerm_1.default, CeasefireTerm_1.default, PeaceTerm_1.default, WarTerm_1.default, WithdrawalTerm_1.default), new Criterion_1.default((term, player) => heldWith(player) !== null), new Effect_1.default((term, player, deal) => {
        var _a;
        if (term.from() === player) {
            const price = priceOf(held, term);
            return (price === null || price === void 0 ? void 0 : price.answer) === 'yes' ? 0 - price.gold : 0;
        }
        // Help against someone it is fighting, or means to, is worth what it would pay an ally for it, and little from
        //  anyone else: all they need do is say so. However many wars they join, they're worth no more than half of what
        //  it has between them, so each is worth what the ones before it on the deal leave of that.
        if (!(term instanceof WarTerm_1.default)) {
            return 0;
        }
        const terms = (_a = deal === null || deal === void 0 ? void 0 : deal.terms(term.from())) !== null && _a !== void 0 ? _a : [], at = terms.indexOf(term), help = (one) => (0, standing_1.atWar)(dependencies, player, one.against()) ||
            heldWith(player).warTarget === one.against()
            ? (0, talks_1.helpBonus)(dependencies, player, one.against())
            : 0, before = terms
            .slice(0, Math.max(at, 0))
            .filter((one) => one instanceof WarTerm_1.default)
            .reduce((total, one) => total + help(one), 0), left = Math.max(0, (0, trade_1.goldOf)(game, player) * (1 - trade_1.KEPT) - before);
        return Math.trunc(Math.min(help(term), left) *
            ((0, standing_1.allied)(dependencies, player, term.from()) ? 1 : exports.HELP_FOR_HIRE));
    })), 
    // What it won't do at any price.
    new DealRefused_1.default(`${PREFIX}:refused/hostile`, new Criterion_1.default((deal, player) => heldWith(player) !== null), new Effect_1.default((deal, player) => {
        const { declareWar, hostile, sides } = heldWith(player), gives = deal.terms(player).some((term) => !term.isTreaty());
        if (!gives) {
            return null;
        }
        if (declareWar ||
            hostile ||
            (0, flags_1.hasFlag)(dependencies, player, sides.person, flags_1.HOSTILE_INTENT | flags_1.BROKEN)) {
            return { reason: 'hostile', term: null };
        }
        // Nothing goes to someone it is fighting, unless the fighting stops with it.
        return (0, standing_1.atWar)(dependencies, player, sides.person) &&
            !deal.terms().some((term) => term.isTreaty())
            ? {
                reason: 'hostile',
                term: null,
                wants: new PeaceTerm_1.default(player, sides.person),
            }
            : null;
    })), new DealRefused_1.default(`${PREFIX}:refused/unwilling`, new Criterion_1.default((deal, player) => heldWith(player) !== null), new Effect_1.default((deal, player) => {
        var _a;
        for (const term of deal
            .terms()
            .filter((one) => one.from() === player || one instanceof UnitTerm_1.default)) {
            const price = priceOf(held, term);
            if ((price === null || price === void 0 ? void 0 : price.answer) === 'no') {
                return { reason: 'unwilling', term };
            }
            const against = (_a = price === null || price === void 0 ? void 0 : price.against) !== null && _a !== void 0 ? _a : null, { person } = heldWith(player).sides;
            if (term instanceof AllianceTerm_1.default) {
                if (against === null) {
                    enemies.delete(held);
                }
                else {
                    enemies.set(held, against);
                }
            }
            if (against !== null &&
                !(0, standing_1.atWar)(dependencies, person, against) &&
                !deal
                    .terms()
                    .some((one) => one instanceof WarTerm_1.default &&
                    one.from() !== player &&
                    one.against() === against)) {
                return {
                    reason: 'wants-war',
                    term,
                    wants: new WarTerm_1.default(person, player, against),
                };
            }
        }
        return null;
    })), new DealMargin_1.default(`${PREFIX}:margin/attitude`, new Effect_1.default((player, other) => Math.max(0, (0, relations_1.attitudeLevel)(feelingOf(player, other))) *
        exports.MARGIN_FOR_ATTITUDE +
        heldAgainst(player, other) * exports.MARGIN_FOR_REPUTATION)), new TrustIn_1.default(`${PREFIX}:trust/reputation`, new Effect_1.default((player, other) => Math.max(0, 1 - heldAgainst(player, other) * exports.TRUST_FOR_REPUTATION))), 
    // A broken word is known to everyone. One broken by a war costs what the war does.
    new AgreementEnded_1.default(`${PREFIX}:agreement/ended/reputation`, new Effect_1.default((agreement, ending) => {
        if (ending.brokenBy !== null && ending.reason !== 'war') {
            (0, relations_1.reputation)(dependencies).adjust(ending.brokenBy, exports.REPUTATION_FOR_BREAKING, 'broken-agreement');
        }
    })), 
    // Computer players trade as they are on speaking terms, and not while one means the other harm.
    new MayTrade_1.default(`${PREFIX}:may-trade`, new Effect_1.default((player, other) => ![player, other].some((one) => (0, standing_1.human)(dependencies, one) || (0, isBarbarian_1.default)(one)) &&
        (0, standing_1.inContact)(dependencies, player, other) &&
        !(0, standing_1.atWar)(dependencies, player, other) &&
        [
            [player, other],
            [other, player],
        ].every(([one, another]) => !(0, standing_1.vendetta)(dependencies, one, another) &&
            !(0, flags_1.hasFlag)(dependencies, one, another, flags_1.HOSTILE_INTENT | flags_1.BROKEN) &&
            feelingOf(one, another) <= exports.TRADES_UP_TO))), 
    // What a deal agreed on the table does besides what is on it, as the talks' own proposals do.
    new BeforeCarriedOut_1.default(`${PREFIX}:deal/before-carried-out/table`, tableDeal, new Effect_1.default((proposal) => {
        var _a, _b;
        const meeting = meetingFor(proposal), { computer, person } = meeting.sides, deal = (_b = (_a = proposal.settled) === null || _a === void 0 ? void 0 : _a.call(proposal)) !== null && _b !== void 0 ? _b : proposal.deal();
        // A peace signed during a ceasefire still carries it.
        if (deal.terms().some((term) => term instanceof PeaceTerm_1.default) &&
            meeting.hadCeasefire) {
            (0, flags_1.setBoth)(dependencies, computer, person, flags_1.CEASEFIRE_LINGERS);
        }
        if ((0, table_1.raisedIn)(proposal.negotiation(), computer) !== null) {
            return;
        }
        during(proposal.negotiation(), () => {
            const { losses, now } = (0, worth_1.worthOf)(game, deal, computer);
            // A promise is thanked for as it is kept, not as it is made, and its own price not at all.
            goodwill.set(proposal, now - losses * (1 + (0, worth_1.marginWith)(game, computer, person)));
        });
    })), new Accepted_1.default(`${PREFIX}:proposal/accepted/table`, tableDeal, new Effect_1.default((proposal) => {
        var _a, _b, _c, _d;
        const meeting = meetingFor(proposal), { computer, person } = meeting.sides, deal = (_c = (_b = (_a = proposal).settled) === null || _b === void 0 ? void 0 : _b.call(_a)) !== null && _c !== void 0 ? _c : proposal.deal(), left = (_d = goodwill.get(proposal)) !== null && _d !== void 0 ? _d : 0;
        if (deal.terms().some((term) => term.isTreaty())) {
            meeting.treatyMade = true;
        }
        const enemy = enemies.get(proposal.negotiation());
        // It fights the enemy it named for the alliance too, as in its talks.
        if (enemy !== undefined &&
            deal.terms().some((term) => term instanceof AllianceTerm_1.default) &&
            deal
                .terms(person)
                .some((term) => term instanceof WarTerm_1.default && term.against() === enemy) &&
            !(0, standing_1.atWar)(dependencies, computer, enemy)) {
            (0, effects_1.declareWarQuietly)(dependencies, computer, enemy);
        }
        deal.terms().forEach((term) => {
            // It costs the same patience as in its talks (`ShareMaps`).
            if (term instanceof MapsTerm_1.default && term.from() === computer) {
                (0, patience_1.patience)(dependencies, computer, person).spend(exports.MAPS_PATIENCE);
                game.engine.emit('civ2-diplomacy:maps-shared', person, computer);
            }
            if (term instanceof WarTerm_1.default && term.from() === person) {
                (0, flags_1.setFlag)(dependencies, computer, term.against(), flags_1.AGGRESSOR | flags_1.AGGRESSOR_LONG);
            }
        });
        // More than it wanted warms it, as a gift of that much gold would (`civ2-diplomacy:proposal/accepted/gift`).
        const warmer = Math.trunc(((0, formulas_1.goldAttitudeValue)(left) * 3) / 2);
        if (warmer > 0) {
            (0, relations_1.attitude)(dependencies).adjust(computer, person, -warmer, 'generous-deal');
        }
    })));
    (0, table_1.registerTable)(game, PREFIX, [
        `${TALKS}/computer`,
        ...Array.from({ length: talks_2.PERSON_STEPS }, (_, index) => `${TALKS}/person/${index}`),
        ...steps.map((_, index) => `${STEP}/${index}`),
    ], {
        sides: (negotiation) => (0, talks_1.meetingOf)(negotiation) === null
            ? outsideSides(negotiation)
            : (0, talks_1.sidesOf)(dependencies, negotiation),
        isPatient: (negotiation) => {
            const meeting = (0, talks_1.meetingOf)(negotiation);
            if (meeting === null) {
                return hears(negotiation);
            }
            const { computer, person } = meeting.sides;
            return ((0, patience_1.patience)(dependencies, computer, person).spent() <
                talks.limitOf(meeting));
        },
        mayPropose: (negotiation) => outsideSides(negotiation) === null || hears(negotiation),
        // A gift isn't haggled over, nor the price it asks in the middle of answering.
        isNegotiable: (negotiation, raised) => !(raised instanceof Proposals_1.Gift) && (0, talks_1.askedFor)(raised) === null,
        leastFor: (negotiation, raised) => {
            if (!(raised instanceof Proposals_1.DemandTribute)) {
                return 0;
            }
            const { live, sides } = (0, talks_1.meetingOf)(negotiation);
            return ((0, worth_1.worthOf)(game, raised.deal(), sides.computer).gains *
                (live.value > exports.COLD ? 1 : exports.SETTLES_FOR));
        },
        // A demand is met by anything worth enough, which `leastFor` has seen to. Anything else has to be on the deal.
        settles: (negotiation, raised, deal) => raised instanceof Proposals_1.DemandTribute ||
            raised
                .deal()
                .terms()
                .filter((term) => !(term instanceof GoldTerm_1.default))
                .every((term) => term.from() === (0, talks_1.meetingOf)(negotiation).sides.computer &&
                !term.isTreaty()
                ? true
                : deal.terms().some((one) => one.isSameAs(term) ||
                    // Peace is more than the ceasefire it was asked for.
                    (term instanceof CeasefireTerm_1.default && one instanceof PeaceTerm_1.default))),
        wouldSay: (negotiation, proposal) => {
            if ((0, talks_1.meetingOf)(negotiation) === null ||
                ![Proposals_1.OfferPeace, Proposals_1.ProposeAlliance, Proposals_1.ShareMaps, Proposals_1.Gift, Proposals_1.JoinWar].some((kind) => proposal instanceof kind)) {
                return null;
            }
            const answer = talks.answerTo(negotiation, (0, talks_1.meetingOf)(negotiation), proposal);
            if (!answer.accept) {
                return 'refused';
            }
            // What it would call it off without. It may ask for something else too, which they can refuse.
            const wanted = answer.asks
                .map((ask, index) => answer.off(index) === null ? null : ask())
                .filter((ask) => ask !== null), [prices, others] = [true, false].map((isPrice) => wanted.filter((ask) => ask instanceof Proposals_1.DemandTribute === isPrice)), canGive = (ask) => (0, settle_1.checkDeal)(ask.deal(), rules, ask) === null;
            return wanted.length === 0
                ? 'agreed'
                : // It asks for gold if it can't have an advance: either will do.
                    (prices.length === 0 || prices.some(canGive)) && others.every(canGive)
                        ? 'asks'
                        : null;
        },
        during,
    });
};
exports.register = register;
// The plugin loader imports each package for this side effect.
(0, exports.register)(defaultGame_1.defaultGame);
exports.default = exports.register;
//# sourceMappingURL=registerRules.js.map