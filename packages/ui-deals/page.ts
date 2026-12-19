import type { Interactions } from '@civ-clone/ui-protocol/types';
import { GameScope } from '@civ-clone/ui-platform/lib/registry';
import type { Agreed } from '@civ-clone/deals/agreed';
import type { Row } from '@civ-clone/deals/rows';
import TableWindow, { Kept } from './TableWindow';
import { Opened, closesWithGame } from '@civ-clone/ui-platform/lib/opened';
import PluginRequest from '@civ-clone/ui-protocol/Requests/PluginRequest';
import type Transport from '@civ-clone/ui-client/Transport';
import { playerActions } from '@civ-clone/ui-client/lib/playerActions';
import { playerGold } from '@civ-clone/ui-client/lib/playerGold';
import { agreementLines, agreementsGold, noticeFormat } from './agreements';
import { dealWords, offeredWords } from './words';
import { offerSession, talksSession } from './session';
import type { OfferedTold } from '@civ-clone/deals/between';
import { registerOfferDeals } from '@civ-clone/ui-client/lib/offerDeals';
import {
  closeWithView,
  registerReport,
  reports,
} from '@civ-clone/ui-client/lib/reports';
import { whileOpen } from '@civ-clone/ui-client/lib/mainMenu';
import { registerInteractionWords } from '@civ-clone/ui-client/lib/interactionWords';
import { registerTalksChoice } from '@civ-clone/ui-client/lib/talksChoices';
import i18next, { t } from 'i18next';

// What a step is, which may be one of a plugin's own that the renderer's types don't have.
const nameOf = (interaction?: { _: string }): string | null =>
  interaction?._ ?? null;

// As the worker part sends them with the player.
const agreementsOf = (player: unknown): Agreed[] =>
  (player as { agreements?: Agreed[] }).agreements ?? [];

/** The Agreements report. An order from the page is only heard on the player's own turn, and from nobody watching them. */
export const agreementsReport = (
  player: unknown,
  transport: Transport,
  canBreakOff = true
): Opened => {
  const opened = reports.current().lines({
    id: 'agreementsReport',
    title: t('Deals.agreements.title'),
    lines: agreementLines(
      agreementsOf(player),
      canBreakOff
        ? async (agreement) => {
            const stillInGame = whileOpen();

            // What it says is about to change, so it makes way for the notice that it's done, or says why it isn't.
            opened.close();

            const isHeard = await transport
              .request(new PluginRequest<boolean>('deals:heard', null))
              .catch(() => false);

            // The game was left meanwhile.
            if (!stillInGame()) {
              return;
            }

            if (isHeard) {
              transport.send('action', {
                name: 'BreakOffAgreement',
                agreement,
              } as never);

              return;
            }

            const refused = agreementsReport(player, transport, false);

            // As the menu has any report it opens.
            closesWithGame(refused);
            closeWithView(refused);
          }
        : null
    ),
    transport,
  });

  return opened;
};

/** The table in the talks: its window, and what a deal put on it says. */
export default (scope: GameScope): void => {
  const kept: Kept = { last: null },
    // What was left on the table with each other person.
    keptBetween = new Map<string, Kept>();

  registerTalksChoice(scope, 'TableDeal', {
    open: (context) => new TableWindow(talksSession(context), kept),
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
  // The same table, with another person: theirs to answer on their own turn.
  registerOfferDeals(scope, 'deals', {
    words: (deal) => offeredWords(deal as OfferedTold),
    open: (context) => {
      const { civilization } = context,
        left = keptBetween.get(civilization) ?? { last: null };

      keptBetween.set(civilization, left);

      return new TableWindow(offerSession(context), left);
    },
  });
  registerInteractionWords(scope, 'TableDeal', (interaction, own) => {
    const rows = (interaction as unknown as { rows: Row[] | null }).rows;

    // The step itself, with nothing on it yet.
    return rows === null || rows === undefined
      ? t(own ? 'Deals.negotiate' : 'Deals.title-plain')
      : dealWords(rows);
  });

  // What an agreement was for, in the notice that it's over: `{{rows, dealRows}}`.
  i18next.services.formatter?.add('dealRows', noticeFormat);
  scope.register(playerGold, 'agreements', (player) =>
    agreementsGold(agreementsOf(player))
  );
  registerReport(scope, 'agreementsReport', {
    label: 'Deals.agreements.title',
    group: 'reports',
    open: ({ player, transport }) => agreementsReport(player, transport),
  });
  // Given from the report, so it's nothing for the panels to list.
  scope.register(playerActions, 'BreakOffAgreement', { panel: 'elsewhere' });
};
