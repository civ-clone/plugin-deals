import { Talks } from '@civ-clone/civ2-diplomacy/lib/talks';
import Game from '@civ-clone/core-game/Game';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import Player from '@civ-clone/core-player/Player';
import Term from '@civ-clone/core-deal/Term';
/**
 * What a computer player would do for something on the table that Civilization II's talks have an answer to:
 *
 * - `no`: it won't at any price;
 * - `yes`: it will for `gold`'s worth, which may be nothing, if the person also fights `against`, where that's a player.
 */
export type Price =
  | {
      answer: 'no';
    }
  | {
      answer: 'yes';
      gold: number;
      against: Player | null;
    };
/**
 * Prices a computer player's side of a deal by asking Civilization II's talks for their answer to the same thing put
 *  on its own from the menu, so that the table is never a way round them. What the talks would ask for first, as the
 *  price of saying yes, is what it costs here.
 */
export declare const priced: (
  game: Game,
  talks: Talks
) => (negotiation: Negotiation, term: Term) => Price | null;
export default priced;
