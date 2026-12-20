// Their rules are the ones this adds an audience to.
import '@civ-clone/civ1-diplomacy/registerRules';
import '@civ-clone/deals/registerRules';
import {
  atPeace,
  atWar,
  haveMet,
  mood,
} from '@civ-clone/civ1-diplomacy/lib/standing';
import { audience } from '@civ-clone/base-diplomacy/lib/personMeeting';
import { kindIs, termIs } from '@civ-clone/core-deal/criteria';
import Accept from '@civ-clone/core-diplomacy/Proposal/Accept';
import Accepted from '@civ-clone/core-diplomacy/Rules/Proposal/Accepted';
import { Agreement } from '@civ-clone/core-agreement/Agreement';
import AgreementEnds from '@civ-clone/core-agreement/Rules/AgreementEnds';
import { AgreementEnding } from '@civ-clone/core-agreement/agreeing';
import Criterion from '@civ-clone/core-rule/Criterion';
import Deal from '@civ-clone/core-deal/Deal';
import DealMargin from '@civ-clone/deals/Rules/DealMargin';
import { Anarchy } from '@civ-clone/civ1-government/Governments';
import GoldCollected from '@civ-clone/deals/Rules/GoldCollected';
import governedBy from '@civ-clone/base-government-change/lib/governedBy';
import DealRefused, { Refusal } from '@civ-clone/deals/Rules/DealRefused';
import DealValid from '@civ-clone/core-deal/Rules/DealValid';
import AdvanceTerm from '@civ-clone/base-deal-term-advance/AdvanceTerm';
import DemandTribute from '@civ-clone/library-diplomacy/Proposals/DemandTribute';
import ExchangeKnowledge from '@civ-clone/library-diplomacy/Proposals/ExchangeKnowledge';
import OfferPeace from '@civ-clone/library-diplomacy/Proposals/OfferPeace';
import { worthOf } from '@civ-clone/deals/worth';
import Declaration from '@civ-clone/core-diplomacy/Declaration';
import Effect from '@civ-clone/core-rule/Effect';
import EndTreatyTerm from '@civ-clone/base-deal-term-end-treaty/EndTreatyTerm';
import Expired from '@civ-clone/core-diplomacy/Rules/Declaration/Expired';
import Game from '@civ-clone/core-game/Game';
import { IAction } from '@civ-clone/core-diplomacy/Negotiation/Action';
import { IInteraction } from '@civ-clone/core-diplomacy/Interaction';
import InteractionRule from '@civ-clone/core-diplomacy/Rules/Negotiation/Interaction';
import OpenedTalks from '@civ-clone/base-diplomacy/OpenedTalks';
import Initiate from '@civ-clone/core-diplomacy/Negotiation/Initiate';
import MapsTerm from '@civ-clone/base-deal-term-maps/MapsTerm';
import MayOpenTalks from '@civ-clone/base-diplomacy/Rules/MayOpenTalks';
import MayTrade from '@civ-clone/deals/Rules/MayTrade';
import { MeetingStep } from '@civ-clone/base-diplomacy/lib/meetingSteps';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import Peace from '@civ-clone/base-diplomacy-declaration-peace/Peace';
import PeaceTerm from '@civ-clone/base-deal-term-peace/PeaceTerm';
import Player from '@civ-clone/core-player/Player';
import Proposal from '@civ-clone/core-diplomacy/Negotiation/Proposal';
import Resolution from '@civ-clone/core-diplomacy/Proposal/Resolution';
import Step from '@civ-clone/core-diplomacy/Rules/Negotiation/Step';
import TableDeal from '@civ-clone/deals/TableDeal';
import Term from '@civ-clone/core-deal/Term';
import TermAvailable from '@civ-clone/core-deal/Rules/TermAvailable';
import TermInRules from '@civ-clone/core-deal/Rules/TermInRules';
import TermValue from '@civ-clone/core-deal/Rules/TermValue';
import Terminate from '@civ-clone/core-diplomacy/Negotiation/Terminate';
import TurnStart from '@civ-clone/core-player/Rules/TurnStart';
import { defaultGame } from '@civ-clone/core-game/defaultGame';
import { calm, knownMeeting } from '@civ-clone/base-diplomacy/lib/meeting';
import { dependenciesOf } from '@civ-clone/civ1-diplomacy/registerRules';
import { MEETING_STEP_RULE } from '@civ-clone/civ1-diplomacy/RuleIds';
import endAtWar from '@civ-clone/base-agreement-ends-at-war/endAtWar';
import { hasEmbassy } from '@civ-clone/base-diplomacy/lib/embassy';
import { hasVendetta } from '@civ-clone/library-diplomacy/lib/holds';
import isBarbarian from '@civ-clone/base-civilization-barbarian/isBarbarian';
import isHuman from '@civ-clone/civ1-difficulty/isHuman';
import { patience } from '@civ-clone/base-diplomacy/lib/patience';
import { register as registerMaps } from '@civ-clone/base-deal-term-maps/registerRules';
import { raisedIn, registerTable } from '@civ-clone/deals/table';
import { Stance, stance } from '@civ-clone/civ1-diplomacy/lib/stance';
import { withdrawOnPeace } from '@civ-clone/civ1-diplomacy/lib/withdraw';

const PREFIX = 'deals-civ1',
  STEP = `${PREFIX}:negotiation/step/audience`;

/** How many deals a leader hears from a person before it has had enough of them. It gets over one of them each turn. */
export const PATIENCE = 4;

/** How much of what it demanded a leader takes something else for, as a part of what that was worth to it. */
export const SETTLES_FOR = 0.75;

/**
 * How many turns must pass after a leader made peace with a person before it makes another for nothing, as a leader comes
 *  no more often than that of its own accord.
 */
export const PEACE_EVERY = 16;

/** What it says once a deal has settled what it raised: after the first it goes on to what it has to say next. */
export const CARRIES_ON = 'exchange-knowledge.deal',
  WELCOMES_PEACE = 'accept-peace.neutral';

/** How much more an aggressive leader wants for what it gives, as a part of it. */
export const MARGIN_FOR_MOOD = 0.1;

/**
 * Deals under Civilization's rules, in which only computer players open talks: a person with an embassy may ask a leader
 *  for an audience, in which the table is all there is. Leaders still come to them as they always have, and what one
 *  asks for or offers can be answered with a deal.
 */
export const register = (game: Game): void => {
  const dependencies = dependenciesOf(game),
    { rules } = game,
    human = (player: Player): boolean => isHuman(player, game.clients),
    isAudience = (negotiation: Negotiation): boolean =>
      negotiation instanceof OpenedTalks,
    // Who is who, with the one who came first in it, or `null` where no leader is talking to a person.
    sidesOf = (
      negotiation: Negotiation
    ): { computer: Player; person: Player } | null => {
      const [first, second] = negotiation.players(),
        [person, computer] = isAudience(negotiation)
          ? [first, second]
          : [second, first];

      return human(person) && !human(computer) ? { computer, person } : null;
    },
    sides = (negotiation: Negotiation): { computer: Player; person: Player } =>
      sidesOf(negotiation)!,
    patienceOf = (computer: Player, person: Player) =>
      patience(dependencies, computer, person),
    isPatient = (negotiation: Negotiation): boolean => {
      const { computer, person } = sides(negotiation);

      return patienceOf(computer, person).spent() < PATIENCE;
    },
    grudge = (player: Player, other: Player): boolean =>
      hasVendetta(player, other, game.interactions),
    atWarWith = (player: Player, other: Player): boolean =>
      atWar(dependencies, player, other),
    hadPeaceLately = (player: Player, other: Player): boolean =>
      game.interactions
        .getByPlayers(player, other)
        .some(
          (interaction) =>
            interaction instanceof Peace &&
            game.turn.value() - interaction.when() < PEACE_EVERY
        ),
    // Its own offer stands, whatever it thinks of them, and so does what it makes of a demand being met.
    isOfferingPeace = (meeting: Negotiation, player: Player): boolean => {
      const raised = raisedIn(meeting, player);

      return raised instanceof OfferPeace || raised instanceof DemandTribute;
    };

  // The audience a deal is being judged in: peace is only worth something in one.
  let held: Negotiation | null = null;

  const stances = new WeakMap<Negotiation, Stance>(),
    // How the leader would come to a meeting of its own, as the audience began: without the chance in it, and without
    //  its government falling, as neither is the person's to bring about by asking.
    //  In a meeting of its own it's as it came to it, calmed by anything it has been given since.
    stanceOf = (negotiation: Negotiation): Stance => {
      const known =
        stances.get(negotiation) ??
        (isAudience(negotiation)
          ? undefined
          : knownMeeting(negotiation)?.stance);

      if (known !== undefined) {
        return known;
      }

      const { computer, person } = sides(negotiation),
        worked = stance(dependencies, computer, person);

      stances.set(negotiation, worked);

      return worked;
    },
    heldWith = (player: Player): Negotiation | null =>
      held !== null && sides(held).computer === player ? held : null,
    // Where the person may put a deal, or leave: in a leader's own meeting once they have put one, as it leaves them
    //  to choose how it ends.
    isOpen = (negotiation: Negotiation): boolean => {
      const last = negotiation.lastInteraction();

      return (
        sidesOf(negotiation) !== null &&
        last instanceof Resolution &&
        (last.proposal() instanceof TableDeal ||
          (isAudience(negotiation) &&
            last instanceof Accept &&
            last.proposal() instanceof Initiate))
      );
    },
    steps: MeetingStep[] = [
      ...audience(dependencies, {
        isHuman: human,
        answer: (proposal, negotiation) => isPatient(negotiation),
      }).map(
        ([applies, next]): MeetingStep => [
          (negotiation) => isAudience(negotiation) && applies(negotiation),
          next,
        ]
      ),
      ...[true, false].map(
        (patient): MeetingStep => [
          (negotiation) =>
            isOpen(negotiation) && isPatient(negotiation) === patient,
          (negotiation) => {
            const { computer, person } = sides(negotiation);

            return new Terminate(
              patient ? person : computer,
              negotiation,
              rules
            );
          },
        ]
      ),
    ];

  if (rules.getById('base-deal-term-maps:valid') === null) {
    registerMaps(game);
  }

  rules.register(
    new MayOpenTalks(
      `${PREFIX}:may-open-talks/embassy`,
      new Effect(
        (player: Player, other: Player): boolean =>
          player !== other &&
          human(player) &&
          !human(other) &&
          !isBarbarian(other) &&
          haveMet(dependencies, player, other) &&
          hasEmbassy(dependencies, player, other)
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
    new InteractionRule(
      `${PREFIX}:negotiation/interaction/spend-patience`,
      new Criterion(
        (interaction: IInteraction, negotiation: Negotiation): boolean =>
          interaction instanceof TableDeal &&
          interaction.by() === sidesOf(negotiation)?.person
      ),
      new Effect(
        (interaction: IInteraction, negotiation: Negotiation): void => {
          const { computer, person } = sides(negotiation);

          patienceOf(computer, person).spend(1);
        }
      )
    ),
    new TurnStart(
      `${PREFIX}:player/turn-start/patience`,
      new Effect((player: Player): void =>
        game.players
          .entries()
          .filter(
            (other) => other !== player && patienceOf(player, other).spent() > 0
          )
          .forEach((other) => {
            patienceOf(player, other).spend(-1);
          })
      )
    ),

    // Its leaders never show their maps, which is no reason they shouldn't sell them.
    new TermInRules(
      `${PREFIX}:term/in-rules/maps`,
      kindIs(MapsTerm),
      new Effect((): boolean => true)
    ),
    new TermAvailable(
      `${PREFIX}:term/available/peace`,
      termIs(PeaceTerm) as any,
      new Criterion(
        (term: Term, deal: Deal, putAs: unknown): boolean =>
          putAs instanceof TableDeal
      ),
      new Effect(
        (term: Term): boolean => !atPeace(dependencies, term.from(), term.to())
      )
    ),
    // Asked for by a leader, in talks of its own.
    new TermAvailable(
      `${PREFIX}:term/available/end-treaty`,
      termIs(EndTreatyTerm) as any,
      new Criterion(
        (term: Term, deal: Deal, putAs: unknown): boolean =>
          putAs instanceof TableDeal
      ),
      new Effect((): boolean => false)
    ),

    // One that means to fight wants what it would have demanded, unless it just has: that has to be met already
    //  (`leastFor`). Any other offers peace for nothing.
    new TermValue(
      `${PREFIX}:term/value/peace`,
      termIs(PeaceTerm) as any,
      new Criterion(
        (term: Term, player: Player): boolean => heldWith(player) !== null
      ),
      new Effect((term: Term, player: Player): number => {
        const meeting = heldWith(player)!,
          { hostile, tribute } = stanceOf(meeting);

        return term.from() === player &&
          hostile &&
          !(raisedIn(meeting, player) instanceof DemandTribute)
          ? 0 - tribute
          : 0;
      })
    ),
    new DealRefused(
      `${PREFIX}:refused/hostile`,
      new Effect((deal: Deal, player: Player): Refusal | null => {
        const other = deal.players().find((one) => one !== player)!,
          meeting = heldWith(player),
          { hostile, sham, tribute } =
            meeting === null
              ? { hostile: false, sham: false, tribute: 0 }
              : stanceOf(meeting),
          gives = deal.terms(player).some((term) => !term.isTreaty()),
          ends = deal.terms().some((term) => term.isTreaty());

        // Nor is there peace for the asking: with one it won't forgive, or one it made peace with lately, that has broken it.
        if (
          meeting !== null &&
          deal.terms().some((term) => term instanceof PeaceTerm) &&
          !isOfferingPeace(meeting, player) &&
          (grudge(player, other) ||
            (!(hostile && tribute > 0) && hadPeaceLately(player, other)))
        ) {
          return { reason: 'hostile', term: null };
        }

        // Nothing goes to someone it is fighting, or is about to, unless that stops with it. Nor to one it won't forgive.
        if (gives && (grudge(player, other) || sham)) {
          return { reason: 'hostile', term: null };
        }

        return gives && (hostile || atWarWith(player, other)) && !ends
          ? {
              reason: 'hostile',
              term: null,
              // There is none to be had from one they're at peace with already, whatever it means to do.
              ...(meeting !== null && atWarWith(player, other)
                ? { wants: new PeaceTerm(player, other) }
                : {}),
            }
          : null;
      })
    ),
    // Civilization collects no taxes under Anarchy, nor pays for upkeep, though cities' yields show both.
    new GoldCollected(
      `${PREFIX}:gold-collected/anarchy`,
      new Effect(
        (player: Player): boolean =>
          !governedBy(player, [Anarchy], game.playerGovernments)
      )
    ),
    new DealMargin(
      `${PREFIX}:margin/mood`,
      new Effect(
        (player: Player): number =>
          Math.max(0, mood(dependencies, player)) * MARGIN_FOR_MOOD
      )
    ),

    // Computer players trade while they're at peace and neither holds a grudge.
    new MayTrade(
      `${PREFIX}:may-trade`,
      new Effect(
        (player: Player, other: Player): boolean =>
          ![player, other].some((one) => human(one) || isBarbarian(one)) &&
          atPeace(dependencies, player, other) &&
          !grudge(player, other) &&
          !grudge(other, player)
      )
    ),

    // Here, two who have met and have no peace are at war, whether anyone declared it or not.
    new DealValid(
      `${PREFIX}:deal/valid/at-peace`,
      new Effect(
        (deal: Deal): boolean =>
          !deal.terms().some((term) => term.runs()) ||
          deal.terms().some((term) => term.isTreaty()) ||
          !atWarWith(deal.by(), deal.other())
      )
    ),
    new Expired(
      `${PREFIX}:declaration/expired/end-agreements`,
      new Criterion(
        (declaration: Declaration, by: Player | null): boolean => by !== null
      ),
      new Effect((declaration: Declaration, by: Player | null): void => {
        const other = declaration.players().find((player) => player !== by)!;

        if (atWarWith(by!, other)) {
          endAtWar(game, by!, other);
        }
      })
    ),
    new AgreementEnds(
      `${PREFIX}:agreement/ends/at-war`,
      new Effect((agreement: Agreement): AgreementEnding | null => {
        const [player, other] = agreement.players();

        return atWarWith(player, other)
          ? { brokenBy: null, reason: 'war' }
          : null;
      })
    ),

    // What a leader does besides, as at any peace it makes with a person.
    new Accepted(
      `${PREFIX}:proposal/accepted/withdraw`,
      new Criterion(
        (proposal: Proposal): boolean =>
          proposal instanceof TableDeal &&
          sidesOf(proposal.negotiation() as Negotiation) !== null
      ) as any,
      new Effect((proposal: Proposal): void => {
        const deal: Deal | null =
            (proposal as any).settled?.() ?? (proposal as TableDeal).deal(),
          negotiation = proposal.negotiation() as Negotiation,
          { computer, person } = sides(negotiation),
          meeting = knownMeeting(negotiation);

        if (deal?.terms().some((term) => term instanceof PeaceTerm)) {
          withdrawOnPeace(dependencies, computer, person);

          // In its own meeting, it needn't offer one later. One that came to fight was paid not to, so it has nothing left
          //  to demand, whatever it had raised.
          if (meeting !== null) {
            const { stance } = meeting;

            stance.atPeace = true;
            stance.wasHostile = false;

            if (stance.hostile) {
              stance.hostile = false;
              stance.mode = 0;
            }
          } else {
            // In an audience, it trades with them from here on.
            stances.set(negotiation, {
              ...stanceOf(negotiation),
              hostile: false,
            });
          }
        }
      })
    )
  );

  registerTable(
    game,
    PREFIX,
    [
      ...rules
        .entries()
        .map((rule) => rule.id())
        .filter(
          (id): id is string => id?.startsWith(`${MEETING_STEP_RULE}/`) ?? false
        ),
      ...steps.map((_, index) => `${STEP}/${index}`),
    ],
    {
      sides: sidesOf,
      isPatient,
      mayPropose: isPatient,
      // A call to war, or to end a treaty, is only for a yes or a no.
      isNegotiable: (negotiation, raised) =>
        raised instanceof DemandTribute ||
        raised instanceof ExchangeKnowledge ||
        raised instanceof OfferPeace,
      leastFor: (negotiation, raised) =>
        raised instanceof DemandTribute
          ? worthOf(game, raised.deal()!, sides(negotiation).computer).gains *
            SETTLES_FOR
          : 0,
      // A demand is met by anything worth enough, which `leastFor` has seen to.
      settles: (negotiation, raised, deal) =>
        raised instanceof DemandTribute ||
        deal
          .terms()
          .some(
            (term) =>
              term instanceof
              (raised instanceof OfferPeace ? PeaceTerm : AdvanceTerm)
          ),
      // The set's own rules would give what was raised as well, as no deal of its own was carried out. A peace is seen to
      //  as the deal is accepted, above.
      onSettled: (negotiation, raised) => {
        if (!(raised instanceof OfferPeace)) {
          calm(raised);
        }
      },
      agreed: (raised) =>
        raised instanceof OfferPeace ? WELCOMES_PEACE : CARRIES_ON,
      during: <T>(negotiation: Negotiation, run: () => T): T => {
        const before = held;

        held = negotiation;

        try {
          return run();
        } finally {
          held = before;
        }
      },
    }
  );
};

// The plugin loader imports each package for this side effect.
register(defaultGame);

export default register;
