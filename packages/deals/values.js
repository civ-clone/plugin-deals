"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.valueRules = exports.cityWorth = exports.unitWorth = exports.territoryMapWorth = exports.mapsWorth = exports.advanceWorth = exports.PROTECTION_GIVEN = exports.PROTECTION_CITIES = exports.PROTECTION_WORTH = exports.PASSAGE_GIVEN = exports.PASSAGE_CITIES = exports.PASSAGE_WORTH = exports.EMBASSY_GIVEN = exports.EMBASSY_WORTH = exports.CITY_GIVEN = exports.BUILDING_WORTH = exports.CITIZEN_WORTH = exports.UNIT_GIVEN = exports.MAPS_GIVEN = exports.TILE_SEEN = exports.ADVANCE_COMMON = exports.ADVANCE_KEPT = exports.ADVANCE_GIVEN = void 0;
const AdvanceTerm_1 = __importDefault(require("@civ-clone/base-deal-term-advance/AdvanceTerm"));
const BuildCost_1 = __importDefault(require("@civ-clone/core-city-build/Rules/BuildCost"));
const Cost_1 = __importDefault(require("@civ-clone/core-science/Rules/Cost"));
const CityGiven_1 = require("./CityGiven");
const CityTerm_1 = __importDefault(require("@civ-clone/base-deal-term-city/CityTerm"));
const agreeing_1 = require("@civ-clone/core-agreement/agreeing");
const Deal_1 = __importDefault(require("@civ-clone/core-deal/Deal"));
const EmbassyTerm_1 = __importDefault(require("@civ-clone/base-deal-term-embassy/EmbassyTerm"));
const MutualProtectionTerm_1 = __importDefault(require("@civ-clone/base-deal-term-mutual-protection/MutualProtectionTerm"));
const RightOfPassageTerm_1 = __importDefault(require("@civ-clone/base-deal-term-right-of-passage/RightOfPassageTerm"));
const Effect_1 = __importDefault(require("@civ-clone/core-rule/Effect"));
const GoldEachTurnTerm_1 = __importDefault(require("@civ-clone/base-deal-term-gold-each-turn/GoldEachTurnTerm"));
const GoldTerm_1 = __importDefault(require("@civ-clone/base-deal-term-gold/GoldTerm"));
const JointResearchTerm_1 = __importDefault(require("@civ-clone/base-deal-term-joint-research/JointResearchTerm"));
const MapsTerm_1 = __importDefault(require("@civ-clone/base-deal-term-maps/MapsTerm"));
const TerritoryMapTerm_1 = __importDefault(require("@civ-clone/base-deal-term-maps/TerritoryMapTerm"));
const territoryMap_1 = require("@civ-clone/base-deal-term-maps/territoryMap");
const TermValue_1 = __importDefault(require("@civ-clone/core-deal/Rules/TermValue"));
const promises_1 = require("./promises");
const worth_1 = require("./worth");
const UnitTerm_1 = __importDefault(require("@civ-clone/base-deal-term-unit/UnitTerm"));
const research_1 = require("@civ-clone/base-deal-term-joint-research/research");
const criteria_1 = require("@civ-clone/core-deal/criteria");
/**
 * What giving an advance away loses its giver, as a part of what it is worth to whoever gets it. They still know it, but
 *  the other player catches up. It is below 1, or two players with an advance each would never swap them.
 */
exports.ADVANCE_GIVEN = 0.6;
/**
 * The least it loses them, as a part of what the next advance would cost them: whoever is far ahead doesn't give up one
 *  after another for something that is cheap only to a player who knows little.
 */
exports.ADVANCE_KEPT = 0.3;
/** How much less an advance is worth once everyone else knows it. */
exports.ADVANCE_COMMON = 0.5;
/** What a tile a player hasn't seen is worth to them, in gold. */
exports.TILE_SEEN = 0.25;
/** What showing a map loses its giver, as a part of what it is worth to whoever sees it. */
exports.MAPS_GIVEN = 0.5;
/** What a unit is worth to whoever loses it, as a part of what it cost: it has to be built again, and takes time to. */
exports.UNIT_GIVEN = 1.5;
/**
 * What each of a city's people is worth to whoever is given it, in gold: less than the Settlers that would found one cost,
 *  so that nobody founds cities to sell.
 */
exports.CITIZEN_WORTH = 20;
/** What each of its buildings is worth to them, as a part of what it cost: they didn't choose it, and have to keep it up. */
exports.BUILDING_WORTH = 0.5;
/** What a city is worth to whoever loses it, as a part of what it is to whoever gets it. Computer players give none. */
exports.CITY_GIVEN = 5;
/** What an embassy is worth to whoever is let have one, in gold, and what it is to whoever lets them. */
exports.EMBASSY_WORTH = 30, exports.EMBASSY_GIVEN = 10;
/** What a right of passage is worth to whoever is let through, in gold for each city its giver has: there's more to cross. */
exports.PASSAGE_WORTH = 10;
/** The most of its giver's cities that count towards that, or a great empire would live by selling it. */
exports.PASSAGE_CITIES = 12;
/** What it is to whoever lets them, as a part of that. Below 1, or no two would ever let each other through. */
exports.PASSAGE_GIVEN = 0.6;
/** What a mutual protection pact is worth to whoever is protected, in gold for each city whoever protects them has. */
exports.PROTECTION_WORTH = 10;
/** The most of those cities that count towards that. */
exports.PROTECTION_CITIES = 12;
/** What it is to whoever may have to go to war for it, as a part of that. Below 1, or nobody would ever sign one. */
exports.PROTECTION_GIVEN = 0.6;
/** `research` as it would be with `more` known too, to see what the next would cost: nothing is learnt. */
const knowing = (research, more) => more.length === 0
    ? research
    : Object.create(research, {
        complete: {
            value: () => [
                ...research.complete(),
                // Made without their constructors, which would use up ids that a saved game carries.
                ...more.map((AdvanceType) => Object.create(AdvanceType.prototype)),
            ],
        },
        completed: {
            value: (AdvanceType) => more.includes(AdvanceType) || research.completed(AdvanceType),
        },
    });
/**
 * What `AdvanceType` is worth to `player`: what it would cost them to research once they know `before`, less the more
 *  players know it, not counting whoever would give it to them.
 */
const advanceWorth = (game, AdvanceType, player, from, before = []) => {
    const [research] = game.playerResearch.getBy('player', player);
    if (research === undefined) {
        return 0;
    }
    const [cost] = game.rules.process(Cost_1.default, AdvanceType, knowing(research, before)), others = game.playerResearch
        .entries()
        .filter((other) => other !== research &&
        other.player() !== from &&
        game.players.includes(other.player())), known = others.filter((other) => other.completed(AdvanceType)).length;
    return Math.round((cost !== null && cost !== void 0 ? cost : 0) *
        (1 - (others.length === 0 ? 0 : known / others.length) * exports.ADVANCE_COMMON));
};
exports.advanceWorth = advanceWorth;
/** What being shown `from`'s map is worth to `to`. */
const mapsWorth = (game, from, to) => {
    const [shown] = game.playerWorlds.getBy('player', from), [known] = game.playerWorlds.getBy('player', to);
    return shown === undefined || known === undefined
        ? 0
        : Math.round(shown.tiles().filter((tile) => !known.includes(tile.tile())).length *
            exports.TILE_SEEN);
};
exports.mapsWorth = mapsWorth;
/** What being shown only the map of `from`'s territory is worth to `to`. */
const territoryMapWorth = (game, from, to) => {
    const [known] = game.playerWorlds.getBy('player', to);
    return known === undefined
        ? 0
        : Math.round((0, territoryMap_1.territoryMapOf)(game, from).filter((tile) => !known.includes(tile))
            .length * exports.TILE_SEEN);
};
exports.territoryMapWorth = territoryMapWorth;
// What one of `Item` costs to build.
const costOf = (game, Item) => {
    var _a, _b;
    return (_b = (_a = game.rules
        .process(BuildCost_1.default, { item: () => Item }, null)[0]) === null || _a === void 0 ? void 0 : _a.value()) !== null && _b !== void 0 ? _b : 0;
};
/** What `term`'s unit cost to build. */
const unitWorth = (game, term) => costOf(game, term.unit().sourceClass());
exports.unitWorth = unitWorth;
/** What `city` is worth to whoever is given it: its people and what is built in it, whatever units come with it. */
const cityWorth = (game, city) => {
    var _a, _b;
    return Math.round(exports.CITIZEN_WORTH * ((_b = (_a = game.cityGrowth.getBy('city', city)[0]) === null || _a === void 0 ? void 0 : _a.size()) !== null && _b !== void 0 ? _b : 1) +
        exports.BUILDING_WORTH *
            game.cityImprovements
                .getByCity(city)
                .reduce((total, improvement) => total + costOf(game, improvement.sourceClass()), 0));
};
exports.cityWorth = cityWorth;
const rule = (name, kind, worth) => new TermValue_1.default(`deals:term/value/${name}`, (0, criteria_1.termIs)(kind), new Effect_1.default((term, player, deal) => {
    const { given, got } = worth(term, deal);
    return player === term.to()
        ? got
        : player === term.from()
            ? // Not `-0`, which isn't the 0 a test or a page expects.
                0 - given
            : 0;
}));
/** What each kind of term that any rule set may have is worth. Treaties that are made at once are for the rule set to say. */
const valueRules = (game) => [
    rule('gold', GoldTerm_1.default, (term) => ({
        given: term.amount(),
        got: term.amount(),
    })),
    rule('gold-each-turn', GoldEachTurnTerm_1.default, (term) => {
        const total = term.amount() * (0, agreeing_1.lengthOf)(game, new Deal_1.default(term.from(), term.to(), term));
        return { given: total, got: total };
    }),
    // Whoever puts it in gets it back as research with the rest, as far as the other can be counted on to see it through.
    rule('joint-research', JointResearchTerm_1.default, (term, deal) => {
        const total = term.amount() * (0, agreeing_1.lengthOf)(game, new Deal_1.default(term.from(), term.to(), term)), own = (0, research_1.nextCost)(game, term.from()), theirs = (0, research_1.nextCost)(game, term.to()), back = own === null
            ? 0
            : total *
                (0, worth_1.trustIn)(game, term.from(), term.to()) *
                (0, promises_1.shareBacked)(game, deal, term.to()), 
        // The other catches up, by the part of an advance they get. To one who is ahead, that's as bad as losing as much
        //  of an advance of their own, as it is with an advance (`ADVANCE_KEPT`).
        caughtUp = theirs === null
            ? 0
            : total * exports.ADVANCE_KEPT * Math.max(1, (own !== null && own !== void 0 ? own : 0) / theirs), 
        // So does whoever puts it in, by their own part: to one who is ahead it's worth less, down to nothing, or they'd
        //  pay for it with gold each turn and get round that.
        behind = own === null || theirs === null ? 0 : Math.max(0, theirs / own - 1);
        return {
            given: Math.round(total - back + caughtUp),
            got: theirs === null
                ? 0
                : total *
                    (0, promises_1.shareBacked)(game, deal, term.from()) *
                    Math.max(0, 1 - exports.ADVANCE_KEPT * behind),
        };
    }),
    rule('advance', AdvanceTerm_1.default, (term, deal) => {
        var _a;
        // Each makes the next cost more to research, so one after another on a deal is worth as much as in deals of their own.
        const terms = (_a = deal === null || deal === void 0 ? void 0 : deal.terms(term.from())) !== null && _a !== void 0 ? _a : [], at = terms.indexOf(term), before = terms
            .slice(0, at === -1 ? terms.length : at)
            .filter((one) => one instanceof AdvanceTerm_1.default)
            .map((one) => one.advance()), worth = (0, exports.advanceWorth)(game, term.advance(), term.to(), term.from(), before), [own] = game.playerResearch.getBy('player', term.from()), [next] = own === undefined ? [] : game.rules.process(Cost_1.default, term.advance(), own);
        return {
            given: Math.round(Math.max(worth * exports.ADVANCE_GIVEN, (next !== null && next !== void 0 ? next : 0) * exports.ADVANCE_KEPT)),
            got: worth,
        };
    }),
    rule('maps', MapsTerm_1.default, (term) => {
        const worth = (0, exports.mapsWorth)(game, term.from(), term.to());
        return { given: Math.round(worth * exports.MAPS_GIVEN), got: worth };
    }),
    // Nothing beside a map of all its giver knows, which shows that land too.
    rule('territory-map', TerritoryMapTerm_1.default, (term, deal) => {
        const worth = (deal === null || deal === void 0 ? void 0 : deal.terms(term.from()).some((other) => other instanceof MapsTerm_1.default)) ===
            true
            ? 0
            : (0, exports.territoryMapWorth)(game, term.from(), term.to());
        return { given: Math.round(worth * exports.MAPS_GIVEN), got: worth };
    }),
    rule('embassy', EmbassyTerm_1.default, () => ({
        given: exports.EMBASSY_GIVEN,
        got: exports.EMBASSY_WORTH,
    })),
    rule('right-of-passage', RightOfPassageTerm_1.default, (term) => {
        const worth = exports.PASSAGE_WORTH *
            Math.min(exports.PASSAGE_CITIES, game.cities.getByPlayer(term.from()).length);
        return {
            given: Math.round(worth * exports.PASSAGE_GIVEN),
            got: worth,
        };
    }),
    // Each of the two has it to give.
    rule('mutual-protection', MutualProtectionTerm_1.default, (term) => {
        const worth = exports.PROTECTION_WORTH *
            Math.min(exports.PROTECTION_CITIES, game.cities.getByPlayer(term.from()).length);
        return {
            given: Math.round(worth * exports.PROTECTION_GIVEN),
            got: worth,
        };
    }),
    rule('unit', UnitTerm_1.default, (term) => {
        const worth = (0, exports.unitWorth)(game, term);
        return { given: Math.round(worth * exports.UNIT_GIVEN), got: worth };
    }),
    // As far as its giver can be counted on not to come back for it: not at all, if it is one they gave away before.
    rule('city', CityTerm_1.default, (term) => {
        const worth = (0, exports.cityWorth)(game, term.city());
        return {
            given: worth * exports.CITY_GIVEN,
            got: game.extension(CityGiven_1.citiesGiven).has(term.from(), term.city())
                ? 0
                : Math.round(worth * (0, worth_1.trustIn)(game, term.to(), term.from())),
        };
    }),
];
exports.valueRules = valueRules;
exports.default = exports.valueRules;
//# sourceMappingURL=values.js.map