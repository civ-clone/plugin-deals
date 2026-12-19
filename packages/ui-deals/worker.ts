import { Choice, putOn, rowsOf, tableOf } from '@civ-clone/deals/rows';
import AdditionalData from '@civ-clone/core-data-object/AdditionalData';
import TableDeal from '@civ-clone/deals/TableDeal';
import { contribute } from '@civ-clone/ui-worker-client/contributions';
import { defaultGame } from '@civ-clone/core-game/defaultGame';

type Asking = (
  choiceId: string
) => { choices(): { id(): string; value(): any }[] } | null;

// The steps of the question still open that the page is answering: none if it has been answered, or wasn't theirs.
const choicesOf = (asking: Asking, choiceId: unknown): Choice[] =>
  asking(String(choiceId))
    ?.choices()
    .map((choice) => ({ id: choice.id(), step: choice.value() })) ?? [];

// Deals' worker part: what the table's window is told, and what it puts. Both go by the steps the player is being
//  offered, so there's nothing to ask outside their own talks.
contribute('@civ-clone/ui-deals', {
  requests: {
    'deals:table': (asked, { player, asking }) =>
      tableOf(defaultGame, player, choicesOf(asking, asked?.choiceId)) as any,
    'deals:put': (asked, { player, asking }) =>
      putOn(
        defaultGame,
        player,
        choicesOf(asking, asked?.choiceId),
        asked?.put
      ) as any,
  },
});

// What's on a deal, for the talks to say: as the player who put it has it, in its own order.
defaultGame.additionalData.register(
  new AdditionalData(TableDeal, 'rows', (proposal: TableDeal) => {
    const deal = proposal.deal();

    return deal === null ? null : rowsOf(deal, proposal.by());
  })
);
