// Their rules are the ones this puts the table beside.
import '@civ-clone/civ2-diplomacy/registerRules';
import '@civ-clone/deals/registerRules';
import {
  AGGRESSOR,
  AGGRESSOR_LONG,
  BROKEN,
  CEASEFIRE_LINGERS,
  HOSTILE_INTENT,
  hasFlag,
  setBoth,
  setFlag,
} from '@civ-clone/civ2-diplomacy/lib/flags';
import {
  DemandTribute,
  Gift,
  JoinWar,
  OfferCeasefire,
  OfferPeace,
  ProposeAlliance,
  ShareMaps,
} from '@civ-clone/library-diplomacy/Proposals';
import {
  Meeting,
  Talks,
  askedFor,
  helpBonus,
  meetingOf,
  sidesOf,
  talks as civ2Talks,
} from '@civ-clone/civ2-diplomacy/lib/talks';
import { PERSON_STEPS } from '@civ-clone/civ2-diplomacy/lib/rules/talks';
import {
  allied,
  atPeace,
  atWar,
  human,
  inContact,
  vendetta,
} from '@civ-clone/civ2-diplomacy/lib/standing';
import {
  attitude,
  attitudeLevel,
  effectiveReputation,
  reputation,
} from '@civ-clone/civ2-diplomacy/lib/relations';
import { IAction } from '@civ-clone/core-diplomacy/Negotiation/Action';
import { IInteraction } from '@civ-clone/core-diplomacy/Interaction';
import { MeetingStep } from '@civ-clone/base-diplomacy/lib/meetingSteps';
import { audience } from '@civ-clone/base-diplomacy/lib/personMeeting';
import { conductsDiplomacy } from '@civ-clone/civ2-diplomacy/lib/conductsDiplomacy';
import { choosing, termIs } from '@civ-clone/core-deal/criteria';
import { raisedIn, registerTable } from '@civ-clone/deals/table';
import Accept from '@civ-clone/core-diplomacy/Proposal/Accept';
import Accepted from '@civ-clone/core-diplomacy/Rules/Proposal/Accepted';
import { Agreement } from '@civ-clone/core-agreement/Agreement';
import AgreementEnded from '@civ-clone/core-agreement/Rules/AgreementEnded';
import { AgreementEnding } from '@civ-clone/core-agreement/agreeing';
import AllianceTerm from '@civ-clone/base-deal-term-alliance/AllianceTerm';
import BeforeCarriedOut from '@civ-clone/core-diplomacy/Rules/Proposal/BeforeCarriedOut';
import CeasefireTerm from '@civ-clone/base-deal-term-ceasefire/CeasefireTerm';
import Criterion from '@civ-clone/core-rule/Criterion';
import Deal from '@civ-clone/core-deal/Deal';
import DealMargin from '@civ-clone/deals/Rules/DealMargin';
import DealRefused, { Refusal } from '@civ-clone/deals/Rules/DealRefused';
import EndTreatyTerm from '@civ-clone/base-deal-term-end-treaty/EndTreatyTerm';
import Effect from '@civ-clone/core-rule/Effect';
import Game from '@civ-clone/core-game/Game';
import GoldTerm from '@civ-clone/base-deal-term-gold/GoldTerm';
import Initiate from '@civ-clone/core-diplomacy/Negotiation/Initiate';
import InteractionRule from '@civ-clone/core-diplomacy/Rules/Negotiation/Interaction';
import MapsTerm from '@civ-clone/base-deal-term-maps/MapsTerm';
import MayOpenTalks from '@civ-clone/base-diplomacy/Rules/MayOpenTalks';
import MayTrade from '@civ-clone/deals/Rules/MayTrade';
import { hasEmbassy } from '@civ-clone/base-diplomacy/lib/embassy';
import isBarbarian from '@civ-clone/base-civilization-barbarian/isBarbarian';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import OpenedTalks from '@civ-clone/base-diplomacy/OpenedTalks';
import PeaceTerm from '@civ-clone/base-deal-term-peace/PeaceTerm';
import Player from '@civ-clone/core-player/Player';
import Proposal from '@civ-clone/core-diplomacy/Negotiation/Proposal';
import ProposeDeal from '@civ-clone/core-diplomacy/Negotiation/ProposeDeal';
import Resolution from '@civ-clone/core-diplomacy/Proposal/Resolution';
import Step from '@civ-clone/core-diplomacy/Rules/Negotiation/Step';
import Terminate from '@civ-clone/core-diplomacy/Negotiation/Terminate';
import { checkDeal } from '@civ-clone/core-deal/settle';
import TableDeal from '@civ-clone/deals/TableDeal';
import Term from '@civ-clone/core-deal/Term';
import TermAvailable from '@civ-clone/core-deal/Rules/TermAvailable';
import TermAsked, { Asked } from '@civ-clone/deals/Rules/TermAsked';
import TermChoices from '@civ-clone/core-deal/Rules/TermChoices';
import TermValue from '@civ-clone/core-deal/Rules/TermValue';
import TrustIn from '@civ-clone/deals/Rules/TrustIn';
import Unit from '@civ-clone/core-unit/Unit';
import UnitTerm from '@civ-clone/base-deal-term-unit/UnitTerm';
import WarTerm from '@civ-clone/base-deal-term-war/WarTerm';
import WithdrawalTerm from '@civ-clone/base-deal-term-withdrawal/WithdrawalTerm';
import { defaultGame } from '@civ-clone/core-game/defaultGame';
import { dependenciesOf } from '@civ-clone/civ2-diplomacy/lib/dependenciesOf';
import { goldAttitudeValue } from '@civ-clone/civ2-diplomacy/lib/formulas';
import { KEPT, goldOf } from '@civ-clone/deals/trade';

import { declareWarQuietly } from '@civ-clone/civ2-diplomacy/lib/effects';
import { patience } from '@civ-clone/base-diplomacy/lib/patience';
import { choicesOf } from '@civ-clone/core-deal/terms';
import priced from './price';
import { senateBlocks } from '@civ-clone/civ2-diplomacy/lib/senate';
import { marginWith, worthOf } from '@civ-clone/deals/worth';

const PREFIX = 'deals-civ2',
  TALKS = 'civ2-diplomacy:negotiation/step',
  STEP = `${PREFIX}:negotiation/step`;

/** How much more a player wants for each band colder its attitude is than the warmest, as a part of what it gives. */
export const MARGIN_FOR_ATTITUDE = 0.05;

/** The same for each point of the other's reputation it holds against them. */
export const MARGIN_FOR_REPUTATION = 0.1;

/** How much less of a promise it counts on for each of those points. */
export const TRUST_FOR_REPUTATION = 0.1;

/** How many deals one its talks leave out hears before it has had enough, for now: as many as under Civilization. */
export const PATIENCE = 4;

/** What part of what it demanded a computer player that isn't cold settles for. */
export const SETTLES_FOR = 0.75;

/** The patience showing its map costs a computer player, as its talks have it. */
export const MAPS_PATIENCE = 2;

/** What help in a war is worth from a player it has no alliance with, as a part of what an ally's is. */
export const HELP_FOR_HIRE = 0.25;

/** What breaking an agreement costs a player's reputation, where a war that broke it hasn't already. */
export const REPUTATION_FOR_BREAKING = 1;

/** The attitude above which it settles for no less than it demanded. */
export const COLD = 50;

/** The coldest attitude either of two computer players may have of the other for them to trade. */
export const TRADES_UP_TO = 61;

/**
 * Deals under Civilization II's rules: the table in a meeting between a computer player and a person, beside its talks,
 *  and what its computer players make of what only those rules have.
 */
export const register = (game: Game): void => {
  const dependencies = dependenciesOf(game),
    talks: Talks = civ2Talks({ dependencies, random: game.rng }),
    priceOf = priced(game, talks),
    { rules } = game;

  // Those Civilization II's rules hold no talks with (`ConductsDiplomacy`), as a city state: a person opens talks with
  //  them for the table alone, and there are no treaties, wars or units on it.
  const talksWith = (one: Player, other: Player): boolean =>
      conductsDiplomacy(dependencies, one, other),
    outsideSides = (
      negotiation: Negotiation
    ): { computer: Player; person: Player } | null => {
      const [person, computer] = negotiation.players();

      return negotiation instanceof OpenedTalks &&
        human(dependencies, person) &&
        !human(dependencies, computer) &&
        !talksWith(person, computer)
        ? { computer, person }
        : null;
    },
    tableSides = (
      negotiation: Negotiation
    ): { computer: Player; person: Player } | null =>
      sidesOf(dependencies, negotiation) ?? outsideSides(negotiation),
    hears = (negotiation: Negotiation): boolean => {
      const { computer, person } = outsideSides(negotiation)!;

      return patience(dependencies, computer, person).spent() < PATIENCE;
    },
    // Where the person may put a deal, or leave.
    isOpen = (negotiation: Negotiation): boolean => {
      const last = negotiation.lastInteraction();

      return (
        outsideSides(negotiation) !== null &&
        last instanceof Resolution &&
        (last.proposal() instanceof TableDeal ||
          (last instanceof Accept && last.proposal() instanceof Initiate))
      );
    },
    steps: MeetingStep[] = [
      ...audience(dependencies, {
        isHuman: (player) => human(dependencies, player),
        answer: (_, negotiation) => hears(negotiation),
      }).map(
        ([applies, next]): MeetingStep => [
          (negotiation) =>
            outsideSides(negotiation) !== null && applies(negotiation),
          next,
        ]
      ),
      [
        isOpen,
        (negotiation) => {
          const { computer, person } = outsideSides(negotiation)!;

          return new Terminate(
            hears(negotiation) ? person : computer,
            negotiation,
            rules
          );
        },
      ],
    ];

  // The meeting a deal is being judged in. A treaty or a war is only worth something in one.
  let held: Negotiation | null = null;

  const during = <T>(
      negotiation: Negotiation,
      run: () => T,
      asked: boolean = false
    ): T => {
      const before = held,
        meeting = meetingOf(negotiation),
        patienceBefore = meeting?.patienceBefore;

      // The talks answer a proposal by the patience spent before it was made, which they note as it is: one only asked
      //  about hasn't been.
      try {
        held = negotiation;

        if (asked && meeting !== null) {
          meeting.patienceBefore = patience(
            dependencies,
            meeting.sides.computer,
            meeting.sides.person
          ).spent();
        }

        return run();
      } finally {
        held = before;

        if (asked && meeting !== null) {
          meeting.patienceBefore = patienceBefore!;
        }
      }
    },
    heldWith = (player: Player): Meeting | null => {
      const meeting = held === null ? null : meetingOf(held);

      return meeting?.sides.computer === player ? meeting : null;
    },
    feelingOf = (player: Player, other: Player): number =>
      heldWith(player)?.live.value ??
      attitude(dependencies).get(player, other) ??
      0,
    heldAgainst = (player: Player, other: Player): number =>
      Math.max(0, effectiveReputation(dependencies, other, player)),
    // What the talks answer about a term of either side's.
    only = (...kinds: (new (...args: any[]) => Term)[]) =>
      new Criterion((term: Term): boolean =>
        kinds.some((kind) => term instanceof kind)
      ),
    onTheTable = new Criterion(
      (term: Term, deal: Deal, putAs: unknown): boolean =>
        putAs instanceof TableDeal
    ),
    raisedOn = (putAs: unknown): ReturnType<typeof raisedIn> => {
      const negotiation = (putAs as TableDeal).negotiation() as Negotiation,
        sides = tableSides(negotiation);

      return sides === null ? null : raisedIn(negotiation, sides.computer);
    },
    isComputer = (player: Player, putAs: unknown): boolean =>
      tableSides((putAs as TableDeal).negotiation() as Negotiation)
        ?.computer === player,
    available = (
      name: string,
      kind: new (...args: any[]) => Term,
      may: (term: any, putAs: TableDeal) => boolean
    ): TermAvailable =>
      new TermAvailable(
        `${PREFIX}:term/available/${name}`,
        termIs(kind) as any,
        onTheTable,
        new Effect((term: Term, deal: Deal, putAs: unknown): boolean =>
          may(term, putAs as TableDeal)
        )
      ),
    goodwill = new WeakMap<Proposal, number>(),
    // Whom a computer player last named as the enemy they would fight together for an alliance.
    enemies = new WeakMap<Negotiation, Player>(),
    meetingFor = (proposal: Proposal): Meeting | null =>
      meetingOf(proposal.negotiation() as Negotiation),
    tableDeal = new Criterion(
      (proposal: Proposal): boolean =>
        proposal instanceof TableDeal && meetingFor(proposal) !== null
    );

  rules.register(
    new MayOpenTalks(
      `${PREFIX}:may-open-talks/outside-talks`,
      // It says nothing of anyone else, whose talks aren't these.
      new Criterion(
        (player: Player, other: Player): boolean =>
          player !== other &&
          human(dependencies, player) &&
          !human(dependencies, other) &&
          !isBarbarian(other) &&
          !talksWith(player, other)
      ),
      new Effect(
        (player: Player, other: Player): boolean =>
          inContact(dependencies, player, other) &&
          !atWar(dependencies, player, other)
      )
    ),
    ...steps.map(
      ([applies, next], index) =>
        new Step(
          `${STEP}/${index}`,
          new Criterion((negotiation: Negotiation): boolean =>
            applies(negotiation)
          ),
          new Effect((negotiation: Negotiation): IAction => next(negotiation)!)
        )
    ),
    // The talks spend it in a meeting of theirs, and it comes back as theirs does.
    new InteractionRule(
      `${PREFIX}:negotiation/interaction/spend-patience`,
      new Criterion(
        (interaction: IInteraction, negotiation: Negotiation): boolean =>
          interaction instanceof TableDeal &&
          interaction.by() === outsideSides(negotiation)?.person
      ),
      new Effect((_: IInteraction, negotiation: Negotiation): void => {
        const { computer, person } = outsideSides(negotiation)!;

        patience(dependencies, computer, person).spend(1);
      })
    ),
    // What may be put down, as the talks' menu has it (`proposalAvailableRules`). These are the table's alone.
    available(
      'peace',
      PeaceTerm,
      (term) =>
        talksWith(term.from(), term.to()) &&
        !atPeace(dependencies, term.from(), term.to())
    ),
    available(
      'alliance',
      AllianceTerm,
      (term) =>
        talksWith(term.from(), term.to()) &&
        atPeace(dependencies, term.from(), term.to()) &&
        !allied(dependencies, term.from(), term.to())
    ),
    available(
      'ceasefire',
      CeasefireTerm,
      (term, putAs) => raisedOn(putAs) instanceof OfferCeasefire
    ),
    available(
      'war',
      WarTerm,
      (term: WarTerm, putAs) =>
        talksWith(term.from(), term.to()) &&
        inContact(dependencies, term.from(), term.against()) &&
        !atWar(dependencies, term.from(), term.against()) &&
        // A person's Senate keeps a war of their own idea off the table. One the computer player asks for is as it is in
        //  its talks, where a person may always say yes.
        (isComputer(term.from(), putAs) ||
          isComputer(putAs.by(), putAs) ||
          raisedOn(putAs)
            ?.deal()!
            .terms()
            .some((one) => one.isSameAs(term)) === true ||
          !senateBlocks(
            dependencies,
            term.from(),
            term.against(),
            'break-treaty'
          ))
    ),
    // Asked of it, that is a demand, which its talks answer for themselves: it isn't part of a bargain.
    available(
      'withdrawal',
      WithdrawalTerm,
      (term, putAs) =>
        !isComputer(term.from(), putAs) &&
        raisedOn(putAs)
          ?.deal()!
          .terms()
          .some((one) => one instanceof WithdrawalTerm) === true
    ),
    // Ending their own alliance is a notice, which costs what its talks have it cost.
    available('end-treaty', EndTreatyTerm, () => false),
    // It never gives its units away. Nothing is handed over with others aboard, whose ships they would still be on.
    available(
      'unit',
      UnitTerm,
      (term: UnitTerm, putAs) =>
        // The talks say which units a computer player would take, and one they leave out isn't asked.
        talksWith(term.from(), term.to()) &&
        !isComputer(term.from(), putAs) &&
        (term.unit() as Unit & { hasCargo?(): boolean }).hasCargo?.() !== true
    ),

    new TermChoices(
      `${PREFIX}:term/choices/war`,
      choosing(WarTerm),
      new Effect((from: Player, to: Player): Term[] =>
        game.players
          .entries()
          .filter(
            (player) =>
              player !== from &&
              player !== to &&
              talksWith(from, to) &&
              inContact(dependencies, from, player) &&
              // Only whoever might fight them need have met them: that the other player hasn't is theirs to know.
              (human(dependencies, from) ||
                inContact(dependencies, to, player)) &&
              !atWar(dependencies, from, player)
          )
          .map((player) => new WarTerm(from, to, player))
      )
    ),

    // A war is asked for as the talks' menu has it: against anyone else the player has met. Only with an embassy do they
    //  know whom the other hasn't, or is fighting already.
    new TermAsked(
      `${PREFIX}:term/asked/war`,
      new Criterion(
        (from: Player, to: Player, kind: unknown): boolean => kind === WarTerm
      ) as any,
      new Effect((from: Player, to: Player): Asked[] =>
        (hasEmbassy(dependencies, to, from)
          ? choicesOf(from, to, WarTerm, rules)
          : game.players
              .entries()
              .filter(
                (player) =>
                  player !== from &&
                  player !== to &&
                  talksWith(from, to) &&
                  inContact(dependencies, to, player)
              )
              .map((player) => new WarTerm(from, to, player))
        ).map((term) => ({ term, most: null }))
      )
    ),

    // What it would ask for a treaty, a war or a withdrawal is what that costs it.
    new TermValue(
      `${PREFIX}:term/value/talks`,
      only(
        AllianceTerm,
        CeasefireTerm,
        PeaceTerm,
        WarTerm,
        WithdrawalTerm
      ) as any,
      new Criterion(
        (term: Term, player: Player): boolean => heldWith(player) !== null
      ),
      new Effect((term: Term, player: Player, deal: Deal | null): number => {
        if (term.from() === player) {
          const price = priceOf(held!, term);

          return price?.answer === 'yes' ? 0 - price.gold : 0;
        }

        // Help against someone it is fighting, or means to, is worth what it would pay an ally for it, and little from
        //  anyone else: all they need do is say so. However many wars they join, they're worth no more than half of what
        //  it has between them, so each is worth what the ones before it on the deal leave of that.
        if (!(term instanceof WarTerm)) {
          return 0;
        }

        const terms = deal?.terms(term.from()) ?? [],
          at = terms.indexOf(term),
          help = (one: WarTerm): number =>
            atWar(dependencies, player, one.against()) ||
            heldWith(player)!.warTarget === one.against()
              ? helpBonus(dependencies, player, one.against())
              : 0,
          before = terms
            .slice(0, Math.max(at, 0))
            .filter((one): one is WarTerm => one instanceof WarTerm)
            .reduce((total, one) => total + help(one), 0),
          left = Math.max(0, goldOf(game, player) * (1 - KEPT) - before);

        return Math.trunc(
          Math.min(help(term), left) *
            (allied(dependencies, player, term.from()) ? 1 : HELP_FOR_HIRE)
        );
      })
    ),

    // What it won't do at any price.
    new DealRefused(
      `${PREFIX}:refused/hostile`,
      new Criterion(
        (deal: Deal, player: Player): boolean => heldWith(player) !== null
      ),
      new Effect((deal: Deal, player: Player): Refusal | null => {
        const { declareWar, hostile, sides } = heldWith(player)!,
          gives = deal.terms(player).some((term) => !term.isTreaty());

        if (!gives) {
          return null;
        }

        if (
          declareWar ||
          hostile ||
          hasFlag(dependencies, player, sides.person, HOSTILE_INTENT | BROKEN)
        ) {
          return { reason: 'hostile', term: null };
        }

        // Nothing goes to someone it is fighting, unless the fighting stops with it.
        return atWar(dependencies, player, sides.person) &&
          !deal.terms().some((term) => term.isTreaty())
          ? {
              reason: 'hostile',
              term: null,
              wants: new PeaceTerm(player, sides.person),
            }
          : null;
      })
    ),
    new DealRefused(
      `${PREFIX}:refused/unwilling`,
      new Criterion(
        (deal: Deal, player: Player): boolean => heldWith(player) !== null
      ),
      new Effect((deal: Deal, player: Player): Refusal | null => {
        for (const term of deal
          .terms()
          .filter((one) => one.from() === player || one instanceof UnitTerm)) {
          const price = priceOf(held!, term);

          if (price?.answer === 'no') {
            return { reason: 'unwilling', term };
          }

          const against = price?.against ?? null,
            { person } = heldWith(player)!.sides;

          if (term instanceof AllianceTerm) {
            if (against === null) {
              enemies.delete(held!);
            } else {
              enemies.set(held!, against);
            }
          }

          if (
            against !== null &&
            !atWar(dependencies, person, against) &&
            !deal
              .terms()
              .some(
                (one) =>
                  one instanceof WarTerm &&
                  one.from() !== player &&
                  one.against() === against
              )
          ) {
            return {
              reason: 'wants-war',
              term,
              wants: new WarTerm(person, player, against),
            };
          }
        }

        return null;
      })
    ),

    new DealMargin(
      `${PREFIX}:margin/attitude`,
      new Effect(
        (player: Player, other: Player): number =>
          Math.max(0, attitudeLevel(feelingOf(player, other))) *
            MARGIN_FOR_ATTITUDE +
          heldAgainst(player, other) * MARGIN_FOR_REPUTATION
      )
    ),
    new TrustIn(
      `${PREFIX}:trust/reputation`,
      new Effect((player: Player, other: Player): number =>
        Math.max(0, 1 - heldAgainst(player, other) * TRUST_FOR_REPUTATION)
      )
    ),

    // A broken word is known to everyone. One broken by a war costs what the war does.
    new AgreementEnded(
      `${PREFIX}:agreement/ended/reputation`,
      new Effect((agreement: Agreement, ending: AgreementEnding): void => {
        if (ending.brokenBy !== null && ending.reason !== 'war') {
          reputation(dependencies).adjust(
            ending.brokenBy,
            REPUTATION_FOR_BREAKING,
            'broken-agreement'
          );
        }
      })
    ),

    // Computer players trade as they are on speaking terms, and not while one means the other harm.
    new MayTrade(
      `${PREFIX}:may-trade`,
      new Effect(
        (player: Player, other: Player): boolean =>
          ![player, other].some(
            (one) => human(dependencies, one) || isBarbarian(one)
          ) &&
          inContact(dependencies, player, other) &&
          !atWar(dependencies, player, other) &&
          [
            [player, other],
            [other, player],
          ].every(
            ([one, another]) =>
              !vendetta(dependencies, one, another) &&
              !hasFlag(dependencies, one, another, HOSTILE_INTENT | BROKEN) &&
              feelingOf(one, another) <= TRADES_UP_TO
          )
      )
    ),

    // What a deal agreed on the table does besides what is on it, as the talks' own proposals do.
    new BeforeCarriedOut(
      `${PREFIX}:deal/before-carried-out/table`,
      tableDeal as any,
      new Effect((proposal: any): void => {
        const meeting = meetingFor(proposal)!,
          { computer, person } = meeting.sides,
          deal: Deal = proposal.settled?.() ?? proposal.deal()!;

        // A peace signed during a ceasefire still carries it.
        if (
          deal.terms().some((term) => term instanceof PeaceTerm) &&
          meeting.hadCeasefire
        ) {
          setBoth(dependencies, computer, person, CEASEFIRE_LINGERS);
        }

        if (raisedIn(proposal.negotiation(), computer) !== null) {
          return;
        }

        during(proposal.negotiation(), (): void => {
          const { losses, now } = worthOf(game, deal, computer);

          // A promise is thanked for as it is kept, not as it is made, and its own price not at all.
          goodwill.set(
            proposal,
            now - losses * (1 + marginWith(game, computer, person))
          );
        });
      })
    ),
    new Accepted(
      `${PREFIX}:proposal/accepted/table`,
      tableDeal as any,
      new Effect((proposal: Proposal): void => {
        const meeting = meetingFor(proposal)!,
          { computer, person } = meeting.sides,
          deal: Deal =
            (proposal as any).settled?.() ?? (proposal as TableDeal).deal()!,
          left = goodwill.get(proposal) ?? 0;

        if (deal.terms().some((term) => term.isTreaty())) {
          meeting.treatyMade = true;
        }

        const enemy = enemies.get(proposal.negotiation() as Negotiation);

        // It fights the enemy it named for the alliance too, as in its talks.
        if (
          enemy !== undefined &&
          deal.terms().some((term) => term instanceof AllianceTerm) &&
          deal
            .terms(person)
            .some(
              (term) => term instanceof WarTerm && term.against() === enemy
            ) &&
          !atWar(dependencies, computer, enemy)
        ) {
          declareWarQuietly(dependencies, computer, enemy);
        }

        deal.terms().forEach((term) => {
          // It costs the same patience as in its talks (`ShareMaps`).
          if (term instanceof MapsTerm && term.from() === computer) {
            patience(dependencies, computer, person).spend(MAPS_PATIENCE);
            game.engine.emit('civ2-diplomacy:maps-shared', person, computer);
          }

          if (term instanceof WarTerm && term.from() === person) {
            setFlag(
              dependencies,
              computer,
              term.against(),
              AGGRESSOR | AGGRESSOR_LONG
            );
          }
        });

        // More than it wanted warms it, as a gift of that much gold would (`civ2-diplomacy:proposal/accepted/gift`).
        const warmer = Math.trunc((goldAttitudeValue(left) * 3) / 2);

        if (warmer > 0) {
          attitude(dependencies).adjust(
            computer,
            person,
            -warmer,
            'generous-deal'
          );
        }
      })
    )
  );

  registerTable(
    game,
    PREFIX,
    [
      `${TALKS}/computer`,
      ...Array.from(
        { length: PERSON_STEPS },
        (_, index) => `${TALKS}/person/${index}`
      ),
      ...steps.map((_, index) => `${STEP}/${index}`),
    ],
    {
      sides: (negotiation) =>
        meetingOf(negotiation) === null
          ? outsideSides(negotiation)
          : sidesOf(dependencies, negotiation),
      isPatient: (negotiation) => {
        const meeting = meetingOf(negotiation);

        if (meeting === null) {
          return hears(negotiation);
        }

        const { computer, person } = meeting.sides;

        return (
          patience(dependencies, computer, person).spent() <
          talks.limitOf(meeting)
        );
      },
      mayPropose: (negotiation) =>
        outsideSides(negotiation) === null || hears(negotiation),
      // A gift isn't haggled over, nor the price it asks in the middle of answering.
      isNegotiable: (negotiation, raised) =>
        !(raised instanceof Gift) && askedFor(raised) === null,
      leastFor: (negotiation, raised) => {
        if (!(raised instanceof DemandTribute)) {
          return 0;
        }

        const { live, sides } = meetingOf(negotiation)!;

        return (
          worthOf(game, raised.deal()!, sides.computer).gains *
          (live.value > COLD ? 1 : SETTLES_FOR)
        );
      },
      // A demand is met by anything worth enough, which `leastFor` has seen to. Anything else has to be on the deal.
      settles: (negotiation, raised, deal) =>
        raised instanceof DemandTribute ||
        raised
          .deal()!
          .terms()
          .filter((term) => !(term instanceof GoldTerm))
          .every((term) =>
            term.from() === meetingOf(negotiation)!.sides.computer &&
            !term.isTreaty()
              ? true
              : deal.terms().some(
                  (one) =>
                    one.isSameAs(term) ||
                    // Peace is more than the ceasefire it was asked for.
                    (term instanceof CeasefireTerm && one instanceof PeaceTerm)
                )
          ),
      wouldSay: (negotiation, proposal) => {
        if (
          meetingOf(negotiation) === null ||
          ![OfferPeace, ProposeAlliance, ShareMaps, Gift, JoinWar].some(
            (kind) => proposal instanceof kind
          )
        ) {
          return null;
        }

        const answer = talks.answerTo(
          negotiation,
          meetingOf(negotiation)!,
          proposal
        );

        if (!answer.accept) {
          return 'refused';
        }

        // What it would call it off without. It may ask for something else too, which they can refuse.
        const wanted = answer.asks
            .map((ask, index) =>
              answer.off(index) === null ? null : (ask() as ProposeDeal | null)
            )
            .filter((ask): ask is ProposeDeal => ask !== null),
          [prices, others] = [true, false].map((isPrice) =>
            wanted.filter((ask) => ask instanceof DemandTribute === isPrice)
          ),
          canGive = (ask: ProposeDeal): boolean =>
            checkDeal(ask.deal()!, rules, ask) === null;

        return wanted.length === 0
          ? 'agreed'
          : // It asks for gold if it can't have an advance: either will do.
          (prices.length === 0 || prices.some(canGive)) && others.every(canGive)
          ? 'asks'
          : null;
      },
      during,
    }
  );
};

// The plugin loader imports each package for this side effect.
register(defaultGame);

export default register;
