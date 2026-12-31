"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerLeaders = exports.WELCOMES_PEACE = exports.CARRIES_ON = exports.PEACE_EVERY = exports.SETTLES_FOR = exports.PATIENCE = void 0;
const personMeeting_1 = require("@civ-clone/base-diplomacy/lib/personMeeting");
const criteria_1 = require("@civ-clone/core-deal/criteria");
const Accept_1 = __importDefault(require("@civ-clone/core-diplomacy/Proposal/Accept"));
const Accepted_1 = __importDefault(require("@civ-clone/core-diplomacy/Rules/Proposal/Accepted"));
const BeforeCarriedOut_1 = __importDefault(require("@civ-clone/core-diplomacy/Rules/Proposal/BeforeCarriedOut"));
const AgreementEnds_1 = __importDefault(require("@civ-clone/core-agreement/Rules/AgreementEnds"));
const Criterion_1 = __importDefault(require("@civ-clone/core-rule/Criterion"));
const DealMargin_1 = __importDefault(require("./Rules/DealMargin"));
const DealRefused_1 = __importDefault(require("./Rules/DealRefused"));
const DealValid_1 = __importDefault(require("@civ-clone/core-deal/Rules/DealValid"));
const AdvanceTerm_1 = __importDefault(require("@civ-clone/base-deal-term-advance/AdvanceTerm"));
const DemandTribute_1 = __importDefault(require("@civ-clone/library-diplomacy/Proposals/DemandTribute"));
const ExchangeKnowledge_1 = __importDefault(require("@civ-clone/library-diplomacy/Proposals/ExchangeKnowledge"));
const OfferPeace_1 = __importDefault(require("@civ-clone/library-diplomacy/Proposals/OfferPeace"));
const worth_1 = require("./worth");
const Effect_1 = __importDefault(require("@civ-clone/core-rule/Effect"));
const EndTreatyTerm_1 = __importDefault(require("@civ-clone/base-deal-term-end-treaty/EndTreatyTerm"));
const Expired_1 = __importDefault(require("@civ-clone/core-diplomacy/Rules/Declaration/Expired"));
const Interaction_1 = __importDefault(require("@civ-clone/core-diplomacy/Rules/Negotiation/Interaction"));
const OpenedTalks_1 = __importDefault(require("@civ-clone/base-diplomacy/OpenedTalks"));
const Initiate_1 = __importDefault(require("@civ-clone/core-diplomacy/Negotiation/Initiate"));
const MapsTerm_1 = __importDefault(require("@civ-clone/base-deal-term-maps/MapsTerm"));
const MayOpenTalks_1 = __importDefault(require("@civ-clone/base-diplomacy/Rules/MayOpenTalks"));
const MayTrade_1 = __importDefault(require("./Rules/MayTrade"));
const Peace_1 = __importDefault(require("@civ-clone/base-diplomacy-declaration-peace/Peace"));
const PeaceTerm_1 = __importDefault(require("@civ-clone/base-deal-term-peace/PeaceTerm"));
const Resolution_1 = __importDefault(require("@civ-clone/core-diplomacy/Proposal/Resolution"));
const Step_1 = __importDefault(require("@civ-clone/core-diplomacy/Rules/Negotiation/Step"));
const TableDeal_1 = __importDefault(require("./TableDeal"));
const TermAvailable_1 = __importDefault(require("@civ-clone/core-deal/Rules/TermAvailable"));
const TermInRules_1 = __importDefault(require("@civ-clone/core-deal/Rules/TermInRules"));
const TermValue_1 = __importDefault(require("@civ-clone/core-deal/Rules/TermValue"));
const Terminate_1 = __importDefault(require("@civ-clone/core-diplomacy/Negotiation/Terminate"));
const TurnStart_1 = __importDefault(require("@civ-clone/core-player/Rules/TurnStart"));
const meeting_1 = require("@civ-clone/base-diplomacy/lib/meeting");
const endAtWar_1 = __importDefault(require("@civ-clone/base-agreement-ends-at-war/endAtWar"));
const holds_1 = require("@civ-clone/library-diplomacy/lib/holds");
const isBarbarian_1 = __importDefault(require("@civ-clone/base-civilization-barbarian/isBarbarian"));
const patience_1 = require("@civ-clone/base-diplomacy/lib/patience");
const registerRules_1 = require("@civ-clone/base-deal-term-maps/registerRules");
const table_1 = require("./table");
// Whether `term` puts an end to a war. A treaty that runs, such as a mutual protection pact, is signed at peace.
const endsWar = (term) => term.isTreaty() && !term.runs();
/** How many deals a leader hears from a person before it has had enough of them. It gets over one of them each turn. */
exports.PATIENCE = 4;
/** How much of what it demanded a leader takes something else for, as a part of what that was worth to it. */
exports.SETTLES_FOR = 0.75;
/**
 * How many turns must pass after a leader made peace with a person before it makes another for nothing, as a leader comes
 *  no more often than that of its own accord.
 */
exports.PEACE_EVERY = 16;
/** What it says once a deal has settled what it raised: after the first it goes on to what it has to say next. */
exports.CARRIES_ON = 'exchange-knowledge.deal', exports.WELCOMES_PEACE = 'accept-peace.neutral';
/**
 * Deals where only computer players open talks, as in Civilization and Civilization III: a person may ask a leader for an
 *  audience, in which the table is all there is. Leaders still come to them as they always have, and what one asks for or
 *  offers can be answered with a deal.
 */
const registerLeaders = (game, leaders) => {
    const { dependencies, haveMet, isHuman: human, prefix } = leaders, step = `${prefix}:negotiation/step/audience`, { rules } = game, isAudience = (negotiation) => negotiation instanceof OpenedTalks_1.default, 
    // Who is who, with the one who came first in it, or `null` where no leader is talking to a person.
    sidesOf = (negotiation) => {
        const [first, second] = negotiation.players(), [person, computer] = isAudience(negotiation)
            ? [first, second]
            : [second, first];
        return human(person) && !human(computer) ? { computer, person } : null;
    }, sides = (negotiation) => sidesOf(negotiation), patienceOf = (computer, person) => (0, patience_1.patience)(dependencies, computer, person), isPatient = (negotiation) => {
        const { computer, person } = sides(negotiation);
        return patienceOf(computer, person).spent() < exports.PATIENCE;
    }, grudge = (player, other) => (0, holds_1.hasVendetta)(player, other, game.interactions), atWarWith = (player, other) => leaders.atWar(player, other), 
    // What the person gave over what the leader wanted, and what it had raised, for a deal about to be carried out.
    handed = new WeakMap(), hadPeaceLately = (player, other) => game.interactions
        .getByPlayers(player, other)
        .some((interaction) => {
        var _a;
        return interaction instanceof Peace_1.default &&
            !((_a = leaders.isFirstPeace) === null || _a === void 0 ? void 0 : _a.call(leaders, interaction)) &&
            game.turn.value() - interaction.when() < exports.PEACE_EVERY;
    }), 
    // Its own offer stands, whatever it thinks of them, and so does what it makes of a demand being met.
    isOfferingPeace = (meeting, player) => {
        const raised = (0, table_1.raisedIn)(meeting, player);
        return raised instanceof OfferPeace_1.default || raised instanceof DemandTribute_1.default;
    };
    // The audience a deal is being judged in: peace is only worth something in one.
    let held = null;
    const stances = new WeakMap(), 
    // How the leader would come to a meeting of its own, as the audience began: without the chance in it, and without
    //  its government falling, as neither is the person's to bring about by asking.
    //  In a meeting of its own it's as it came to it, calmed by anything it has been given since.
    stanceOf = (negotiation) => {
        var _a, _b;
        const known = (_a = stances.get(negotiation)) !== null && _a !== void 0 ? _a : (isAudience(negotiation)
            ? undefined
            : (_b = (0, meeting_1.knownMeeting)(negotiation)) === null || _b === void 0 ? void 0 : _b.stance);
        if (known !== undefined) {
            return known;
        }
        const { computer, person } = sides(negotiation), worked = leaders.stance(computer, person);
        stances.set(negotiation, worked);
        return worked;
    }, during = (negotiation, run) => {
        const before = held;
        held = negotiation;
        try {
            return run();
        }
        finally {
            held = before;
        }
    }, heldWith = (player) => held !== null && sides(held).computer === player ? held : null, 
    // Where the person may put a deal, or leave: in a leader's own meeting once they have put one, as it leaves them
    //  to choose how it ends.
    isOpen = (negotiation) => {
        const last = negotiation.lastInteraction();
        return (sidesOf(negotiation) !== null &&
            last instanceof Resolution_1.default &&
            (last.proposal() instanceof TableDeal_1.default ||
                (isAudience(negotiation) &&
                    last instanceof Accept_1.default &&
                    last.proposal() instanceof Initiate_1.default)));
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
                const { computer, person } = sides(negotiation);
                return new Terminate_1.default(patient ? person : computer, negotiation, rules);
            },
        ]),
    ];
    if (rules.getById('base-deal-term-maps:valid') === null) {
        (0, registerRules_1.register)(game);
    }
    rules.register(new MayOpenTalks_1.default(`${prefix}:may-open-talks/audience`, new Effect_1.default((player, other) => player !== other &&
        human(player) &&
        !human(other) &&
        !(0, isBarbarian_1.default)(other) &&
        haveMet(player, other) &&
        leaders.mayAsk(player, other))), ...steps.map(([applies, next], index) => new Step_1.default(`${step}/${index}`, new Criterion_1.default((negotiation) => applies(negotiation)), new Effect_1.default((negotiation) => next(negotiation)))), new Interaction_1.default(`${prefix}:negotiation/interaction/spend-patience`, new Criterion_1.default((interaction, negotiation) => {
        var _a;
        return interaction instanceof TableDeal_1.default &&
            interaction.by() === ((_a = sidesOf(negotiation)) === null || _a === void 0 ? void 0 : _a.person);
    }), new Effect_1.default((interaction, negotiation) => {
        const { computer, person } = sides(negotiation);
        patienceOf(computer, person).spend(1);
    })), new TurnStart_1.default(`${prefix}:player/turn-start/patience`, new Effect_1.default((player) => game.players
        .entries()
        .filter((other) => other !== player && patienceOf(player, other).spent() > 0)
        .forEach((other) => {
        patienceOf(player, other).spend(-1);
    }))), 
    // Its leaders never show their maps, which is no reason they shouldn't sell them.
    new TermInRules_1.default(`${prefix}:term/in-rules/maps`, (0, criteria_1.kindIs)(MapsTerm_1.default), new Effect_1.default(() => true)), new TermAvailable_1.default(`${prefix}:term/available/peace`, (0, criteria_1.termIs)(PeaceTerm_1.default), new Criterion_1.default((term, deal, putAs) => putAs instanceof TableDeal_1.default), new Effect_1.default((term) => !leaders.atPeace(term.from(), term.to()))), 
    // Asked for by a leader, in talks of its own.
    new TermAvailable_1.default(`${prefix}:term/available/end-treaty`, (0, criteria_1.termIs)(EndTreatyTerm_1.default), new Criterion_1.default((term, deal, putAs) => putAs instanceof TableDeal_1.default), new Effect_1.default(() => false)), 
    // One that means to fight wants what it would have demanded, unless it just has: that has to be met already
    //  (`leastFor`). Any other offers peace for nothing, but for what it goes back on by it (`peaceCosts`), which it has
    //  thought of already where the offer is its own.
    new TermValue_1.default(`${prefix}:term/value/peace`, (0, criteria_1.termIs)(PeaceTerm_1.default), new Criterion_1.default((term, player) => heldWith(player) !== null), new Effect_1.default((term, player) => {
        var _a, _b;
        const meeting = heldWith(player), { hostile, tribute } = stanceOf(meeting);
        if (term.from() !== player) {
            return 0;
        }
        return (0 -
            (hostile && !((0, table_1.raisedIn)(meeting, player) instanceof DemandTribute_1.default)
                ? tribute
                : 0) -
            (isOfferingPeace(meeting, player)
                ? 0
                : (_b = (_a = leaders.peaceCosts) === null || _a === void 0 ? void 0 : _a.call(leaders, player, term.to())) !== null && _b !== void 0 ? _b : 0));
    })), new DealRefused_1.default(`${prefix}:refused/hostile`, new Effect_1.default((deal, player) => {
        const other = deal.players().find((one) => one !== player), meeting = heldWith(player), { hostile, sham, tribute } = meeting === null
            ? { hostile: false, sham: false, tribute: 0 }
            : stanceOf(meeting), 
        // A treaty that runs asks something of whoever signs it, as anything given does.
        gives = deal
            .terms(player)
            .some((term) => !term.isTreaty() || term.runs()), ends = deal.terms().some(endsWar);
        // Nor is there peace for the asking: with one it won't forgive, or one it made peace with lately, that has broken it.
        if (meeting !== null &&
            deal.terms().some((term) => term instanceof PeaceTerm_1.default) &&
            !isOfferingPeace(meeting, player) &&
            (grudge(player, other) ||
                (!(hostile && tribute > 0) && hadPeaceLately(player, other)))) {
            return { reason: 'hostile', term: null };
        }
        // Nothing goes to someone it is fighting, or is about to, unless that stops with it. Nor to one it won't forgive.
        if (gives && (grudge(player, other) || sham)) {
            return { reason: 'hostile', term: null };
        }
        return gives && (hostile || atWarWith(player, other)) && !ends
            ? {
                reason: 'hostile',
                term: null,
                // There is none to be had from one they're at peace with already, whatever it means to do.
                ...(meeting !== null && atWarWith(player, other)
                    ? { wants: new PeaceTerm_1.default(player, other) }
                    : {}),
            }
            : null;
    })), new DealMargin_1.default(`${prefix}:margin/mood`, new Effect_1.default((player, other) => leaders.margin(player, other))), 
    // Computer players trade while they're at peace and neither holds a grudge.
    new MayTrade_1.default(`${prefix}:may-trade`, new Effect_1.default((player, other) => ![player, other].some((one) => human(one) || (0, isBarbarian_1.default)(one)) &&
        leaders.atPeace(player, other) &&
        !grudge(player, other) &&
        !grudge(other, player))), 
    // Here, two who have met and have no peace are at war, whether anyone declared it or not.
    new DealValid_1.default(`${prefix}:deal/valid/at-peace`, new Effect_1.default((deal) => !deal.terms().some((term) => term.runs()) ||
        deal.terms().some(endsWar) ||
        !atWarWith(deal.by(), deal.other()))), new Expired_1.default(`${prefix}:declaration/expired/end-agreements`, new Criterion_1.default((declaration, by) => by !== null), new Effect_1.default((declaration, by) => {
        const other = declaration.players().find((player) => player !== by);
        if (atWarWith(by, other)) {
            (0, endAtWar_1.default)(game, by, other);
        }
    })), new AgreementEnds_1.default(`${prefix}:agreement/ends/at-war`, new Effect_1.default((agreement) => {
        const [player, other] = agreement.players();
        return atWarWith(player, other)
            ? { brokenBy: null, reason: 'war' }
            : null;
    })), 
    // What a leader does besides, as at any peace it makes with a person.
    new Accepted_1.default(`${prefix}:proposal/accepted/withdraw`, new Criterion_1.default((proposal) => proposal instanceof TableDeal_1.default &&
        sidesOf(proposal.negotiation()) !== null), new Effect_1.default((proposal) => {
        var _a, _b, _c;
        const deal = (_c = (_b = (_a = proposal).settled) === null || _b === void 0 ? void 0 : _b.call(_a)) !== null && _c !== void 0 ? _c : proposal.deal(), negotiation = proposal.negotiation(), { computer, person } = sides(negotiation), meeting = (0, meeting_1.knownMeeting)(negotiation);
        if (deal === null || deal === void 0 ? void 0 : deal.terms().some((term) => term instanceof PeaceTerm_1.default)) {
            leaders.withdrawOnPeace(computer, person);
            // In its own meeting, it needn't offer one later. One that came to fight was paid not to, so it has nothing left
            //  to demand, whatever it had raised.
            if (meeting !== null) {
                const { stance } = meeting;
                stance.atPeace = true;
                stance.wasHostile = false;
                if (stance.hostile) {
                    stance.hostile = false;
                    stance.mode = 0;
                }
            }
            else {
                // In an audience, it trades with them from here on.
                stances.set(negotiation, {
                    ...stanceOf(negotiation),
                    hostile: false,
                });
            }
        }
    })));
    const { onDealt } = leaders;
    if (onDealt) {
        const withLeader = new Criterion_1.default((proposal) => proposal instanceof TableDeal_1.default &&
            sidesOf(proposal.negotiation()) !== null);
        rules.register(
        // Before it's carried out, as what a thing is worth goes by who has it.
        new BeforeCarriedOut_1.default(`${prefix}:deal/before-carried-out/weigh`, withLeader, new Effect_1.default((proposal) => {
            const negotiation = proposal.negotiation(), { computer, person } = sides(negotiation), deal = proposal.deal();
            during(negotiation, () => {
                const { losses, now } = (0, worth_1.worthOf)(game, deal, computer);
                handed.set(proposal, {
                    over: proposal.by() === computer
                        ? 0
                        : now - losses * (1 + (0, worth_1.marginWith)(game, computer, person)),
                    raised: (0, table_1.raisedIn)(negotiation, computer),
                });
            });
        })), new Accepted_1.default(`${prefix}:proposal/accepted/dealt`, withLeader, new Effect_1.default((proposal) => {
            var _a;
            const { computer, person } = sides(proposal.negotiation()), { over, raised } = (_a = handed.get(proposal)) !== null && _a !== void 0 ? _a : {
                over: 0,
                raised: null,
            };
            onDealt(computer, person, over, raised);
        })));
    }
    (0, table_1.registerTable)(game, prefix, [
        ...rules
            .entries()
            .map((rule) => rule.id())
            .filter((id) => { var _a; return (_a = id === null || id === void 0 ? void 0 : id.startsWith(`${leaders.meetingStepRule}/`)) !== null && _a !== void 0 ? _a : false; }),
        ...steps.map((_, index) => `${step}/${index}`),
    ], {
        sides: sidesOf,
        isPatient,
        mayPropose: isPatient,
        // A call to war, or to end a treaty, is only for a yes or a no.
        isNegotiable: (negotiation, raised) => raised instanceof DemandTribute_1.default ||
            raised instanceof ExchangeKnowledge_1.default ||
            raised instanceof OfferPeace_1.default,
        leastFor: (negotiation, raised) => raised instanceof DemandTribute_1.default
            ? (0, worth_1.worthOf)(game, raised.deal(), sides(negotiation).computer).gains *
                exports.SETTLES_FOR
            : 0,
        // A demand is met by anything worth enough, which `leastFor` has seen to.
        settles: (negotiation, raised, deal) => raised instanceof DemandTribute_1.default ||
            deal
                .terms()
                .some((term) => term instanceof
                (raised instanceof OfferPeace_1.default ? PeaceTerm_1.default : AdvanceTerm_1.default)),
        // The set's own rules would give what was raised as well, as no deal of its own was carried out. A peace is seen to
        //  as the deal is accepted, above.
        onSettled: (negotiation, raised) => {
            if (!(raised instanceof OfferPeace_1.default)) {
                (0, meeting_1.calm)(raised);
            }
        },
        agreed: (raised) => raised instanceof OfferPeace_1.default ? exports.WELCOMES_PEACE : exports.CARRIES_ON,
        during,
    });
};
exports.registerLeaders = registerLeaders;
exports.default = exports.registerLeaders;
//# sourceMappingURL=leaders.js.map