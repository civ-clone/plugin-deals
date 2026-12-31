"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.toldOf = exports.failureOf = exports.dealPut = exports.tableBetween = exports.DECLINE = exports.ACCEPT = void 0;
const rows_1 = require("./rows");
const offers_1 = require("@civ-clone/base-diplomacy/lib/offers");
const Deal_1 = __importDefault(require("@civ-clone/core-deal/Deal"));
const Offer_1 = __importDefault(require("@civ-clone/base-diplomacy/Offer"));
const PeaceTerm_1 = __importDefault(require("@civ-clone/base-deal-term-peace/PeaceTerm"));
const TermOffered_1 = __importDefault(require("@civ-clone/base-diplomacy/Rules/TermOffered"));
const settle_1 = require("@civ-clone/core-deal/settle");
// The answers to an offer, as the table's window gives them.
exports.ACCEPT = 'accept', exports.DECLINE = 'decline';
const dependenciesOf = (game) => ({
    interactionRegistry: game.interactions,
    ruleRegistry: game.rules,
}), 
// The one who is called that, if `player` may send them an offer.
otherNamed = (game, player, civilization) => {
    var _a;
    return (_a = game.players
        .entries()
        .find((other) => {
        var _a;
        return other !== player &&
            ((_a = other.civilization()) === null || _a === void 0 ? void 0 : _a.constructor.name) === civilization &&
            (0, offers_1.mayOffer)(dependenciesOf(game), player, other);
    })) !== null && _a !== void 0 ? _a : null;
}, 
// Theirs, waiting on the player's answer.
theirsTo = (game, player, other) => {
    var _a;
    return (_a = (0, offers_1.offersPutTo)(dependenciesOf(game), player).find((offer) => offer.by() === other)) !== null && _a !== void 0 ? _a : null;
}, asOffer = (game, deal) => new Offer_1.default(deal, game.rules, game.turn), 
// Whether `term` can be on an offer that `player` sends, whoever gives it, which says nothing of what either has.
mayBeOn = (game, player, other, term) => {
    const deal = new Deal_1.default(player, other, term), answers = game.rules.process(TermOffered_1.default, term, deal, asOffer(game, deal));
    return answers.length > 0 && answers.every((answer) => answer);
}, couldPut = (game, player, other) => {
    var _a, _b;
    return (0, rows_1.offersOf)(game, player, other, {
        mayAsk: (term) => mayBeOn(game, player, other, term),
        putAs: (deal) => asOffer(game, deal),
        standing: (_b = (_a = theirsTo(game, player, other)) === null || _a === void 0 ? void 0 : _a.deal()) !== null && _b !== void 0 ? _b : null,
    });
};
/**
 * What `player`'s page is told of the table with the person called `civilization`, or `null` if they can't be sent an
 *  offer. With the id of an offer of theirs that's waiting on the player's answer, `answering`, it starts with that, and
 *  otherwise with what the player has sent them. There's none for an offer that no longer waits.
 *
 * It says nothing of how much gold the other has without an embassy. Which advances each has that the other lacks is there to
 *  see, as in talks, and a city that isn't there to give is one they haven't seen.
 */
const tableBetween = (game, player, civilization, answering = null) => {
    const other = otherNamed(game, player, civilization);
    if (other === null) {
        return null;
    }
    const waiting = theirsTo(game, player, other);
    if (answering !== null && (waiting === null || waiting === void 0 ? void 0 : waiting.id()) !== answering) {
        return null;
    }
    const offers = couldPut(game, player, other), rows = [...offers.values()].map(({ row }) => row), theirs = answering === null ? null : waiting, ours = (0, offers_1.standingOffer)(dependenciesOf(game), player, other), put = (offer) => offer === null ? [] : (0, rows_1.putOf)(offer.deal(), player, offers);
    return {
        own: rows.filter(({ from }) => from === 'own'),
        other: rows.filter(({ from }) => from === 'other'),
        both: rows.filter(({ from }) => from === 'both'),
        start: put(theirs !== null && theirs !== void 0 ? theirs : ours),
        standing: theirs === null
            ? null
            : { put: put(theirs), accept: exports.ACCEPT, decline: exports.DECLINE },
        perTurn: (0, rows_1.perTurnOf)(game, player, other),
        others: [],
    };
};
exports.tableBetween = tableBetween;
const dealFrom = (game, player, other, put) => {
    if (!Array.isArray(put)) {
        return { failure: 'gone', id: null };
    }
    const terms = (0, rows_1.termsPut)(couldPut(game, player, other), put);
    if ('failure' in terms) {
        return terms;
    }
    // What was on their offer is there to keep, but may only be for them to send: it could never be agreed to on this one.
    const unfit = terms.find((term) => term.from() === other && !mayBeOn(game, player, other, term));
    return unfit === undefined
        ? new Deal_1.default(player, other, ...terms)
        : { failure: 'unavailable', id: (0, rows_1.rowOf)(unfit, player).id };
};
/** The deal `player` is offering `other`, or `null` if what their page sent isn't one. */
const dealPut = (game, player, other, put) => {
    const deal = dealFrom(game, player, other, put);
    return deal instanceof Deal_1.default ? deal : null;
};
exports.dealPut = dealPut;
/**
 * Why `player` couldn't send or accept `put`, or `null` if they could, as far as they may know: that the other player can't
 *  give something isn't said. `accepting` is the id of the offer of theirs that it is, unchanged, which may have lapsed.
 */
const failureOf = (game, player, civilization, put, accepting = null) => {
    var _a;
    const other = otherNamed(game, player, civilization);
    if (other === null) {
        return { failure: 'gone', id: null };
    }
    const theirs = accepting === null ? null : theirsTo(game, player, other);
    if (accepting !== null && (theirs === null || theirs === void 0 ? void 0 : theirs.id()) !== accepting) {
        return { failure: 'lapsed', id: null };
    }
    const deal = (_a = theirs === null || theirs === void 0 ? void 0 : theirs.deal()) !== null && _a !== void 0 ? _a : dealFrom(game, player, other, put);
    if (!(deal instanceof Deal_1.default)) {
        return deal;
    }
    const failure = (0, settle_1.checkSide)(deal, player, game.rules, theirs !== null && theirs !== void 0 ? theirs : asOffer(game, deal));
    return failure === null
        ? null
        : {
            failure: failure.reason,
            id: failure.term === null ? null : (0, rows_1.rowOf)(failure.term, player).id,
        };
};
exports.failureOf = failureOf;
/**
 * What `player` is told is on `offer`, or `null` for peace alone, which needs no table: unless it would break an agreement
 *  of theirs, which the table warns them of before they accept.
 */
const toldOf = (game, offer, player) => {
    const terms = offer.deal().terms();
    return terms.every((term) => term instanceof PeaceTerm_1.default) &&
        (0, rows_1.brokenBy)(game, terms, player).length === 0
        ? null
        : { ours: offer.by() === player, rows: (0, rows_1.rowsOf)(offer.deal(), player) };
};
exports.toldOf = toldOf;
//# sourceMappingURL=between.js.map