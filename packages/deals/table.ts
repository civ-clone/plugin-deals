import Accept from '@civ-clone/core-diplomacy/Proposal/Accept';
import Accepted from '@civ-clone/core-diplomacy/Rules/Proposal/Accepted';
import Criterion from '@civ-clone/core-rule/Criterion';
import Deal from '@civ-clone/core-deal/Deal';
import Decline from '@civ-clone/core-diplomacy/Proposal/Decline';
import EachTurnTerm from '@civ-clone/base-deal-term-gold-each-turn/EachTurnTerm';
import Dialogue from '@civ-clone/core-diplomacy/Negotiation/Dialogue';
import Effect from '@civ-clone/core-rule/Effect';
import GoldTerm from '@civ-clone/base-deal-term-gold/GoldTerm';
import Game from '@civ-clone/core-game/Game';
import { IAction } from '@civ-clone/core-diplomacy/Negotiation/Action';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import Player from '@civ-clone/core-player/Player';
import Proposal from '@civ-clone/core-diplomacy/Negotiation/Proposal';
import ProposeDeal from '@civ-clone/core-diplomacy/Negotiation/ProposeDeal';
import Resolution from '@civ-clone/core-diplomacy/Proposal/Resolution';
import Resolved from '@civ-clone/core-diplomacy/Rules/Proposal/Resolved';
import Rule from '@civ-clone/core-rule/Rule';
import Step from '@civ-clone/core-diplomacy/Rules/Negotiation/Step';
import TableDeal from './TableDeal';
import Term, { TermType } from '@civ-clone/core-deal/Term';
import Terminate from '@civ-clone/core-diplomacy/Negotiation/Terminate';
import { amountOf, withAmount } from './amounts';
import { checkDeal } from '@civ-clone/core-deal/settle';
import { choicesOf } from '@civ-clone/core-deal/terms';
import { counterTo, wantedBy } from './counter';
import { giveFor } from './giveFor';
import { judge } from './judge';
import { knowsOf } from './knows';

/** What the computer player says once a deal has taken the place of what it raised, before it goes on. */
export const AGREED = 'deals.agreed';

/** As many of the table's steps as a meeting is ever at once offered: one `Step` rule each. */
const STEPS = 3;

/** What a rule set says about the table in its meetings between a computer player and a person. */
export interface TableTalks {
  /** Whose meeting it is, or `null` for one with no table. */
  sides(negotiation: Negotiation): { computer: Player; person: Player } | null;
  /** Whether the computer player will hear another deal. */
  isPatient(negotiation: Negotiation): boolean;
  /** Whether the person may put a deal of their own where they could leave: not given, they always may. */
  mayPropose?(negotiation: Negotiation): boolean;
  /** Whether the person may answer what the computer player raised with a deal of their own. */
  isNegotiable(negotiation: Negotiation, raised: ProposeDeal): boolean;
  /** What a deal must leave the computer player ahead by while `raised` stands, such as most of what it demanded. */
  leastFor(negotiation: Negotiation, raised: ProposeDeal): number;
  /** Whether agreeing `deal` settles what the computer player raised, so it needn't be answered. */
  settles(negotiation: Negotiation, raised: ProposeDeal, deal: Deal): boolean;
  /**
   * What settling it leads to, where the rule set can't simply hear it as accepted: one whose rules give what a
   *  proposal asked for when no deal of its own was carried out would give it besides.
   */
  onSettled?(
    negotiation: Negotiation,
    raised: ProposeDeal,
    deal: Deal
  ): Promise<void> | void;
  /** What the computer player says then, `AGREED` if not given: its rule set's steps must have something after it. */
  agreed?(raised: ProposeDeal): string;
  /**
   * What the rule set's own talks would say to `proposal`, one from its menu that comes to the same as a deal the person
   *  asks about: `agreed` where that is all there is to it, `asks` where they'd first want something the person could
   *  give, `refused`, or `null` where the table judges it as it would any other.
   */
  wouldSay?(
    negotiation: Negotiation,
    proposal: ProposeDeal
  ): 'agreed' | 'asks' | 'refused' | null;
  /**
   * Judges something with this meeting's circumstances in force, for the rules that need them. Where it's only `asked`
   *  about, they are what they would be if it were put now.
   */
  during<T>(negotiation: Negotiation, run: () => T, asked?: boolean): T;
}

/**
 * What a computer player makes of a deal it is only asked about:
 *
 * - `agreed`: it would take it;
 * - `instead`: it would take `deal`;
 * - `asks`: it would want something for it that it only names once it's put;
 * - `short`: it would want more for it than the person has to give;
 * - `never`: it won't at any price, for `terms` where it's only some of them. It's also all it says of what can't be made, unless that's
 *  only for asking for more than there is.
 */
export type Would =
  | { would: 'agreed' }
  | { would: 'asks' }
  | { would: 'instead'; deal: Deal }
  | { would: 'never'; terms: Term[] }
  | { would: 'short' };

/** What a computer player would give for something, if anything. */
export type WouldGive = { would: 'instead'; deal: Deal } | { would: 'nothing' };

type Ask = (
  negotiation: Negotiation,
  deal: Deal,
  blank: TableDeal,
  same: IAction | null
) => Would | null;

type Give = (
  negotiation: Negotiation,
  deal: Deal,
  same: IAction | null
) => WouldGive | null;

// Who answers for the computer players in each game.
const asks = new WeakMap<Game, { ask: Ask; give: Give }[]>();

/**
 * What the computer player in `negotiation` would say to `deal`, if the person put it on `blank`, or `null` where there is
 *  nobody to say. Nothing is said in the talks, so it costs no patience. `same` is the step of the rule set's own that
 *  putting it would take instead, if there is one (`sameIn`).
 */
export const wouldTake = (
  game: Game,
  negotiation: Negotiation,
  deal: Deal,
  blank: TableDeal,
  same: IAction | null = null
): Would | null => {
  for (const { ask } of asks.get(game) ?? []) {
    const would = ask(negotiation, deal, blank, same);

    if (would !== null) {
      return would;
    }
  }

  return null;
};

/**
 * What the computer player in `negotiation` would give for `deal`, on which only the person gives anything (`giveFor`). It
 *  is only for when it's asked: put as it is, `deal` is a present, and taken as one. It is `null` where they can't ask that:
 *  what it raised has to be met or refused first. `same` is as for `wouldTake`.
 */
export const wouldGive = (
  game: Game,
  negotiation: Negotiation,
  deal: Deal,
  same: IAction | null = null
): WouldGive | null => {
  for (const { give } of asks.get(game) ?? []) {
    const given = give(negotiation, deal, same);

    if (given !== null) {
      return given;
    }
  }

  return null;
};

// The deal a computer player would take in place of the one it refused.
const counters = new WeakMap<Decline, Deal>(),
  // What the computer player raised that a deal has settled, and the answer that agreed the deal.
  settled = new WeakSet<ProposeDeal>(),
  settledBy = new WeakMap<Resolution, ProposeDeal>();

/**
 * What the computer player raised and the person hasn't answered, having gone to the table instead, or `null`. Nothing
 *  but the table's own deals can come after it.
 */
export const raisedIn = (
  negotiation: Negotiation,
  computer: Player
): ProposeDeal | null => {
  const raised = [...negotiation.interactions()]
    .reverse()
    .find(
      (action) =>
        action instanceof Proposal &&
        !(action instanceof TableDeal) &&
        !(action instanceof Dialogue) &&
        action.by() === computer
    );

  return raised instanceof ProposeDeal &&
    raised.deal() !== null &&
    !raised.resolved() &&
    !settled.has(raised)
    ? raised
    : null;
};

type Steps = {
  /** Whether the rule set's own steps wait while the table has these. */
  alone: boolean;
  steps: IAction[];
};

const NONE: Steps = { alone: false, steps: [] };

/**
 * Puts the table in a rule set's meetings between a computer player and a person. `own` is the ids of its `Step` rules,
 *  which are kept for everything else.
 *
 * - The person may put a deal on the table whenever they could propose something, and in place of a yes or a no to most
 *   of what the computer player raises.
 * - The computer player agrees, or refuses and may then put back a deal it would take.
 * - What it raised stands, unanswered, until a deal settles it or the person answers it. Settled, the rule set hears it
 *   as accepted, and nothing but the deal is given.
 */
export const registerTable = (
  game: Game,
  prefix: string,
  own: string[],
  talks: TableTalks
): void => {
  const { rules } = game,
    blank = (person: Player, negotiation: Negotiation): TableDeal =>
      new TableDeal(person, negotiation, {}, rules),
    // Why nothing the person could add to `deal` would do.
    whyNot = (
      negotiation: Negotiation,
      computer: Player,
      deal: Deal,
      least: number
    ): Would => {
      const added: Term[] = [],
        person = deal.by();

      // What it wants on it first may be wanting something itself, such as a war before peace.
      for (let tries = 0; tries <= deal.terms().length + STEPS; tries++) {
        const now = new Deal(person, computer, ...deal.terms(), ...added),
          judged = judge(game, now, computer, least);

        if (
          added.length > 0 &&
          checkDeal(
            now,
            rules,
            new TableDeal(computer, negotiation, { deal: now }, rules)
          ) !== null
        ) {
          break;
        }

        const refusals = judged.answer === 'refused' ? judged.refusals : [],
          stopping = refusals.filter(
            ({ atMost, wants }) => atMost === undefined && wants === undefined
          ),
          wanted = wantedBy(refusals);

        if (stopping.length > 0) {
          return {
            would: 'never',
            terms: stopping.flatMap(({ term }) =>
              term !== null && deal.terms().includes(term) ? [term] : []
            ),
          };
        }

        if (wanted.length > 0) {
          added.push(...wanted);

          continue;
        }

        // As much as it would agree to still has to be paid for.
        return judged.answer === 'agreed'
          ? { would: 'never', terms: [] }
          : { would: 'short' };
      }

      return { would: 'never', terms: [] };
    },
    // What `deal` has of the computer player's gold, where only its having that much would say that it has it.
    hiddenIn = (deal: Deal, computer: Player): Term[] =>
      knowsOf(game, deal.by(), computer)
        ? []
        : deal
            .terms(computer)
            .filter(
              (term) => term instanceof GoldTerm || term instanceof EachTurnTerm
            ),
    // What `deal` has more of than the computer player has to give: `fewer` is `deal` with as many as there are, and without
    //  any there are none of, or `null` where that's no less, or leaves nothing of theirs. `none` is those there are none of.
    //  How much gold it has is never told this way.
    asManyAsThereAre = (
      deal: Deal,
      computer: Player
    ): { fewer: Deal | null; none: Term[] } => {
      const most = (term: Term): number => {
          const all = choicesOf(
            computer,
            term.to(),
            term.constructor as TermType,
            rules
          ).find((choice) => choice.isSameAs(term));

          return all === undefined ? 0 : amountOf(all) ?? 0;
        },
        over = new Map(
          deal
            .terms(computer)
            .filter(
              (term) =>
                amountOf(term) !== null &&
                !(term instanceof GoldTerm || term instanceof EachTurnTerm)
            )
            .map((term): [Term, number] => [term, most(term)])
            .filter(([term, has]) => has < amountOf(term)!)
        ),
        none = [...over.keys()].filter((term) => over.get(term)! < 1),
        left = deal
          .terms()
          .filter((term) => !none.includes(term))
          .map((term) =>
            over.has(term) ? withAmount(term, over.get(term)!) : term
          );

      return {
        fewer:
          over.size > 0 && left.some((term) => term.from() === computer)
            ? new Deal(deal.by(), computer, ...left)
            : null,
        none,
      };
    },
    // That it won't. With `hidden` on it, what it names is the same whether or not it has that.
    never = (
      negotiation: Negotiation,
      computer: Player,
      deal: Deal,
      put: TableDeal,
      least: number,
      hidden: Term[]
    ): Would => {
      const rest = deal.terms().filter((term) => !hidden.includes(term)),
        left = new Deal(deal.by(), computer, ...rest);

      if (rest.length === 0 || checkDeal(left, rules, put) !== null) {
        return { would: 'never', terms: [] };
      }

      const why = whyNot(negotiation, computer, left, least);

      return why.would === 'never' ? why : { would: 'never', terms: [] };
    },
    // What the computer player makes of `deal`, which the person has put as `put`, or could.
    would = (
      negotiation: Negotiation,
      computer: Player,
      deal: Deal,
      put: TableDeal,
      same: IAction | null = null
    ): Would => {
      const raised = raisedIn(negotiation, computer),
        hidden = hiddenIn(deal, computer),
        isAsked = negotiation.lastInteraction() !== put;

      // Agreeing to what it put itself.
      if (same instanceof Accept) {
        return { would: 'agreed' };
      }

      return talks.during(
        negotiation,
        (): Would => {
          const said =
            same instanceof ProposeDeal
              ? talks.wouldSay?.(negotiation, same) ?? null
              : null;

          if (said === 'agreed') {
            return { would: 'agreed' };
          }

          const least =
            raised === null ? 0 : talks.leastFor(negotiation, raised);

          const canBeMade = checkDeal(deal, rules, put) === null,
            { fewer, none } = canBeMade
              ? { fewer: null, none: [] }
              : asManyAsThereAre(deal, computer),
            asked = fewer ?? deal,
            // `asked` as the computer player would put it.
            made = new Deal(computer, deal.by(), ...asked.terms()),
            // Not one that the person couldn't agree to, such as a war on someone they haven't met.
            canBePut = (one: Deal): boolean =>
              checkDeal(
                one,
                rules,
                new TableDeal(computer, negotiation, { deal: one }, rules)
              ) === null;

          // It can't be made, for want of something the person wasn't told of (`ownFailure`): a plain no, unless all that's
          //  wrong is that it asks for more of something than there is.
          if (fewer === null ? !canBeMade : !canBePut(made)) {
            return said === 'asks'
              ? { would: 'asks' }
              : hidden.length > 0
              ? never(negotiation, computer, deal, put, least, hidden)
              : { would: 'never', terms: none };
          }

          const judged = judge(game, asked, computer, least);

          if (judged.answer === 'agreed') {
            return said === 'refused'
              ? { would: 'never', terms: [] }
              : said === 'asks'
              ? { would: 'asks' }
              : fewer === null
              ? { would: 'agreed' }
              : { would: 'instead', deal: made };
          }

          const counter = counterTo(game, asked, computer, least, true);

          if (counter !== null && canBePut(counter)) {
            return { would: 'instead', deal: counter };
          }

          if (said === 'asks') {
            return { would: 'asks' };
          }

          return hidden.length > 0
            ? never(negotiation, computer, deal, put, least, hidden)
            : whyNot(negotiation, computer, asked, least);
        },
        isAsked
      );
    },
    // `deal` with no more of anything on it than the computer player would count on the person for.
    keptTo = (deal: Deal, computer: Player): Deal => {
      const judged = judge(game, deal, computer),
        refusals = judged.answer === 'refused' ? judged.refusals : [],
        lowered = new Map(
          refusals.flatMap(({ atMost, term }): [Term, Term][] =>
            atMost === undefined || term === null ? [] : [[term, atMost]]
          )
        );

      // Each time there is less of something, so it ends.
      return refusals.length === 0 || lowered.size < refusals.length
        ? deal
        : keptTo(
            new Deal(
              deal.by(),
              deal.other(),
              ...deal.terms().map((term) => lowered.get(term) ?? term)
            ),
            computer
          );
    },
    // The computer player's answer to a deal the person put.
    answerTo = (
      negotiation: Negotiation,
      computer: Player,
      put: TableDeal
    ): Resolution => {
      const deal = put.deal(),
        answer = deal === null ? null : would(negotiation, computer, deal, put);

      if (answer?.would === 'agreed') {
        return new Accept(computer, put, rules);
      }

      const refusal = new Decline(computer, put, rules);

      if (answer?.would === 'instead') {
        counters.set(refusal, answer.deal);
      }

      return refusal;
    },
    // The person's answers to a deal of the computer player's, or another of their own.
    answers = (
      negotiation: Negotiation,
      person: Player,
      proposal: ProposeDeal
    ): IAction[] => [
      // One they can no longer make is only refused.
      ...(checkDeal(proposal.deal()!, rules, proposal) === null
        ? [new Accept(person, proposal, rules)]
        : []),
      new Decline(person, proposal, rules),
      ...(talks.isPatient(negotiation) ? [blank(person, negotiation)] : []),
    ],
    ownRules = own.map((id) => {
      const rule = rules.getById(id) as Step | null;

      if (rule === null) {
        throw new TypeError(
          `There is no rule '${id}' to put the table beside.`
        );
      }

      return rule;
    }),
    ownSteps = (negotiation: Negotiation): IAction[] =>
      ownRules
        .filter((rule) => rule.enabled() && rule.validate(negotiation))
        .map((rule) => rule.process(negotiation) as IAction),
    work = (negotiation: Negotiation): Steps => {
      const sides = talks.sides(negotiation),
        last = negotiation.lastInteraction();

      if (sides === null || last === null || negotiation.terminated()) {
        return NONE;
      }

      const { computer, person } = sides;

      if (last instanceof TableDeal && !last.resolved()) {
        return {
          alone: true,
          steps:
            last.by() === person
              ? [answerTo(negotiation, computer, last)]
              : answers(negotiation, person, last),
        };
      }

      if (last instanceof Resolution && last.proposal() instanceof TableDeal) {
        const counter = counters.get(last as Decline);

        if (counter !== undefined) {
          return {
            alone: true,
            steps: [
              new TableDeal(computer, negotiation, { deal: counter }, rules),
            ],
          };
        }

        const done = settledBy.get(last);

        if (done !== undefined) {
          return {
            alone: true,
            steps: [
              new Dialogue(
                computer,
                talks.agreed?.(done) ?? AGREED,
                negotiation,
                rules
              ),
            ],
          };
        }

        const raised = raisedIn(negotiation, computer);

        if (raised !== null) {
          return { alone: true, steps: answers(negotiation, person, raised) };
        }
      }

      const offered = ownSteps(negotiation).filter(
          (step) => step.by() === person
        ),
        mayPropose =
          offered.some((step) => step instanceof Terminate) &&
          (talks.mayPropose?.(negotiation) ?? true),
        mayNegotiate =
          last instanceof ProposeDeal &&
          last.deal() !== null &&
          last.by() === computer &&
          // What a Senate makes them accept can't be bargained over.
          offered.some((step) => step instanceof Decline) &&
          talks.isPatient(negotiation) &&
          talks.isNegotiable(negotiation, last);

      return mayPropose || mayNegotiate
        ? { alone: false, steps: [blank(person, negotiation)] }
        : NONE;
    },
    worked = new WeakMap<Negotiation, { key: string; steps: Steps }>(),
    // Worked out once for each point in the meeting: every rule asks, in its criteria and again in its effect.
    stepsOf = (negotiation: Negotiation): Steps => {
      const last = negotiation.lastInteraction(),
        key = `${negotiation.interactions().length}:${
          last instanceof Resolution
            ? last.proposal().resolved()
            : last instanceof Proposal && last.resolved()
        }`,
        kept = worked.get(negotiation);

      if (kept !== undefined && kept.key === key) {
        return kept.steps;
      }

      const steps = work(negotiation);

      worked.set(negotiation, { key, steps });

      return steps;
    },
    raisedWith = (
      resolution: Resolution,
      proposal: Proposal
    ): ProposeDeal | null => {
      const negotiation = proposal.negotiation() as Negotiation,
        sides =
          resolution instanceof Accept && proposal instanceof TableDeal
            ? talks.sides(negotiation)
            : null,
        raised = sides === null ? null : raisedIn(negotiation, sides.computer),
        agreed = (proposal as TableDeal).settled?.() ?? null;

      return raised !== null &&
        agreed !== null &&
        talks.settles(negotiation, raised, agreed)
        ? raised
        : null;
    };

  asks.set(game, [
    ...(asks.get(game) ?? []),
    {
      ask: (negotiation, deal, blank, same) => {
        const sides = talks.sides(negotiation);

        return sides === null
          ? null
          : would(negotiation, sides.computer, deal, blank, same);
      },
      give: (negotiation, deal, same) => {
        const sides = talks.sides(negotiation);

        return sides === null ||
          same instanceof Accept ||
          raisedIn(negotiation, sides.computer) !== null
          ? null
          : talks.during(
              negotiation,
              (): WouldGive => {
                const kept = keptTo(deal, sides.computer),
                  given = giveFor(game, kept, sides.computer);

                return given !== null
                  ? { would: 'instead', deal: given }
                  : kept !== deal
                  ? { would: 'instead', deal: kept }
                  : { would: 'nothing' };
              },
              true
            );
      },
    },
  ]);

  ownRules.forEach((rule) =>
    rules.replace(
      rule.id()!,
      Object.assign(
        new Step(
          rule.id()!,
          rule.priority(),
          new Criterion(
            (negotiation: Negotiation): boolean =>
              rule.enabled() &&
              !stepsOf(negotiation).alone &&
              rule.validate(negotiation)
          ),
          new Effect(
            (negotiation: Negotiation): IAction =>
              rule.process(negotiation) as IAction
          )
        ),
        // It still says what it does.
        { descriptions: () => (rule as Rule).descriptions() }
      )
    )
  );

  rules.register(
    ...Array.from(
      { length: STEPS },
      (_, index) =>
        new Step(
          `${prefix}:negotiation/step/table/${index}`,
          new Criterion(
            (negotiation: Negotiation): boolean =>
              stepsOf(negotiation).steps[index] !== undefined
          ),
          new Effect(
            (negotiation: Negotiation): IAction =>
              stepsOf(negotiation).steps[index]
          )
        )
    ),
    new Resolved(
      `${prefix}:proposal/resolved/settles-raised`,
      new Criterion(
        (resolution, proposal): boolean =>
          raisedWith(resolution as Resolution, proposal as Proposal) !== null
      ),
      new Effect(async (resolution, proposal): Promise<void> => {
        const raised = raisedWith(
          resolution as Resolution,
          proposal as Proposal
        )!;

        settled.add(raised);
        settledBy.set(resolution as Resolution, raised);

        if (talks.onSettled !== undefined) {
          await talks.onSettled(
            raised.negotiation() as Negotiation,
            raised,
            (proposal as TableDeal).settled()!
          );

          return;
        }

        const { person } = talks.sides(raised.negotiation() as Negotiation)!,
          accept = new Accept(person, raised, rules);

        await Promise.all(rules.process(Resolved, accept, raised));
        await Promise.all(rules.process(Accepted, raised));
      })
    )
  );
};
