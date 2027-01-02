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
import DealValid from '@civ-clone/core-deal/Rules/DealValid';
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
import TermOffered from '@civ-clone/base-diplomacy/Rules/TermOffered';
import TermValue from '@civ-clone/core-deal/Rules/TermValue';
import { goldOf } from '@civ-clone/deals/trade';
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
import { levelOf } from '@civ-clone/civ4/difficulty/level';
import { register as registerAdvance } from '@civ-clone/base-deal-term-advance/registerRules';
import { register as registerGold } from '@civ-clone/base-deal-term-gold/registerRules';
import { marginWith, otherOn, termWorth } from '@civ-clone/deals/worth';
import registerLeaders from '@civ-clone/deals/leaders';
import { temperOf } from '@civ-clone/civ4/diplomacy/lib/leaders';
import { wouldOpenBorders } from '@civ-clone/civ4/diplomacy/Rules/Player/openBorders';

const PREFIX = 'deals-civ4';

/** For how many turns anything given each turn runs: as long as such a deal has to be kept in the game, where it goes on until it's called off. */
export const LENGTH = 10;

// What has to have been learnt before each is traded.
const LEARNT: [kind: new (...args: any[]) => Term, what: Tradable][] = [
  [AdvanceTerm, 'techTrading'],
  [GoldEachTurnTerm, 'goldTrading'],
  [MapsTerm, 'mapTrading'],
  [TerritoryMapTerm, 'mapTrading'],
  [RightOfPassageTerm, 'openBordersTrading'],
];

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
    eitherKnows = (from: Player, to: Player, what: Tradable): boolean =>
      [from, to].some((player) => knowsTrading(player, what, game)),
    // Nobody needs to have learnt it to pay for peace.
    mayPay = (from: Player, to: Player): boolean =>
      areEnemies(from, to, game) || eitherKnows(from, to, 'goldTrading'),
    isAvailable = (term: Term): boolean =>
      game.rules
        .process(
          TermAvailable,
          term,
          new Deal(term.from(), term.to(), term),
          null
        )
        .every((answer) => answer),
    // What `from` has that `to` would take for peace: their gold, their advances and their map. Not their cities, which
    //  they may give for it but aren't held to.
    couldPay = (from: Player, to: Player): number => {
      const worths = (...kinds: unknown[]): number[] =>
        kinds.flatMap((kind) =>
          choicesOf(from, to, kind as TermType, game.rules)
            .filter(isAvailable)
            .map((term) => Math.max(0, termWorth(game, term, to)))
        );

      return (
        goldOf(game, from) +
        worths(AdvanceTerm).reduce((total, worth) => total + worth, 0) +
        // The one map is part of the other.
        Math.max(0, ...worths(MapsTerm, TerritoryMapTerm))
      );
    },
    // What a computer player won't part with, whatever it's offered.
    keeps = (
      name: string,
      kinds: Function[],
      refuses: (player: Player, term: Term, deal: Deal) => boolean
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
                refuses(player, term, deal)
            );

          return term === undefined ? null : { reason: 'hostile', term };
        })
      ),
    tooCold =
      (what: RefusedAt) =>
      (player: Player, term: Term): boolean =>
        refusesFor(player, term.to(), what, game),
    knownBy = (player: Player, term: AdvanceTerm): boolean =>
      game.playerResearch
        .getBy('player', player)
        .some((research) => research.completed(term.advance())),
    levelOfPlayer = (player: Player) =>
      levelOf(player, game.difficulty, game.clients),
    // Nobody's the first to let an advance out of their hands, unless they're more given to it than most.
    isTooNew = (player: Player, term: AdvanceTerm): boolean => {
      const met = civilizations(game.players.entries(), game.rules).filter(
          (other) =>
            other !== player &&
            other !== term.to() &&
            hasMet(player, other, game)
        ),
        known = met.filter((other) => knownBy(other, term)).length,
        wanted =
          (temperOf(player).techTradeKnownPercent ?? 0) *
          (1 + (levelOfPlayer(term.to()).techTradeKnownModifier ?? 0) / 100);

      // Where it knows nobody else, it can't tell.
      return met.length === 0
        ? wanted > 0
        : (100 * known) / met.length < wanted;
    },
    // Nor does anybody go on giving them to somebody who has had too many, from whomever.
    hasHadTooMany = (player: Player, other: Player, more: number): boolean =>
      remembered(game, player, other, 'ReceivedTechFromAny') + more >
      (temperOf(player).noTechTradeThreshold ?? 0) *
        (1 + levelOfPlayer(other).noTechTradeModifier / 100);

  const dependencies = dependenciesOf(game),
    // What `deals` has for a right of passage, which the other games let one have without the other.
    passage = game.rules.getById('deals:term/value/right-of-passage'),
    // And for what may be asked for, which they can trade from the start.
    asked = ['advance', 'gold', 'maps'].flatMap(
      (what) => game.rules.getById(`deals:term/asked/${what}`) ?? []
    ) as TermAsked[];

  if (passage !== null) {
    game.rules.unregister(passage);
  }

  asked.forEach((rule) => game.rules.unregister(rule));

  // Importing these packages registers them in the default game only.
  (
    [
      ['base-deal-term-advance:valid', registerAdvance],
      ['base-deal-term-gold:valid', registerGold],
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
              Math.min(
                Math.max(0, peacePrice(computer, other, game)),
                // Nor more than they have, or there'd be no way to end it.
                couldPay(other, computer)
              ) /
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
    // Open borders with nothing else that runs go on for as long as both would have them, by Civ IV's own rule.
    new AgreementLength(
      `${PREFIX}:agreement/length`,
      new Criterion((deal: Deal): boolean =>
        deal
          .terms()
          .some((term) => term.runs() && !(term instanceof RightOfPassageTerm))
      ),
      new Effect((): number => LENGTH)
    ),
    new TermInRules(
      `${PREFIX}:term/in-rules/no-joint-research`,
      kindIs(JointResearchTerm),
      new Effect((): boolean => false)
    ),
    ...[AdvanceTerm, GoldTerm, RightOfPassageTerm, TerritoryMapTerm].map(
      (kind) =>
        new TermInRules(
          `${PREFIX}:term/in-rules/${kind.name}`,
          kindIs(kind),
          new Effect((): boolean => true)
        )
    ),
    ...LEARNT.map(
      ([kind, what]) =>
        new TermAvailable(
          `${PREFIX}:term/available/${kind.name}`,
          termIs(kind) as any,
          new Effect((term: Term): boolean =>
            eitherKnows(term.from(), term.to(), what)
          ) as any
        )
    ),
    new TermAvailable(
      `${PREFIX}:term/available/${GoldTerm.name}`,
      termIs(GoldTerm) as any,
      new Effect((term: Term): boolean => mayPay(term.from(), term.to())) as any
    ),
    // What can't be traded yet isn't there to be asked for, rather than there and always refused.
    new TermAsked(
      `${PREFIX}:term/asked/once-learnt`,
      new Criterion((from: Player, to: Player, kind: unknown): boolean =>
        kind === GoldTerm
          ? mayPay(from, to)
          : LEARNT.some(
              ([learnt, what]) => learnt === kind && eitherKnows(from, to, what)
            )
      ) as any,
      new Effect((from: Player, to: Player, kind: TermType): Asked[] =>
        asked
          .filter((rule) => rule.validate(from, to, kind))
          .flatMap((rule) => rule.process(from, to, kind) ?? [])
      )
    ),
    new TermAsked(
      `${PREFIX}:term/asked/open-borders`,
      choosing(RightOfPassageTerm) as any,
      new Effect((from: Player, to: Player, kind: TermType): Asked[] =>
        choicesOf(from, to, kind, game.rules)
          .filter(isAvailable)
          .map((term) => ({ term, most: null }))
      )
    ),
    // Borders are opened both ways or not at all, and are worth as much to the one as to the other, so nobody pays for them.
    //  Nor do computer players go looking for it as a deal, as they've a time of their own for that.
    new TermValue(
      `${PREFIX}:term/value/open-borders`,
      termIs(RightOfPassageTerm) as any,
      new Effect((): number => 0)
    ),
    new DealRefused(
      `${PREFIX}:refused/open-borders-one-way`,
      new Effect((deal: Deal, player: Player): Refusal | null => {
        const term = deal
          .terms()
          .find(
            (term) =>
              term instanceof RightOfPassageTerm &&
              !deal
                .terms(term.to())
                .some((other) => other instanceof RightOfPassageTerm)
          );

        if (term === undefined) {
          return null;
        }

        // One that wouldn't open them at all wants it off, and may have the rest.
        return !person(player) &&
          !wouldOpenBorders(player, otherOn(deal, player), game)
          ? { reason: 'hostile', term }
          : {
              reason: 'hostile',
              term: null,
              wants: new RightOfPassageTerm(term.to(), term.from()),
            };
      })
    ),
    // Two people may offer each other what a leader's table has, and there is no leader there to want it both ways.
    new TermOffered(
      `${PREFIX}:term/offered/open-borders`,
      new Criterion(
        (term: Term): boolean => term instanceof RightOfPassageTerm
      ),
      new Effect((): boolean => true)
    ),
    new DealValid(
      `${PREFIX}:deal/valid/open-borders-both-ways`,
      new Criterion((deal: Deal): boolean => deal.players().every(person)),
      new Effect((deal: Deal): boolean =>
        [deal.by(), deal.other()]
          .map((player) =>
            deal
              .terms(player)
              .some((term) => term instanceof RightOfPassageTerm)
          )
          .every((opens, index, both) => opens === both[0])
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
      (player, term, deal) =>
        tooCold('techRefuseAttitudeThreshold')(player, term) ||
        // A friend may have any.
        (attitudeLevel(player, term.to(), game) !== 'Friendly' &&
          (isTooNew(player, term as AdvanceTerm) ||
            hasHadTooMany(
              player,
              term.to(),
              // Each of those on the same deal counts, but for the last.
              deal.terms(player).filter((each) => each instanceof AdvanceTerm)
                .length - 1
            )))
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
