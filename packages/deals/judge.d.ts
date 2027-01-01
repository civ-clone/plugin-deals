import Deal from '@civ-clone/core-deal/Deal';
import { Refusal } from './Rules/DealRefused';
import Game from '@civ-clone/core-game/Game';
import Player from '@civ-clone/core-player/Player';
/**
 * What a player makes of a deal:
 *
 * - `refused`: there is something on it they won't agree to at any price, or nothing says what it would cost them;
 * - `short`: they would want `by` more gold's worth than they get;
 * - `agreed`: they would take it.
 */
export type Judgement =
  | {
      answer: 'agreed';
    }
  | {
      answer: 'refused';
      refusals: Refusal[];
    }
  | {
      answer: 'short';
      by: number;
    };
/** Everything about `deal` `player` won't agree to at any price. */
export declare const refusalsOf: (
  game: Game,
  deal: Deal,
  player: Player
) => Refusal[];
/**
 * What `player` makes of `deal`. They never agree to one that leaves them worse off, whatever they think of the other
 *  player: the margin they want can't be less than nothing. `least` is what they must come out ahead by besides, where
 *  the deal is in place of something they asked for, counting only what they get as it is made.
 *
 * What they get counts for `rate` times what it is (`TradeRate`), so above 1 they may agree to a deal that leaves them worse
 *  off. It is only for two computer players.
 *
 * What they hand over as it is made is only paid for by what they are handed. A promise pays for nothing but another: it
 *  can be broken once they have given what it was for.
 */
export declare const judge: (
  game: Game,
  deal: Deal,
  player: Player,
  least?: number,
  rate?: number
) => Judgement;
