import Approaching, {
  Errand,
} from '@civ-clone/civ4/approaches/Rules/Approaching';
import { KEPT, goldOf } from '@civ-clone/deals/trade';
import { judge, refusalsOf } from '@civ-clone/deals/judge';
import { marginWith, termWorth } from '@civ-clone/deals/worth';
import AdvanceTerm from '@civ-clone/base-deal-term-advance/AdvanceTerm';
import { ApproachKind } from '@civ-clone/civ4/approaches/Approach';
import Deal from '@civ-clone/core-deal/Deal';
import Effect from '@civ-clone/core-rule/Effect';
import Game from '@civ-clone/core-game/Game';
import GoldTerm from '@civ-clone/base-deal-term-gold/GoldTerm';
import MapsTerm from '@civ-clone/base-deal-term-maps/MapsTerm';
import Player from '@civ-clone/core-player/Player';
import Term, { TermType } from '@civ-clone/core-deal/Term';
import TermAvailable from '@civ-clone/core-deal/Rules/TermAvailable';
import { advancesFor } from '@civ-clone/civ4/diplomacy/lib/trading';
import { choicesOf } from '@civ-clone/core-deal/terms';

/** What part of what it gets a leader has to give for it, for a trade to be worth putting to anybody. */
export const NEAR_ENOUGH = 2 / 3;

/** The trades a leader comes to a person with: an advance for another, evened up in gold, and a map for a map. */
export const getErrands = (game: Game, prefix: string): Approaching[] => {
  const errand = (
      name: string,
      why: ApproachKind,
      deal: (leader: Player, person: Player) => Deal | null
    ): Approaching =>
      new Approaching(
        `${prefix}:approaching/${name}`,
        new Effect(
          (leader: Player, person: Player): Errand => ({
            why,
            deal: () => deal(leader, person),
          })
        )
      ),
    // Whether `from` may give `term`, and would: a person's to say for themself.
    isTradable = (term: Term): boolean => {
      const deal = new Deal(term.from(), term.to(), term);

      return (
        game.rules
          .process(TermAvailable, term, deal, null)
          .every((answer) => answer) &&
        refusalsOf(game, deal, term.from()).length === 0
      );
    },
    // Only what they've learnt all that goes before, as with whatever else leaders come about.
    advances = (from: Player, to: Player): AdvanceTerm[] =>
      advancesFor(from, to, game)
        .map((advance) => new AdvanceTerm(from, to, advance))
        .filter(isTradable),
    maps = (from: Player, to: Player): MapsTerm[] =>
      (
        choicesOf(
          from,
          to,
          MapsTerm as unknown as TermType,
          game.rules
        ) as MapsTerm[]
      ).filter(isTradable),
    any = <T>(of: T[]): T | null =>
      of[Math.floor(game.rng() * of.length)] ?? null,
    // It never puts what it wouldn't agree to if it were asked.
    ifAgreed = (deal: Deal, leader: Player): Deal | null =>
      judge(game, deal, leader).answer === 'agreed' ? deal : null;

  return [
    errand('trade-advance', 'TradeTech', (leader, person): Deal | null => {
      const wanted = any(advances(person, leader));

      if (wanted === null) {
        return null;
      }

      const given = any(advances(leader, person)),
        margin = 1 + marginWith(game, leader, person),
        ours = termWorth(game, wanted, leader),
        theirs = given === null ? 0 : termWorth(game, given, person),
        // What it wants besides, for what it thinks of them, or could add and still come out of it well enough.
        short = Math.ceil(theirs * margin - ours),
        spare = Math.floor(ours / margin - theirs),
        canPay = (from: Player, to: Player, most: number): number => {
          const amount = Math.floor(Math.min(most, goldOf(game, from)));

          return amount > 0 && isTradable(new GoldTerm(from, to, amount))
            ? amount
            : 0;
        },
        asked = short > 0 ? canPay(person, leader, short) : 0,
        added =
          spare > 0
            ? canPay(
                leader,
                person,
                Math.min(spare, goldOf(game, leader) * (1 - KEPT))
              )
            : 0;

      // That it does well enough out of it is for `ifAgreed`.
      return theirs + added > (ours + asked) * NEAR_ENOUGH
        ? ifAgreed(
            new Deal(
              leader,
              person,
              ...(given === null ? [] : [given]),
              ...(added > 0 ? [new GoldTerm(leader, person, added)] : []),
              wanted,
              ...(asked > 0 ? [new GoldTerm(person, leader, asked)] : [])
            ),
            leader
          )
        : null;
    }),
    errand('trade-map', 'TradeMap', (leader, person): Deal | null => {
      const [given] = maps(leader, person),
        [wanted] = maps(person, leader);

      return given === undefined ||
        wanted === undefined ||
        // There's nothing on theirs that isn't on its own.
        termWorth(game, wanted, leader) <= 0
        ? null
        : ifAgreed(new Deal(leader, person, given, wanted), leader);
    }),
  ];
};

export default getErrands;
