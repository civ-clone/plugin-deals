"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getErrands = exports.NEAR_ENOUGH = void 0;
const Approaching_1 = __importDefault(require("@civ-clone/civ4/approaches/Rules/Approaching"));
const trade_1 = require("@civ-clone/deals/trade");
const judge_1 = require("@civ-clone/deals/judge");
const worth_1 = require("@civ-clone/deals/worth");
const AdvanceTerm_1 = __importDefault(require("@civ-clone/base-deal-term-advance/AdvanceTerm"));
const Deal_1 = __importDefault(require("@civ-clone/core-deal/Deal"));
const Effect_1 = __importDefault(require("@civ-clone/core-rule/Effect"));
const GoldTerm_1 = __importDefault(require("@civ-clone/base-deal-term-gold/GoldTerm"));
const MapsTerm_1 = __importDefault(require("@civ-clone/base-deal-term-maps/MapsTerm"));
const TermAvailable_1 = __importDefault(require("@civ-clone/core-deal/Rules/TermAvailable"));
const trading_1 = require("@civ-clone/civ4/diplomacy/lib/trading");
const terms_1 = require("@civ-clone/core-deal/terms");
/** What part of what it gets a leader has to give for it, for a trade to be worth putting to anybody. */
exports.NEAR_ENOUGH = 2 / 3;
/** The trades a leader comes to a person with: an advance for another, evened up in gold, and a map for a map. */
const getErrands = (game, prefix) => {
    const errand = (name, why, deal) => new Approaching_1.default(`${prefix}:approaching/${name}`, new Effect_1.default((leader, person) => ({
        why,
        deal: () => deal(leader, person),
    }))), 
    // Whether `from` may give `term`, and would: a person's to say for themself.
    isTradable = (term) => {
        const deal = new Deal_1.default(term.from(), term.to(), term);
        return (game.rules
            .process(TermAvailable_1.default, term, deal, null)
            .every((answer) => answer) &&
            (0, judge_1.refusalsOf)(game, deal, term.from()).length === 0);
    }, 
    // Only what they've learnt all that goes before, as with whatever else leaders come about.
    advances = (from, to) => (0, trading_1.advancesFor)(from, to, game)
        .map((advance) => new AdvanceTerm_1.default(from, to, advance))
        .filter(isTradable), maps = (from, to) => (0, terms_1.choicesOf)(from, to, MapsTerm_1.default, game.rules).filter(isTradable), any = (of) => { var _a; return (_a = of[Math.floor(game.rng() * of.length)]) !== null && _a !== void 0 ? _a : null; }, 
    // It never puts what it wouldn't agree to if it were asked.
    ifAgreed = (deal, leader) => (0, judge_1.judge)(game, deal, leader).answer === 'agreed' ? deal : null;
    return [
        errand('trade-advance', 'TradeTech', (leader, person) => {
            const wanted = any(advances(person, leader));
            if (wanted === null) {
                return null;
            }
            const given = any(advances(leader, person)), margin = 1 + (0, worth_1.marginWith)(game, leader, person), ours = (0, worth_1.termWorth)(game, wanted, leader), theirs = given === null ? 0 : (0, worth_1.termWorth)(game, given, person), 
            // What it wants besides, for what it thinks of them, or could add and still come out of it well enough.
            short = Math.ceil(theirs * margin - ours), spare = Math.floor(ours / margin - theirs), canPay = (from, to, most) => {
                const amount = Math.floor(Math.min(most, (0, trade_1.goldOf)(game, from)));
                return amount > 0 && isTradable(new GoldTerm_1.default(from, to, amount))
                    ? amount
                    : 0;
            }, asked = short > 0 ? canPay(person, leader, short) : 0, added = spare > 0
                ? canPay(leader, person, Math.min(spare, (0, trade_1.goldOf)(game, leader) * (1 - trade_1.KEPT)))
                : 0;
            // That it does well enough out of it is for `ifAgreed`.
            return theirs + added > (ours + asked) * exports.NEAR_ENOUGH
                ? ifAgreed(new Deal_1.default(leader, person, ...(given === null ? [] : [given]), ...(added > 0 ? [new GoldTerm_1.default(leader, person, added)] : []), wanted, ...(asked > 0 ? [new GoldTerm_1.default(person, leader, asked)] : [])), leader)
                : null;
        }),
        errand('trade-map', 'TradeMap', (leader, person) => {
            const [given] = maps(leader, person), [wanted] = maps(person, leader);
            return given === undefined ||
                wanted === undefined ||
                // There's nothing on theirs that isn't on its own.
                (0, worth_1.termWorth)(game, wanted, leader) <= 0
                ? null
                : ifAgreed(new Deal_1.default(leader, person, given, wanted), leader);
        }),
    ];
};
exports.getErrands = getErrands;
exports.default = exports.getErrands;
//# sourceMappingURL=errands.js.map