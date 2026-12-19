import AdvanceTerm from '@civ-clone/base-deal-term-advance/AdvanceTerm';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import Game from '@civ-clone/core-game/Game';
import GoldEachTurnTerm from '@civ-clone/base-deal-term-gold-each-turn/GoldEachTurnTerm';
import GoldTerm from '@civ-clone/base-deal-term-gold/GoldTerm';
import MapsTerm from '@civ-clone/base-deal-term-maps/MapsTerm';
import Player from '@civ-clone/core-player/Player';
import { TermType } from '@civ-clone/core-deal/Term';
import TermAsked, { Asked } from './Rules/TermAsked';
import { choicesOf } from '@civ-clone/core-deal/terms';
import { hasEmbassy } from '@civ-clone/base-diplomacy/lib/embassy';

const asking = (...kinds: unknown[]): Criterion =>
  new Criterion((from: Player, to: Player, kind: TermType): boolean =>
    kinds.includes(kind)
  );

/** What a player may ask another for, of the kinds of term that any rule set may have. */
export const askedRules = (game: Game): TermAsked[] => {
  const knowsOf = (to: Player, from: Player): boolean =>
    hasEmbassy(
      { interactionRegistry: game.interactions, ruleRegistry: game.rules },
      to,
      from
    );

  return [
    // Any amount of gold, and with an embassy how much they have.
    new TermAsked(
      'deals:term/asked/gold',
      asking(GoldTerm, GoldEachTurnTerm) as any,
      new Effect((from: Player, to: Player, kind: TermType): Asked[] => {
        if (!knowsOf(to, from)) {
          return [{ term: new (kind as any)(from, to, 1), most: null }];
        }

        return choicesOf(from, to, kind, game.rules).map((term) => ({
          term,
          most: (term as GoldTerm).amount(),
        }));
      })
    ),
    // With an embassy, the advances they have over the player. Without one, what the player could learn next, which they
    //  know without being told.
    new TermAsked(
      'deals:term/asked/advance',
      asking(AdvanceTerm) as any,
      new Effect((from: Player, to: Player, kind: TermType): Asked[] => {
        if (knowsOf(to, from)) {
          return choicesOf(from, to, kind, game.rules).map((term) => ({
            term,
            most: null,
          }));
        }

        const [research] = game.playerResearch.getBy('player', to);

        return (research?.available() ?? [])
          .filter((AdvanceType) => !research.completed(AdvanceType))
          .map((AdvanceType) => ({
            term: new AdvanceTerm(from, to, AdvanceType),
            most: null,
          }));
      })
    ),
    // Everyone has a map.
    new TermAsked(
      'deals:term/asked/maps',
      asking(MapsTerm) as any,
      new Effect((from: Player, to: Player): Asked[] => [
        { term: new MapsTerm(from, to), most: null },
      ])
    ),
    // A treaty is asked for with the same on the player's own side, so it says nothing of theirs.
    new TermAsked(
      'deals:term/asked/treaty',
      new Criterion(
        (from: Player, to: Player, kind: TermType): boolean =>
          ![GoldTerm, GoldEachTurnTerm, AdvanceTerm, MapsTerm].includes(
            kind as any
          )
      ) as any,
      new Effect((from: Player, to: Player, kind: TermType): Asked[] =>
        choicesOf(from, to, kind, game.rules)
          .filter((term) => term.isTreaty())
          .map((term) => ({ term, most: null }))
      )
    ),
  ];
};

export default askedRules;
