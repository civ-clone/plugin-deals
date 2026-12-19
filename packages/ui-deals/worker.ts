import {
  Agreed,
  BreakOffAgreement,
  agreedBy,
  agreedFor,
  breakOffById,
} from '@civ-clone/deals/agreed';
import { Choice, putOn, rowsOf, tableOf } from '@civ-clone/deals/rows';
import type Agreement from '@civ-clone/core-agreement/Agreement';
import type { AgreementEnding } from '@civ-clone/core-agreement/agreeing';
import AdditionalData from '@civ-clone/core-data-object/AdditionalData';
import Notification from '@civ-clone/ui-protocol/Notification';
import Player from '@civ-clone/core-player/Player';
import TableDeal from '@civ-clone/deals/TableDeal';
import { contribute } from '@civ-clone/ui-worker-client/contributions';
import { endingOf } from './ending';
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
  // A player's agreements go as they change, to them alone.
  playerKeys: ['agreements'],
  actionHandlers: [
    [
      BreakOffAgreement,
      async (ctx, action): Promise<boolean> => {
        breakOffById(defaultGame, ctx.player(), action.agreement);

        return false;
      },
    ],
  ],
  notifications: [
    [
      'agreement:ended',
      (ctx, agreement: Agreement, ending: AgreementEnding) => {
        const player = agreement.players().find((one) => one === ctx.player());

        // Not for whoever watches them, nor once they're out of the game.
        return player === undefined || ctx.watching
          ? null
          : new Notification(
              'Deals.ended',
              endingOf(
                agreedFor(agreement, player, agreement.terms()),
                ending,
                player
              ),
              true
            );
      },
    ],
  ],
  requests: {
    // Whether an order of theirs would be heard now. A watcher isn't answered at all.
    'deals:heard': (_, { isOnTurn }) => isOnTurn(),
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

// Every agreement a player has running, for the Agreements report.
defaultGame.additionalData.register(
  new AdditionalData(Player, 'agreements', (player: Player): Agreed[] =>
    agreedBy(defaultGame, player)
  )
);
