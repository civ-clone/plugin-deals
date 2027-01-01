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
const JointResearchTerm_1 = __importDefault(require("@civ-clone/base-deal-term-joint-research/JointResearchTerm"));
const MapsTerm_1 = __importDefault(require("@civ-clone/base-deal-term-maps/MapsTerm"));
const TermAsked_1 = __importDefault(require("./Rules/TermAsked"));
const TerritoryMapTerm_1 = __importDefault(require("@civ-clone/base-deal-term-maps/TerritoryMapTerm"));
const terms_1 = require("@civ-clone/core-deal/terms");
const knows_1 = require("./knows");
const asking = (...kinds) => new Criterion_1.default((from, to, kind) => kinds.includes(kind));
/** What a player may ask another for, of the kinds of term that any rule set may have. */
const askedRules = (game) => {
    return [
        // Any amount of gold, for them or for research together, and with an embassy how much they have.
        new TermAsked_1.default('deals:term/asked/gold', asking(GoldTerm_1.default, GoldEachTurnTerm_1.default, JointResearchTerm_1.default), new Effect_1.default((from, to, kind) => {
            if (!(0, knows_1.knowsOf)(game, to, from)) {
                return [{ term: new kind(from, to, 1), most: null }];
            }
            return (0, terms_1.choicesOf)(from, to, kind, game.rules).map((term) => ({
                term,
                most: term.amount(),
            }));
        })),
        // The advances they have over the player, embassy or not: there is no use in asking for one they couldn't give. Nor for a
        //  map of land they don't have.
        new TermAsked_1.default('deals:term/asked/advance', asking(AdvanceTerm_1.default, TerritoryMapTerm_1.default), new Effect_1.default((from, to, kind) => (0, terms_1.choicesOf)(from, to, kind, game.rules).map((term) => ({
            term,
            most: null,
        })))),
        // Everyone has a map.
        new TermAsked_1.default('deals:term/asked/maps', asking(MapsTerm_1.default), new Effect_1.default((from, to) => [
            { term: new MapsTerm_1.default(from, to), most: null },
        ])),
    ];
};
exports.askedRules = askedRules;
exports.default = exports.askedRules;
//# sourceMappingURL=asked.js.map