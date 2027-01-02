// Their rules are the ones this adds an audience to.
import '@civ-clone/civ4/diplomacy/registerRules';
import '@civ-clone/base-deal-term-right-of-passage/registerRules';
import '@civ-clone/deals/registerRules';
import {
  AttitudeLevel,
  attitudeLevel,
} from '@civ-clone/civ4/diplomacy/lib/attitude';
import DealRefused, { Refusal } from '@civ-clone/deals/Rules/DealRefused';
import {
  RefusedAt,
  Tradable,
  knowsTrading,
  refusesFor,
} from '@civ-clone/civ4/diplomacy/lib/trading';
import TermAsked, { Asked } from '@civ-clone/deals/Rules/TermAsked';
import { choosing, kindIs, termIs } from '@civ-clone/core-deal/criteria';
import { peacePrice, willTalk } from '@civ-clone/civ4/diplomacy/lib/wars';
import { remember, remembered } from '@civ-clone/base-attitude';
import AdvanceTerm from '@civ-clone/base-deal-term-advance/AdvanceTerm';
import AgreementLength from '@civ-clone/core-agreement/Rules/AgreementLength';
import { Contact } from '@civ-clone/base-diplomacy-interaction-contact/Contact';
import Criterion from '@civ-clone/core-rule/Criterion';
import Deal from '@civ-clone/core-deal/Deal';
import Effect from '@civ-clone/core-rule/Effect';
import Game from '@civ-clone/core-game/Game';
import GoldEachTurnTerm from '@civ-clone/base-deal-term-gold-each-turn/GoldEachTurnTerm';
import GoldTerm from '@civ-clone/base-deal-term-gold/GoldTerm';
import JointResearchTerm from '@civ-clone/base-deal-term-joint-research/JointResearchTerm';
import { MEETING_STEP_RULE } from '@civ-clone/civ4/diplomacy/RuleIds';
import MapsTerm from '@civ-clone/base-deal-term-maps/MapsTerm';
import PeaceTerm from '@civ-clone/base-deal-term-peace/PeaceTerm';
import Peace from '@civ-clone/base-diplomacy-declaration-peace/Peace';
import Player from '@civ-clone/core-player/Player';
import RightOfPassageTerm from '@civ-clone/base-deal-term-right-of-passage/RightOfPassageTerm';
import TermAvailable from '@civ-clone/core-deal/Rules/TermAvailable';
import TermCarriedOut from '@civ-clone/core-deal/Rules/TermCarriedOut';
import TermInRules from '@civ-clone/core-deal/Rules/TermInRules';
import Term, { TermType } from '@civ-clone/core-deal/Term';
import TerritoryMapTerm from '@civ-clone/base-deal-term-maps/TerritoryMapTerm';
import { areEnemies } from '@civ-clone/civ4/diplomacy/lib/enemies';
import { choicesOf } from '@civ-clone/core-deal/terms';
import { civilizations } from '@civ-clone/base-game-end/lib/civilizations';
import { defaultGame } from '@civ-clone/core-game/defaultGame';
import { dependenciesOf } from '@civ-clone/civ4/diplomacy/lib/dependencies';
import { hasMet } from '@civ-clone/civ4/diplomacy/lib/hasMet';
import isHuman from '@civ-clone/base-difficulty/lib/isHuman';
import { levelNumbers } from '@civ-clone/civ4/difficulty/level';
import { register as registerAdvance } from '@civ-clone/base-deal-term-advance/registerRules';
import { register as registerGold } from '@civ-clone/base-deal-term-gold/registerRules';
import { register as registerPeace } from '@civ-clone/base-deal-term-peace/registerRules';
import treatyTermRules from '@civ-clone/base-diplomacy/lib/rules/terms';
import { marginWith } from '@civ-clone/deals/worth';
import registerLeaders from '@civ-clone/deals/leaders';
import { temperOf } from '@civ-clone/civ4/diplomacy/lib/leaders';
import { wouldOpenBorders } from '@civ-clone/civ4/diplomacy/Rules/Player/openBorders';

const PREFIX = 'deals-civ4';

/** For how many turns anything given each turn runs: as long as such a deal has to be kept in the game, where it goes on until it's called off. */
export const LENGTH = 10;

/** How much more than it gives a leader wants, for how it feels about whoever it deals with, as a part of it. Ours. */
export const MARGIN_FOR_ATTITUDE: Record<AttitudeLevel, number> = {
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
export const register = (game: Game): void => {
  const person = (player: Player): boolean => isHuman(player, game.clients),
    eitherKnows = (what: Tradable) =>
      new Effect((term: Term): boolean =>
        [term.from(), term.to()].some((player) =>
          knowsTrading(player, what, game)
        )
      ),
    // What a computer player won't part with, whatever it's offered.
    keeps = (
      name: string,
      kinds: Function[],
      refuses: (player: Player, term: Term) => boolean
    ): DealRefused =>
      new DealRefused(
        `${PREFIX}:refused/${name}`,
        new Criterion((deal: Deal, player: Player): boolean => !person(player)),
        new Effect((deal: Deal, player: Player): Refusal | null => {
          const term = deal
            .terms(player)
            .find(
              (term) =>
                kinds.some((kind) => term instanceof kind) &&
                refuses(player, term)
            );

          return term === undefined ? null : { reason: 'hostile', term };
        })
      ),
    tooCold =
      (what: RefusedAt) =>
      (player: Player, term: Term): boolean =>
        refusesFor(player, term.to(), what, game),
    knownBy = (player: Player, term: AdvanceTerm): boolean =>
      game.playerResearch.getByPlayer(player).completed(term.advance()),
    // Nobody's the first to let an advance out of their hands, unless they're more given to it than most.
    isTooNew = (player: Player, term: AdvanceTerm): boolean => {
      const met = civilizations(game.players.entries(), game.rules).filter(
          (other) =>
            other !== player &&
            other !== term.to() &&
            hasMet(player, other, game)
        ),
        known = met.filter((other) => knownBy(other, term)).length;

      return (
        met.length > 0 &&
        (100 * known) / met.length <
          (temperOf(player).techTradeKnownPercent ?? 0) *
            (1 +
              (levelNumbers(game.difficulty).techTradeKnownModifier ?? 0) / 100)
      );
    },
    // Nor does anybody go on giving them to somebody who has had too many, from whomever.
    hasHadTooMany = (player: Player, other: Player): boolean =>
      remembered(game, player, other, 'ReceivedTechFromAny') >=
      ((temperOf(player).noTechTradeThreshold ?? 0) *
        levelNumbers(game.difficulty).noTechTradeModifier) /
        100;

  const dependencies = dependenciesOf(game);

  // Importing these packages registers them in the default game only.
  (
    [
      ['base-deal-term-advance:valid', registerAdvance],
      ['base-deal-term-gold:valid', registerGold],
      ['base-deal-term-peace:order', registerPeace],
    ] as [string, (game: Game) => void][]
  ).forEach(([id, registerTerm]): void => {
    if (game.rules.getById(id) === null) {
      registerTerm(game);
    }
  });

  registerLeaders(game, {
    dependencies,
    prefix: PREFIX,
    meetingStepRule: MEETING_STEP_RULE,
    atPeace: (player, other) => !areEnemies(player, other, game),
    atWar: (player, other) => areEnemies(player, other, game),
    haveMet: (player, other) => hasMet(player, other, game),
    isHuman: person,
    margin: (player, other) =>
      MARGIN_FOR_ATTITUDE[attitudeLevel(player, other, game)],
    mayAsk: (player, other) => willTalk(other, player, game),
    // What it would pay to have it over with.
    peaceCosts: (player, other) => Math.min(0, peacePrice(player, other, game)),
    stance: (computer, other) => {
      const atPeace = !areEnemies(computer, other, game),
        // The price of peace is that, whatever it thinks of them: less what it would add to it for how it feels.
        tribute = atPeace
          ? 0
          : Math.floor(
              Math.max(0, peacePrice(computer, other, game)) /
                (1 + marginWith(game, computer, other))
            );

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

      return (
        between.find((interaction) => interaction instanceof Peace) === peace &&
        between.some(
          (interaction) =>
            interaction instanceof Contact &&
            interaction.when() === peace.when()
        )
      );
    },
    withdrawOnPeace: () => {},
  });

  game.rules.register(
    // How peace is made, once it's agreed.
    ...treatyTermRules(PREFIX, dependencies),
    // Open borders on their own go on for as long as both would have them, by Civ IV's own rule.
    new AgreementLength(
      `${PREFIX}:agreement/length`,
      new Criterion((deal: Deal): boolean =>
        deal.terms().some((term) => !(term instanceof RightOfPassageTerm))
      ),
      new Effect((): number => LENGTH)
    ),
    new TermInRules(
      `${PREFIX}:term/in-rules/no-joint-research`,
      kindIs(JointResearchTerm),
      new Effect((): boolean => false)
    ),
    ...[
      AdvanceTerm,
      GoldTerm,
      PeaceTerm,
      RightOfPassageTerm,
      TerritoryMapTerm,
    ].map(
      (kind) =>
        new TermInRules(
          `${PREFIX}:term/in-rules/${kind.name}`,
          kindIs(kind),
          new Effect((): boolean => true)
        )
    ),
    ...(
      [
        [AdvanceTerm, 'techTrading'],
        [GoldTerm, 'goldTrading'],
        [GoldEachTurnTerm, 'goldTrading'],
        [MapsTerm, 'mapTrading'],
        [TerritoryMapTerm, 'mapTrading'],
        [RightOfPassageTerm, 'openBordersTrading'],
      ] as [new (...args: any[]) => Term, Tradable][]
    ).map(
      ([kind, what]) =>
        new TermAvailable(
          `${PREFIX}:term/available/${kind.name}`,
          termIs(kind) as any,
          eitherKnows(what) as any
        )
    ),
    new TermAsked(
      `${PREFIX}:term/asked/open-borders`,
      choosing(RightOfPassageTerm) as any,
      new Effect((from: Player, to: Player, kind: TermType): Asked[] =>
        choicesOf(from, to, kind, game.rules)
          .filter((term) =>
            game.rules
              .process(
                TermAvailable,
                term,
                new Deal(term.to(), term.from(), term),
                null
              )
              .every((answer) => answer)
          )
          .map((term) => ({ term, most: null }))
      )
    ),
    keeps(
      'open-borders',
      [RightOfPassageTerm],
      (player, term) => !wouldOpenBorders(player, term.to(), game)
    ),
    keeps(
      'maps',
      [MapsTerm, TerritoryMapTerm],
      tooCold('mapRefuseAttitudeThreshold')
    ),
    keeps(
      'advances',
      [AdvanceTerm],
      (player, term) =>
        tooCold('techRefuseAttitudeThreshold')(player, term) ||
        isTooNew(player, term as AdvanceTerm) ||
        hasHadTooMany(player, term.to())
    ),
    // Whoever's given one thanks them for it, and everybody else makes a note of it.
    new TermCarriedOut(
      `${PREFIX}:term/carried-out/remembered`,
      termIs(AdvanceTerm) as any,
      new Effect((term: Term): void => {
        remember(game, term.to(), term.from(), 'TradedTechToUs', 1);

        civilizations(game.players.entries(), game.rules)
          .filter(
            (other) => other !== term.to() && hasMet(other, term.to(), game)
          )
          .forEach((other) =>
            remember(game, other, term.to(), 'ReceivedTechFromAny', 1)
          );
      })
    )
  );
};

// The plugin loader imports each package for this side effect.
register(defaultGame);

export default register;
