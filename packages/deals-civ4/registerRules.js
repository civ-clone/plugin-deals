"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.register = exports.MARGIN_FOR_ATTITUDE = exports.LENGTH = void 0;
// Their rules are the ones this adds an audience to.
require("@civ-clone/civ4/diplomacy/registerRules");
require("@civ-clone/base-deal-term-right-of-passage/registerRules");
require("@civ-clone/deals/registerRules");
const attitude_1 = require("@civ-clone/civ4/diplomacy/lib/attitude");
const DealRefused_1 = __importDefault(require("@civ-clone/deals/Rules/DealRefused"));
const trading_1 = require("@civ-clone/civ4/diplomacy/lib/trading");
const TermAsked_1 = __importDefault(require("@civ-clone/deals/Rules/TermAsked"));
const criteria_1 = require("@civ-clone/core-deal/criteria");
const wars_1 = require("@civ-clone/civ4/diplomacy/lib/wars");
const base_attitude_1 = require("@civ-clone/base-attitude");
const AdvanceTerm_1 = __importDefault(require("@civ-clone/base-deal-term-advance/AdvanceTerm"));
const AgreementLength_1 = __importDefault(require("@civ-clone/core-agreement/Rules/AgreementLength"));
const Contact_1 = require("@civ-clone/base-diplomacy-interaction-contact/Contact");
const Criterion_1 = __importDefault(require("@civ-clone/core-rule/Criterion"));
const Deal_1 = __importDefault(require("@civ-clone/core-deal/Deal"));
const DealValid_1 = __importDefault(require("@civ-clone/core-deal/Rules/DealValid"));
const Effect_1 = __importDefault(require("@civ-clone/core-rule/Effect"));
const GoldEachTurnTerm_1 = __importDefault(require("@civ-clone/base-deal-term-gold-each-turn/GoldEachTurnTerm"));
const GoldTerm_1 = __importDefault(require("@civ-clone/base-deal-term-gold/GoldTerm"));
const JointResearchTerm_1 = __importDefault(require("@civ-clone/base-deal-term-joint-research/JointResearchTerm"));
const RuleIds_1 = require("@civ-clone/civ4/diplomacy/RuleIds");
const MapsTerm_1 = __importDefault(require("@civ-clone/base-deal-term-maps/MapsTerm"));
const Peace_1 = __importDefault(require("@civ-clone/base-diplomacy-declaration-peace/Peace"));
const RightOfPassageTerm_1 = __importDefault(require("@civ-clone/base-deal-term-right-of-passage/RightOfPassageTerm"));
const TermAvailable_1 = __importDefault(require("@civ-clone/core-deal/Rules/TermAvailable"));
const TermCarriedOut_1 = __importDefault(require("@civ-clone/core-deal/Rules/TermCarriedOut"));
const TermOffered_1 = __importDefault(require("@civ-clone/base-diplomacy/Rules/TermOffered"));
const TermValue_1 = __importDefault(require("@civ-clone/core-deal/Rules/TermValue"));
const trade_1 = require("@civ-clone/deals/trade");
const TermInRules_1 = __importDefault(require("@civ-clone/core-deal/Rules/TermInRules"));
const TerritoryMapTerm_1 = __importDefault(require("@civ-clone/base-deal-term-maps/TerritoryMapTerm"));
const enemies_1 = require("@civ-clone/civ4/diplomacy/lib/enemies");
const terms_1 = require("@civ-clone/core-deal/terms");
const civilizations_1 = require("@civ-clone/base-game-end/lib/civilizations");
const defaultGame_1 = require("@civ-clone/core-game/defaultGame");
const dependencies_1 = require("@civ-clone/civ4/diplomacy/lib/dependencies");
const hasMet_1 = require("@civ-clone/civ4/diplomacy/lib/hasMet");
const isHuman_1 = __importDefault(require("@civ-clone/base-difficulty/lib/isHuman"));
const level_1 = require("@civ-clone/civ4/difficulty/level");
const registerRules_1 = require("@civ-clone/base-deal-term-advance/registerRules");
const registerRules_2 = require("@civ-clone/base-deal-term-gold/registerRules");
const worth_1 = require("@civ-clone/deals/worth");
const leaders_1 = __importDefault(require("@civ-clone/deals/leaders"));
const leaders_2 = require("@civ-clone/civ4/diplomacy/lib/leaders");
const openBorders_1 = require("@civ-clone/civ4/diplomacy/Rules/Player/openBorders");
const PREFIX = 'deals-civ4';
/** For how many turns anything given each turn runs: as long as such a deal has to be kept in the game, where it goes on until it's called off. */
exports.LENGTH = 10;
// What has to have been learnt before each is traded.
const LEARNT = [
    [AdvanceTerm_1.default, 'techTrading'],
    [GoldEachTurnTerm_1.default, 'goldTrading'],
    [MapsTerm_1.default, 'mapTrading'],
    [TerritoryMapTerm_1.default, 'mapTrading'],
    [RightOfPassageTerm_1.default, 'openBordersTrading'],
];
/** How much more than it gives a leader wants, for how it feels about whoever it deals with, as a part of it. Ours. */
exports.MARGIN_FOR_ATTITUDE = {
    Friendly: 0,
    Pleased: 0.05,
    Cautious: 0.1,
    Annoyed: 0.25,
    Furious: 0.5,
};
/**
 * Deals under Civilization IV's rules: a person may talk to any leader they've met, unless it's at war with them and won't
 *  hear of it yet. What can be traded goes by what either has learnt, and what a leader will part with by how it feels.
 */
const register = (game) => {
    const person = (player) => (0, isHuman_1.default)(player, game.clients), eitherKnows = (from, to, what) => [from, to].some((player) => (0, trading_1.knowsTrading)(player, what, game)), 
    // Nobody needs to have learnt it to pay for peace.
    mayPay = (from, to) => (0, enemies_1.areEnemies)(from, to, game) || eitherKnows(from, to, 'goldTrading'), isAvailable = (term) => game.rules
        .process(TermAvailable_1.default, term, new Deal_1.default(term.from(), term.to(), term), null)
        .every((answer) => answer), 
    // What `from` has that `to` would take for peace: their gold, their advances and their map. Not their cities, which
    //  they may give for it but aren't held to.
    couldPay = (from, to) => {
        const worths = (...kinds) => kinds.flatMap((kind) => (0, terms_1.choicesOf)(from, to, kind, game.rules)
            .filter(isAvailable)
            .map((term) => Math.max(0, (0, worth_1.termWorth)(game, term, to))));
        return ((0, trade_1.goldOf)(game, from) +
            worths(AdvanceTerm_1.default).reduce((total, worth) => total + worth, 0) +
            // The one map is part of the other.
            Math.max(0, ...worths(MapsTerm_1.default, TerritoryMapTerm_1.default)));
    }, 
    // What a computer player won't part with, whatever it's offered.
    keeps = (name, kinds, refuses) => new DealRefused_1.default(`${PREFIX}:refused/${name}`, new Criterion_1.default((deal, player) => !person(player)), new Effect_1.default((deal, player) => {
        const term = deal
            .terms(player)
            .find((term) => kinds.some((kind) => term instanceof kind) &&
            refuses(player, term, deal));
        return term === undefined ? null : { reason: 'hostile', term };
    })), tooCold = (what) => (player, term) => (0, trading_1.refusesFor)(player, term.to(), what, game), knownBy = (player, term) => game.playerResearch
        .getBy('player', player)
        .some((research) => research.completed(term.advance())), levelOfPlayer = (player) => (0, level_1.levelOf)(player, game.difficulty, game.clients), 
    // Nobody's the first to let an advance out of their hands, unless they're more given to it than most.
    isTooNew = (player, term) => {
        var _a, _b;
        const met = (0, civilizations_1.civilizations)(game.players.entries(), game.rules).filter((other) => other !== player &&
            other !== term.to() &&
            (0, hasMet_1.hasMet)(player, other, game)), known = met.filter((other) => knownBy(other, term)).length, wanted = ((_a = (0, leaders_2.temperOf)(player).techTradeKnownPercent) !== null && _a !== void 0 ? _a : 0) *
            (1 + ((_b = levelOfPlayer(term.to()).techTradeKnownModifier) !== null && _b !== void 0 ? _b : 0) / 100);
        // Where it knows nobody else, it can't tell.
        return met.length === 0
            ? wanted > 0
            : (100 * known) / met.length < wanted;
    }, 
    // Nor does anybody go on giving them to somebody who has had too many, from whomever.
    hasHadTooMany = (player, other, more) => {
        var _a;
        return (0, base_attitude_1.remembered)(game, player, other, 'ReceivedTechFromAny') + more >
            ((_a = (0, leaders_2.temperOf)(player).noTechTradeThreshold) !== null && _a !== void 0 ? _a : 0) *
                (1 + levelOfPlayer(other).noTechTradeModifier / 100);
    };
    const dependencies = (0, dependencies_1.dependenciesOf)(game), 
    // What `deals` has for a right of passage, which the other games let one have without the other.
    passage = game.rules.getById('deals:term/value/right-of-passage'), 
    // And for what may be asked for, which they can trade from the start.
    asked = ['advance', 'gold', 'maps'].flatMap((what) => { var _a; return (_a = game.rules.getById(`deals:term/asked/${what}`)) !== null && _a !== void 0 ? _a : []; });
    if (passage !== null) {
        game.rules.unregister(passage);
    }
    asked.forEach((rule) => game.rules.unregister(rule));
    // Importing these packages registers them in the default game only.
    [
        ['base-deal-term-advance:valid', registerRules_1.register],
        ['base-deal-term-gold:valid', registerRules_2.register],
    ].forEach(([id, registerTerm]) => {
        if (game.rules.getById(id) === null) {
            registerTerm(game);
        }
    });
    (0, leaders_1.default)(game, {
        dependencies,
        prefix: PREFIX,
        meetingStepRule: RuleIds_1.MEETING_STEP_RULE,
        atPeace: (player, other) => !(0, enemies_1.areEnemies)(player, other, game),
        atWar: (player, other) => (0, enemies_1.areEnemies)(player, other, game),
        haveMet: (player, other) => (0, hasMet_1.hasMet)(player, other, game),
        isHuman: person,
        margin: (player, other) => exports.MARGIN_FOR_ATTITUDE[(0, attitude_1.attitudeLevel)(player, other, game)],
        mayAsk: (player, other) => (0, wars_1.willTalk)(other, player, game),
        // What it would pay to have it over with.
        peaceCosts: (player, other) => Math.min(0, (0, wars_1.peacePrice)(player, other, game)),
        stance: (computer, other) => {
            const atPeace = !(0, enemies_1.areEnemies)(computer, other, game), 
            // The price of peace is that, whatever it thinks of them: less what it would add to it for how it feels.
            tribute = atPeace
                ? 0
                : Math.floor(Math.min(Math.max(0, (0, wars_1.peacePrice)(computer, other, game)), 
                // Nor more than they have, or there'd be no way to end it.
                couldPay(other, computer)) /
                    (1 + (0, worth_1.marginWith)(game, computer, other)));
            return {
                atPeace,
                enemyAtPeaceWithOther: null,
                fear: 0,
                hostile: tribute > 0,
                mode: 0,
                sham: false,
                tribute,
                ultimatum: false,
                wasHostile: false,
            };
        },
        // Two civilizations meet in peace here, whoever breaks it.
        isFirstPeace: (peace) => {
            const between = game.interactions.getByPlayers(...peace.players());
            return (between.find((interaction) => interaction instanceof Peace_1.default) === peace &&
                between.some((interaction) => interaction instanceof Contact_1.Contact &&
                    interaction.when() === peace.when()));
        },
        withdrawOnPeace: () => { },
    });
    game.rules.register(
    // Open borders with nothing else that runs go on for as long as both would have them, by Civ IV's own rule.
    new AgreementLength_1.default(`${PREFIX}:agreement/length`, new Criterion_1.default((deal) => deal
        .terms()
        .some((term) => term.runs() && !(term instanceof RightOfPassageTerm_1.default))), new Effect_1.default(() => exports.LENGTH)), new TermInRules_1.default(`${PREFIX}:term/in-rules/no-joint-research`, (0, criteria_1.kindIs)(JointResearchTerm_1.default), new Effect_1.default(() => false)), ...[AdvanceTerm_1.default, GoldTerm_1.default, RightOfPassageTerm_1.default, TerritoryMapTerm_1.default].map((kind) => new TermInRules_1.default(`${PREFIX}:term/in-rules/${kind.name}`, (0, criteria_1.kindIs)(kind), new Effect_1.default(() => true))), ...LEARNT.map(([kind, what]) => new TermAvailable_1.default(`${PREFIX}:term/available/${kind.name}`, (0, criteria_1.termIs)(kind), new Effect_1.default((term) => eitherKnows(term.from(), term.to(), what)))), new TermAvailable_1.default(`${PREFIX}:term/available/${GoldTerm_1.default.name}`, (0, criteria_1.termIs)(GoldTerm_1.default), new Effect_1.default((term) => mayPay(term.from(), term.to()))), 
    // What can't be traded yet isn't there to be asked for, rather than there and always refused.
    new TermAsked_1.default(`${PREFIX}:term/asked/once-learnt`, new Criterion_1.default((from, to, kind) => kind === GoldTerm_1.default
        ? mayPay(from, to)
        : LEARNT.some(([learnt, what]) => learnt === kind && eitherKnows(from, to, what))), new Effect_1.default((from, to, kind) => asked
        .filter((rule) => rule.validate(from, to, kind))
        .flatMap((rule) => { var _a; return (_a = rule.process(from, to, kind)) !== null && _a !== void 0 ? _a : []; }))), new TermAsked_1.default(`${PREFIX}:term/asked/open-borders`, (0, criteria_1.choosing)(RightOfPassageTerm_1.default), new Effect_1.default((from, to, kind) => (0, terms_1.choicesOf)(from, to, kind, game.rules)
        .filter(isAvailable)
        .map((term) => ({ term, most: null })))), 
    // Borders are opened both ways or not at all, and are worth as much to the one as to the other, so nobody pays for them.
    //  Nor do computer players go looking for it as a deal, as they've a time of their own for that.
    new TermValue_1.default(`${PREFIX}:term/value/open-borders`, (0, criteria_1.termIs)(RightOfPassageTerm_1.default), new Effect_1.default(() => 0)), new DealRefused_1.default(`${PREFIX}:refused/open-borders-one-way`, new Effect_1.default((deal, player) => {
        const term = deal
            .terms()
            .find((term) => term instanceof RightOfPassageTerm_1.default &&
            !deal
                .terms(term.to())
                .some((other) => other instanceof RightOfPassageTerm_1.default));
        if (term === undefined) {
            return null;
        }
        // One that wouldn't open them at all wants it off, and may have the rest.
        return !person(player) &&
            !(0, openBorders_1.wouldOpenBorders)(player, (0, worth_1.otherOn)(deal, player), game)
            ? { reason: 'hostile', term }
            : {
                reason: 'hostile',
                term: null,
                wants: new RightOfPassageTerm_1.default(term.to(), term.from()),
            };
    })), 
    // Two people may offer each other what a leader's table has, and there is no leader there to want it both ways.
    new TermOffered_1.default(`${PREFIX}:term/offered/open-borders`, new Criterion_1.default((term) => term instanceof RightOfPassageTerm_1.default), new Effect_1.default(() => true)), new DealValid_1.default(`${PREFIX}:deal/valid/open-borders-both-ways`, new Criterion_1.default((deal) => deal.players().every(person)), new Effect_1.default((deal) => [deal.by(), deal.other()]
        .map((player) => deal
        .terms(player)
        .some((term) => term instanceof RightOfPassageTerm_1.default))
        .every((opens, index, both) => opens === both[0]))), keeps('open-borders', [RightOfPassageTerm_1.default], (player, term) => !(0, openBorders_1.wouldOpenBorders)(player, term.to(), game)), keeps('maps', [MapsTerm_1.default, TerritoryMapTerm_1.default], tooCold('mapRefuseAttitudeThreshold')), keeps('advances', [AdvanceTerm_1.default], (player, term, deal) => tooCold('techRefuseAttitudeThreshold')(player, term) ||
        // A friend may have any.
        ((0, attitude_1.attitudeLevel)(player, term.to(), game) !== 'Friendly' &&
            (isTooNew(player, term) ||
                hasHadTooMany(player, term.to(), 
                // Each of those on the same deal counts, but for the last.
                deal.terms(player).filter((each) => each instanceof AdvanceTerm_1.default)
                    .length - 1)))), 
    // Whoever's given one thanks them for it, and everybody else makes a note of it.
    new TermCarriedOut_1.default(`${PREFIX}:term/carried-out/remembered`, (0, criteria_1.termIs)(AdvanceTerm_1.default), new Effect_1.default((term) => {
        (0, base_attitude_1.remember)(game, term.to(), term.from(), 'TradedTechToUs', 1);
        (0, civilizations_1.civilizations)(game.players.entries(), game.rules)
            .filter((other) => other !== term.to() && (0, hasMet_1.hasMet)(other, term.to(), game))
            .forEach((other) => (0, base_attitude_1.remember)(game, other, term.to(), 'ReceivedTechFromAny', 1));
    })));
};
exports.register = register;
// The plugin loader imports each package for this side effect.
(0, exports.register)(defaultGame_1.defaultGame);
exports.default = exports.register;
//# sourceMappingURL=registerRules.js.map