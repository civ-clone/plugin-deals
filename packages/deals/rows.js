"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.askedOn = exports.putOn = exports.termsPut = exports.tableOf = exports.startOf = exports.putOf = exports.offersOf = exports.rowsOf = exports.rowsOfTerms = exports.rowOf = exports.perTurnOf = exports.brokenBy = exports.keyOf = exports.nameOf = void 0;
const countersigned_1 = require("./countersigned");
const settle_1 = require("@civ-clone/core-deal/settle");
const amounts_1 = require("./amounts");
const Accept_1 = __importDefault(require("@civ-clone/core-diplomacy/Proposal/Accept"));
const Deal_1 = __importDefault(require("@civ-clone/core-deal/Deal"));
const City_1 = __importDefault(require("@civ-clone/core-city/City"));
const CityTerm_1 = __importDefault(require("@civ-clone/base-deal-term-city/CityTerm"));
const Decline_1 = __importDefault(require("@civ-clone/core-diplomacy/Proposal/Decline"));
const OpenTerm_1 = __importDefault(require("@civ-clone/core-deal/OpenTerm"));
const Player_1 = __importDefault(require("@civ-clone/core-player/Player"));
const ProposeDeal_1 = __importDefault(require("@civ-clone/core-diplomacy/Negotiation/ProposeDeal"));
const Resolution_1 = __importDefault(require("@civ-clone/core-diplomacy/Proposal/Resolution"));
const TableDeal_1 = __importDefault(require("./TableDeal"));
const TermAsked_1 = __importDefault(require("./Rules/TermAsked"));
const TermBreaks_1 = __importDefault(require("./Rules/TermBreaks"));
const Terminate_1 = __importDefault(require("@civ-clone/core-diplomacy/Negotiation/Terminate"));
const Unit_1 = __importDefault(require("@civ-clone/core-unit/Unit"));
const reply_1 = require("./reply");
const terms_1 = require("@civ-clone/core-deal/terms");
const gold_1 = require("./gold");
const kinds_1 = require("./kinds");
const worth_1 = require("./worth");
const knows_1 = require("./knows");
const table_1 = require("./table");
// The most gold that can be put, so that no sum of it goes wrong.
const MOST = 1e6;
const nameOf = (value) => typeof value === 'function'
    ? value.name
    : value instanceof Player_1.default
        ? value.civilization().constructor.name
        : value instanceof Unit_1.default
            ? value.sourceClass().name
            : value instanceof City_1.default
                ? value.name()
                : String(value), 
// Which one of its kind it is, where there's more than one that reads the same.
keyOf = (value) => {
    var _a, _b;
    return typeof value === 'function'
        ? value.name
        : (_b = (_a = value === null || value === void 0 ? void 0 : value.id) === null || _a === void 0 ? void 0 : _a.call(value)) !== null && _b !== void 0 ? _b : String(value);
};
exports.nameOf = nameOf, 
// Which one of its kind it is, where there's more than one that reads the same.
exports.keyOf = keyOf;
const sizeOf = (game, city) => { var _a, _b; return (_b = (_a = game.cityGrowth.getBy('city', city)[0]) === null || _a === void 0 ? void 0 : _a.size()) !== null && _b !== void 0 ? _b : 1; };
/** Whom `player` would break an agreement with by any of `terms`, each once. */
const brokenBy = (game, terms, player) => [
    ...new Set(terms.flatMap((term) => game.rules.process(TermBreaks_1.default, term, player).flat())),
];
exports.brokenBy = brokenBy;
const breaksOf = (game, terms, player) => {
    const names = (0, exports.brokenBy)(game, terms, player).map(exports.nameOf);
    return names.length === 0 ? {} : { breaks: names };
};
/** What `player`'s table says each gains a turn: `other`'s only with an embassy, as with their gold. */
const perTurnOf = (game, player, other) => ({
    own: (0, gold_1.goldPerTurn)(game, player),
    other: (0, knows_1.knowsOf)(game, player, other) ? (0, gold_1.goldPerTurn)(game, other) : null,
});
exports.perTurnOf = perTurnOf;
/** `term` as `player` is told of it. */
const rowOf = (term, player) => {
    const from = term.isTreaty()
        ? 'both'
        : term.from() === player
            ? 'own'
            : 'other', about = (0, amounts_1.aboutOf)(term);
    return {
        id: [
            term.constructor.name,
            from,
            ...about.map(([, value]) => (0, exports.keyOf)(value)),
        ].join(':'),
        kind: term.constructor.name,
        from,
        about: Object.fromEntries(about.flatMap(([key, value]) => [
            [key, (0, exports.nameOf)(value)],
            ...(value instanceof City_1.default
                ? [[`${key}Founder`, (0, exports.nameOf)(value.originalPlayer())]]
                : []),
        ])),
        amount: (0, amounts_1.amountOf)(term),
    };
};
exports.rowOf = rowOf;
/** `terms` as `player` is told of them: a treaty once, and nothing for what's still to be picked. */
const rowsOfTerms = (terms, player) => terms
    .filter((term) => !(term instanceof OpenTerm_1.default) &&
    (!term.isTreaty() || term.from() === player))
    .map((term) => (0, exports.rowOf)(term, player));
exports.rowsOfTerms = rowsOfTerms;
/** What is on `deal` as `player` is told of it. */
const rowsOf = (deal, player) => (0, exports.rowsOfTerms)(deal.terms(), player);
exports.rowsOf = rowsOf;
/**
 * Everything `player` could put to `other`, by its row's id. Of the other player's, only what the rules say may be asked
 *  for (`TermAsked`). `putAs` is what a deal is put as, for the rules, and `standing` a deal of the other player's, anything on
 *  which can be put back to them. `mayAsk` leaves out what could never be given to what it's put as, whoever has it.
 */
const offersOf = (game, player, other, { mayAsk = () => true, putAs, standing, }) => {
    const offers = new Map(), add = (terms, most) => {
        const row = (0, exports.rowOf)(terms[0], player);
        if (!offers.has(row.id)) {
            offers.set(row.id, {
                row: {
                    ...row,
                    most,
                    // What they can see of the other's cities is only ever how they were, unless they have an embassy.
                    ...(terms[0] instanceof CityTerm_1.default &&
                        (terms[0].from() === player || (0, knows_1.knowsOf)(game, player, other))
                        ? { size: sizeOf(game, terms[0].city()) }
                        : {}),
                    ...breaksOf(game, terms, player),
                },
                terms,
            });
        }
    }, 
    // Why `term` can't be given, whatever else is on the deal. What only the rest of it decides, such as gold each turn
    //  between two at war, who may end it in the same deal, is for when it's put.
    reason = (term) => {
        const deal = new Deal_1.default(player, other, ...(term.isTreaty() ? [term, (0, countersigned_1.countersigned)(term)] : [term])), failure = (0, settle_1.checkDeal)(deal, game.rules, putAs(deal));
        return failure === null || failure.term === null ? null : failure.reason;
    };
    (0, kinds_1.kindsIn)(game).forEach((kind) => {
        (0, terms_1.choicesOf)(player, other, kind, game.rules)
            .filter((term) => reason(term) === null)
            .forEach((term) => add(term.isTreaty() ? [term, (0, countersigned_1.countersigned)(term)] : [term], (0, amounts_1.amountOf)(term)));
        game.rules
            .process(TermAsked_1.default, other, player, kind)
            .flat()
            // A treaty is there already, from the player's own side. That the other can't give something isn't said: they
            //  refuse it.
            .filter(({ term }) => !term.isTreaty() && mayAsk(term))
            .forEach(({ term, most }) => add([term], most));
    });
    // What they have put themselves can be put back to them.
    standing === null || standing === void 0 ? void 0 : standing.terms().filter((term) => !(term instanceof OpenTerm_1.default) && !term.isTreaty()).forEach((term) => add([term], null));
    return offers;
};
exports.offersOf = offersOf;
/** `deal` as what a page puts, for whatever of it could be put. */
const putOf = (deal, player, offers) => (0, exports.rowsOf)(deal, player)
    .filter(({ id }) => offers.has(id))
    .map(({ id, amount }) => (amount === null ? { id } : { id, amount }));
exports.putOf = putOf;
/**
 * What the table starts with for `deal`, which was put to `player`: all of it that can be put. An open term, such as each
 *  side's advance in an exchange of knowledge, is put as whichever of what could fill it its receiver would most want, which
 *  the player can change. One that can be left empty, as help that needn't be given, is.
 */
const startOf = (game, deal, player, offers) => {
    const closed = (0, exports.putOf)(deal, player, offers), taken = new Set(closed.map(({ id }) => id)), picked = deal
        .terms()
        .filter((term) => term instanceof OpenTerm_1.default && !term.optional())
        .flatMap((open) => {
        const from = open.from() === player ? 'own' : 'other', worth = ({ terms }) => (0, worth_1.worthOf)(game, new Deal_1.default(open.from(), open.to(), ...terms), open.to())
            .gains, [best] = [...offers.values()]
            .filter(({ row, terms }) => row.from === from &&
            terms.length === 1 &&
            open.kinds().some((kind) => terms[0] instanceof kind) &&
            !taken.has(row.id))
            .sort((a, b) => worth(b) - worth(a));
        if (best === undefined) {
            return [];
        }
        taken.add(best.row.id);
        return [
            best.row.amount === null
                ? { id: best.row.id }
                : { id: best.row.id, amount: best.row.amount },
        ];
    });
    return [...closed, ...picked];
};
exports.startOf = startOf;
const dealOf = (step) => {
    const proposal = step instanceof Resolution_1.default ? step.proposal() : step;
    return proposal instanceof ProposeDeal_1.default ? proposal.deal() : null;
}, isClosed = (deal) => deal !== null && !deal.terms().some((term) => term instanceof OpenTerm_1.default), 
// The deal of the other player's that the steps answer.
standingIn = (steps) => {
    var _a;
    const answer = steps.find((step) => step instanceof Resolution_1.default && step.proposal() instanceof ProposeDeal_1.default);
    return (_a = answer === null || answer === void 0 ? void 0 : answer.proposal()) !== null && _a !== void 0 ? _a : null;
}, 
// The table the player's steps have, if they have one: theirs, and not put yet.
openIn = (choices, player) => {
    const steps = choices.map(({ step }) => step), blank = (0, reply_1.blankIn)(steps);
    if (blank === null || blank.by() !== player) {
        return null;
    }
    const negotiation = blank.negotiation(), other = negotiation.players().find((one) => one !== player);
    return other === undefined || negotiation.terminated()
        ? null
        : { blank, negotiation, other, steps };
};
/**
 * What `player`'s page is told of the table, at a step with these `choices`, or `null` if there is none to open. It says
 *  nothing of how much gold the other player has without an embassy. Which advances each has that the other lacks is there
 *  for all to see, as in a rule set's own talks.
 */
const tableOf = (game, player, choices) => {
    var _a;
    const open = openIn(choices, player);
    if (open === null) {
        return null;
    }
    const { blank, negotiation, other, steps } = open, proposal = standingIn(steps), standing = (_a = proposal === null || proposal === void 0 ? void 0 : proposal.deal()) !== null && _a !== void 0 ? _a : null, offers = (0, exports.offersOf)(game, player, other, { putAs: () => blank, standing }), rows = [...offers.values()].map(({ row }) => row), idOf = (matches) => { var _a, _b; return (_b = (_a = choices.find(({ step }) => matches(step))) === null || _a === void 0 ? void 0 : _a.id) !== null && _b !== void 0 ? _b : null; }, 
    // The last deal the player put, if it was refused.
    refused = [...negotiation.interactions()]
        .reverse()
        .find((action) => action instanceof TableDeal_1.default && action.by() === player), said = negotiation.interactions(), 
    // Unless one has been agreed to since, which is an end of it.
    wasRefused = refused !== undefined &&
        said.some((action) => action instanceof Decline_1.default && action.proposal() === refused) &&
        !said
            .slice(said.indexOf(refused))
            .some((action) => action instanceof Accept_1.default && action.proposal() instanceof TableDeal_1.default), 
    // Whichever was put last, so that a deal refused is there to be changed.
    start = wasRefused &&
        (!isClosed(standing) ||
            said.indexOf(refused) > said.indexOf(proposal))
        ? refused.deal()
        : standing, isOnTable = (deal) => isClosed(deal) &&
        deal.terms().every((term) => offers.has((0, exports.rowOf)(term, player).id));
    return {
        own: rows.filter(({ from }) => from === 'own'),
        other: rows.filter(({ from }) => from === 'other'),
        both: rows.filter(({ from }) => from === 'both'),
        start: start === null ? [] : (0, exports.startOf)(game, start, player, offers),
        standing: proposal === null
            ? null
            : {
                put: isClosed(standing) ? (0, exports.putOf)(standing, player, offers) : [],
                accept: idOf((step) => step instanceof Accept_1.default),
                decline: idOf((step) => step instanceof Decline_1.default),
            },
        others: choices
            .filter(({ step }) => {
            var _a, _b;
            return step !== blank &&
                !(step instanceof Resolution_1.default) &&
                !(step instanceof Terminate_1.default) &&
                // A demand is a threat, which asking for the same on the table isn't.
                (((_b = (_a = step).manner) === null || _b === void 0 ? void 0 : _b.call(_a)) === 'demand' ||
                    !isOnTable(dealOf(step)));
        })
            .map(({ id }) => id),
        perTurn: (0, exports.perTurnOf)(game, player, other),
    };
};
exports.tableOf = tableOf;
/**
 * The terms `put` is, out of what could be put, or why it isn't any. What a page sends is only ever taken as ids of what it
 *  could put, and whole amounts.
 */
const termsPut = (offers, put) => {
    if (put.length === 0) {
        return { failure: 'empty', id: null };
    }
    const terms = [], seen = new Set();
    for (const entry of put) {
        const id = typeof (entry === null || entry === void 0 ? void 0 : entry.id) === 'string' ? entry.id : '', offer = offers.get(id);
        if (offer === undefined) {
            return { failure: 'gone', id };
        }
        if (seen.has(id)) {
            return { failure: 'repeated', id };
        }
        seen.add(id);
        if (offer.row.amount === null) {
            terms.push(...offer.terms);
            continue;
        }
        const { amount } = entry, [term] = offer.terms;
        if (!Number.isInteger(amount) || amount < 1 || amount > MOST) {
            return { failure: 'invalid', id };
        }
        terms.push((0, amounts_1.withAmount)(term, amount));
    }
    return terms;
};
exports.termsPut = termsPut;
/**
 * Puts `put` on the table, at a step with these `choices`: the id of the choice to answer with, or why it can't be, as far
 *  as `player` may know.
 */
const putOn = (game, player, choices, put) => {
    var _a, _b;
    const open = openIn(choices, player);
    if (open === null || !Array.isArray(put)) {
        return { failure: 'gone', id: null };
    }
    const { blank, other, steps } = open, terms = (0, exports.termsPut)((0, exports.offersOf)(game, player, other, {
        putAs: () => blank,
        standing: (_b = (_a = standingIn(steps)) === null || _a === void 0 ? void 0 : _a.deal()) !== null && _b !== void 0 ? _b : null,
    }), put);
    if ('failure' in terms) {
        return terms;
    }
    const reply = (0, reply_1.replyWith)(new Deal_1.default(player, other, ...terms), steps, game.rules);
    if ('reason' in reply) {
        return {
            failure: reply.reason,
            id: reply.term === null ? null : (0, exports.rowOf)(reply.term, player).id,
        };
    }
    const answer = choices.find(({ step }) => step === reply);
    return answer === undefined
        ? { failure: 'gone', id: null }
        : { answer: answer.id };
};
exports.putOn = putOn;
/**
 * What the other player would make of `put`, at a step with these `choices`, without its being said in the talks, or why it
 *  can't be put, as far as `player` may know. What it would take instead is only told where putting just that would be
 *  agreed to.
 *
 * Where only the player gives anything, they are asking what they would get for it.
 */
const askedOn = (game, player, choices, put) => {
    var _a, _b;
    const open = openIn(choices, player);
    if (open === null || !Array.isArray(put)) {
        return { failure: 'gone', id: null };
    }
    const { blank, negotiation, other, steps } = open, offers = (0, exports.offersOf)(game, player, other, {
        putAs: () => blank,
        standing: (_b = (_a = standingIn(steps)) === null || _a === void 0 ? void 0 : _a.deal()) !== null && _b !== void 0 ? _b : null,
    }), terms = (0, exports.termsPut)(offers, put);
    if ('failure' in terms) {
        return terms;
    }
    const deal = new Deal_1.default(player, other, ...terms), failure = (0, reply_1.ownFailure)(deal, blank, game.rules);
    if (failure !== null) {
        return {
            failure: failure.reason,
            id: failure.term === null ? null : (0, exports.rowOf)(failure.term, player).id,
        };
    }
    // As putting it would go: to the rule set's own talks, where it comes to the same as something on their menu.
    const askAbout = (asked) => (0, table_1.wouldTake)(game, negotiation, asked, blank, (0, reply_1.sameIn)(asked, steps)), 
    // `made` as the player would put it, or `null` where it isn't all theirs to put, or wouldn't do put by them.
    putInstead = (made) => {
        var _a;
        const instead = (0, exports.putOf)(made, player, offers), terms = (0, exports.termsPut)(offers, instead);
        return 'failure' in terms ||
            terms.length !== made.terms().length ||
            ((_a = askAbout(new Deal_1.default(player, other, ...terms))) === null || _a === void 0 ? void 0 : _a.would) !== 'agreed'
            ? null
            : instead;
    }, isGiving = deal
        .terms()
        .every((term) => !term.isTreaty() && term.from() === player), would = askAbout(deal);
    // Short of it, they may only have promised more than they have.
    if (isGiving && ((would === null || would === void 0 ? void 0 : would.would) === 'agreed' || (would === null || would === void 0 ? void 0 : would.would) === 'short')) {
        const given = (0, table_1.wouldGive)(game, negotiation, deal, (0, reply_1.sameIn)(deal, steps));
        if (given === null) {
            return would;
        }
        const instead = given.would === 'instead' ? putInstead(given.deal) : null;
        return instead === null
            ? would.would === 'agreed'
                ? { would: 'nothing' }
                : would
            : { would: 'instead', put: instead };
    }
    if (would === null) {
        return { failure: 'gone', id: null };
    }
    if (would.would === 'never') {
        return {
            would: 'never',
            ids: would.terms
                .map((term) => (0, exports.rowOf)(term, player).id)
                .filter((id) => offers.has(id)),
        };
    }
    if (would.would !== 'instead') {
        return would;
    }
    const instead = putInstead(would.deal);
    return instead === null
        ? { would: 'never', ids: [] }
        : { would: 'instead', put: instead };
};
exports.askedOn = askedOn;
//# sourceMappingURL=rows.js.map