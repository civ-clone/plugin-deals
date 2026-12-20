"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerTable = exports.raisedIn = exports.wouldGive = exports.wouldTake = exports.AGREED = void 0;
const Accept_1 = __importDefault(require("@civ-clone/core-diplomacy/Proposal/Accept"));
const Accepted_1 = __importDefault(require("@civ-clone/core-diplomacy/Rules/Proposal/Accepted"));
const Criterion_1 = __importDefault(require("@civ-clone/core-rule/Criterion"));
const Deal_1 = __importDefault(require("@civ-clone/core-deal/Deal"));
const Decline_1 = __importDefault(require("@civ-clone/core-diplomacy/Proposal/Decline"));
const EachTurnTerm_1 = __importDefault(require("@civ-clone/base-deal-term-gold-each-turn/EachTurnTerm"));
const Dialogue_1 = __importDefault(require("@civ-clone/core-diplomacy/Negotiation/Dialogue"));
const Effect_1 = __importDefault(require("@civ-clone/core-rule/Effect"));
const GoldTerm_1 = __importDefault(require("@civ-clone/base-deal-term-gold/GoldTerm"));
const Proposal_1 = __importDefault(require("@civ-clone/core-diplomacy/Negotiation/Proposal"));
const ProposeDeal_1 = __importDefault(require("@civ-clone/core-diplomacy/Negotiation/ProposeDeal"));
const Resolution_1 = __importDefault(require("@civ-clone/core-diplomacy/Proposal/Resolution"));
const Resolved_1 = __importDefault(require("@civ-clone/core-diplomacy/Rules/Proposal/Resolved"));
const Step_1 = __importDefault(require("@civ-clone/core-diplomacy/Rules/Negotiation/Step"));
const TableDeal_1 = __importDefault(require("./TableDeal"));
const Terminate_1 = __importDefault(require("@civ-clone/core-diplomacy/Negotiation/Terminate"));
const amounts_1 = require("./amounts");
const settle_1 = require("@civ-clone/core-deal/settle");
const terms_1 = require("@civ-clone/core-deal/terms");
const counter_1 = require("./counter");
const giveFor_1 = require("./giveFor");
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
 *  nobody to say. Nothing is said in the talks, so it costs no patience. `same` is the step of the rule set's own that
 *  putting it would take instead, if there is one (`sameIn`).
 */
const wouldTake = (game, negotiation, deal, blank, same = null) => {
    var _a;
    for (const { ask } of (_a = asks.get(game)) !== null && _a !== void 0 ? _a : []) {
        const would = ask(negotiation, deal, blank, same);
        if (would !== null) {
            return would;
        }
    }
    return null;
};
exports.wouldTake = wouldTake;
/**
 * What the computer player in `negotiation` would give for `deal`, on which only the person gives anything (`giveFor`). It
 *  is only for when it's asked: put as it is, `deal` is a present, and taken as one. It is `null` where they can't ask that:
 *  what it raised has to be met or refused first. `same` is as for `wouldTake`.
 */
const wouldGive = (game, negotiation, deal, same = null) => {
    var _a;
    for (const { give } of (_a = asks.get(game)) !== null && _a !== void 0 ? _a : []) {
        const given = give(negotiation, deal, same);
        if (given !== null) {
            return given;
        }
    }
    return null;
};
exports.wouldGive = wouldGive;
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
    // Why nothing the person could add to `deal` would do.
    whyNot = (negotiation, computer, deal, least) => {
        const added = [], person = deal.by();
        // What it wants on it first may be wanting something itself, such as a war before peace.
        for (let tries = 0; tries <= deal.terms().length + STEPS; tries++) {
            const now = new Deal_1.default(person, computer, ...deal.terms(), ...added), judged = (0, judge_1.judge)(game, now, computer, least);
            if (added.length > 0 &&
                (0, settle_1.checkDeal)(now, rules, new TableDeal_1.default(computer, negotiation, { deal: now }, rules)) !== null) {
                break;
            }
            const refusals = judged.answer === 'refused' ? judged.refusals : [], stopping = refusals.filter(({ atMost, wants }) => atMost === undefined && wants === undefined), wanted = (0, counter_1.wantedBy)(refusals);
            if (stopping.length > 0) {
                return {
                    would: 'never',
                    terms: stopping.flatMap(({ term }) => term !== null && deal.terms().includes(term) ? [term] : []),
                };
            }
            if (wanted.length > 0) {
                added.push(...wanted);
                continue;
            }
            // As much as it would agree to still has to be paid for.
            return judged.answer === 'agreed'
                ? { would: 'never', terms: [] }
                : { would: 'short' };
        }
        return { would: 'never', terms: [] };
    }, 
    // What `deal` has of the computer player's gold, where only its having that much would say that it has it.
    hiddenIn = (deal, computer) => (0, knows_1.knowsOf)(game, deal.by(), computer)
        ? []
        : deal
            .terms(computer)
            .filter((term) => term instanceof GoldTerm_1.default || term instanceof EachTurnTerm_1.default), 
    // What `deal` has more of than the computer player has to give: `fewer` is `deal` with as many as there are, and without
    //  any there are none of, or `null` where that's no less, or leaves nothing of theirs. `none` is those there are none of.
    //  How much gold it has is never told this way.
    asManyAsThereAre = (deal, computer) => {
        const most = (term) => {
            var _a;
            const all = (0, terms_1.choicesOf)(computer, term.to(), term.constructor, rules).find((choice) => choice.isSameAs(term));
            return all === undefined ? 0 : (_a = (0, amounts_1.amountOf)(all)) !== null && _a !== void 0 ? _a : 0;
        }, over = new Map(deal
            .terms(computer)
            .filter((term) => (0, amounts_1.amountOf)(term) !== null &&
            !(term instanceof GoldTerm_1.default || term instanceof EachTurnTerm_1.default))
            .map((term) => [term, most(term)])
            .filter(([term, has]) => has < (0, amounts_1.amountOf)(term))), none = [...over.keys()].filter((term) => over.get(term) < 1), left = deal
            .terms()
            .filter((term) => !none.includes(term))
            .map((term) => over.has(term) ? (0, amounts_1.withAmount)(term, over.get(term)) : term);
        return {
            fewer: over.size > 0 && left.some((term) => term.from() === computer)
                ? new Deal_1.default(deal.by(), computer, ...left)
                : null,
            none,
        };
    }, 
    // That it won't. With `hidden` on it, what it names is the same whether or not it has that.
    never = (negotiation, computer, deal, put, least, hidden) => {
        const rest = deal.terms().filter((term) => !hidden.includes(term)), left = new Deal_1.default(deal.by(), computer, ...rest);
        if (rest.length === 0 || (0, settle_1.checkDeal)(left, rules, put) !== null) {
            return { would: 'never', terms: [] };
        }
        const why = whyNot(negotiation, computer, left, least);
        return why.would === 'never' ? why : { would: 'never', terms: [] };
    }, 
    // What the computer player makes of `deal`, which the person has put as `put`, or could.
    would = (negotiation, computer, deal, put, same = null) => {
        const raised = (0, exports.raisedIn)(negotiation, computer), hidden = hiddenIn(deal, computer), isAsked = negotiation.lastInteraction() !== put;
        // Agreeing to what it put itself.
        if (same instanceof Accept_1.default) {
            return { would: 'agreed' };
        }
        return talks.during(negotiation, () => {
            var _a, _b;
            const said = same instanceof ProposeDeal_1.default
                ? (_b = (_a = talks.wouldSay) === null || _a === void 0 ? void 0 : _a.call(talks, negotiation, same)) !== null && _b !== void 0 ? _b : null
                : null;
            if (said === 'agreed') {
                return { would: 'agreed' };
            }
            const least = raised === null ? 0 : talks.leastFor(negotiation, raised);
            const canBeMade = (0, settle_1.checkDeal)(deal, rules, put) === null, { fewer, none } = canBeMade
                ? { fewer: null, none: [] }
                : asManyAsThereAre(deal, computer), asked = fewer !== null && fewer !== void 0 ? fewer : deal, 
            // `asked` as the computer player would put it.
            made = new Deal_1.default(computer, deal.by(), ...asked.terms()), 
            // Not one that the person couldn't agree to, such as a war on someone they haven't met.
            canBePut = (one) => (0, settle_1.checkDeal)(one, rules, new TableDeal_1.default(computer, negotiation, { deal: one }, rules)) === null;
            // It can't be made, for want of something the person wasn't told of (`ownFailure`): a plain no, unless all that's
            //  wrong is that it asks for more of something than there is.
            if (fewer === null ? !canBeMade : !canBePut(made)) {
                return said === 'asks'
                    ? { would: 'asks' }
                    : hidden.length > 0
                        ? never(negotiation, computer, deal, put, least, hidden)
                        : { would: 'never', terms: none };
            }
            const judged = (0, judge_1.judge)(game, asked, computer, least);
            if (judged.answer === 'agreed') {
                return said === 'refused'
                    ? { would: 'never', terms: [] }
                    : said === 'asks'
                        ? { would: 'asks' }
                        : fewer === null
                            ? { would: 'agreed' }
                            : { would: 'instead', deal: made };
            }
            const counter = (0, counter_1.counterTo)(game, asked, computer, least, true);
            if (counter !== null && canBePut(counter)) {
                return { would: 'instead', deal: counter };
            }
            if (said === 'asks') {
                return { would: 'asks' };
            }
            return hidden.length > 0
                ? never(negotiation, computer, deal, put, least, hidden)
                : whyNot(negotiation, computer, asked, least);
        }, isAsked);
    }, 
    // `deal` with no more of anything on it than the computer player would count on the person for.
    keptTo = (deal, computer) => {
        const judged = (0, judge_1.judge)(game, deal, computer), refusals = judged.answer === 'refused' ? judged.refusals : [], lowered = new Map(refusals.flatMap(({ atMost, term }) => atMost === undefined || term === null ? [] : [[term, atMost]]));
        // Each time there is less of something, so it ends.
        return refusals.length === 0 || lowered.size < refusals.length
            ? deal
            : keptTo(new Deal_1.default(deal.by(), deal.other(), ...deal.terms().map((term) => { var _a; return (_a = lowered.get(term)) !== null && _a !== void 0 ? _a : term; })), computer);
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
        {
            ask: (negotiation, deal, blank, same) => {
                const sides = talks.sides(negotiation);
                return sides === null
                    ? null
                    : would(negotiation, sides.computer, deal, blank, same);
            },
            give: (negotiation, deal, same) => {
                const sides = talks.sides(negotiation);
                return sides === null ||
                    same instanceof Accept_1.default ||
                    (0, exports.raisedIn)(negotiation, sides.computer) !== null
                    ? null
                    : talks.during(negotiation, () => {
                        const kept = keptTo(deal, sides.computer), given = (0, giveFor_1.giveFor)(game, kept, sides.computer);
                        return given !== null
                            ? { would: 'instead', deal: given }
                            : kept !== deal
                                ? { would: 'instead', deal: kept }
                                : { would: 'nothing' };
                    }, true);
            },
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