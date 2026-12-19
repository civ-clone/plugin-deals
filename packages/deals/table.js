"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerTable = exports.raisedIn = exports.wouldTake = exports.AGREED = void 0;
const Accept_1 = __importDefault(require("@civ-clone/core-diplomacy/Proposal/Accept"));
const Accepted_1 = __importDefault(require("@civ-clone/core-diplomacy/Rules/Proposal/Accepted"));
const Criterion_1 = __importDefault(require("@civ-clone/core-rule/Criterion"));
const Decline_1 = __importDefault(require("@civ-clone/core-diplomacy/Proposal/Decline"));
const Dialogue_1 = __importDefault(require("@civ-clone/core-diplomacy/Negotiation/Dialogue"));
const Effect_1 = __importDefault(require("@civ-clone/core-rule/Effect"));
const Proposal_1 = __importDefault(require("@civ-clone/core-diplomacy/Negotiation/Proposal"));
const ProposeDeal_1 = __importDefault(require("@civ-clone/core-diplomacy/Negotiation/ProposeDeal"));
const Resolution_1 = __importDefault(require("@civ-clone/core-diplomacy/Proposal/Resolution"));
const Resolved_1 = __importDefault(require("@civ-clone/core-diplomacy/Rules/Proposal/Resolved"));
const Step_1 = __importDefault(require("@civ-clone/core-diplomacy/Rules/Negotiation/Step"));
const TableDeal_1 = __importDefault(require("./TableDeal"));
const Terminate_1 = __importDefault(require("@civ-clone/core-diplomacy/Negotiation/Terminate"));
const settle_1 = require("@civ-clone/core-deal/settle");
const counter_1 = require("./counter");
const judge_1 = require("./judge");
const knows_1 = require("./knows");
/** What the computer player says once a deal has taken the place of what it raised, before it goes on. */
exports.AGREED = 'deals.agreed';
/** As many of the table's steps as a meeting is ever at once offered: one `Step` rule each. */
const STEPS = 3;
// Who answers for the computer players in each game.
const asks = new WeakMap();
/**
 * What the computer player in `negotiation` would say to `deal`, if the person put it on `blank`, or `null` where there is
 *  nobody to say. Nothing is said in the talks, so it costs no patience.
 */
const wouldTake = (game, negotiation, deal, blank) => {
    var _a;
    for (const ask of (_a = asks.get(game)) !== null && _a !== void 0 ? _a : []) {
        const would = ask(negotiation, deal, blank);
        if (would !== null) {
            return would;
        }
    }
    return null;
};
exports.wouldTake = wouldTake;
// The deal a computer player would take in place of the one it refused.
const counters = new WeakMap(), 
// What the computer player raised that a deal has settled, and the answer that agreed the deal.
settled = new WeakSet(), settledBy = new WeakMap();
/**
 * What the computer player raised and the person hasn't answered, having gone to the table instead, or `null`. Nothing
 *  but the table's own deals can come after it.
 */
const raisedIn = (negotiation, computer) => {
    const raised = [...negotiation.interactions()]
        .reverse()
        .find((action) => action instanceof Proposal_1.default &&
        !(action instanceof TableDeal_1.default) &&
        !(action instanceof Dialogue_1.default) &&
        action.by() === computer);
    return raised instanceof ProposeDeal_1.default &&
        raised.deal() !== null &&
        !raised.resolved() &&
        !settled.has(raised)
        ? raised
        : null;
};
exports.raisedIn = raisedIn;
const NONE = { alone: false, steps: [] };
/**
 * Puts the table in a rule set's meetings between a computer player and a person. `own` is the ids of its `Step` rules,
 *  which are kept for everything else.
 *
 * - The person may put a deal on the table whenever they could propose something, and in place of a yes or a no to most
 *   of what the computer player raises.
 * - The computer player agrees, or refuses and may then put back a deal it would take.
 * - What it raised stands, unanswered, until a deal settles it or the person answers it. Settled, the rule set hears it
 *   as accepted, and nothing but the deal is given.
 */
const registerTable = (game, prefix, own, talks) => {
    var _a;
    const { rules } = game, blank = (person, negotiation) => new TableDeal_1.default(person, negotiation, {}, rules), 
    // What the computer player makes of `deal`, which the person has put as `put`, or could.
    would = (negotiation, computer, deal, put) => {
        const raised = (0, exports.raisedIn)(negotiation, computer);
        return talks.during(negotiation, () => {
            // It can't be made, for want of something the person wasn't told of (`ownFailure`): a plain no.
            if ((0, settle_1.checkDeal)(deal, rules, put) !== null) {
                return { would: 'never', terms: [] };
            }
            const least = raised === null ? 0 : talks.leastFor(negotiation, raised), judged = (0, judge_1.judge)(game, deal, computer, least);
            if (judged.answer === 'agreed') {
                return { would: 'agreed' };
            }
            const counter = (0, counter_1.counterTo)(game, deal, computer, least, true);
            // Not one that the person couldn't agree to, such as a war on someone they haven't met.
            if (counter !== null &&
                (0, settle_1.checkDeal)(counter, rules, new TableDeal_1.default(computer, negotiation, { deal: counter }, rules)) === null) {
                return { would: 'instead', deal: counter };
            }
            // As much as it would agree to still has to be paid for.
            return judged.answer === 'short' ||
                judged.refusals.every(({ atMost }) => atMost !== undefined)
                ? { would: 'short' }
                : {
                    would: 'never',
                    terms: judged.refusals.flatMap(({ reason, term }) => term === null ||
                        // That it hasn't the gold is only for someone with an embassy to hear.
                        (reason === 'could-not-keep' &&
                            term.from() === computer &&
                            !(0, knows_1.knowsOf)(game, deal.by(), computer))
                        ? []
                        : [term]),
                };
        });
    }, 
    // The computer player's answer to a deal the person put.
    answerTo = (negotiation, computer, put) => {
        const deal = put.deal(), answer = deal === null ? null : would(negotiation, computer, deal, put);
        if ((answer === null || answer === void 0 ? void 0 : answer.would) === 'agreed') {
            return new Accept_1.default(computer, put, rules);
        }
        const refusal = new Decline_1.default(computer, put, rules);
        if ((answer === null || answer === void 0 ? void 0 : answer.would) === 'instead') {
            counters.set(refusal, answer.deal);
        }
        return refusal;
    }, 
    // The person's answers to a deal of the computer player's, or another of their own.
    answers = (negotiation, person, proposal) => [
        // One they can no longer make is only refused.
        ...((0, settle_1.checkDeal)(proposal.deal(), rules, proposal) === null
            ? [new Accept_1.default(person, proposal, rules)]
            : []),
        new Decline_1.default(person, proposal, rules),
        ...(talks.isPatient(negotiation) ? [blank(person, negotiation)] : []),
    ], ownRules = own.map((id) => {
        const rule = rules.getById(id);
        if (rule === null) {
            throw new TypeError(`There is no rule '${id}' to put the table beside.`);
        }
        return rule;
    }), ownSteps = (negotiation) => ownRules
        .filter((rule) => rule.enabled() && rule.validate(negotiation))
        .map((rule) => rule.process(negotiation)), work = (negotiation) => {
        var _a, _b, _c, _d;
        const sides = talks.sides(negotiation), last = negotiation.lastInteraction();
        if (sides === null || last === null || negotiation.terminated()) {
            return NONE;
        }
        const { computer, person } = sides;
        if (last instanceof TableDeal_1.default && !last.resolved()) {
            return {
                alone: true,
                steps: last.by() === person
                    ? [answerTo(negotiation, computer, last)]
                    : answers(negotiation, person, last),
            };
        }
        if (last instanceof Resolution_1.default && last.proposal() instanceof TableDeal_1.default) {
            const counter = counters.get(last);
            if (counter !== undefined) {
                return {
                    alone: true,
                    steps: [
                        new TableDeal_1.default(computer, negotiation, { deal: counter }, rules),
                    ],
                };
            }
            const done = settledBy.get(last);
            if (done !== undefined) {
                return {
                    alone: true,
                    steps: [
                        new Dialogue_1.default(computer, (_b = (_a = talks.agreed) === null || _a === void 0 ? void 0 : _a.call(talks, done)) !== null && _b !== void 0 ? _b : exports.AGREED, negotiation, rules),
                    ],
                };
            }
            const raised = (0, exports.raisedIn)(negotiation, computer);
            if (raised !== null) {
                return { alone: true, steps: answers(negotiation, person, raised) };
            }
        }
        const offered = ownSteps(negotiation).filter((step) => step.by() === person), mayPropose = offered.some((step) => step instanceof Terminate_1.default) &&
            ((_d = (_c = talks.mayPropose) === null || _c === void 0 ? void 0 : _c.call(talks, negotiation)) !== null && _d !== void 0 ? _d : true), mayNegotiate = last instanceof ProposeDeal_1.default &&
            last.deal() !== null &&
            last.by() === computer &&
            // What a Senate makes them accept can't be bargained over.
            offered.some((step) => step instanceof Decline_1.default) &&
            talks.isPatient(negotiation) &&
            talks.isNegotiable(negotiation, last);
        return mayPropose || mayNegotiate
            ? { alone: false, steps: [blank(person, negotiation)] }
            : NONE;
    }, worked = new WeakMap(), 
    // Worked out once for each point in the meeting: every rule asks, in its criteria and again in its effect.
    stepsOf = (negotiation) => {
        const last = negotiation.lastInteraction(), key = `${negotiation.interactions().length}:${last instanceof Resolution_1.default
            ? last.proposal().resolved()
            : last instanceof Proposal_1.default && last.resolved()}`, kept = worked.get(negotiation);
        if (kept !== undefined && kept.key === key) {
            return kept.steps;
        }
        const steps = work(negotiation);
        worked.set(negotiation, { key, steps });
        return steps;
    }, raisedWith = (resolution, proposal) => {
        var _a, _b, _c;
        const negotiation = proposal.negotiation(), sides = resolution instanceof Accept_1.default && proposal instanceof TableDeal_1.default
            ? talks.sides(negotiation)
            : null, raised = sides === null ? null : (0, exports.raisedIn)(negotiation, sides.computer), agreed = (_c = (_b = (_a = proposal).settled) === null || _b === void 0 ? void 0 : _b.call(_a)) !== null && _c !== void 0 ? _c : null;
        return raised !== null &&
            agreed !== null &&
            talks.settles(negotiation, raised, agreed)
            ? raised
            : null;
    };
    asks.set(game, [
        ...((_a = asks.get(game)) !== null && _a !== void 0 ? _a : []),
        (negotiation, deal, blank) => {
            const sides = talks.sides(negotiation);
            return sides === null
                ? null
                : would(negotiation, sides.computer, deal, blank);
        },
    ]);
    ownRules.forEach((rule) => rules.replace(rule.id(), Object.assign(new Step_1.default(rule.id(), rule.priority(), new Criterion_1.default((negotiation) => rule.enabled() &&
        !stepsOf(negotiation).alone &&
        rule.validate(negotiation)), new Effect_1.default((negotiation) => rule.process(negotiation))), 
    // It still says what it does.
    { descriptions: () => rule.descriptions() })));
    rules.register(...Array.from({ length: STEPS }, (_, index) => new Step_1.default(`${prefix}:negotiation/step/table/${index}`, new Criterion_1.default((negotiation) => stepsOf(negotiation).steps[index] !== undefined), new Effect_1.default((negotiation) => stepsOf(negotiation).steps[index]))), new Resolved_1.default(`${prefix}:proposal/resolved/settles-raised`, new Criterion_1.default((resolution, proposal) => raisedWith(resolution, proposal) !== null), new Effect_1.default(async (resolution, proposal) => {
        const raised = raisedWith(resolution, proposal);
        settled.add(raised);
        settledBy.set(resolution, raised);
        if (talks.onSettled !== undefined) {
            await talks.onSettled(raised.negotiation(), raised, proposal.settled());
            return;
        }
        const { person } = talks.sides(raised.negotiation()), accept = new Accept_1.default(person, raised, rules);
        await Promise.all(rules.process(Resolved_1.default, accept, raised));
        await Promise.all(rules.process(Accepted_1.default, raised));
    })));
};
exports.registerTable = registerTable;
//# sourceMappingURL=table.js.map