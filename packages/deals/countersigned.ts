import Player from '@civ-clone/core-player/Player';
import Term from '@civ-clone/core-deal/Term';

/** `treaty` as the other player signs it: the same one, against the same third player where it's against somebody. */
export const countersigned = (treaty: Term): Term =>
  new (treaty.constructor as new (...args: Player[]) => Term)(
    treaty.to(),
    treaty.from(),
    ...('against' in treaty
      ? [(treaty as Term & { against(): Player }).against()]
      : [])
  );

export default countersigned;
