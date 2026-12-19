import type { Interactions } from '@civ-clone/ui-protocol/types';
import { GameScope } from '@civ-clone/ui-platform/lib/registry';
import type { Row } from '@civ-clone/deals/rows';
import TableWindow, { Kept } from './TableWindow';
import { dealWords } from './words';
import { registerInteractionWords } from '@civ-clone/ui-client/lib/interactionWords';
import { registerTalksChoice } from '@civ-clone/ui-client/lib/talksChoices';
import { t } from 'i18next';

// What a step is, which may be one of a plugin's own that the renderer's types don't have.
const nameOf = (interaction?: { _: string }): string | null =>
  interaction?._ ?? null;

/** The table in the talks: its window, and what a deal put on it says. */
export default (scope: GameScope): void => {
  const kept: Kept = { last: null };

  registerTalksChoice(scope, 'TableDeal', {
    open: (context) => new TableWindow(context, kept),
    // Where the player leads the talks, the table is the talks. What the other raises is shown as they say it, unless
    //  it's a deal put back to the player's own.
    opensFirst: ({ choices, negotiation }) => {
      const last = negotiation?.interactions.at(-1) as
        | { _: string; proposal?: { _: string } }
        | undefined;

      return (
        choices.some(
          ({ value }) => (value as Interactions)._ === 'Terminate'
        ) ||
        nameOf(last) === 'TableDeal' ||
        // Refused, the player's own is there to be changed.
        nameOf(last?.proposal) === 'TableDeal'
      );
    },
  });
  registerInteractionWords(scope, 'TableDeal', (interaction, own) => {
    const rows = (interaction as unknown as { rows: Row[] | null }).rows;

    // The step itself, with nothing on it yet.
    return rows === null || rows === undefined
      ? t(own ? 'Deals.negotiate' : 'Deals.title-plain')
      : dealWords(rows);
  });
};
