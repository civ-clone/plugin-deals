import type { Agreed } from '@civ-clone/deals/agreed';
import type { AgreementEnding } from '@civ-clone/core-agreement/agreeing';
import type Player from '@civ-clone/core-player/Player';

// The endings that read the same whoever is to blame, as nobody is.
const blameless = ['defeated', 'done', 'enemy-defeated', 'uncovered'];

/**
 * What the notice of an agreement's end is given, for `player`, one of its two. `context` picks its wording: by why it
 *  ended, and by which of the two broke it, if either did. An ending of another package's that has no words here says
 *  only that it's over.
 */
export const endingOf = (
  { with: other, rows }: Agreed,
  { brokenBy, reason }: AgreementEnding,
  player: Player
) => ({
  civilization: other,
  rows,
  context: blameless.includes(reason)
    ? reason
    : brokenBy === null
    ? reason === 'war'
      ? 'war'
      : 'over'
    : `${reason}-${brokenBy === player ? 'by-us' : 'by-them'}`,
});

export default endingOf;
