"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.askedRules = void 0;
const AdvanceTerm_1 = __importDefault(require("@civ-clone/base-deal-term-advance/AdvanceTerm"));
const Criterion_1 = __importDefault(require("@civ-clone/core-rule/Criterion"));
const Effect_1 = __importDefault(require("@civ-clone/core-rule/Effect"));
const GoldEachTurnTerm_1 = __importDefault(require("@civ-clone/base-deal-term-gold-each-turn/GoldEachTurnTerm"));
const GoldTerm_1 = __importDefault(require("@civ-clone/base-deal-term-gold/GoldTerm"));
const MapsTerm_1 = __importDefault(require("@civ-clone/base-deal-term-maps/MapsTerm"));
const TermAsked_1 = __importDefault(require("./Rules/TermAsked"));
const terms_1 = require("@civ-clone/core-deal/terms");
const embassy_1 = require("@civ-clone/base-diplomacy/lib/embassy");
const asking = (...kinds) => new Criterion_1.default((from, to, kind) => kinds.includes(kind));
/** What a player may ask another for, of the kinds of term that any rule set may have. */
const askedRules = (game) => {
    const knowsOf = (to, from) => (0, embassy_1.hasEmbassy)({ interactionRegistry: game.interactions, ruleRegistry: game.rules }, to, from);
    return [
        // Any amount of gold, and with an embassy how much they have.
        new TermAsked_1.default('deals:term/asked/gold', asking(GoldTerm_1.default, GoldEachTurnTerm_1.default), new Effect_1.default((from, to, kind) => {
            if (!knowsOf(to, from)) {
                return [{ term: new kind(from, to, 1), most: null }];
            }
            return (0, terms_1.choicesOf)(from, to, kind, game.rules).map((term) => ({
                term,
                most: term.amount(),
            }));
        })),
        // With an embassy, the advances they have over the player. Without one, what the player could learn next, which they
        //  know without being told.
        new TermAsked_1.default('deals:term/asked/advance', asking(AdvanceTerm_1.default), new Effect_1.default((from, to, kind) => {
            var _a;
            if (knowsOf(to, from)) {
                return (0, terms_1.choicesOf)(from, to, kind, game.rules).map((term) => ({
                    term,
                    most: null,
                }));
            }
            const [research] = game.playerResearch.getBy('player', to);
            return ((_a = research === null || research === void 0 ? void 0 : research.available()) !== null && _a !== void 0 ? _a : [])
                .filter((AdvanceType) => !research.completed(AdvanceType))
                .map((AdvanceType) => ({
                term: new AdvanceTerm_1.default(from, to, AdvanceType),
                most: null,
            }));
        })),
        // Everyone has a map.
        new TermAsked_1.default('deals:term/asked/maps', asking(MapsTerm_1.default), new Effect_1.default((from, to) => [
            { term: new MapsTerm_1.default(from, to), most: null },
        ])),
        // A treaty is asked for with the same on the player's own side, so it says nothing of theirs.
        new TermAsked_1.default('deals:term/asked/treaty', new Criterion_1.default((from, to, kind) => ![GoldTerm_1.default, GoldEachTurnTerm_1.default, AdvanceTerm_1.default, MapsTerm_1.default].includes(kind)), new Effect_1.default((from, to, kind) => (0, terms_1.choicesOf)(from, to, kind, game.rules)
            .filter((term) => term.isTreaty())
            .map((term) => ({ term, most: null })))),
    ];
};
exports.askedRules = askedRules;
exports.default = exports.askedRules;
//# sourceMappingURL=asked.js.map