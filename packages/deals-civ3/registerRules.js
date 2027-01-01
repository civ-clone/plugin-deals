"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.register = exports.WORKER_COST = exports.WORKER_WORTH = exports.EMBARGO_COST = exports.EMBARGO_WORTH = exports.CONTACT_COST = exports.CONTACT_WORTH = exports.LENT_FOR = exports.WAR_CITIES = exports.WAR_WORTH = exports.GIFT_FOR_ONE = exports.MARGIN_FOR_ATTITUDE = exports.LENGTH = void 0;
// Their rules are the ones this adds an audience to.
require("@civ-clone/civ3/diplomacy/registerRules");
require("@civ-clone/base-deal-term-embassy/registerRules");
require("@civ-clone/base-deal-term-alliance-against/registerRules");
require("@civ-clone/base-deal-term-contact/registerRules");
require("@civ-clone/base-deal-term-embargo/registerRules");
require("@civ-clone/base-deal-term-mutual-protection/registerRules");
require("@civ-clone/base-deal-term-resource/registerRules");
require("@civ-clone/base-deal-term-right-of-passage/registerRules");
require("@civ-clone/base-deal-term-unit/registerRules");
require("@civ-clone/civ3/resources/registerRules");
require("@civ-clone/deals/registerRules");
const attitude_1 = require("@civ-clone/civ3/diplomacy/lib/attitude");
const standing_1 = require("@civ-clone/civ3/diplomacy/lib/standing");
const AgreementLength_1 = __importDefault(require("@civ-clone/core-agreement/Rules/AgreementLength"));
const Interactions_1 = require("@civ-clone/civ3/diplomacy/Interactions");
const DemandTribute_1 = __importDefault(require("@civ-clone/library-diplomacy/Proposals/DemandTribute"));
const Deal_1 = __importDefault(require("@civ-clone/core-deal/Deal"));
const DealRefused_1 = __importDefault(require("@civ-clone/deals/Rules/DealRefused"));
const EmbassyTerm_1 = __importDefault(require("@civ-clone/base-deal-term-embassy/EmbassyTerm"));
const AgainstTerm_1 = __importDefault(require("@civ-clone/base-deal-term-against/AgainstTerm"));
const AllianceAgainstTerm_1 = __importDefault(require("@civ-clone/base-deal-term-alliance-against/AllianceAgainstTerm"));
const TermValue_1 = __importDefault(require("@civ-clone/core-deal/Rules/TermValue"));
const Agreement_1 = require("@civ-clone/core-agreement/Agreement");
const protection_1 = require("@civ-clone/civ3/diplomacy/lib/protection");
const allies_1 = require("@civ-clone/base-deal-term-alliance-against/allies");
const ContactTerm_1 = __importDefault(require("@civ-clone/base-deal-term-contact/ContactTerm"));
const EmbargoTerm_1 = __importDefault(require("@civ-clone/base-deal-term-embargo/EmbargoTerm"));
const embargoes_1 = require("@civ-clone/base-deal-term-embargo/embargoes");
const MutualProtectionTerm_1 = __importDefault(require("@civ-clone/base-deal-term-mutual-protection/MutualProtectionTerm"));
const ResourceTerm_1 = __importDefault(require("@civ-clone/base-deal-term-resource/ResourceTerm"));
const lending_1 = require("@civ-clone/base-deal-term-resource/lending");
const network_1 = __importDefault(require("@civ-clone/civ3/resources/lib/network"));
const worth_1 = require("@civ-clone/civ3/resources/lib/worth");
const RightOfPassageTerm_1 = __importDefault(require("@civ-clone/base-deal-term-right-of-passage/RightOfPassageTerm"));
const embassy_1 = require("@civ-clone/base-diplomacy/lib/embassy");
const Effect_1 = __importDefault(require("@civ-clone/core-rule/Effect"));
const JointResearchTerm_1 = __importDefault(require("@civ-clone/base-deal-term-joint-research/JointResearchTerm"));
const RuleIds_1 = require("@civ-clone/civ3/diplomacy/RuleIds");
const MapsTerm_1 = __importDefault(require("@civ-clone/base-deal-term-maps/MapsTerm"));
const Peace_1 = __importDefault(require("@civ-clone/base-diplomacy-declaration-peace/Peace"));
const Advances_1 = require("@civ-clone/civ3/science/Advances");
const TerritoryMapTerm_1 = __importDefault(require("@civ-clone/base-deal-term-maps/TerritoryMapTerm"));
const TradeRate_1 = __importDefault(require("@civ-clone/deals/Rules/TradeRate"));
const TermCarriedOut_1 = __importDefault(require("@civ-clone/core-deal/Rules/TermCarriedOut"));
const UnitTerm_1 = __importDefault(require("@civ-clone/base-deal-term-unit/UnitTerm"));
const Units_1 = require("@civ-clone/civ3/unit/Units");
const flips_1 = require("@civ-clone/civ3/culture/lib/flips");
const level_1 = require("@civ-clone/civ3/difficulty/level");
const nationOf_1 = require("@civ-clone/civ3/unit/lib/nationOf");
const TermAsked_1 = __importDefault(require("@civ-clone/deals/Rules/TermAsked"));
const Criterion_1 = __importDefault(require("@civ-clone/core-rule/Criterion"));
const terms_1 = require("@civ-clone/core-deal/terms");
const TermAvailable_1 = __importDefault(require("@civ-clone/core-deal/Rules/TermAvailable"));
const TermInRules_1 = __importDefault(require("@civ-clone/core-deal/Rules/TermInRules"));
const TermOffered_1 = __importDefault(require("@civ-clone/base-diplomacy/Rules/TermOffered"));
const TermBreaks_1 = __importDefault(require("@civ-clone/deals/Rules/TermBreaks"));
const PeaceTerm_1 = __importDefault(require("@civ-clone/base-deal-term-peace/PeaceTerm"));
const desertedBy_1 = require("@civ-clone/civ3/diplomacy/lib/desertedBy");
const defaultGame_1 = require("@civ-clone/core-game/defaultGame");
const registerRules_1 = require("@civ-clone/civ3/diplomacy/registerRules");
const isBarbarian_1 = __importDefault(require("@civ-clone/base-civilization-barbarian/isBarbarian"));
const isHuman_1 = __importDefault(require("@civ-clone/civ3/difficulty/isHuman"));
const criteria_1 = require("@civ-clone/core-deal/criteria");
const leaders_1 = __importDefault(require("@civ-clone/deals/leaders"));
const stance_1 = require("@civ-clone/civ3/diplomacy/lib/stance");
const withdraw_1 = require("@civ-clone/civ3/diplomacy/lib/withdraw");
const PREFIX = 'deals-civ3';
/** For how many turns anything given each turn runs. */
exports.LENGTH = 20;
/** How much more than it gives a leader wants, for how it feels about whoever it deals with, as a part of it. */
exports.MARGIN_FOR_ATTITUDE = {
    gracious: 0,
    polite: 0,
    cautious: 0.05,
    annoyed: 0.15,
    furious: 0.4,
};
/** For each this much a leader is given at once over what it wanted, in gold's worth, it thinks 1 the better of them. */
exports.GIFT_FOR_ONE = 10;
/** What help in a war is worth, in gold for each city of whoever gives it, and what joining one costs, for each of the enemy's. */
exports.WAR_WORTH = 15;
/** The most of those cities that count towards either. */
exports.WAR_CITIES = 12;
/**
 * What a leader wants for each source it can spare, as a part of what one could be worth to whoever borrows it. Low enough
 *  that two leaders of a few cities each can agree on it, as each wants a margin, and counts on less of what runs than
 *  it's told.
 */
exports.LENT_FOR = 0.35;
/** What a leader would want for its last, which it won't lend at all. */
const PRICELESS = 100000;
/**
 * What it's worth to meet somebody, and what a leader wants for introducing them. Less than an embassy (`EMBASSY_WORTH`), or
 *  the many a leader could introduce would be all a computer player ever asked it for.
 */
exports.CONTACT_WORTH = 25;
exports.CONTACT_COST = 12;
/**
 * What it is worth to somebody at war that another stops trading with their enemy, and what it costs whoever does: 3 gold
 *  a turn, and 1. Far enough apart for two leaders to agree on what's paid.
 */
exports.EMBARGO_WORTH = 3 * exports.LENGTH;
exports.EMBARGO_COST = exports.LENGTH;
/**
 * What the citizen in a Worker is worth, on top of what it cost to build, to whoever is given one, and to whoever gives it up,
 *  one of whose cities it grew in. Far enough apart that few leaders sell theirs. Whoever has one for each of their cities
 *  has enough, and another is worth no more than it cost, so that nobody builds them to sell.
 */
exports.WORKER_WORTH = 20;
exports.WORKER_COST = 60;
/** What a demand met counts for, as in Civ3's own talks. */
const TRIBUTE = -1;
/**
 * Deals under Civilization III's rules: a person may talk to any leader they've met, embassy or not, and what a leader
 *  wants for a deal goes by how it feels about them.
 */
const register = (game) => {
    const dependencies = (0, registerRules_1.dependenciesOf)(game), knows = (player, AdvanceType) => {
        var _a, _b;
        return (_b = (_a = game.playerResearch.getBy('player', player)[0]) === null || _a === void 0 ? void 0 : _a.completed(AdvanceType)) !== null && _b !== void 0 ? _b : false;
    }, eitherKnows = (term, AdvanceType) => [term.from(), term.to()].some((player) => knows(player, AdvanceType)), isAvailable = (term) => game.rules
        .process(TermAvailable_1.default, term, new Deal_1.default(term.to(), term.from(), term), null)
        .every((answer) => answer), 
    // What help in a war is worth from `whose`, or what a war with them costs.
    warWith = (whose) => exports.WAR_WORTH * Math.min(exports.WAR_CITIES, game.cities.getByPlayer(whose).length), 
    // How many more a leader would lend, which keeps one for itself.
    canSpare = (player, resource) => Math.max(0, (0, network_1.default)(game).supplied(player, resource) -
        (0, lending_1.lentBy)(game, player, resource) -
        1), isLast = (term) => term.amount() > canSpare(term.from(), term.resource()), haveEmbassy = (player, other) => (0, embassy_1.hasEmbassy)({ interactionRegistry: game.interactions, ruleRegistry: game.rules }, player, other), eitherHasEmbassy = (term) => haveEmbassy(term.from(), term.to()) ||
        haveEmbassy(term.to(), term.from());
    (0, leaders_1.default)(game, {
        dependencies,
        prefix: PREFIX,
        meetingStepRule: RuleIds_1.MEETING_STEP_RULE,
        atPeace: (player, other) => (0, standing_1.atPeace)(dependencies, player, other),
        atWar: (player, other) => (0, standing_1.atWar)(dependencies, player, other),
        haveMet: (player, other) => (0, standing_1.haveMet)(dependencies, player, other),
        isHuman: (player) => (0, isHuman_1.default)(player, game.clients),
        margin: (player, other) => exports.MARGIN_FOR_ATTITUDE[(0, attitude_1.attitudeLevel)((0, attitude_1.attitudeOf)(game, player, other))],
        mayAsk: () => true,
        // Whoever it fights beside, or was called on by, is worth as much to it as their help was.
        peaceCosts: (player, other) => [
            ...(0, allies_1.alliancesAgainst)(game, player, other).map((agreement) => agreement.players().find((one) => one !== player)),
            ...(0, protection_1.helpedAgainst)(game, player, other),
        ].reduce((total, friend) => total + warWith(friend), 0),
        stance: (computer, person) => (0, stance_1.stance)(dependencies, computer, person),
        // Two civilizations meet in peace here, whoever breaks it.
        isFirstPeace: (peace) => {
            const [player, other] = peace.players(), between = game.interactions.getByPlayers(player, other);
            return (between.find((interaction) => interaction instanceof Peace_1.default) === peace &&
                between.some((interaction) => interaction instanceof Interactions_1.Contact &&
                    interaction.when() === peace.when()));
        },
        onDealt: (computer, person, over, raised) => {
            // A demand met with something else is met all the same, and is no present.
            if (raised instanceof DemandTribute_1.default) {
                (0, attitude_1.remember)(game, computer, person, 'tribute', TRIBUTE);
                return;
            }
            if (over > 0) {
                (0, attitude_1.remember)(game, computer, person, 'gifts', 0 - Math.floor(over / exports.GIFT_FOR_ONE));
            }
        },
        withdrawOnPeace: (computer, person) => (0, withdraw_1.withdrawOnPeace)(dependencies, computer, person),
    });
    game.rules.register(new AgreementLength_1.default(`${PREFIX}:agreement/length`, new Effect_1.default(() => exports.LENGTH)), 
    // Everybody researches alone.
    new TermInRules_1.default(`${PREFIX}:term/in-rules/no-joint-research`, (0, criteria_1.kindIs)(JointResearchTerm_1.default), new Effect_1.default(() => false)), ...[
        AllianceAgainstTerm_1.default,
        ContactTerm_1.default,
        EmbargoTerm_1.default,
        EmbassyTerm_1.default,
        MutualProtectionTerm_1.default,
        RightOfPassageTerm_1.default,
        TerritoryMapTerm_1.default,
        UnitTerm_1.default,
    ].map((kind) => new TermInRules_1.default(`${PREFIX}:term/in-rules/${kind.name}`, (0, criteria_1.kindIs)(kind), new Effect_1.default(() => true))), 
    // The higher the level, the more the computer players make of what each other offers.
    new TradeRate_1.default(`${PREFIX}:trade-rate`, new Effect_1.default((player, by) => [player, by].some((one) => (0, isHuman_1.default)(one, game.clients))
        ? 1
        : (0, level_1.levelNumbers)(game.difficulty).computerTrade / 100)), 
    // Peace with an ally's enemy goes back on the alliance.
    new TermBreaks_1.default(`${PREFIX}:term/breaks/peace`, (0, criteria_1.termIs)(PeaceTerm_1.default), new Effect_1.default((term, player) => term.from() === player ? (0, desertedBy_1.desertedBy)(game, player, term.to()) : [])), 
    // As does a war on somebody the player has any other agreement with.
    new TermBreaks_1.default(`${PREFIX}:term/breaks/war`, (0, criteria_1.termIs)(AllianceAgainstTerm_1.default), new Effect_1.default((term, player) => {
        const against = term.against();
        return term.from() === player &&
            !(0, standing_1.atWar)(dependencies, player, against) &&
            game
                .extension(Agreement_1.agreements)
                .getByPlayer(player)
                .some((agreement) => agreement.players().includes(against))
            ? [against]
            : [];
    })), 
    // Two people may offer each other all a leader's table has: whether it can be agreed is for the rules below.
    new TermOffered_1.default(`${PREFIX}:term/offered/as-at-the-table`, new Criterion_1.default((term) => [
        AgainstTerm_1.default,
        ContactTerm_1.default,
        EmbassyTerm_1.default,
        MutualProtectionTerm_1.default,
        ResourceTerm_1.default,
        RightOfPassageTerm_1.default,
    ].some((kind) => term instanceof kind)), new Effect_1.default(() => true)), new TermAvailable_1.default(`${PREFIX}:term/available/embassy`, (0, criteria_1.termIs)(EmbassyTerm_1.default), new Effect_1.default((term) => eitherKnows(term, Advances_1.Writing))), 
    // For which one of them has to have an embassy with the other.
    new TermAvailable_1.default(`${PREFIX}:term/available/right-of-passage`, (0, criteria_1.termIs)(RightOfPassageTerm_1.default), new Effect_1.default((term) => eitherKnows(term, Advances_1.MapMaking) && eitherHasEmbassy(term))), 
    // The same, between two at peace.
    new TermAvailable_1.default(`${PREFIX}:term/available/mutual-protection`, (0, criteria_1.termIs)(MutualProtectionTerm_1.default), new Effect_1.default((term) => eitherKnows(term, Advances_1.Nationalism) &&
        eitherHasEmbassy(term) &&
        (0, standing_1.atPeace)(dependencies, term.from(), term.to()))), 
    // Against somebody both have met. That a leader hasn't is only for those with an embassy with it to know: anybody else is
    //  refused.
    new TermAvailable_1.default(`${PREFIX}:term/available/against`, new Criterion_1.default((term) => term instanceof AgainstTerm_1.default), new Effect_1.default((term) => {
        const against = term.against();
        return (eitherKnows(term, term instanceof EmbargoTerm_1.default ? Advances_1.Nationalism : Advances_1.Writing) &&
            eitherHasEmbassy(term) &&
            (0, standing_1.atPeace)(dependencies, term.from(), term.to()) &&
            !(0, isBarbarian_1.default)(against) &&
            [
                [term.from(), term.to()],
                [term.to(), term.from()],
            ].every(([player, other]) => (0, standing_1.haveMet)(dependencies, player, against) ||
                (!(0, isHuman_1.default)(player, game.clients) && !haveEmbassy(other, player))));
    })), 
    // Help is worth something only in a war one is in, from somebody who isn't, and joining one costs the more the stronger
    //  whoever it's with is.
    new TermValue_1.default(`${PREFIX}:term/value/alliance`, (0, criteria_1.termIs)(AllianceAgainstTerm_1.default), new Effect_1.default((term, player) => {
        const against = term.against();
        return player === term.to()
            ? (0, standing_1.atWar)(dependencies, player, against) &&
                !(0, standing_1.atWar)(dependencies, term.from(), against)
                ? warWith(term.from())
                : 0
            : player === term.from() && !(0, standing_1.atWar)(dependencies, player, against)
                ? 0 - warWith(against)
                : 0;
    })), new TermValue_1.default(`${PREFIX}:term/value/contact`, (0, criteria_1.termIs)(ContactTerm_1.default), new Effect_1.default((term, player) => player === term.to()
        ? exports.CONTACT_WORTH
        : player === term.from()
            ? 0 - exports.CONTACT_COST
            : 0)), 
    // Only somebody at war gains by it, and only from somebody who isn't, nor has agreed to one already: they trade nothing
    //  with their enemy as it is, and give nothing up.
    new TermValue_1.default(`${PREFIX}:term/value/embargo`, (0, criteria_1.termIs)(EmbargoTerm_1.default), new Effect_1.default((term, player) => {
        const against = term.against();
        return (0, standing_1.atWar)(dependencies, term.from(), against) ||
            (0, embargoes_1.embargoesOn)(game, term.from(), against).length > 0
            ? 0
            : player === term.from()
                ? 0 - exports.EMBARGO_COST
                : player === term.to() && (0, standing_1.atWar)(dependencies, player, against)
                    ? exports.EMBARGO_WORTH
                    : 0;
    })), 
    // A resource is worth 1 gold a turn for each citizen it makes happy, or each city that could build with it, however much
    //  of it there is. Its lender wants part of that for each, whether or not they have a use for it.
    new TermValue_1.default(`${PREFIX}:term/value/resource`, (0, criteria_1.termIs)(ResourceTerm_1.default), new Effect_1.default((term, player) => {
        const lent = term;
        return player === lent.to()
            ? (0, worth_1.worthOf)(game, lent.to(), lent.resource()) * exports.LENGTH
            : player !== lent.from()
                ? 0
                : isLast(lent)
                    ? 0 - PRICELESS
                    : 0 -
                        Math.ceil((0, worth_1.valueTo)(game, lent.to(), lent.resource()) *
                            exports.LENGTH *
                            exports.LENT_FOR *
                            lent.amount());
    })), 
    // What the other has is theirs to put on the table, whoever has an embassy with whom.
    new TermAsked_1.default(`${PREFIX}:term/asked/resource`, (0, criteria_1.choosing)(ResourceTerm_1.default), new Effect_1.default((from, to, kind) => (0, terms_1.choicesOf)(from, to, kind, game.rules).map((term) => ({
        term,
        most: term.amount(),
    })))), new DealRefused_1.default(`${PREFIX}:refused/last-resource`, new Effect_1.default((deal, player) => {
        const term = deal
            .terms(player)
            .find((term) => term instanceof ResourceTerm_1.default && isLast(term));
        if (term === undefined || (0, isHuman_1.default)(player, game.clients)) {
            return null;
        }
        const most = canSpare(player, term.resource());
        return {
            reason: 'last',
            term,
            ...(most > 0
                ? {
                    atMost: new ResourceTerm_1.default(player, term.to(), term.resource(), most),
                }
                : {}),
        };
    })), 
    // Each is asked for as soon as it can be agreed, which the advances on the table tell a player anyway. Whom one of them
    //  has met and the other hasn't is there for both to see, as in the game, though an embargo on them says less.
    new TermAsked_1.default(`${PREFIX}:term/asked/once-agreed`, new Criterion_1.default((from, to, kind) => kind === ContactTerm_1.default ||
        kind === EmbassyTerm_1.default ||
        kind === RightOfPassageTerm_1.default), new Effect_1.default((from, to, kind) => (0, terms_1.choicesOf)(from, to, kind, game.rules)
        .filter(isAvailable)
        .map((term) => ({ term, most: null })))), 
    // Whatever it's offered, it lets nobody it can't stand through its land, nor anybody known to have broken that off.
    new DealRefused_1.default(`${PREFIX}:refused/right-of-passage`, new Effect_1.default((deal, player) => {
        const term = deal
            .terms(player)
            .find((term) => term instanceof RightOfPassageTerm_1.default);
        return term !== undefined &&
            !(0, isHuman_1.default)(player, game.clients) &&
            ((0, attitude_1.attitudeLevel)((0, attitude_1.attitudeOf)(game, player, term.to())) === 'furious' ||
                ['broke-passage', 'broke-passage-with-another'].some((cause) => (0, attitude_1.remembers)(game, player, term.to(), cause)))
            ? { reason: 'hostile', term }
            : null;
    })), 
    // It fights only for one it likes, that has kept such a pact before, and isn't in a war that this would be a way into.
    new DealRefused_1.default(`${PREFIX}:refused/mutual-protection`, new Effect_1.default((deal, player) => {
        const term = deal
            .terms(player)
            .find((term) => term instanceof MutualProtectionTerm_1.default);
        if (term === undefined || (0, isHuman_1.default)(player, game.clients)) {
            return null;
        }
        const other = term.to();
        return !['gracious', 'polite'].includes((0, attitude_1.attitudeLevel)((0, attitude_1.attitudeOf)(game, player, other))) ||
            ['broke-protection', 'broke-protection-with-another'].some((cause) => (0, attitude_1.remembers)(game, player, other, cause)) ||
            game.players
                .entries()
                .some((third) => third !== player &&
                third !== other &&
                !(0, isBarbarian_1.default)(third) &&
                (0, standing_1.atWar)(dependencies, other, third) &&
                !(0, standing_1.atWar)(dependencies, player, third))
            ? { reason: 'hostile', term }
            : null;
    })), 
    // It joins no war or embargo beside one it doesn't care for, nor one on anybody it likes as well or has any agreement
    //  with, or that it hasn't met, nor a war beside one known to have left another of the kind early.
    new DealRefused_1.default(`${PREFIX}:refused/against`, new Effect_1.default((deal, player) => {
        const term = deal
            .terms(player)
            .find((term) => term instanceof AgainstTerm_1.default);
        if (term === undefined || (0, isHuman_1.default)(player, game.clients)) {
            return null;
        }
        const [other, against] = [term.to(), term.against()], feeling = (0, attitude_1.attitudeOf)(game, player, other);
        return ['annoyed', 'furious'].includes((0, attitude_1.attitudeLevel)(feeling)) ||
            (term instanceof AllianceAgainstTerm_1.default &&
                ['broke-alliance', 'broke-alliance-with-another'].some((cause) => (0, attitude_1.remembers)(game, player, other, cause))) ||
            !(0, standing_1.haveMet)(dependencies, player, against) ||
            (!(0, standing_1.atWar)(dependencies, player, against) &&
                ((0, attitude_1.attitudeOf)(game, player, against) <= feeling ||
                    game
                        .extension(Agreement_1.agreements)
                        .getByPlayer(player)
                        .some((agreement) => agreement.players().includes(against))))
            ? { reason: 'hostile', term }
            : null;
    })), 
    // Of anybody's units only Workers can be given, and only from the capital, to somebody with one of their own for them
    //  to go to.
    new TermAvailable_1.default(`${PREFIX}:term/available/workers`, (0, criteria_1.termIs)(UnitTerm_1.default), new Effect_1.default((term) => {
        var _a;
        const unit = term.unit();
        return (unit instanceof Units_1.Workers &&
            !game.transports.hasUnit(unit) &&
            unit.tile() === ((_a = (0, flips_1.capitalOf)(term.from(), game)) === null || _a === void 0 ? void 0 : _a.tile()) &&
            (0, flips_1.capitalOf)(term.to(), game) !== null);
    })), new TermAsked_1.default(`${PREFIX}:term/asked/workers`, (0, criteria_1.choosing)(UnitTerm_1.default), new Effect_1.default((from, to, kind) => (0, terms_1.choicesOf)(from, to, kind, game.rules)
        .filter(isAvailable)
        .map((term) => ({ term, most: null })))), new TermValue_1.default(`${PREFIX}:term/value/workers`, (0, criteria_1.termIs)(UnitTerm_1.default), new Effect_1.default((term, player, deal = null) => {
        var _a;
        if (player !== term.to()) {
            return player === term.from() ? 0 - exports.WORKER_COST : 0;
        }
        const given = ((_a = deal === null || deal === void 0 ? void 0 : deal.terms()) !== null && _a !== void 0 ? _a : []).filter((other) => other instanceof UnitTerm_1.default && other.to() === player), 
        // Those before this one on the deal are counted as theirs by then.
        others = game.units
            .getByPlayer(player)
            .filter((unit) => unit instanceof Units_1.Workers).length +
            Math.max(0, given.indexOf(term));
        return others < game.cities.getByPlayer(player).length
            ? exports.WORKER_WORTH
            : 0;
    })), 
    // They go to the other's capital, and are of the people they were, as if they had been captured. They are there before
    //  they change hands, or their new owner would see what's round the capital they left.
    new TermCarriedOut_1.default(`${PREFIX}:term/carried-out/workers`, (0, criteria_1.termIs)(UnitTerm_1.default), new Effect_1.default((term) => {
        const unit = term.unit(), nation = (0, nationOf_1.nationOf)(unit, game), left = unit.tile();
        unit.setTile((0, flips_1.capitalOf)(term.to(), game).tile());
        unit.transfer(term.to());
        (0, nationOf_1.setNation)(unit, nation, game);
        unit.applyVisibility();
        // No move was made, so nothing else says that they aren't where they were.
        game.engine.emit('deals:unit-left', unit, left);
    })), 
    // Maps are traded once either of the two can sail the oceans.
    new TermAvailable_1.default(`${PREFIX}:term/available/maps`, new Criterion_1.default((term) => term instanceof MapsTerm_1.default || term instanceof TerritoryMapTerm_1.default), new Effect_1.default((term) => eitherKnows(term, Advances_1.Navigation))));
};
exports.register = register;
// The plugin loader imports each package for this side effect.
(0, exports.register)(defaultGame_1.defaultGame);
exports.default = exports.register;
//# sourceMappingURL=registerRules.js.map